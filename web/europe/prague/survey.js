// Convert the compact offline package into Three meshes and a 2-D survey
// index. Height queries intersect the exported triangles, including bridges.
import * as THREE from 'three'
import { unzlibSync } from 'three/addons/libs/fflate.module.js'

export function decode(bytes) {
  const raw = unzlibSync(bytes)
  const size = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true)
  const header = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + size)))
  const base = raw.byteOffset + ((size + 7) & ~3)
  const meshes = {}
  for (const [key, record] of Object.entries(header.meshes)) {
    const { pos, count, ind, length, scale, owner, uv } = record
    const source = new Int16Array(raw.buffer, base + pos, count * 3)
    const position = new Float32Array(count * 3)
    for (let j = 0; j < 3; j++) {
      const units = j === 1 ? 100 : scale
      let value = 0
      for (let i = 0; i < count; i++) {
        value = ((value + source[i + j * count]) << 16) >> 16
        position[i * 3 + j] = value / units
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
    const indices = new Uint32Array(raw.buffer, base + ind, length).slice()
    for (let i = 1; i < length; i++) indices[i] += indices[i - 1]
    geometry.setIndex(new THREE.BufferAttribute(indices, 1))
    const owners = owner === undefined ? null : new Uint16Array(raw.buffer, base + owner, length / 3).slice()
    if (uv !== undefined) {
      const input = new Uint16Array(raw.buffer, base + uv, count * 2)
      const mapped = new Uint16Array(count * 2)
      for (let i = 0; i < count; i++) {
        mapped[2 * i] = input[i]
        mapped[2 * i + 1] = input[i + count]
      }
      geometry.setAttribute('uv', new THREE.BufferAttribute(mapped, 2, true))
    }
    const slots = record.slots === undefined ? null : new Uint8Array(raw.buffer,base + record.slots,length/3).slice()
    meshes[key] = { geometry, position, indices, owners, slots }
  }
  const count = header.foliage.count
  const input = new Int16Array(raw.buffer,base + header.foliage.pos,count * 3)
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    positions[i * 3] = input[i]
    positions[i * 3 + 1] = input[i + count] / 100
    positions[i * 3 + 2] = input[i + count * 2]
  }
  const colours = new Uint8Array(raw.buffer, base + header.foliage.color, count * 3).slice()
  return { header, meshes, cloud: { positions, colours } }
}

const column = x => Math.floor(x / 16) + 80
const row = z => Math.floor(z / 16) + 50

// Build a compact index into the original mesh, so switching between the
// Italian and Czech sites leaves all object IDs and survey dates intact.
function indexMesh(mesh, hidden) {
  const { position: p, indices: ids, owners } = mesh
  // A highly detailed architectural attachment can put hundreds of
  // thousands of faces in a few 16 m cells. Give only these meshes a
  // local index. Indices, ownership and interpolation remain identical.
  const local = mesh.cells
  const cols = local?.cols ?? 160, rows = local?.rows ?? 100
  const cx = local ? x => Math.floor((x-local.x)/local.size) : column
  const cz = local ? z => Math.floor((z-local.z)/local.size) : row
  const grid = Array.from({ length: cols*rows }, () => [])
  for (let i = 0; i < ids.length; i += 3) {
    // Retired temporary structures have no remaining roof, even in the
    // original-city view. Ordinary display replacements stay pickable.
    if (mesh.retired?.[i / 3]) continue
    const a = ids[i] * 3, b = ids[i + 1] * 3, c = ids[i + 2] * 3
    const x0 = Math.max(0, cx(Math.min(p[a], p[b], p[c])))
    const x1 = Math.min(cols-1, cx(Math.max(p[a], p[b], p[c])))
    const z0 = Math.max(0, cz(Math.min(p[a + 2], p[b + 2], p[c + 2])))
    const z1 = Math.min(rows-1, cz(Math.max(p[a + 2], p[b + 2], p[c + 2])))
    if (Math.abs((p[b] - p[a]) * (p[c + 2] - p[a + 2]) - (p[b + 2] - p[a + 2]) * (p[c] - p[a])) < 1e-5) continue
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) grid[z * cols + x].push(i)
  }

  return function sample(x, z, original, hit) {
    if (Math.abs(x) >= 1280 || Math.abs(z) >= 800) return
    const iCell=cx(x), jCell=cz(z)
    if (local && (iCell<0 || jCell<0 || iCell>=cols || jCell>=rows)) return
    const bucket = grid[jCell * cols + iCell]
    for (let j = 0; j < bucket.length; j++) {
      const i = bucket[j]
      if (!original && hidden && hidden[i / 3]) continue
      if (mesh.inactive?.[i / 3]) continue
      if (mesh.slots && mesh.blocked[mesh.slots[i / 3]]) continue
      const a = ids[i] * 3, b = ids[i + 1] * 3, c = ids[i + 2] * 3
      const dx = x - p[a], dz = z - p[a + 2]
      const bx = p[b] - p[a], bz = p[b + 2] - p[a + 2]
      const cx = p[c] - p[a], cz = p[c + 2] - p[a + 2]
      const det = bx * cz - bz * cx
      const u = (dx * cz - dz * cx) / det
      if (u < -.0001 || u > 1.0001) continue
      const v = (dz * bx - dx * bz) / det
      if (v < -.0001 || u + v > 1.0001) continue
      const y = p[a + 1] + (p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v
      if (y > hit.y) {
        hit.y = y
        hit.id = owners ? owners[i / 3] : -1
      }
    }
  }
}

