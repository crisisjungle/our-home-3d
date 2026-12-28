// The same local coordinates are used on either side of each doorway.
// Outer bounds include the projecting steps, chapels and campanili.
import { agoneApproach } from './agone-threshold.js'
import { fioreApproach } from './basamenti.js'
import { createFiore } from './fiore.js'
import { createAgnese, createLoreto, createNome } from './baroque.js'
import { insideFiore } from './fiore-inside.js'
import { insideAgnese, insideLoreto, insideNome } from './rome-inside.js'

// The parapets overhang these staircases. Use the treads, not the max-height
// field, when a visitor approaches a portal at ground level.
const approaches = {
  fiore: fioreApproach,
  agnese: agoneApproach,
  loreto(x, z) {
    // Each of the three doorways has four treads which return along
    // its sides. Test from the highest step to avoid a ledge at a corner.
    const side = x > 0
    const depth = side ? Math.abs(z) - 10 : -x
    const lateral = side ? Math.abs(x - 10) : Math.abs(z)
    if (depth < .35 || depth > 1.57) return null
    for (let j = 0; j < 4; j++) {
      if (depth <= .61 + .32 * j && lateral <= 2.393 + .314 * j) return .15 * (4 - j)
    }
    return null
  },
  nome(x, z) {
    if (x < -1.87 || x > -.36 || Math.abs(z) > 2.21) return null
    return .171 * Math.min(4, Math.floor((x + 1.87) / .44) + 1)
  },
}

function site(id, name, bounds, build, interior) {
  return { id, name, bounds, interior, approach: approaches[id], create: () => build(bounds) }
}

export const domes = [
  site('fiore', '圣母百花大教堂', [-6, -49, 157, 49], createFiore, insideFiore),
  site('agnese', '纳沃纳圣依搦斯堂', [-8, -26, 34, 26], createAgnese, insideAgnese),
  site('loreto', '洛雷托圣母堂', [-3, -13, 33, 13], createLoreto, insideLoreto),
  site('nome', '圣母圣名堂', [-3, -15, 27, 15], createNome, insideNome),
]
