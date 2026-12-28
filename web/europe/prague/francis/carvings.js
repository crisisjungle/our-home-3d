import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import data from './figures.bin'
import {mix,TAU} from '../vitus/mesh.js'
import {shade,uv,xyz} from './frame.js'

function sculptures(group,m){
  const bytes=unzlibSync(data)
  const [nv,ni]=new Uint32Array(bytes.buffer,bytes.byteOffset,2)
  if(bytes.byteLength!==8+nv*10+ni*2||ni%3||nv>=65536)throw Error('Invalid Francis sculptures')
  const record=new Int16Array(bytes.buffer,bytes.byteOffset+8,nv*5)
  const indices=new Uint16Array(bytes.buffer,bytes.byteOffset+8+nv*10,ni)
  const points=new Float32Array(nv*3),coords=new Float32Array(nv*2),colors=new Float32Array(nv*3)
  for(let i=0;i<nv;i++){
    const j=i*3,k=i*5
    points[j]=196.5+record[k]*.001
    points[j+1]=20+record[k+1]*.001
    points[j+2]=21.425+record[k+2]*.001
    coords[i*2]=record[k+3]/30000
    coords[i*2+1]=1-record[k+4]/30000
    const angel=points[j+1]>26.
    colors[j]=angel?1.051:1.124
    colors[j+2]=angel?.417:(points[j+1]>15?.926:.365)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(points,3))
  g.setAttribute('uv',new T.BufferAttribute(coords,2))
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,m)
  mesh.name='František · pět nik, pět andělů, svatováclavský sloup'
  group.add(mesh)
}

function pedestal(b,x,d,row,map,light,angle=0){
  for(let j=0;j<4;j++){
    const a=angle+TAU*j/4,c=Math.cos(a),k=Math.sin(a)
    b.grid('details',2,row.length-1,(s,t,i,l)=>{
      const [h,r]=row[l],q=r*(s*2-1)
      return xyz(x+q*c+r*k,h,d+r*c-q*k)
    },(s,t)=>uv(map,s,1.-t),shade(j?.837:.962,0,light))
  }
}
function crowning(b){
  const rows=[
    [-10.917,-4.923,27.756,.466],[-7.273,-1.43,27.766,.506],
    [.292,-1.539,28.142,.591],[7.763,-1.513,27.749,.514],[11.241,-4.871,27.742,.459],
  ]
  for(const [x,d,h,r] of rows){
    const bottom=Math.abs(x)<1?26.966:Math.abs(x)>10?26.277:26.84
    pedestal(b,x,d,[[bottom,r],[h-.306,r],[h-.249,r*1.08],[h-.204,r*1.08],
      [h-.151,r*.869],[h-.115,r*.869],[h-.056,r*.776],[h+.012,r*.776],[h+.012,0]],
      'angelBase',.399)
  }
}

function column(b){
  // Svatováclavský sloup. The floral shaft and winged acanthus
  // capital are measured against the adjacent blind window in F95.
  const u=10.174,d=-2.333
  const at=(a,h,r)=>xyz(u+r*Math.sin(a),h,d+r*Math.cos(a))
  const turn=.731
  pedestal(b,u,d,[[7.164,.42],[7.592,.42],[7.627,.384],[7.683,.384],[7.723,.32],
    [8.667,.32],[8.724,.357],[8.779,.357],[8.817,.418],[8.867,.446],
    [8.915,.492],[8.963,.492],[8.987,.458],[8.987,0]],'socle',.384,turn)
  const row=[[8.971,.314],[9.053,.303],[9.077,.263],[9.136,.246],[9.163,.199],
    [9.202,.184],[10.844,.174],[12.311,.162],[12.539,.156],[12.567,.181],
    [12.624,.181],[12.638,.153]]
  b.grid('details',32,row.length-1,(s,t,i,j)=>at(s*TAU+turn,...row[j]),
    (s,t,p)=>uv('shaft',Math.abs((s*4.0+.5)%2.-1.),(12.648-p[1])/3.69),shade(.881,0,.401))
  // Winding stems catch a fine highlight above the original carving.
  for(const offset of [0,Math.PI]){
    const stem=Array.from({length:125},(_,i)=>{
      const t=i/124
      return at(offset+turn+TAU*3.28*t,9.15+3.369*t,.191-.024*t)
    })
    b.rail('sandstone',stem,.014,5,.551)
  }
  const cap=[[12.611,.177],[12.668,.215],[12.761,.239],[12.914,.297],[13.052,.311],
    [13.127,.354],[13.172,.329],[13.192,.241]]
  b.grid('details',40,cap.length-1,(s,t,i,j)=>at(s*TAU,cap[j][0],cap[j][1]+.024*Math.sin(8*s*TAU)),
    (s,t)=>uv('foliage',Math.abs((s*8)%2-1),1.-t),shade(.907,0,.39))
  for(let k=0;k<8;k++){
    const a=TAU*k/8
    const arc=Array.from({length:18},(_,i)=>{
      const t=i/17,r=.104-.081*t
      return at(a,13.056+r*Math.sin(TAU*t),.322+r*Math.cos(TAU*t))
    })
    b.rail('sandstone',arc,.0175,5,.626)
  }
  pedestal(b,u,d,[[13.156,.297],[13.203,.335],[13.242,.365],[13.273,.365],
    [13.289,.289],[13.35,.245],[13.35,0]],'socle',.351,turn)
  b.line('iron',at(turn+.172,13.399,.238),at(turn-.118,14.847,.226),.014,7,.88)
  b.line('gold',at(turn-.118,14.847,.226),at(turn-.116,14.953,.225),.022,8,1.1)
}

export function carvings(group,materials,b){
  sculptures(group,materials.figures)
  crowning(b)
  column(b)
  b.line('gold',xyz(6.609,18.004,-1.052),xyz(6.647,18.284,-1.094),.019,6,1.19)
}
