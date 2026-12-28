// Geometry-only regression. No production bake, atlas writes or network.
import assert from 'node:assert/strict'
import * as T from 'three'
import {Stone,INCLINED_STONE} from '../../../web/europe/milan/stone.js'
import {apseCrest} from '../../../web/europe/milan/apse.js'
import {jambFigures} from '../../../web/europe/milan/apseFigures.js'
import {figures} from '../../../web/europe/milan/apseJambs.js'
import {apsePlinth} from '../../../web/europe/milan/apsePlinth.js'

const lens=new T.MeshBasicMaterial({side:T.DoubleSide})
function depth(geometry){
  const mesh=new T.Mesh(geometry,lens)
  const ray=new T.Raycaster(new T.Vector3(0,0,3),new T.Vector3(0,0,-1))
  return (x,y)=>{
    ray.ray.origin.set(x,y,3)
    const first=ray.intersectObject(mesh,false)[0]
    return first?.point.z
  }
}
function checkCrest(side,level){
  const b=new Stone(level,new Map())
  apseCrest(b,30.51,(side===1?13.65:13.68)+2.144,side)
  const [panel]=b.patterns.values()
  assert.equal(panel.matrices.length,10)
  const sample=depth(panel.geometry)
  const open=[[0,2.8],[0,2.612],[.098,2.513],[0,2.414],[-.098,2.513],
    [.21,2.385],[-.21,2.385],[.25,2.025],[-.25,2.025]]
  for(const p of [[0,1.881],...level?open:[]])assert.equal(sample(...p),undefined,'Blocked opening '+p)
  for(const p of [[0,2.505],[.38,2.12],[-.718,1.13]])assert.ok(sample(...p)>0,'Missing tracery '+p)
  return level?panel.matrices.length*open.length:0
}
function checkWall(side,level){
  const b=new Stone(level)
  apsePlinth(b,side,13.28)
  const sample=depth(b.geometry())
  const [pitch,offset]=[[.793,-.21828],[.803015,-.013125],[.796901,-.13381]][side]
  for(let i=-8;i<=8;i++){
    const x=pitch*i+offset
    const key=sample(x,4.29),recess=sample(x,4.08)
    assert.ok(key>recess+.042,'Flat arch '+[level,side,i,key,recess])
    if(i<8)assert.ok(sample(x+pitch*.5,3.807)>.4,'Missing pendent '+[level,side,i])
  }
}
function checkJamb(side,level){
  const b=new Stone(level)
  jambFigures(b,side)
  const {position:p,milanUv:u}=b.geometry().attributes
  for(let i=0;i<p.count;i++){
    if(u.getZ(i)>=30)assert.equal(u.getZ(i),INCLINED_STONE+side/2)
  }
  for(const [tier,row] of figures.entries())for(let i=0;i<2;i++){
    // Check that every measured head has its own projected surface
    // in front of its reveal, even after decimation.
    const head=row[side+i].find(([key])=>key==='head')[3]
    const a=head[0][0],d=head.at(-1)[0]
    let raised=0
    for(let j=0;j<p.count;j++){
      if(u.getZ(j)!==INCLINED_STONE+side/2)continue
      const v=(1-u.getY(j))*2048
      if(v>a&&v<d+1&&p.getZ(j)>-.038&&p.getX(j)*(2*i-1)>4.31)raised++
    }
    assert.ok(raised>0,'Unmodelled head '+[level,side,i,tier])
  }
}
for(const level of [0,1,2]){
  let openings=0
  for(const side of [0,1,2]){
    openings+=checkCrest(side,level)
    checkWall(side,level)
    if(side!==1)checkJamb(side,level)
  }
  console.log({level,openings,figures:12,arches:51,pendents:48})
}
