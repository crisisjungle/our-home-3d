// At a T junction, keep the measured tread continuous and cover it only
// once. Coplanar triangles with different aggregate colours flicker on foot.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {buildSync}=require('esbuild')
const walks=require('../web/iceland/walks.json')
const bundle=buildSync({
  stdin:{contents:`
    export {createGround} from './ground.js'
    export {roads} from './settlement.js'
    export {footing} from './footing.js'
    export {batch} from '../outside-art.js'
    export {Scene,Mesh} from 'three'
  `,resolveDir:resolve(__dirname,'../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,roads,footing,batch,Scene,Mesh}=mod.exports
const ground=createGround(),b=batch(),scene=new Scene()
roads(b,ground,{drive(){}})
const mesh=new Mesh(b.geometry())
mesh.name='54 号公路 · 步桥与山脚农庄'
scene.add(mesh)
const paths=footing(ground,scene)
const {attributes:{position:p,pattern:s},index:{array:idx}}=mesh.geometry
// Roads only, without the actual bridge, so both gaps and overlaps on
// the north lip can be detected. Sample either side of the joint every
// centimetre between the two kerbs, in the bridge's coordinate frame.
const [[se,sn],[ne,nn]]=walks.bridge
const span=Math.hypot(ne-se,nn-sn),alongE=(ne-se)/span,alongN=(nn-sn)/span
for(let i=-156;i<=156;i++){
  const at=d=>paths.sample(ne+.01*i*alongN+d*alongE,nn-.01*i*alongE+d*alongN)
  const approach=at(.002),deck=at(-.002)
  assert.equal(approach.kind,'path','Hole at the northern abutment '+i)
  assert(Math.abs(approach.h-walks.bridgeSection.deck)<.00026,'Step at bridge '+i)
  assert.notEqual(deck.kind,'path','Road projects onto the bridge '+i)
}
const joins=[[1281230520,473963275,-1],[1281230520,585323709,0],
  [473963275,518422992,0],[473963275,518422992,-1],[473963275,585323711,0]]
let crossed=0,covered=0
for(const [main,spur,end] of joins){
  const line=walks.splices[main][3],arm=walks.splices[spur][3]
  const [e,n]=arm.at(end)
  const i=line.findIndex(([x,z])=>x===e&&z===n)
  assert(i>0&&i<line.length-1,'Missing junction at '+[e,n])
  // A 4 cm grid, offset from the surveyed axes to avoid sampling vertices.
  const N=241,d=.04,E=e-4.8+.0131,Z=n-4.8+.0273
  const mask=new Uint8Array(N*N)
  for(let k=0;k<idx.length;k+=3){
    const a=idx[k],b=idx[k+1],c=idx[k+2]
    if(s.getZ(a)<=1||s.getZ(a)>=1.11)continue
    const x=-p.getX(a),z=p.getZ(a)
    const u=-p.getX(b),v=p.getZ(b),w=-p.getX(c),q=p.getZ(c)
    const left=Math.max(0,Math.ceil((Math.min(x,u,w)-E)/d))
    const right=Math.min(N-1,Math.floor((Math.max(x,u,w)-E)/d))
    const bottom=Math.max(0,Math.ceil((Math.min(z,v,q)-Z)/d))
    const top=Math.min(N-1,Math.floor((Math.max(z,v,q)-Z)/d))
    if(right<left||top<bottom)continue
    const det=(u-x)*(q-z)-(v-z)*(w-x)
    assert(Math.abs(det)>1e-12,'Degenerate tread near '+[x,z])
    for(let j=bottom;j<=top;j++)for(let h=left;h<=right;h++){
      const dx=E+h*d-x,dz=Z+j*d-z
      const r=(dx*(q-z)-dz*(w-x))/det,t=(dz*(u-x)-dx*(v-z))/det
      if(r<=0||t<=0||r+t>=1)continue
      if(mask[h+j*N])assert.fail('Overlapping tread at '+[x+dx,z+dz])
      mask[h+j*N]=1
      covered++
    }
  }
  // Use the in-game walker in each direction, including just off-centre.
  // Cover the complete mouth of the widest arm and the first panels beyond.
  for(const [x,z] of [line[i-1],line[i+1],arm.at(end?-2:1)])for(const shift of [-.38,0,.38]){
    const length=Math.hypot(x-e,z-n),u=(x-e)/length,v=(z-n)/length
    let prev=paths.sample(e,n)
    for(let j=1;j<=100;j++){
      const run=Math.min(j,100-j)*.08,offset=shift*Math.min(run,.5)*2
      const a=e+u*run-v*offset,b=n+v*run+u*offset
      const hit=paths.walk(a,b,prev,a-prev.e,b-prev.n)
      assert.equal(hit?.kind,'path','Interrupted tread at '+[a,b])
      assert(Math.abs(hit.h-hit.bed-.042)<.001,'Tread height at '+[a,b])
      prev=hit
      crossed++
    }
  }
}
console.log(`PASS  ${joins.length} north-bank junctions · ${covered} single-surface samples · ${crossed} steps`)