function overlaps(p, a, b, c, [west, north, east, south]) {
  if (Math.min(p[a], p[b], p[c]) >= east || Math.max(p[a], p[b], p[c]) <= west ||
      Math.min(p[a + 2], p[b + 2], p[c + 2]) >= south || Math.max(p[a + 2], p[b + 2], p[c + 2]) <= north) return false
  // Test the separating axes given by the triangle's edges as well as X/Z.
  const mx = (west + east) / 2, mz = (north + south) / 2
  for (let j = 0; j < 3; j++) {
    const nx = p[a + 2] - p[b + 2], nz = p[b] - p[a]
    const d = nx * (p[a] - mx) + nz * (p[a + 2] - mz)
    const e = nx * (p[c] - mx) + nz * (p[c + 2] - mz)
    const r = .5 * (Math.abs(nx) * (east - west) + Math.abs(nz) * (south - north))
    if (Math.min(d, e) > r || Math.max(d, e) < -r) return false
    const prev = a
    a = b
    b = c
    c = prev
  }
  return true
}

function exclusions(meshes, features, boxes) {
  const suppressed = new Uint8Array(features.length)
  if (!boxes.length) return suppressed
  // Roof attachments inherit their parent building’s exclusion state.
  for (const { indices, owners, position, geometry } of Object.values(meshes)) {
    if (!owners || geometry.userData.attachment) continue
    for (let i = 0; i < indices.length; i += 3) {
      const owner = owners[i / 3]
      if (suppressed[owner] || features[owner][2] === 'bridges') continue
      for (const rect of boxes) {
        if (overlaps(position, indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3, rect)) {
          suppressed[owner] = 1
          break
        }
      }
    }
  }
  return suppressed
}

function hiddenFaces(mesh, suppressed, boxes) {
  const { indices, position: p, owners, geometry } = mesh
  const hidden = owners ? owners.map(id => suppressed[id]) : new Uint8Array(indices.length / 3)
  if (!owners) {
    for (let i = 0; i < indices.length; i += 3) {
      for (const box of boxes) {
        if (overlaps(p, indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3, box)) {
          hidden[i / 3] = 1
          break
        }
      }
    }
  }
  if (mesh.superseded && mesh.superseded.length !== hidden.length) throw Error('Display mask does not match final triangles')
  if (mesh.slots) {
    mesh.blocked = new Uint8Array(31)
    const display = geometry.index.array = indices.slice()
    mesh.toggle = original => {
      let used = 0
      for (let j = 0; j < indices.length; j += 3) {
        if (mesh.superseded?.[j / 3] || (!original && hidden[j / 3]) || mesh.blocked[mesh.slots[j / 3]]) continue
        display[used++] = indices[j]
        display[used++] = indices[j + 1]
        display[used++] = indices[j + 2]
      }
      geometry.index.needsUpdate = true
      geometry.setDrawRange(0, used)
    }
  } else if (mesh.superseded || hidden.some(Boolean)) {
    // A registered facade may replace triangles in either version of
    // Prague. Only remove those from the render index. Heights, picking,
    // and the feature id still use the full municipal geometry.
    const shown=i=>!mesh.superseded?.[Math.floor(i/3)]
    const all=mesh.superseded?indices.filter((_,i)=>shown(i)):indices
    const remaining = indices.filter((_, i) => !hidden[Math.floor(i / 3)]&&shown(i))
    const display = geometry.index.array = indices.slice()
    mesh.toggle = original => {
      const active = original ? all : remaining
      display.set(active)
      geometry.index.needsUpdate = true
      geometry.setDrawRange(0, active.length)
    }
  }
  return hidden
}

