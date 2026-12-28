// Called with the real instanced meshes by ../check.mjs. Distances
// are in the local frame of the church, where the floor is at zero.
import assert from 'node:assert/strict'
import {Raycaster} from 'three'
import slab from '../../../../web/europe/milan/ridge-tiles.json' with {type:'json'}
import cards from '../../../../web/europe/milan/finials.json' with {type:'json'}
import {FINIAL} from '../../../../web/europe/milan/stone.js'
import {paths} from '../../../../web/europe/people/routes.js'
import {resting} from '../../../../web/europe/people/rest.js'
import {stoneSlope} from '../../../../web/europe/milan/nave-frame.js'

function checkLayout(){
  const rects=[]
  function register(key,[x,y,w,h],margin=9){
    const l=x-margin,b=y-margin,r=x+w+margin,t=y+h+margin
    assert.ok(l>=0&&r<=2048&&b>=0&&t<=4096&&w>0&&h>0,key)
    for(const [name,a,c,d,e] of rects){
      assert.ok(l>=d||r<=a||t<=c||b>=e,key+' overlaps '+name)
    }
    rects.push([key,l,b,r,t])
  }
  register('weather',[0,0,704,880],0)
  // Orthophotos and three bands in passage-stones.py, top to bottom.
  for(const [j,box] of [[9,3265,1134,822],[1161,3265,878,822],
    [9,3081,1262,166],[1289,3081,494,166],[1801,3081,238,166]].entries()){
    register('arch '+j,box)
  }
  assert.equal(Object.keys(slab.tags).length,82)
  for(const [key,rect] of Object.entries(slab.tags))register(key,rect)
  const copies=slab.passage
  assert.equal(copies.length,5)
  for(const [x,y,w,h,a,b,u,v] of copies){
    assert(x>=0&&x+w<=704&&y>=1168&&y+h<=2048)
    const dest=[a+9,3072-b-v+9,u-18,v-18]
    assert(Object.values(slab.tags).some(tag=>tag.every((t,i)=>t===dest[i])))
  }
  assert.equal(Object.keys(cards).length,22)
  for(const [key,{rect,shape}] of Object.entries(cards)){
    register(key,rect)
    if(!/^(plume|cone)/.test(key))continue
    assert(shape.length>=60)
    for(const [j,[row,l,r,...height]] of shape.entries()){
      assert(row>=0&&row<rect[3]&&l>=0&&l<r&&r<rect[2])
      if(j)assert(row>shape[j-1][0])
      assert.equal(height.length,17)
      assert(height[0]===0&&height[16]===0&&height.every(t=>t>=0&&t<=255))
    }
  }
}
checkLayout()

const sites=[{id:'milan',x:331,y:5.61,z:320}]
const {x:cx,z:cz,y:floor}=sites[0]
const guests=resting(sites).filter(r=>r.district==='northCove'||r.district==='naveRidge')
const {line,width,count}=paths(sites).find(l=>l.district==='naveRidge')
assert.equal(count,9)
assert.equal(guests.filter(p=>p.district==='northCove').length,3)
assert.equal(guests.filter(p=>p.district==='naveRidge').length,16)
assert.deepEqual(guests.filter(p=>p.sceneDate).map(p=>p.sceneDate),['DC196'])

export function summitCheck(level,templates,meshes){
  if(!level)return
  // All three profiles have a separate set of UVs. The last post in
  // each bay repeats the first profile. The openings have no end post.
  for(const [key,label] of [['plume','石花'],['cone','松果']]){
    for(let j=0;j<3;j++){
      const {matrices,geometry}=templates.get('中殿'+label+' '+j)
      assert.equal(matrices.length,key==='cone'&&j===0?48:32)
      const {rect:[x,y,w,h]}=cards[key+j]
      const uv=geometry.attributes.milanUv
      let visible=0
      for(let i=0;i<uv.count;i++)if(uv.getZ(i)===FINIAL){
        const u=uv.getX(i)*2048,v=uv.getY(i)*4096
        assert(u>=x&&u<x+w&&v>=y&&v<y+h)
        visible++
      }
      assert(visible>400)
    }
  }

  const bounds=meshes.map(m=>[m,m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)])
    .filter(([,b])=>b.max.x>=3&&b.min.x<=42&&b.max.y>30&&b.min.y<=49&&b.min.z<=10&&b.max.z>=-21)
  const cast=new Raycaster()
  cast.ray.direction.set(0,-1,0)
  const bad=[]
  function contact(x,z,y,span,who){
    const h=y-floor-1
    const near=bounds.filter(([,b])=>b.min.x<=x&&x<=b.max.x&&b.min.z<=z&&z<=b.max.z&&b.max.y>=h-.057&&b.min.y<=h+span)
    cast.ray.origin.set(x,h+span,z)
    cast.far=span+.053
    const hit=cast.intersectObjects(near.map(([mesh])=>mesh),false)[0]
    if(!hit||Math.abs(h-hit.point.y)>.015)
      bad.push([who,x,z,h,hit?.point.y,hit?.object.name])
  }
  for(const {x,z,floorY,kind,roofSlope,district} of guests){
    if(district==='naveRidge')assert(Math.abs(stoneSlope(z-cz)-roofSlope)<1e-6)
    contact(x-cx,z-cz,floorY,1.67,kind)
  }
  for(let i=0;i<96;i++)for(const side of [-width,width]){
    const {x,z}=line.sample(i*line.total/96,side)
    assert(Math.abs(line.slopeAt(z)-stoneSlope(z-cz))<1e-6)
    contact(x-cx,z-cz,line.roofAt(z),1.79,'walk')
  }
  assert(!bad.length,'Unsupported or obstructed visitors '+JSON.stringify(bad.slice(0,6)))
  console.log('Upper roof LOD',level,'104 stone crops, 208 finials, 19 visitors and 192 route samples')
}
