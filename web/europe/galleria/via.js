import {belvedere,storeFront} from './loggia.js'
import {streetEnd} from './street-roofs.js'
import {battisti} from './battisti.js'
import {Batch} from './stone.js'
import {pavingStones,fittings} from './cobbles.js'
import {grand,straf,bar} from './grand.js'
import {storeSide,storefront} from './rinascente.js'

export function* street(ground){
  const p=new Batch(),mirror=new Batch()
  pavingStones(p,ground)
  storefront(mirror)
  yield {name:'La Rinascente · vetrate',kind:'mirror',tier:-1,geometry:mirror.output()}
  for(const [name,fn] of [['Via San Raffaele 6 · Battisti',battisti],
    ['Via Berchet · Via Santa Radegonda',streetEnd],
    ['Portici · camere alte',belvedere],['Rinascente · terrazza',storeFront],
    ['Via San Raffaele 1',grand],['Via San Raffaele 3 · STRAF',straf],
    ['STRAF · dehors',bar],['La Rinascente · fianco',storeSide],['Via San Raffaele · lampioni',fittings]]){
    for(const tier of [0,1]){
      const b=new Batch(!!tier)
      fn(b,tier===0?p:null)
      yield {name,tier,kind:'via',geometry:b.output(),terrace:fn===bar}
    }
  }
  yield {name:'Via San Raffaele · rizzata',kind:'pavement',tier:-1,geometry:p.output()}
}