// The imagery shows historic roofs where the imported churches stand. Four
// replacement sites use their own paving. Outside their rectangles, cover
// only the part of a removed building that overhangs the site boundary.
function piazzaMask(meshes, suppressed, boxes) {
  const canvas = document.createElement('canvas')
  canvas.width = 2560
  canvas.height = 1600
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 2560, 1600)
  ctx.translate(1280, 800)
  ctx.fillStyle = ctx.strokeStyle = '#fff'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 4
  for (const { indices: ids, owners, position: p } of Object.values(meshes)) {
    if (!owners) continue
    ctx.beginPath()
    for (let i = 0; i < ids.length; i += 3) {
      if (!suppressed[owners[i / 3]]) continue
      for (let j = 0; j < 3; j++) {
        const k = 3 * ids[i + j]
        if (j === 0) ctx.moveTo(p[k], p[k + 2])
        else ctx.lineTo(p[k], p[k + 2])
      }
      ctx.closePath()
    }
    ctx.fill()
    ctx.stroke()
  }
  for (const [x, z, u, v] of boxes) ctx.fillRect(x, z, u - x, v - z)
  const tex = new THREE.CanvasTexture(canvas)
  tex.flipY = false
  return tex
}

function geographic(x, z) {
  // Second-order expansion of the inverse local WGS84 azimuthal equidistant
  // projection. At this 2.56 km scale the truncation error is below 1 mm.
  const rad = Math.PI / 180, phi = 50.0865 * rad
  const e = .0066943799901413165
  const k = 1 - e * Math.sin(phi) ** 2
  const n = 6378137 / Math.sqrt(k), m = n * (1 - e) / k
  const a = -z / m, b = x / n
  const lat = 50.0865 + (a - .5 * b * b * n / m * Math.tan(phi) - 1.5 * a * a * e * Math.sin(phi) * Math.cos(phi) / k) / rad
  const lon = 14.4115 + b * (1 - z * Math.tan(phi) / n) / (Math.cos(phi) * rad)
  return { lat, lon }
}

