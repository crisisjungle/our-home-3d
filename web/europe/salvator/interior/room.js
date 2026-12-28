import * as T from 'three'
import {kit} from './kit.js'
import {aisles} from './bays.js'
import {vaults} from './vaults.js'
import {retables} from './retables.js'
import {fittings} from './fittings.js'
import {westEnd} from './west.js'

export function build(materials){
  const group=new T.Group()
  group.name='Klementinum · kostel Nejsvětějšího Salvátora'
  const k=kit(materials)
  aisles(k)
  vaults(k)
  retables(k)
  fittings(k)
  westEnd(k)
  const emitters=k.finish(group)
  return {group,emitters}
}
