// Atlas rectangles and the horizontal silhouette profiles are measured in
// scripts/europe/milan/screen_assets.py. Both sides have physical relief.
import samples from './terrace-relief.json' with {type:'json'}
import {marble,SCREEN_CARVING,LOWER_DRAPE} from './stone.js'

const uv=(arr,i,rect,u,v)=>{
  const [x,y,w,h]=rect
  arr[i]=(x+1+(w-2)*u)/1536
  arr[i+1]=1-(y+1+(h-2)*v)/2048
}

export function relief(b,key,y,width,h,depth,reverse=key){
  const back=samples[reverse],front=samples[key]
  const m=front.rise.length
  // Retain all rows of the measured curve, with denser samples at the
  // scroll edges. Adjacent sections use the same photographic U value.
  const cols=key==='cross'?[0,1,2,4,6,7,9,11,12,14,16,17,18]:null
  const full=front.rise[0].length,n=cols?cols.length:full
  const at=j=>cols?cols[j]:j
  for(const s of [-1,1]){
    const data=s===1?back:front
    const rows=[]
    for(let i=0;i<m;i++){
      const row=[]
      const span=front.span[i]*.76+back.span[i]*.24
      const t=i/(m-1)
      for(let j=0;j<n;j++){
        const u=2*at(j)/(full-1)-1
        const roll=Math.pow(1-Math.abs(u)**4.5,.444)
        const crest=1+.173*data.rise[i][at(j)]/98
        const z=depth*(.275+.725*span)*crest*roll
        row.push([width*.5*u*span*s,y+h*(1-t),s*(i===0||i===m-1?0:z)])
      }
      rows.push(row)
    }
    const first=b.uv.length
    b.skin(rows,marble,SCREEN_CARVING,false)
    for(let i=0;i<m;i++)for(let j=0;j<n;j++){
      uv(b.uv,first+(i*n+j)*3,data.rect,at(j)/(full-1),i/(m-1))
    }
  }
}

// The three photographs show the near shoulder and part of the chest.
// Taper the contribution to zero before reaching the unobserved side.
export function folds(b,pose,start,end){
  const {rect}=samples[pose]
  const side=pose==='lowRobe'?-1:1
  const high=pose==='lowCloak'
  const a=high?.119:pose==='lowRobe'?.088:.056,k=high?.647:pose==='lowRobe'?.736:.783
  const smooth=x=>Math.min(1,Math.max(0,x))
  for(let i=start;i<end;i+=3){
    const x=side*b.p[i],y=b.p[i+1],z=b.p[i+2]
    const u=.5+(.54*x-.842*z)*side/.332
    const v=1-(y-a)/k
    const facing=smooth((.846*x+.534*z-.024)*14)
    const mask=smooth(14*Math.min(u,1-u,v,1-v))*facing
    uv(b.uv,i,rect,smooth(u),smooth(v))
    b.uv[i+2]=LOWER_DRAPE+.39*mask
  }
}

// Register the surfaces of the paired scrolls to the close view from
// above the north walk. The two visible eyes are at (216,168), (333,322).
// Re-centre on the two measured eyes, taking a positive towards the tip.
// The less visible face uses the same profile, mirrored at the midplane.
export function leafSurface(b){
  const clip=x=>Math.max(0,Math.min(1,x))
  for(let i=0;i<b.p.length;i+=3){
    const x=b.p[i],y=b.p[i+1],z=Math.abs(b.p[i+2])
    const a=.75471*x-.65606*y-.255,w=.65606*x+.75471*y
    const u=(274-441*a-338*w+163*(z-.142))/460
    const v=(245+328*a-445*w-42*(z-.142))/440
    const weight=clip(10*Math.min(u,v,1-u,1-v))*clip((z-.074)*9.3)
    uv(b.uv,i,[112,1668,348,350],clip(u),clip(v))
    b.uv[i+2]=LOWER_DRAPE+.112*weight
  }
}