export function survey(meshes, header, boxes, {pavingMask=true}={}) {
  const { features, sources } = header
  const { terrain, water } = meshes
  const suppressed = exclusions(meshes, features, boxes)
  const land = indexMesh(terrain)
  // Survey terrain has no feature owners. Preserve all faces for land
  // queries, including the vertical IPR seam at Tomášská 27/2, but do
  // not draw that seam through the reconstructed shop in either mode.
  if (terrain.superseded) hiddenFaces(terrain, suppressed, [])
  const wet = indexMesh(water)
  const buildings = []
  const bridges = []
  for (const item of Object.values(meshes)) {
    if (!item.owners) continue
    const hidden = hiddenFaces(item, suppressed, boxes)
    buildings.push(indexMesh(item, hidden))
    if (item.slots) continue
    const above = item.indices.filter((_, j) => features[item.owners[Math.floor(j / 3)]][2] === 'bridges')
    if (above.length) bridges.push(indexMesh({ position: item.position, indices: above }))
  }
  const trees = Object.keys(meshes).filter(key => key.startsWith('canopy')).map(key => {
    const tree = meshes[key]
    return indexMesh(tree, hiddenFaces(tree, suppressed, boxes))
  })
  const mask = pavingMask ? piazzaMask(meshes, suppressed, boxes) : null
  let original = true
  const getLand = (x, z) => {
    const hit = { y: -Infinity }
    land(x, z, true, hit)
    return isFinite(hit.y) ? hit.y : 0
  }
  const sites = boxes.map(([x, z, u, v, override]) => {
    if (Number.isFinite(override)) return [x, z, u, v, override]
    const grades = []
    for (let j = z; j < v; j += 1) for (let i = x; i < u; i += 1) grades.push(getLand(i, j))
    grades.sort((a, b) => a - b)
    return [x, z, u, v, Math.round(grades[Math.floor(grades.length / 2)] * 100) / 100]
  })
  // Signed Chebyshev distance to the union. Apply exactly one transition
  // per vertex. An interior always wins over an adjacent ramp, and on an
  // overlap the site whose centre is deeper inside its boundary wins.
  function closestSite(x, z) {
    let distance = 10, selected = -1
    for (let i = 0; i < sites.length; i++) {
      const [west, north, east, south] = sites[i]
      const d = Math.max(west - x, x - east, north - z, z - south)
      if (d < distance) {
        distance = d
        selected = i
      }
    }
    return selected
  }
  const originalTerrain = terrain.position.slice()
  const graded = originalTerrain.slice()
  function grade(i, height) {
    const x = graded[i], z = graded[i + 2]
    const selected = closestSite(x, z)
    if (selected < 0) return height
    const [west,north,east,south,level] = sites[selected]
    const d = Math.max(west - x, x - east, north - z, z - south)
    const t = Math.max(0, (d - 1.8) / 8.2)
    return THREE.MathUtils.lerp(level - .055, height, t * t * (3 - 2 * t))
  }
  for (let i = 0; i < graded.length; i += 3) {
    graded[i + 1] = grade(i, originalTerrain[i + 1])
  }
  // A former construction pit on Pařížská has different levels in the
  // national relief model. Corrections are tied to the exact original
  // IPR vertices, so a city revision cannot move an unrelated building.
  function restoreRelief(rows) {
    for (const [id,x,z,y] of rows) {
      const i = id*3
      if (originalTerrain[i] !== Math.fround(x) || originalTerrain[i+2] !== Math.fround(z) ||
          originalTerrain[i+1] !== Math.fround(y/100)) return false
    }
    for (const [id,,,,h] of rows) {
      const i = id*3
      graded[i+1] = grade(i,h/100)
      if (!original) terrain.position[i+1] = graded[i+1]
    }
    if (!original) terrain.geometry.attributes.position.needsUpdate = true
    return true
  }
  // On the composite map the paving may lower its outer row to meet
  // the actual terrain. Share the rendered triangles with all height
  // queries. The original city always uses the unmodified mesh.
  // A single cadastral object may contain an entire group of courtyards.
  // The imported square can clip only a few centimetres of a corner.
  // Hand its actual triangles to the local clipping pass. Keep the source
  // positions, texture registrations and original render index untouched.
  const retained = []
  function portions(ids,visit) {
    const selected = features.map(([id],i)=>suppressed[i] && ids.includes(id) ? id : null)
    for (const [key,mesh] of Object.entries(meshes)) {
      if (!mesh.owners || !/^(roofs|wall\d+|surveyRelief|clayRidge)$/.test(key)) continue
      for (let i=0;i<mesh.owners.length;i++) {
        const owner = mesh.owners[i]
        if (selected[owner]) visit(key,mesh,i,owner,selected[owner])
      }
    }
  }
  const paving = {
    terrain:getLand, base:baseGround, restoreRelief, grades:[], gardens:[],
    portions, registerRoof:mesh=>retained.push(indexMesh(mesh))
  }
  function baseGround(x, z) {
    if (!original) {
      const selected = closestSite(x, z)
      if (selected >= 0) {
        const [a,b,c,d,h] = sites[selected]
        if (x >= a && x <= c && z >= b && z <= d) return paving.grades[selected]?.(x,z) ?? h
      }
    }
    return getLand(x,z)
  }
  function ground(x, z) {
    const h = baseGround(x, z)
    if (!original) for (const bed of paving.gardens) {
      const top = bed(x, z)
      if (top != null) return Math.max(h,top)
    }
    return h
  }
  function walk(x, z) {
    const hit = { y: ground(x, z) }
    for (const bridge of bridges) bridge(x, z, original, hit)
    return hit.y
  }
  function top(x, z) {
    const hit = { y: ground(x,z), id: -1 }
    for (const building of buildings) building(x, z, original, hit)
    if (!original) for (const building of retained) building(x,z,false,hit)
    return hit
  }
  function height(x, z) {
    const hit = top(x,z)
    for (const tree of trees) tree(x, z, original, hit)
    wet(x, z, original, hit)
    return hit.y
  }
  function river(x, z) {
    const hit = { y: -Infinity }
    wet(x,z,true,hit)
    return isFinite(hit.y) ? hit.y : null
  }
  function lookup(x, z) {
    const hit = top(x,z)
    const [id, date, sheet] = features[hit.id] || [null, null, null]
    const layer = id ? (sheet === 'bridges' ? 'bridge' : 'building') : 'land'
    const key = ({ building: 'buildings', bridge: 'bridges', land: 'terrain' })[layer]
    return { ...geographic(x,z), id, date, sheet, layer, y: hit.y, url: 'https://www.arcgis.com/home/item.html?id=' + sources[key] }
  }
  function setOriginal(value) {
    original = Boolean(value)
    for (const item of Object.values(meshes)) if (item.toggle) item.toggle(original)
    terrain.position.set(original ? originalTerrain : graded)
    terrain.geometry.attributes.position.needsUpdate = true
  }
  function setHiddenStatues(ids) {
    for (const item of Object.values(meshes)) {
      if (!item.slots) continue
      item.blocked.fill(0)
      for (const id of ids) if (id >= 1 && id <= 30) item.blocked[id] = 1
      item.toggle(original)
    }
  }
  setOriginal(false)
  return { setHiddenStatues, ground, walk, height, river, lookup, mask, sites, paving, setOriginal, suppressed }
}
