import ashlar from './ashlar.webp'
import lowerCourses from './aisles/lower-wall.webp'
import bay35 from './bay35.webp'
import albero from './albero.webp'
import bono from './bono.webp'
import bonoRelief from './bono/reliefs.webp'
import wings from './wings.webp'
import wingGlass from './wingGlass.webp'
import bonoGlass from './bono/glass.webp'
import candles from './candles.webp'
import grate from './floor-grille.webp'
import shaft from './shaft.webp'
import capitals from './capitals.webp'
import porch from './porch.webp'
import glassWest from './glassWest.webp'
import {westScatter} from './west-high.js'
import choir from './choir.webp'
import reliquary from './reliquary.webp'
import stall from './stall.webp'
import cloth from './cloth.webp'
import mensa from './mensa.webp'
import * as T from 'three'
import stone from './candoglia.webp'
import floor from './intarsia.webp'
import runner from './carpet.webp'
import stemmi from './stemmi.webp'
import web from './volta.webp'
import tarchetta from './tarchetta.webp'
import niches from './niches.webp'
import bottola from './ambulatory/bottola.webp'
import acanthus from './ambulatory/acanthus.webp'
import canopies from './ambulatory/canopies.webp'
import choirFigures from './ambulatory/choirFigures.webp'
import retroStone from './retrocoro/marbles.webp'
import jambLight from './ambulatory/jambLight.webp'
import carlo from './ambulatory/carlo.webp'
import archinto from './nord/archinto.webp'
import dialStone from './meridian/dialStone.webp'
import rosario from './ambulatory/rosario.webp'
import apseTablets from './ambulatory/apseTablets.webp'
import pontiffs from './ambulatory/pontiffs.webp'
import vestry from './ambulatory/vestry.webp'
import northAshlar from './ambulatory/northAshlar.webp'
import southAshlar from './ambulatory/southAshlar.webp'
import pierAshlar from './ambulatory/pierAshlar.webp'
import {bartOil} from './bart/index.js'
import wallArt from './ambulatory/details.webp'
import lightV20 from './ambulatory/backlight.webp'
import apocalypse from '../milan/apse-apocalypse.webp'
import testament from './ambulatory/testament/panels.webp'
import testamentRose from './ambulatory/testament/rose.webp'
import testamentGenesis from './ambulatory/testament/genesis.webp'
import gospel from './ambulatory/gospel/panels.webp'
import gospelMinistry from './ambulatory/gospel/ministry.webp'
import gospelRose from './ambulatory/gospel/rose.webp'
import vallardi from './organ/vallardi.webp'
import antoni from './organ/ambulatorio.webp'
import organVault from './organ/vault.webp'
import testamentStone from './ambulatory/testament/figures/reveal.webp'
import gospelStone from './ambulatory/gospel/figures/reveal.webp'
import dome from './sg8.webp'
import {aisleGlass,aisleOil} from './aisles/index.js'
import pair5 from './quad32.webp'
import pair6 from './quad3.webp'
import pair7 from './iw53.webp'
import pair9 from './iw54.webp'
import entry from './iw52.webp'
export async function materials(){
  const loader=new T.TextureLoader(),base={side:T.DoubleSide,vertexColors:true}
  const mats={
    fourthLight:new T.MeshBasicMaterial({...base,color:0xf3ecd9}),
    alloy:new T.MeshPhongMaterial({...base,shininess:38,specular:0xe4d5bf}),
    caseGlass:new T.MeshPhongMaterial({...base,shininess:47,specular:0xb4dfdb,transparent:true,opacity:.082,depthWrite:false}),
    iron:new T.MeshPhongMaterial({...base,shininess:28,specular:0x483934}),
    gold:new T.MeshPhongMaterial({...base,shininess:35,specular:0xb8894c}),
    oak:new T.MeshPhongMaterial({...base,shininess:35,specular:0x654532}),
    lit:new T.MeshBasicMaterial({...base,color:0xffefd8}),
    dusk:new T.MeshLambertMaterial({...base})
  }
  for(const [type,list] of Object.entries({
    rock:{stone,web,shaft,ashlar,northAshlar,southAshlar,pierAshlar},
    marble:{floor,runner,stemmi,archinto,dialStone,acanthus,bottola},
    oil:{antoni,organVault,vallardi,choirFigures,...aisleOil,...bartOil,bay35,wings,albero,bono,bonoRelief,candles,grate,capitals,porch,choir,mensa,cloth,stall,reliquary,pair5,pair6,pair7,pair9,entry,tarchetta,niches,vestry,pontiffs,wallArt,apseTablets,rosario,carlo,retroStone,jambLight,gospelStone,testamentStone,canopies},
    glass:{wingGlass,bonoGlass,glassWest,apocalypse,lightV20,testament,testamentRose,testamentGenesis,gospel,gospelMinistry,gospelRose,dome,...aisleGlass}
  })){
    await Promise.all(Object.entries(list).map(async([key,url])=>{
      const map=await loader.loadAsync(url)
      map.colorSpace=T.SRGBColorSpace
      if(type!=='oil'&&type!=='glass')map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=type==='marble'?12:6
      if(type==='glass'){
        mats[key]=new T.MeshBasicMaterial({...base,map})
        mats[key].color.setScalar(1.7)
      }else if(type==='oil'){
        mats[key]=new T.MeshLambertMaterial({...base,map,emissive:0x615549,emissiveMap:map})
      }else {
        mats[key]=new T.MeshPhongMaterial({...base,map,shininess:type==='marble'?55:8,
          specular:type==='marble'?0x72614d:0x39342f,bumpMap:map,bumpScale:type==='marble'?.007:.044})
      }
    }))
  }
  for(const m of [mats.northAshlar,mats.southAshlar,mats.pierAshlar])m.bumpScale=.007
  for(const key of ['retroStone','jambLight','gospelStone','testamentStone']){
    const map=mats[key].map
    mats[key]=new T.MeshPhongMaterial({...base,map,bumpMap:map,
      bumpScale:.0031,specular:0x463c34,shininess:17})
  }
  mats.antoni.emissive.set(0x8d867e)
  mats.organVault.emissive.set(0x807e7c)
  mats.ashlar.bumpScale=.018
  mats.lowerWall=mats.ashlar.clone()
  const local=await loader.loadAsync(lowerCourses)
  local.colorSpace=T.SRGBColorSpace
  local.anisotropy=6
  mats.lowerWall.lowerCourses=local
  mats.respond=mats.ashlar.clone()
  mats.candles=new T.MeshPhongMaterial({...base,map:mats.candles.map,shininess:52,specular:0xb3a999,bumpMap:mats.candles.map,bumpScale:.0014,emissive:0x655f56,emissiveMap:mats.candles.map})
  mats.baseCourse=new T.MeshPhongMaterial({...base,map:mats.stone.map,shininess:61,specular:0xb4ac9e,
    color:0xe1d8d2,bumpScale:.005,bumpMap:mats.stone.map})
  mats.westScatter=westScatter(mats.glassWest)
  return mats
}
