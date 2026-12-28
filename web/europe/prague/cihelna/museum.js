import * as T from 'three'
import {frame,mix} from '../vitus/mesh.js'
import {axes,iron,lead,ash,sill,timber,glass,plaster,shadow} from './skin.js'

const oak=[.238,.121,.058],steel=[.047,.042,.039],black=[.016,.015,.016]
const nut=[.155,.066,.025],bronze=[.282,.191,.093],dusk=[.318,.146,.055]
const wine=[.102,.029,.022],cream=[.789,.711,.576]
const q=axes.Q2
const base=6.908
const letters='FRANZ KAFKA MUSEUM'
export function lintel(){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=128
  const g=canvas.getContext('2d')
  g.fillStyle='#2a2221'
  g.fillRect(0,0,1024,128)
  g.fillStyle='#e2d4ad'
  g.font='bold 87px "Times New Roman",serif'
  g.textAlign='center'
  g.textBaseline='middle'
  g.fillText(letters,512,70,963)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return map
}
function shutters(b,f,u,w,d){
  const count=w<1?1:6,pitch=w/count,z=base-.034,h=9.269
  b.prism('solid',f,u-w/2-.014,u+w/2+.014,z-.015,h+.008,d-.045,d+.019,shadow)
  for(let i=0;i<count;i++){
    const left=u-w/2+pitch*i+.006,right=left+pitch-.012
    const wood=i%3===2?[.219,.116,.063]:oak
    b.prism('joinery',f,left,right,z,h,d+.016,d+.045,wood)
    for(const a of [left,right-.051]){
      b.prism('joinery',f,a,a+.051,z,h,d+.035,d+.085,wood)
      b.prism('solid',f,a+.002,a+.011,z,h,d+.084,d+.087,nut)
    }
    const spans=[[z+.061,z+.658,7],[z+.759,z+1.462,8],[z+1.57,h-.119,8]]
    for(const [y,t,n]of spans){
      b.prism('joinery',f,left,right,y-.06,y,d+.043,d+.075,wood)
      b.prism('joinery',f,left,right,t,t+.051,d+.043,d+.075,wood)
      for(let j=0;j<n;j++){
        const edge=mix(y,t,j/n),next=mix(y,t,(j+1)/n)
        b.face('joinery',f(left+.054,edge,d+.073),f(right-.054,edge,d+.073),
          f(right-.054,next-.005,d+.049),f(left+.054,next-.005,d+.049),j%4?wood:[.23,.111,.051])
        b.face('solid',f(left+.052,edge,d+.073),f(right-.052,edge,d+.073),
          f(right-.052,edge-.005,d+.051),f(left+.052,edge-.005,d+.051),nut)
      }
    }
  }
  if(count===1){
    for(const y of [7.341,8.813])b.prism('solid',f,u-w/2,u+w/2,y-.025,y+.025,d+.076,d+.112,steel)
    return
  }
  for(const [i,y]of [7.341,8.139,8.813].entries()){
    const short=i===1
    const radius=short?w/6:w/2+.01
    for(const sign of [-1,1]){
      const l=sign===1?u+.006:u-radius,r=sign===1?u+radius:u-.006
      b.prism('solid',f,l,r,y-.039,y+.039,d+.074,d+.116,steel)
      for(let j=0;j<(short?1:3);j++)for(const a of [.099,.344]){
        const x=l+a+j*pitch
        b.line('solid',f(x,y,d+.116),f(x,y,d+.129),.012,6,lead)
      }
      const tip=sign===1?r:l
      if(!short)b.line('solid',f(tip,y-.064,d+.109),f(tip,y+.064,d+.109),.027,8,iron)
    }
    if(short){
      b.prism('solid',f,u-.057,u+.064,y-.017,y+.048,d+.111,d+.159,iron)
      b.prism('solid',f,u-.038,u+.021,y-.106,y-.033,d+.113,d+.17,bronze)
    }
  }
}
function glassDoor(b,f,u,y,width,h,d,n=4,bars=4,light=true){
  const l=u-width/2,r=u+width/2
  b.prism('joinery',f,l-.042,r+.042,y-.036,h+.051,d-.026,d+.047,shadow)
  b.panel(light?'courtPane':'solid',f,l,r,y,h,d+.049,light?dusk:glass)
  for(let i=0;i<=n;i++){
    const m=mix(l+.034,r-.034,i/n)
    b.prism('joinery',f,m-.033,m+.033,y,h,d+.031,d+.125,oak)
    b.prism('solid',f,m-.041,m-.032,y,h,d+.038,d+.091,nut)
  }
  for(let i=0;i<=bars;i++){
    const t=mix(y+.061,h-.033,i/bars)
    b.prism('joinery',f,l,r,t-.029,t+.029,d+.048,d+.113,oak)
  }
  b.prism('dress',f,l-.075,r+.075,y-.109,y+.011,d-.144,d+.25,ash)
  for(const sign of [-1,1]){
    const a=u+sign*.044
    b.prism('solid',f,a-.023,a+.023,y+.893,y+1.165,d+.118,d+.141,bronze)
    b.line('solid',f(a,y+1.102,d+.144),f(a,y+1.102,d+.22),.013,8,bronze)
    b.line('solid',f(a,y+1.102,d+.22),f(a+sign*.139,y+1.102,d+.22),.014,8,bronze)
  }
}
function entry(b,f,d){
  const u=6.591
  glassDoor(b,f,u,6.937,2.268,9.056,d)
  b.prism('solid',f,u-1.107,u+1.107,9.091,9.356,d-.013,d+.109,shadow)
  b.panel('sign',f,u-1.1,u+1.1,9.097,9.352,d+.111)
  for(const sign of [-1,1]){
    const x=u+sign*1.461,w=.189
    b.prism('solid',f,x-w-.019,x+w+.019,base+.002,9.332,d+.005,d+.131,steel)
    b.panel('solid',f,x-w,x+w,base+.016,9.322,d+.132,wine)
    for(const y of [6.955,9.311])b.prism('solid',f,x-w-.025,x+w+.024,y-.011,y+.012,d+.128,d+.165,lead)
    // Use only the name and colour scheme of the museum. The portrait
    // and temporary exhibition posters are not copied into this model.
    const low=6.971,high=9.284
    b.face('sign',f(x-w,low,d+.134),f(x+w,low,d+.134),f(x+w,high,d+.134),f(x-w,high,d+.134),
      [.921,.678,.655],[[0,1],[0,0],[1,0],[1,1]])
    for(let i=0;i<3;i++){
      const y=7.184+i*.892
      b.line('solid',f(x+w+.023,y,d),f(x+w+.023,y,d+.119),.013,6,bronze)
    }
  }
}
// The door plane turns at the municipal corner in the second shutter
// group. Keep the jambs on the two survey lines.
export function courtyardDoors(b,k,f,d,window){
  if(k==='Q2'){
    window(b,f,.964,7.996,.726,.789,d+.012,{color:plaster,bar:timber,rows:1})
    entry(b,f,d)
    shutters(b,f,12.0635,2.661,d)
    const turn=(a,h,z)=>a<=f.w?f(a,h,z):axes.Q1(a-f.w,h,z-.023)
    shutters(b,turn,17.366,2.636,d)
    for(const u of [2.675,14.704])wallLamp(b,f,u,8.841,d)
  }
  if(k==='Q3'){
    glassDoor(b,f,2.427,6.935,2.108,9.001,d,4,3)
    window(b,f,5.568,7.939,.809,.786,d+.014,{bar:timber,frame:.057,rows:1})
    for(const u of [.755,4.038])shutters(b,f,u,.467,d)
  }
}
export function lantern(b,x,y,z,scale){
  const profile=(key,p,shade,n=4)=>b.lathe(key,x,y,z,p.map(([a,r])=>[a*scale,r*scale]),n,shade,.628)
  profile('solid',[[0,.033],[.031,.089],[.077,.045],[.099,.136],[.131,.158]],black,8)
  profile('lamp',[[.114,.144],[.607,.232]],cream)
  profile('solid',[[.111,.148],[.144,.161],[.151,.146]],black)
  profile('solid',[[.556,.23],[.588,.236],[.597,.26],[.619,.269],[.643,.233],[.747,.082],[.769,.089],[.801,.057],[.851,.028],[.883,.001]],black)
  for(let i=0;i<4;i++){
    const a=.628+i*Math.PI*.5
    const at=(v,r)=>[x+Math.cos(a)*r*scale,y+v*scale,z+Math.sin(a)*r*scale]
    b.line('solid',at(.12,.146),at(.602,.239),.014*scale,6,black)
  }
}
export function wallLamp(b,f,u,y,d){
  b.prism('solid',f,u-.077,u+.069,y-.193,y+.139,d-.013,d+.066,iron)
  b.prism('solid',f,u-.024,u+.024,y-.034,y+.006,d+.022,d+.401,black)
  const hook=t=>f(u,y-.027-.175*Math.sin(t),d+.155+.133*Math.cos(t))
  for(let i=0;i<10;i++)b.line('solid',hook(i*.383),hook((i+1)*.383),.012,6,iron)
  lantern(b,...f(u,y,d+.377),.733)
}

