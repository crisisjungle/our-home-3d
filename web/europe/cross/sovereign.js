import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {workshop,line} from '../inside/stone.js'
import bundle from './figures.bin'

export function bronzes(group,near,materials){
  const raw=unzlibSync(bundle)
  const [count,triangles]=new Uint32Array(raw.buffer,raw.byteOffset,2)
  const positions=new Int16Array(raw.buffer,raw.byteOffset+8,count*3)
  const uv=new Uint16Array(raw.buffer,raw.byteOffset+8+count*6,count*2)
  const indices=new Uint16Array(raw.buffer,raw.byteOffset+8+count*10,triangles*3)
  const gain=raw.subarray(8+count*10+triangles*6)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(Float32Array.from(positions,x=>x/3000),3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  const color=new Float32Array(count*3)
  for(let i=0;i<count;i++)color.fill(gain[i]/160,i*3,i*3+3)
  g.setAttribute('color',new T.BufferAttribute(color,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,materials.figures)
  mesh.name='Karel IV. · čtyři fakulty a čtyři osobnosti'
  group.add(mesh)

  const k=workshop(materials,'Karel IV. · listina a koruna')
  const highlight=0x88a697,metal=0x516960,dark=0x2c4240
  const rib=(path,r,c=metal,n=7)=>k.rib('plain',path,r,c,n)
  // Crown hoop, eight fleurons and the bowed arch over the cap.
  // The tilted cross terminates at 9.48 m above the paving.
  const head=(a,y,r)=>[-.067+.164*r*Math.cos(a),y-.023*r*Math.sin(a),.335+.204*r*Math.sin(a)]
  for(const y of [9.075,9.148]){
    rib(line(32,t=>head(t*2*Math.PI,y,1)),.011,metal)
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    const h=i%2?.067:.126
    rib([head(a,9.137,1),head(a,9.174,1.037),head(a,9.151+h*.72,1.151),head(a,9.161+h,1.21)],
      [.024,.017,.024,.002],metal)
    for(const sign of [-1,1]){
      rib([head(a,9.142,.99),head(a+.142*sign,9.19,1.08),
        head(a+.181*sign,9.155+h*.531,1.12),head(a+.128*sign,9.16+h*.567,1.136)],
      [.008,.012,.016,.006],dark)
    }
    for(let j=0;j<3;j++){
      const q=head(a+j*Math.PI/12,9.111,1.055)
      rib([[q[0],q[1]-.014,q[2]],q,[q[0],q[1]+.014,q[2]]],[.002,.014,.002],highlight)
    }
  }
  rib(line(20,t=>{
    const a=2.764*t+.177
    return [-.068-.046*Math.sin(a),9.165+.229*Math.sin(a)-.041*Math.cos(a),.345+.201*Math.cos(a)]
  }),.022,metal)
  rib([[-.114,9.372,.367],[-.114,9.412,.367],[-.114,9.472,.367],[-.114,9.48,.367]],[.021,.017,.012,.001],metal)
  rib([[-.151,9.44,.367],[-.078,9.44,.367]],.01,dark)
  // The gloved fingertips curl over the top edge of the charter.
  for(let i=0;i<4;i++){
    const x=-.87+i*.03,y=7.348-i*.009
    rib([[x+.03,y+.077,.701],[x,y+.064,.778],[x-.016,y+.036,.817],[x-.013,y+.024,.817]],
      [.023,.022,.017,.013],i===0?highlight:metal)
  }
  // Sealed foundation charter. The narrow rim has a return, so the
  // scroll is visible edge-on at both of the flanking viewpoints.
  rib([[-1.121,7.369,.764],[-.975,7.344,.768],[-.814,7.298,.768],[-.705,7.274,.764]],
      [.038,.044,.047,.043],metal,12)
  rib([[-1.116,7.391,.774],[-1.013,7.374,.788],[-.922,7.356,.786],[-.814,7.324,.794],[-.72,7.301,.773]],.009,highlight)
  rib([[-.922,7.384,.775],[-.925,7.295,.801],[-.929,7.274,.816]],.007,highlight)
  for(const sign of [-1,1]){
    rib([[-.913,7.273,.81],[-.922+sign*.016,7.196,.799],[-.936+sign*.019,7.144,.799]],[.009,.007,.01],metal)
  }
  rib([[-.915,7.264,.775],[-.915,7.264,.809]],[.064,.067],metal,20)
  // Sword hilt and quillons below the king's resting left hand.
  rib([[.364,8.006,.365],[.365,7.958,.368],[.374,7.716,.354],[.392,7.531,.31],[.445,7.233,.184]],
    [.015,.029,.02,.032,.023],dark,9)
  rib([[.253,7.578,.361],[.379,7.574,.355],[.494,7.556,.341]],[.014,.021,.014],metal)
  for(const y of [7.683,7.912,7.941]){
    k.lathe('plain',.368,.361,[[y,.024],[y+.012,.028],[y+.021,.023]],8,highlight)
  }
  k.finish(near)
}
