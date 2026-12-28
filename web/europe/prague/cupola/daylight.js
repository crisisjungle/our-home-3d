import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {fingerprint} from '../../milan/fingerprint.js'
import baked from './sky.bin'

import side from './precinct.bin'
export function precinctShade(parts){
  return visibility(parts,{features:[['0']]},side,'palace')
}

import sculpt from './column.bin'
export function columnShade(parts){
  return visibility(parts,{features:[['0']]},sculpt,true)
}
export function interiorShade(parts,header){
  return visibility(parts,header,baked,false)
}
function visibility(parts,header,bytesIn,column){
  const raw=unzlibSync(bytesIn)
  const bytes=new DataView(raw.buffer,raw.byteOffset,4).getUint32(0,true)
  const {meta,n}=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+bytes)))
  const v=raw.subarray(4+bytes)
  if(n!==v.length)throw Error('Bad sky data at St Nicholas')
  const missing=[]
  let applied=0
  for(const {g,id,key} of parts){
    if(!g.attributes.color)continue
    const h=meta[header.features[id][0]+'/'+key]
    if(!h||fingerprint(g)!==h[0]||h[2]!==g.attributes.position.count){
      missing.push(header.features[id][0]+'/'+key)
      continue
    }
    const colours=g.attributes.color.array
    // The stone folds are fully modelled. The photographic materials
    // already contain recess shadows and need a smaller correction.
    const palace=column==='palace'
    const scale=palace?{stone:.693,photo:.474,survey:.364,wing:.364,sett:.628}[key]:column?(key==='gilt'?.293:key==='photo'?.752:.826):{stone:.883,photo:.531,copper:.668,cut:.207,gold:.274}[key]??.44
    if(!Number.isFinite(scale))throw Error('Unknown sky weight '+key)
    for(let i=0;i<h[2];i++){
      const a=v[h[1]+i]/255
      const r=palace?1.051-scale*(1-Math.pow(a,.959)):column?.247+(1.234-scale*(1-Math.pow(a,.739)))*.867:1-scale*(1-Math.pow(a,.829))
      colours[3*i]*=r;colours[3*i+1]*=r;colours[3*i+2]*=r
    }
    applied+=h[2]
  }
  return {applied,missing}
}
