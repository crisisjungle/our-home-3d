import { fountain } from './rivers.js'
import { baptistery } from './baptistry.js'
import { forum } from './trajan.js'

// Each group shares its host church's local coordinate system.
export async function fora(){
  return Promise.all([forum(),baptistery(),fountain()])
}
