// Pavement and street elevation atlas. Stone UVs are in metres and run
// along the surveyed kerbs. Surviving decorative panels have separate UVs.
import art from './shop.json' with {type:'json'}
import {IRON,PANE,tone} from './stone.js'

export const DETAIL=25,DISPLAY=26,SLABS=27,MOSAIC=28,GRANITE=29,SETT=30,GRIT=31
const patches={}
for(const [name,[x,y,w,h]] of Object.entries(art.patch)){
  const [W,H]=art.size
  patches[name]=[(x+.5)/W,1-(y+h-.5)/H,(w-1)/W,(h-1)/H]
}
export function crop(name,box){
  const [s,t,w,h]=patches[name],[a,b,r,u]=box||[0,0,1,1]
  return [s+w*a,t+h*b,s+w*r,t+h*u]
}
export function picture(f,name,l,r,y,h,z=.02,col=0xffffff,box,kind=DETAIL,shade){
  f.panel(l,y,r,h,z,null,col,kind,crop(name,box),shade)
}
export function strip(f,name,l,r,y,h,z,count,col=0xffffff){
  for(let j=0;j<count;j++)picture(f,name,l+(r-l)*j/count,l+(r-l)*(j+1)/count,y,h,z,col)
}
export function pane(f,l,r,y,h,z,cols=2,rows=2,bar=.024,paint=IRON,glass=0x443d34){
  f.panel(l,y,r,h,z,null,glass,PANE)
  if(!f.detail)return
  for(let i=0;i<=cols;i++){
    const x=l+(r-l)*i/cols
    f.block(x-bar,x+bar,y,h,z-.012,z+.039,paint)
  }
  for(let i=0;i<=rows;i++){
    const a=y+(h-y)*i/rows
    f.block(l,r,a-bar,a+bar,z-.011,z+.032,tone(paint,.92))
  }
}
const part=k=>'vec4('+patches[k].map(s=>s.toFixed(8)).join(',')+')'
export function streetShade(){
  return `
  if(kind==25.||kind==26.){
    base=texture2D(map,uv).rgb;
    totalEmissiveRadiance+=base*(.147+(.25+.42*step(25.5,kind))*uDusk*amber);
  }else if(kind==27.){
    // Four rectified granite blocks in one strip. Vary the direction
    // of each piece, not the position of the joints.
    vec2 a=uv/vec2(.292,.56);
    a.y+=.5*mod(floor(a.x),2.);
    float idx=speck(floor(a));
    float warm=speck(floor(a)+101.);
    vec4 slab=${part('slabs')};
    vec2 mid=abs(fract(a)-.5);
    vec2 s=sign(fract(idx*vec2(131.678,73.582))-.5);
    vec2 q=(.5+(fract(a)-.5)*s)*.959+.021;
    q.x=(q.x+floor(idx*4.))*.25;
    vec2 dx=dFdx(uv)*vec2(.857,1.786)*s*slab.zw;
    vec2 dy=dFdy(uv)*vec2(.857,1.786)*s*slab.zw;
    base=textureGrad(map,slab.xy+q*slab.zw,dx,dy).rgb;
    base*=mix(vec3(.833,.87,.865),vec3(1.25,1.029,.784),warm)*(.822+.347*idx);
    float aY=uv.y/.56+.5*mod(floor(a.x),2.);
    float cut=max(seam(a.x,.009),seam(aY,.005));
    float rim=max(seam(a.x+.015,.015),seam(aY-.01,.009));
    base*=1.+.147*rim-.61*cut;
  }else if(kind==28.){
    vec2 a=uv/vec2(.324,.316);
    float rain=speck(floor(vec2(uv.x*8.3,uv.y*.241)));
    base=surf(${part('candoglia')},a*.609);
    base*=.838+.146*speck(floor(a))+.108*rain-.158*max(seam(a.x,.006),seam(a.y,.006));
    vec2 tessera=a*11.;
    tessera.x+=.5*mod(floor(tessera.y),2.);
    base*=1.-.225*max(seam(tessera.x,.057),seam(tessera.y,.044));
  }else if(kind==29.||kind==30.){
    vec2 t=kind==30.?vec2(.142,.157):vec2(.647,.978);
    vec2 a=uv/t;
    a.y+=.5*mod(floor(a.x),2.);
    float h=speck(floor(a));
    float joint=kind==30.?.033:.003;
    float edge=max(seam(a.x,joint),seam(a.y,joint));
    base=surf(${part('walk')},uv*.625)*(.872+.237*h-.547*edge);
  }else if(kind==31.){
    // Granito rosa and Serizzo on the street side of the Battisti block.
    vec2 cut=uv/vec2(.815,.952);
    base=surf(${part('iceStone')},uv*1.078);
    base*=.98+.108*speck(floor(cut))-.482*max(seam(cut.x,.0052),seam(cut.y,.004));
  }else `
}