const kOrigin=q.plan(10.054,2.697)
const arms=[frame(kOrigin,q.plan(11.38,1.582)),frame(kOrigin,q.plan(10.977,3.926))]
const y0=6.897
export const lightPole=q(9.342,6.934,10.602)
function glyph(b,f){
  // The two perpendicular planes share the same corner of a 3.2 m sign.
  const scale=f.w/1.735
  const pt=(u,v,d)=>f(u*scale,y0+v,d)
  for(const [x,z,l,h]of [[-.162,.798,0,.184],[1.403,2.296,0,.161],
      [.088,.505,.145,3.107],[-.162,.798,3.031,3.196],[1.236,1.97,3.038,3.196],
      [.411,.974,1.559,1.817]]){
    b.prism('solid',f,x*scale,z*scale,y0+l,y0+h,-.05,.045,black)
  }
  for(const [u,v,w,x,y,h]of [[.86,1.223,1.699,1.487,1.718,3.086],
    [1.624,2.194,.153,.821,1.168,1.76]]){
    const strip=d=>[pt(u,w,d),pt(v,w,d),pt(y,h,d),pt(x,h,d)]
    const a=strip(.044),c=strip(-.048)
    b.face('solid',...a,black)
    b.face('solid',...c,black)
    for(let i=0;i<4;i++)b.face('solid',a[i],c[i],c[(i+1)%4],a[(i+1)%4],black)
  }
}
export function furniture(b){
  for(const f of arms)glyph(b,f)
  standard(b,lightPole)
}
export function standard(b,at,scale=1){
  b.lathe('solid',...at,[[0,0],[0,.119],[.042,.137],[.067,.117],[.148,.107],
    [.771,.106],[.78,.122],[.814,.115],[.89,.068],[2.947,.044],[3.009,.075],
    [3.03,.064],[3.104,.046],[3.157,.067],[3.181,.055]].map(([y,r])=>[y*scale,r*scale]),12,black)
  lantern(b,at[0],at[1]+3.18*scale,at[2],scale)
}
export function museumTop(x,z,margin=0){
  if(x< -104||x> -68||z< -190||z> -158)return -Infinity
  const [a,,c]=lightPole
  const F=axes.V5,dx=x-F.a[0],dz=z-F.a[1],s=dx*F.dx+dz*F.dz
  if(s>2.011-margin&&s<F.w+margin&&dz*F.dx-dx*F.dz<.332+margin&&dz*F.dx-dx*F.dz>-.262)return 7.08
  if((a-x)**2+(c-z)**2<(.209+margin)**2)return 11.01
  for(const f of arms){
    const dx=x-f.a[0],dz=z-f.a[1],s=(dx*f.dx+dz*f.dz)*1.735/f.w
    if(s<-.166-margin||s>2.32+margin||Math.abs(dx*f.dz-dz*f.dx)>.06+margin)continue
    return y0+3.2
  }
  return -Infinity
}

