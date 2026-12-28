  // Record uniforms actually linked on this browser, including shader variants.
  await p.addInitScript(()=>{
    const gl2=WebGL2RenderingContext.prototype
    const link=gl2.linkProgram,pending=new Map()
    gl2.linkProgram=function(program) {
      const ok=link.call(this,program)
      pending.set(program,this)
      return ok
    }
    window.seams=()=>{
      const {terrain,scene}=home.atlas.outside.landscape
      const map=new Map(),edges=new Map()
      let check=0,repeated=0,faces=0,maxHeight=0,maxNormal=0,maxCentre=0
      const worst=[]
      function add(edgeA,edgeB){
        if(edgeA===edgeB)return
        const key=edgeA<edgeB?edgeA+':'+edgeB:edgeB+':'+edgeA
        edges.set(key,(edges.get(key)||0)+1)
      }
      scene.traverse(mesh=>{
        if(!mesh.isMesh || !['教会山 · 岩台'].includes(mesh.name))return
        const geom=mesh.geometry
        const pos=geom.getAttribute('position').array,normal=geom.getAttribute('normal').array
        const idx=geom.index?.array
        if(!idx)return
        const keep=[]
        for(let i=0;i<pos.length;i+=3){
          const x=-pos[i],z=pos[i+1],y=pos[i+2]
          if(y<1179||y>1243||x<261||x>325)continue
          const k=x+','+y
          check++
          const n=normal.subarray(i,i+3)
          const rec=map.get(k)
          const dh=Math.abs(z-terrain.elevation(x,y))
          maxHeight=Math.max(dh,maxHeight)
          if(rec){
            repeated++
            maxHeight=Math.max(maxHeight,Math.abs(rec.z-z))
            const d=Math.hypot(...rec.n.map((a,k)=>a-n[k]))
            if(d>maxNormal){maxNormal=d;worst[0]={x,y,z,d,owners:[rec.name,mesh.name]}}
          }else map.set(k,{x,y,z,n,name:mesh.name})
          keep[i/3]=k
        }
        for(let i=0;i<idx.length;i+=3){
          const a=keep[idx[i]],b=keep[idx[i+1]],c=keep[idx[i+2]]
          if(!a||!b||!c)continue
          const m=[map.get(a),map.get(b),map.get(c)]
          if(m.every(r=>r.z<-.05))continue
          const avg=key=>m.reduce((sum,r)=>sum+r[key],0)/3
          const x=avg('x'),y=avg('y'),d=Math.abs(avg('z')-terrain.elevation(x,y))
          if(d>maxCentre){maxCentre=d;worst[1]={x,y,z:avg('z'),d,owner:mesh.name}}
          add(a,b);add(b,c);add(c,a)
          faces++
        }
      })
      const loose=[]
      for(const [key,v] of edges){
        if(v===2)continue
        const [a,b]=key.split(':').map(s=>map.get(s))
        if(Math.max(a.z,b.z)<0)continue
        if([a,b].every(r=>r.x>=262&&r.x<=324&&r.y>=1180&&r.y<=1242))loose.push([key,v])
      }
      const layout=[],elevation=[]
      for(let y=1242;y>=1180;y-=.5)for(let x=262;x<=324;x+=.5){
        layout.push(terrain.stoneLayout(x,y))
        elevation.push(terrain.elevation(x,y))
      }
      window.grids={layout,elevation}
      return {check,repeated,faces,maxHeight,maxCentre,maxNormal,worst,open:loose.length,examples:loose.slice(0,10)}
    }

    window.samplerBudget=points=>{
      const hardware={},variants=[]
      for (const [program,g] of pending) {
        if (!g.isProgram(program))continue
        if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error('GL link failed')
        const frag=g.getAttachedShaders(program).find(s=>g.getShaderParameter(s,g.SHADER_TYPE)===g.FRAGMENT_SHADER)
        const shader=frag?g.getShaderSource(frag):''
        const flags=[...shader.matchAll(/#define (KIRKJUFELL_[A-Z_]+|BANK_GRID|MYRARHYRNA)\b/g)].map(m=>m[1])
        const samplers=[]
        Object.assign(hardware,{fragment:g.getParameter(g.MAX_TEXTURE_IMAGE_UNITS),vertex:g.getParameter(g.MAX_VERTEX_TEXTURE_IMAGE_UNITS),combined:g.getParameter(g.MAX_COMBINED_TEXTURE_IMAGE_UNITS)})
        for(let j=0;j<g.getProgramParameter(program,g.ACTIVE_UNIFORMS);j++) {
          const u=g.getActiveUniform(program,j)
          if([g.SAMPLER_2D,g.SAMPLER_2D_ARRAY,g.SAMPLER_3D,g.SAMPLER_CUBE,g.SAMPLER_2D_SHADOW,g.UNSIGNED_INT_SAMPLER_2D,g.INT_SAMPLER_2D].includes(u.type))
            samplers.push(...Array(u.size).fill(u.name))
        }
        if(flags.length||samplers.length>=11||samplers.includes('northPhoto'))
          variants.push({flags:flags.join(' '),samplers,count:samplers.length})
      }
      const terrain=home.atlas.outside.landscape.scene,meshes={}
      terrain.traverse(mesh=>{
        if(!mesh.isMesh||!mesh.name.includes('教会山'))return
        const key=mesh.name+' '+Object.keys(mesh.material.defines??{}).join(' ')
        const s=meshes[key]??(meshes[key]={tiles:0,verts:0,triangles:0})
        s.tiles++
        const geo=mesh.geometry
        s.verts+=geo.getAttribute('position').count
        s.triangles+=(geo.index?.count??geo.getAttribute('position').count)/3
      })
      const land=home.atlas.outside.landscape
      const clearance={}
      for(const [name,track] of Object.entries(points)){
        let min=Infinity,worst=null
        for(const [e,n,z] of track){
          const h=land.heightAt(18-e,n+44)
          if(z-h<min){min=z-h;worst={e,n,z,h}}
        }
        clearance[name]={min,worst}
      }
      let summit=0
      for(let n=1350;n<=1580;n+=.5)for(let e=158;e<=310;e+=.5)
        summit=Math.max(summit,land.terrain.elevation(e,n))
      return {hardware,variants,meshes,check:window.seams(),clearance,summit,grids:window.grids}
    }
  })
