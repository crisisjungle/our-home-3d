import {northLampPosts} from './north-posts.js'
import {street} from './via.js'
import {churchCover} from './raffaele-roof.js'
import {sanctuary} from './sanctuary.js'
import {shutter} from './portals.js'
import {raffaele,churchFrame} from './raffaele.js'
import {Batch} from './stone.js'
import {fabric} from './volumes.js'
import {portico,triumph} from './arcades.js'
import {gallery,scala} from './gallery.js'
import {arengario,palace,gottardo} from './palace.js'
import {carminati,archbishop,fabbrica,rinascente,corso} from './perimeter.js'

const sections=[
  ['Piazza del Duomo · lampioni nord',[],northLampPosts],
  ['Portici settentrionali · ovest',['frontW'],(b,g)=>portico(b,'west',g)],
  ['Portici settentrionali · est',['frontE'],(b,g)=>portico(b,'east',g)],
  ['Portici meridionali',['frontS'],(b,g)=>portico(b,'south',g)],
  ['Arco di Piazza del Duomo',['loggia','arch'],(b,g)=>{
    portico(b,'linkL',g)
    portico(b,'linkR',g)
    triumph(b,g)
  }],
  ['Piazza della Scala · ingresso',[],scala],
  ['Galleria Vittorio Emanuele II · Ottagono',[],gallery],
  ['Arengario · Museo del Novecento',[],arengario],
  ['Palazzo Reale',['palace'],palace],
  ['San Gottardo in Corte',['chapel'],gottardo],
  ['Palazzo Carminati · Via Torino',['carminati','orefici'],carminati],
  ['Palazzo della Veneranda Fabbrica',['fabbrica'],fabbrica],
  ['Palazzo Arcivescovile',['arcivescovado'],archbishop],
  ['San Raffaele',[],raffaele],
  ['La Rinascente',['rinascente'],rinascente],
  ['Piazza del Duomo 31',['corso'],corso],
  ['Cortili occidentali',['backW']],
  ['Cortili centrali',['backC','backN']],
  ['Cortili orientali',['backE']],
  ['Palazzo dei Portici Meridionali',['backS']],
  ['Cortile di Palazzo Reale',['court','novecento']],
  ['Grande Museo del Duomo',['museum']]
]

export function* build(){
  const ground=new Batch()
  for(const [name,keys,build] of sections){
    for(const detail of build?[false,true]:[false]){
      const wall=new Batch(detail),glass=new Batch(detail)
      if(keys.length)fabric(wall,keys)
      build?.(wall,detail?null:ground,glass)
      const tier=build?+detail:-1
      yield {name,tier,kind:build===raffaele?'carving':'wall',geometry:wall.output()}
      if(glass.faces.length)yield {name,tier,kind:'glass',geometry:glass.output()}
    }
  }
  yield* street(ground)
  const roof=new Batch()
  churchCover(roof)
  yield {name:'San Raffaele · tetto',tier:-1,kind:'wall',geometry:roof.output()}
  for(const sign of [-1,1]){
    const leaf=new Batch(true),hinge=shutter(churchFrame(leaf),sign)
    const geometry=leaf.output().translate(...hinge.map(v=>-v))
    yield {name:'San Raffaele · portone',tier:-1,kind:'carving',geometry,sign,hinge}
  }
  const inside=new Batch(true)
  sanctuary(inside)
  yield {name:'San Raffaele · interno',tier:-1,kind:'hall',geometry:inside.output()}
  yield {name:'Piazzetta Reale · Portici · Ottagono',tier:-1,kind:'floor',geometry:ground.output()}
}