// Only the depth of the porch visible from the yard is built. The
// columns on the west wing are set back behind the edge of the hip.
const col=[2.42,6.736,10.921]
export function portico(b,f,a,c,window){
  const d=-1.113,y=7.081,h=9.51
  b.prism('render',f,0,2.36,5.38,9.677,d-.032,-.11,plaster)
  window(b,f,1.213,7.794,.849,1.251,-.109,{bar:sill,rows:2})
  b.prism('solid',f,2.188,f.w,6.589,y-.086,d-.02,.061,lead)
  b.prism('dress',f,2.196,f.w,y-.097,y,d-.034,.097,ash)
  b.prism('dress',f,2.148,f.w,6.82,6.987,.054,.338,sill)
  for(const key of [0,1]){
    const l=col[key],r=col[key+1]
    glassDoor(b,f,(l+r)*.5,y,r-l-.082,h-.045,d,6,2)
    b.prism('joinery',f,l+.013,r-.013,y,y+.107,d+.01,d+.226,nut)
    for(let j=0;j<6;j++){
      const u=mix(l,r,j/6)
      b.prism('joinery',f,u-.036,u+.036,y,h,d+.11,d+.167,nut)
    }
  }
  b.prism('render',f,col[2],f.w,6.84,h+.137,d-.051,d+.146,plaster)
  b.prism('render',f,f.w-.099,f.w,6.84,h+.026,d-.031,.01,plaster)
  b.prism('joinery',f,0,f.w,h+.003,h+.167,d,.026,shadow)
  for(const u of col){
    const p=f(u,y,-.244)
    const base=[[0,.43],[.132,.43],[.175,.405],[.209,.378],[.232,.335],
      [.28,.337],[.315,.321],[1.99,.301],[2.103,.293],[2.118,.322],
      [2.146,.31],[2.197,.351],[2.221,.376],[2.27,.401],[2.302,.422]]
    b.lathe('render',...p,base,24,cream)
    b.prism('render',f,u-.454,u+.454,y-.075,y+.102,-.693,.194,plaster)
    b.prism('render',f,u-.454,u+.454,y+2.299,h+.024,-.693,.198,plaster)
    b.prism('dress',f,u-.471,u+.471,6.85,6.986,-.707,.251,sill)
  }
  b.face('solid',f(0,h+.141),f(f.w,h+.141),f(f.w,c),f(0,a),timber)
  b.face('render',f(0,h+.023,d),f(f.w,h+.023,d),f(f.w,c),f(0,a),shadow)
  b.prism('joinery',f,-.08,f.w+.09,h+.133,h+.226,-.083,.139,timber)
  b.line('solid',f(-.039,a-.14,.084),f(f.w+.044,c-.14,.084),.093,9,lead)
}
