// Validate the physical second crest above the two southern flying
// buttresses without relying on a camera, exposure or texture.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import * as T from 'three'
import {elements} from '../../../web/europe/milan/church.js'

const a=Math.atan(.77033),sn=Math.sin(a),cs=Math.cos(a),joint=Math.tan(a/2)
const foot=3.71119,cap=7.05856
const pitch=((11.711-foot)/cs-.047*joint)/(21+.461*joint)
const radius=.461*pitch,centre=radius+.047,crown=2*radius+.148
function point(k,h){
  if(k===0)return [foot-h*joint,cap+h]
  const t=k*pitch
  return k<0?[foot+t-centre*joint,cap+h]:
    [foot+(t+centre*joint)*cs-h*sn,cap+(t+centre*joint)*sn+h*cs]
}
const material=new T.MeshBasicMaterial({side:T.DoubleSide})
const ray=new T.Raycaster()
function cast(mesh,x,y,d,length){
  ray.set(new T.Vector3(x,y,d),new T.Vector3(0,0,Math.sign(length)))
  ray.far=Math.abs(length)
  return ray.intersectObject(mesh,false).map(h=>h.point.z)
}
const measured={}
for(const level of [0,1,2]){
  const {templates}=elements(level)
  const banks=[['',7,5],[' 北坡',4,10],[' 北五内',1,0],[' 北5',1,2],[' 北6',1,2]]
  for(const [key,bays,crests] of banks){
    assert.equal(templates.get('下层飞扶壁 11.95'+key).matrices.length,bays)
    assert.equal(templates.get('下层飞扶壁花柱'+key)?.matrices.length??0,level?crests:0)
  }
  assert.equal(templates.get('北廊内拱花柱')?.matrices.length??0,level?8:0)
  assert.equal(templates.get('北廊内拱花柱 G54')?.matrices.length??0,level?2:0)
  const returns=[...templates.keys()].filter(s=>s.startsWith('下层飞扶壁外栏 '))
  assert.equal(returns.length,2)
  let triangles=0,open=0,heads=0
  for(const [bay,sign,x0] of [[2,-1,30.4],[3,1,40]]){
    const {geometry,matrices}=templates.get('下层飞扶壁外栏 '+bay)
    assert.equal(matrices.length,1)
    const target=new T.Vector3(x0+sign*.99,25.36,31.18)
    const end=new T.Vector3(0,0,sign*.99).applyMatrix4(matrices[0])
    assert(end.distanceTo(target)<.0001)
    const mesh=new T.Mesh(geometry,material)
    triangles+=geometry.index.count/3
    for(const attr of Object.values(geometry.attributes))assert(attr.array.every(Number.isFinite))
    assert(geometry.index.array.every(i=>i<geometry.attributes.position.count))
    if(!level)continue
    const rows=[]
    for(const z of [0,.99*sign]){
      const p=geometry.attributes.position
      const row=[]
      for(let i=-4;i<=21;i++){
        const [x,y]=point(i,crown)
        const shaft=cast(mesh,x,y+.447,z-.14,.28)
        assert(shaft.length>=2,'Missing stem '+[bay,z,i])
        const depth=(shaft[0]+shaft.at(-1))/2
        assert(Math.abs(depth-z)<.002)
        // Measure the actual terminal envelope. Both bulbous and planar
        // faces must meet the stem. The old cone is only the baseline.
        let hi=-Infinity,lo=Infinity
        for(let j=0;j<p.count;j++){
          if(Math.abs(p.getX(j)-x)>.125||Math.abs(p.getZ(j)-z)>.126)continue
          const v=p.getY(j)-y
          if(v<.555)continue
          hi=Math.max(hi,v)
          lo=Math.min(lo,v)
        }
        assert(hi>.752&&hi<.827&&lo>.556&&lo<.628,'Empty crest '+[bay,i,hi,lo])
        assert(cast(mesh,x,y+.668,z-.16,.32).length>0,'Hole at head '+[bay,z,i])
        row.push([x,y+(hi+lo)/2,depth])
        heads++
        if(i===21)continue
        const [u,v]=point(i+.5,centre)
        if(z){
          for(const [dx,dy] of [[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]]){
            const p=cast(mesh,u+dx*radius,v+dy*radius,-1.28,2.56)
            assert.equal(p.length,0,'Filled light '+[bay,i,dx,dy])
            open++
          }
          assert(cast(mesh,u,v+radius,z-.16,.32).length>0,'Missing rim '+[bay,i])
        }
      }
      rows.push(row)
    }
    const [x,y]=point(-4,centre)
    const tie=new T.Raycaster(new T.Vector3(x,y+.08,.495*sign),new T.Vector3(0,-1,0),0,.16)
    assert(tie.intersectObject(mesh,false).length>=2)
    for(const off of [-.49,0,.49])for(const y of [.815,1.815,2.567]){
      assert.equal(cast(mesh,2.64+off,y,-1.28,2.56).length,0,'Blocked gallery')
    }
    if(level===2)measured[bay===2?'E':'W']=rows
  }
  assert(triangles<[128,8100,118000][level])
  if(level)assert(heads===104&&open===250)
  console.log('L'+level,'two returns incl. four crests',triangles,'triangles,',heads,'heads,',open,'open samples')
}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(measured)+'\n')
