// Lead sheets, paired ribs and the small elliptical lights above the
// drum of Sant'Agnese. Positive Z faces the north end of the square.
// Local measurements and silhouettes in scripts/europe/domes/agone_roof.py.
import {PI,TAU,tex} from './stonework.js'

const C=16.02,base=39.858,r0=10.672
const arc=[
  [39.858,10.672],  [40.5989,10.5841],  [41.3363,10.4707],  [42.0693,10.3316],
  [42.7969,10.1665],  [43.5179,9.9749],  [44.2313,9.7565],  [44.9357,9.5105],
  [45.6295,9.2362],  [46.3111,8.9329],  [46.9786,8.5997],  [47.6298,8.2357],
  [48.2622,7.8398],  [48.8729,7.4113],  [49.4586,6.9493],  [50.0156,6.4531],
  [50.5398,5.9223],  [51.0266,5.357],  [51.4708,4.7578],  [51.8674,4.1261],
  [52.211,3.464]
]
const light=0xe3decf,concrete=0xc6bead,ochre=0xa69e8e,metal=0x615e59
const both=[-1,1]

function eye(b,far){
  // The upper stone strip is cylindrical. The old ochre semicircle sat
  // under the main cornice and was almost completely hidden by its lip.
  const a=.826,d=.561,h=38.962,z0=1.37
  const point=(v,y,offset=0)=>[-(r0+offset)*Math.cos(v/r0),y,(r0+offset)*Math.sin(v/r0)]
  const side=(k,rot=0)=>[r0*Math.cos(k*PI/4+rot),r0*Math.sin(k*PI/4+rot)]
  const wall=(start,end)=>{
    const l=point(start,38.121),r=point(end,38.121),t=point(end,39.709),s=point(start,39.709)
    b.surface([l,r,t,s],concrete)
    b.surface([s,t,point(end,39.756,.023),point(start,39.756,.023)],light)
  }
  const end=PI*r0/8
  for(const s of both){
    for(let i=0;i<6;i++){
      const x=z0+(end-z0)*i/6
      wall(s*x,s*(x+(end-z0)/6))
    }
    for(const [v,w] of [[end-.509,.953],[end-1.068,.212]]){
      b.frame(...side(4,-s*v/r0),-s*v/r0,()=>{
        b.box(-.068,38.961,0,.171,1.622,w,concrete)
        b.box(-.096,39.694,0,.227,.156,w+.042,light)
      })
    }
  }
  let before
  const n=far?12:32
  for(let j=0;j<=n;j++){
    const k=TAU*j/n-PI*.75,c=Math.cos(k),s=Math.sin(k)
    const t=1/Math.max(Math.abs(s),Math.abs(c))
    const v=s*t
    const row=[point(z0*c*t,h+v*(v<0?h-38.121:39.709-h)),
      point(c*1.172,h+.754*s),point(c*1.122,h+.711*s,.101),
      point(c*.994,h+.643*s,.101),point(c*.940,h+.608*s,.032),
      point(c*a,h+s*d,.102),point(c*a,h+s*d,-.31)]
    if(before){
      const tone=[concrete,light,concrete,ochre,light,0x8c8273]
      for(let i=0;i<6;i++){
        b.surface([before[i],row[i],row[i+1],before[i+1]],tone[i])
      }
      b.surface([row[6],before[6],point(0,h,-.32)],0x373533)
    }
    before=row
  }
}

function drumFoot(b,far){
  const n=far?32:80
  b.lathe(C,0,[[38.065,10.191],[39.686,10.191],[39.708,r0+.013,ochre],
    [39.779,r0+.107,light],[39.812,r0+.123,concrete],[base,r0+.1,metal]],concrete,n)
  b.around(C,0,0,8,()=>eye(b,far))
}

// A 20-course run. U increases from left to right when looking at the
// face. Carry the leading-edge overlap through both side returns.
function sail(b,k,far){
  const slots=far?4:12
  let last
  for(let j=0;j<=20;j+=far?4:1){
    const [h,r]=arc[j],a=k*PI/4
    const half=.3926990817-(.137+.026*j/20)
    const point=(u,dy)=>{
      const t=a-half*u
      return [C+(r+dy)*Math.cos(t),h,(r+dy)*Math.sin(t)]
    }
    const row=[]
    for(let l=0;l<=slots;l++)row.push(point(l*2/slots-1,0))
    const p=far?4:1
    const name=k===2||j>12?'piomboA':k===4?'ferriA':'piomboB'
    const layers=name==='piomboA'?20:name==='piomboB'?16:15
    const m=tex(name,0xffffff,null,.989)
    if(last){
      for(let i=0;i<slots;i++){
        const u=i/slots,v=(i+1)/slots,lo=(j-p)/layers,hi=j/layers
        b.surface([last[i],last[i+1],row[i+1],row[i]],m,[[u,lo],[v,lo],[v,hi],[u,hi]])
      }
      if(!far){
        // Folded median joint, one per bay. Projecting ledges beneath
        // each row are separate, so the laps remain visible in raking light.
        for(const s of both){
          const [y0,w]=arc[j-1]
          const A=(r,t,y)=>[C+r*Math.cos(t),y,r*Math.sin(t)]
          const t=a+s*.0049
          b.surface([A(w+.003,t,y0),A(w+.055,a,y0),A(r+.055,a,h),A(r+.003,t,h)],s<0?0x716d68:0xb5b1a9)
        }
        if(j<20)b.close(()=>{
          for(let i=0;i<slots;i++){
            const q=row[i],o=row[i+1]
            const out=([x,y,z])=>[x+(x-C)*.014/r,y+.018,z+z*.014/r]
            b.surface([q,o,out(o),out(q)],0x746f68)
          }
        },2)
      }
    }
    last=row
  }
}

function ribs(b,k,far){
  const m=tex('costaA',0xffffff,null,1.028)
  const profile=far?[[0,.005],[.307,.146],[.746,.178],[1,0]]:
    [[0,.005],[.218,.012],[.247,.066],[.283,.146],[.314,.2],[.667,.2],
      [.714,.152],[.789,.147],[.827,.07],[.859,.074],[.893,.12],[.929,.097],[.958,.047],[1,0]]
  for(const s of both){
    let last
    const step=far?4:1
    for(let j=0;j<=20;j+=step){
      const [h,r]=arc[j]
      const row=profile.map(([u,d])=>{
        const a=(k+.5)*PI/4+s*u*(.137+.026*j/20)
        return [C+(r+d)*Math.cos(a),h,(r+d)*Math.sin(a)]
      })
      const uv=(i,j)=>[.5-.5*s*profile[i][0],j/20]
      if(last){
        for(let i=0;i<row.length-1;i++){
          const g=[.74,.86,.948,1.05,1,.977,.953,1.046,.848,1.043,.937,.899,.837][i]
          b.surface([last[i],last[i+1],row[i+1],row[i]],m,[uv(i,j-step),uv(i+1,j-step),uv(i+1,j),uv(i,j)],g)
        }
      }
      last=row
    }
  }
}
export function leadCover(b,far=false){
  drumFoot(b,far)
  for(let k=0;k<8;k++){
    sail(b,k,far)
    ribs(b,k,far)
  }
  b.lathe(C,0,[[52.143,3.272],[52.212,3.674],[52.307,3.686],[52.364,3.619,0x53504c],[52.401,3.44]],metal,far?32:72)
}
