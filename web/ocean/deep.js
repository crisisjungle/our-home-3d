import {barreleye,snailfish} from './deep-fishes.js'
import {cirrates} from './deep-cirrates.js'
import {seaPigs} from './deep-pig.js'
import {glassSponges} from './deep-sponge.js'
import {ventShrimp} from './deep-vent.js'

// Each station has its own local metre frame. A focus origin belongs to
// the subject, so orbiting or tracking never changes the model's scale.
export function makeDeep(root,id,random) {
  let model
  switch(id) {
    case 11:model=barreleye(root);break
    case 13:
    case 22:model=cirrates(root,id,random);break
    case 19:model=ventShrimp(root,random);break
    case 20:model=seaPigs(root);break
    case 21:model=glassSponges(root,random);break
    case 23:model=snailfish(root);break
    default:throw new RangeError('未定义的深水生物观测站 '+id)
  }
  model.tick(0)
  return model
}
