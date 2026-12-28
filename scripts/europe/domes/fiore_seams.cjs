// Rebuild the small, missing pieces of bay II from the local licensed
// reference. dwebp/cwebp only. The full camera image is never a material.
// Run with --write to update fiore/seams.webp, or --check to verify.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {camera:c,size:[width,height]}=require('./intarsia.json').find(r=>r.key==='c0_2')
const root=path.resolve(__dirname,'../../../web/europe')
const target=path.join(root,'domes/fiore/seams.webp')
const file=path.join(root,'photographs/fiore/c0_2.webp')
const run=(bin,args,input)=>execFileSync(bin,args,{input,maxBuffer:8*1024*1024})
const pixels=run('dwebp',[file,'-quiet','-ppm','-o','-'])
const header=(w,h)=>Buffer.from('P6\n'+w+' '+h+'\n255\n')
assert.deepEqual(pixels.subarray(0,header(width,height).length),header(width,height))
const data=pixels.subarray(header(width,height).length)
const clamp=x=>Math.max(0,Math.min(1,x))
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2]
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
const unit=p=>p.map(x=>x/Math.hypot(...p))
const f=height/(2*Math.tan(c[6]*Math.PI/360))
const front=unit(c.slice(3,6).map((x,i)=>x-c[i]))
const right=unit(cross(front,c.slice(8))),down=cross(front,right)
function project(x,z){
  const p=[31.599+x-c[0],-c[1],z-c[2]]
  const k=f/dot(p,front)
  return [width/2+k*dot(p,right),height/2+k*dot(p,down)]
}
function inside([u,v]){
  return u>=1&&u<=width-1&&v>=1&&v<=height-1
}
function sample([u,v],out,k){
  assert(inside([u,v]),'Out of frame '+u+','+v)
  u-=.5;v-=.5
  const i=Math.floor(u),j=Math.floor(v),x=u-i,y=v-j
  const a=(i+width*j)*3,b=a+width*3
  for(let ch=0;ch<3;ch++){
    const c=a+ch,d=b+ch
    out[k+ch]=Math.round((1-y)*(data[c]*(1-x)+data[c+3]*x)+y*(data[d]*(1-x)+data[d+3]*x))
  }
}

// The registration includes the full transverse seam. The black lines
// actually break on the longer sides. Do not paint a solid frame on top.
const W=1024,H=640,out=Buffer.alloc(W*H*3)
function tile(u,v,w,h,fn){
  for(let y=-8;y<h+8;y++)for(let x=-8;x<w+8;x++){
    const p=fn(clamp((x+.5)/w),clamp((y+.5)/h),x>=0&&y>=0&&x<w&&y<h)
    sample(p,out,3*(u+x+W*(v+y)))
  }
}
tile(8,8,1008,208,(s,t)=>{
  const x=2.064+s*4.28,z=10.52+t*.924
  const uv=project(x,z)
  return inside(uv)?uv:project(x-2.108,z-.038)
})
let measured=0,turned=0,reused=0
tile(8,232,632,272,(s,t,count)=>{
  // Measured centre of the 1.05 m frame, and both adjoining red bars.
  const x=2.08+3.106*s,z=11.444+1.294*t
  const v=Math.min(z,2*12.097-z)
  const du=Math.abs(x-3.6311),dv=Math.abs(z-12.096)
  const core=Math.max(du,dv)<.246&&du+dv<.348
  let a=x,h=v
  if(core&&inside(project(x,z)))h=z
  // Keep each reversal within the seam of its stone. The left edge of
  // the oblique picture passes across the first red bar. Its partner
  // across the octagon is visible further down, at a 24 mm offset.
  if(x<2.712&&v>11.49){
    a=7.248-x
    h=v+.024
  }
  // The centre section of each bar is hidden. Read the last available
  // transverse section, retaining the observed width of the porphyry.
  const limit=Math.min(11.699+(5.186-a)*.423,11.977+(a-2.712)*.79)
  if(count){
    if(h>limit)reused++
    else if(x===a&&z===h)measured++
    else turned++
  }
  return project(a,Math.min(h,limit))
})
// Only the south-east spandrel retains the small lettered stone. The
// skewed limit is the RIGHT edge of the camera, not another mirror axis.
// Unreachable texels past that limit carry the edge colour for filtering.
tile(656,232,360,400,(s,t)=>{
  const z=3.16+5.22*t
  return project(Math.min(3.58+4*s,8.24-.17*z),z)
})
// Paired luminous panes in the north door of the west return. Perspective
// corners are visible but the occupants obscure both the sill and jambs.
for(const [i,pts] of [
  [0,[[6,31],[19.1,33],[22,62.5],[11.5,62]]],
  [1,[[27.7,33.6],[38.6,34],[41.7,63.2],[31.7,63.4]]]
])tile(8+64*i,520,48,96,(s,t)=>[0,1].map(ch=>(1-t)*(pts[0][ch]*(1-s)+pts[1][ch]*s)
                                      +t*(pts[3][ch]*(1-s)+pts[2][ch]*s)))

// Additional marks in the lower part of the plate, independent of the
// original camera solver. This checks the measured level and registration,
// not the historical dimensions or the invisible half of the border.
const marks=[[3.109,11.56,155,492],[4.153,11.56,355,545],
  [4.374,11.582,413,560],[5.002,11.582,553,603],
  ...[[190,547],[227,561],[235,589],[197,626],[122,639],[89,622],[89,586],[134,559]]
    .map(([u,v],i)=>{
      const a=i*Math.PI/4-5*Math.PI/8
      return [3.6311+.26578*Math.cos(a),12.096+.26578*Math.sin(a),u,v]
    })]
const residuals=marks.map(([x,z,u,v])=>{const [p,q]=project(x,z);return Math.hypot(p-u,q-v)})
console.log('c0_2',marks.length,'marks, rms',Math.hypot(...residuals)/Math.sqrt(marks.length),
            'px max',Math.max(...residuals),'px. Apron texels',{measured,turned,reused})
assert(Math.max(...residuals)<11)
const webp=run('cwebp',['-quiet','-m','6','-q','92','-o','-','--','-'],Buffer.concat([header(W,H),out]))
if(process.argv.includes('--write'))fs.writeFileSync(target,webp)
if(process.argv.includes('--check'))assert(webp.equals(fs.readFileSync(target)),'Repacked seams differ')
console.log(webp.length,'bytes')
