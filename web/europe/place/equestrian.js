import * as T from 'three'
import {workshop,tau} from '../inside/stone.js'
import {bronzeFigure,marbleLion} from './sculpt.js'
import procession from './procession.webp'
import plates from './procession.json'
import patina from './patina.json'
import body from './cast-bronze.bin'
import north from './cast-north.bin'
import south from './cast-south.bin'
import shadowData from './sculpt-ao.json'

const eqX=-107.5
// Local Y in Piazza del Duomo coordinates. The 1896 section starts at
// the original elevated platform. Its zero lies about 90 cm above the
// modern pavement. See scripts/europe/galleria/plinth.py for the fit.
const datum=.9
const yAt=y=>datum+(390-y)*8/366
const pedestalTop=datum+8
const stones=[
  // Sheet half widths in pixels (186 px = 4 m), corner returns, elevation.
  [252,272,190,204,344],
  [214,233,153,165,328],
  [191,211,131,143,312],
  [171,189,109,121,296],
  [148,168,86,95,273]
].map(([x,z,u,v,y])=>({x:x/46.5,z:z/46.5,u:u/46.5,v:v/46.5,y:yAt(y)}))
const lip={x:7.295,z:7.664,y:1.48}
const toe={x:7.42,z:7.79,y:.40}
const plinth=stones[4].y
export function monumentHeight(x,z){
  const a=Math.abs(x-eqX),b=Math.abs(z)
  if(a>toe.x||b>toe.z)return null
  if(a>lip.x||b>lip.z)return toe.y
  // Flight clearance includes the irregular bronze overhangs. The low
  // exterior steps have the exact same corner cutbacks as the visual mesh.
  if(a<2.83&&b<1.83)return pedestalTop+5.55
  if(a<3.29&&b<2.14)return yAt(221)
  if(a<2.28&&b<4.85)return plinth+(b<4.12?2.28:.47)
  for(let i=stones.length-1;i>=0;i--){
    const r=stones[i]
    if(a<=r.x&&b<=r.z&&(a<=r.u||b<=r.v))return r.y
  }
  return lip.y
}

// Dates transcribed from both of the original plaques. The inauguration
// day printed on the commemorative medals is not engraved here.
function plaque(front){
  const field=document.createElement('canvas')
  field.width=768;field.height=256
  const ctx=field.getContext('2d')
  ctx.fillStyle='#e4decf';ctx.fillRect(0,0,768,256)
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold 69px "Times New Roman",serif'
  const texts=front?['GIUGNO','MDCCCLIX']:['INAUGURATO','MDCCCXCVI']
  for(let i=0;i<2;i++){
    for(const [a,b,color] of [[3,4,'#fffef6'],[-2,-2,'#897f6d'],[0,0,'#a49a87']]){
      ctx.fillStyle=color
      const text=texts[i],space=6
      const widths=[...text].map(c=>ctx.measureText(c).width)
      let x=384+a-(widths.reduce((sum,w)=>sum+w+space,0)-space)/2
      for(const [k,l] of [...text].entries()){
        ctx.fillText(l,x+widths[k]/2,89+i*86+b)
        x+=widths[k]+space
      }
    }
  }
  const map=new T.CanvasTexture(field)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return new T.MeshLambertMaterial({map})
}

// A small grain sample from the corresponding real statue. Use the supplied
// cutouts only for the mineral surface, never to define thickness or outline.
function grain(material,image,bronze){
  const size=128
  const tile=document.createElement('canvas')
  tile.width=tile.height=size
  const ctx=tile.getContext('2d')
  const crop=bronze?[.394,.537,.097,.122]:[.573,.603,.083,.091]
  ctx.drawImage(image,...crop.map((t,i)=>t*(i%2?image.height:image.width)),0,0,size,size)
  const raster=ctx.getImageData(0,0,size,size)
  const src=raster.data,luma=new Float32Array(size*size)
  for(let j=0;j<luma.length;j++)luma[j]=src[4*j]*.28+src[4*j+1]*.6+src[4*j+2]*.12
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=j*size+i
    const tap=(x,y)=>luma[(Math.max(0,Math.min(size-1,j+y)))*size+Math.max(0,Math.min(size-1,i+x))]
    const mean=(tap(-6,-5)+tap(6,-5)+tap(-6,5)+tap(6,5)+tap(0,0))/5
    const falloff=Math.min(1,i/9,j/9,(127-i)/9,(127-j)/9)
    const v=(bronze?225:235)+(luma[k]-mean)*falloff*(bronze?2.81:.655)
    src[k*4]=src[k*4+1]=src[k*4+2]=Math.max(bronze?177:217,v);src[k*4+3]=255
  }
  ctx.putImageData(raster,0,0)
  const map=material.map
  map.image=tile;map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
  return new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,map,
    color:0xffffff,specular:bronze?0x7e816f:0x171711,shininess:bronze?16:10})
}
function cast(group,geometry,material,x,y,z,name,key){
  const rgb=geometry.attributes.color.array,bytes=atob(shadowData[key]),tones=atob(patina[key])
  if(bytes.length===Math.ceil(rgb.length/6))for(let i=0;i<rgb.length/3;i++){
    const occlusion=(bytes.charCodeAt(i>>1)>>(4*(i%2)))&15
    const variation=tones.length===rgb.length/3?(tones.charCodeAt(i)-128):0
    const rough=1+(key==='bronze'?.0053:.00343)*variation
    const weight=(key==='bronze'?1.2:1.038)*rough*(1-(key==='bronze'?.84:.685)*occlusion/15)
    for(let j=0;j<3;j++)rgb[i*3+j]*=weight
  }
  const object=new T.Mesh(geometry,material)
  object.position.set(x,y,z)
  object.name=name
  group.add(object)
}

export async function monument(group,m,horse,lion){
  const map=await new T.TextureLoader().loadAsync(procession)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const parade=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true})
  const uv=(name,u,v)=>{
    const [x,y,w,h]=plates.rects[name]
    return [(x+w*u)/plates.size[0],1-(y+h*(1-v))/plates.size[1]]
  }
  const stoneFinish=grain(m.lion,lion,false),castFinish=grain(m.horse,horse,true)
  const base=workshop({...m,parade,stone:stoneFinish,front:plaque(true),back:plaque(false)},'维托里奥·埃马努埃莱二世纪念像 · 1896')
  const stone=0xe5ddcf,joint=0x867e73
  // The 1929 porphyry addition surrounds the original notched granite.
  // Patterned pavement remains continuous underneath. Keep the underside
  // below zero to avoid coincident triangles where the two touch.
  function outer(course,y,top,c,n){
    const {x,z}=course
    base.box('red',eqX,y,0,2*x,top-y,2*z,c)
    for(const s of [-1,1])for(let i=1;i<n;i++){
      base.panel('stone',eqX+2*x*(i/n-.5),y,s*(z+.003),.009,top-y,0,0x372d2b)
      base.panel('stone',eqX+s*(x+.003),y,2*z*(i/n-.5),.009,top-y,Math.PI/2,0x372d2b)
    }
  }
  outer(toe,-.032,toe.y-.019,0xb7b2aa,9)
  outer({...toe,x:toe.x-.008,z:toe.z-.008},toe.y-.019,toe.y,0xe8e0da,9)
  outer(lip,toe.y,lip.y-.02,0xe6e3e1,12)
  outer({...lip,x:lip.x-.003,z:lip.z-.003},lip.y-.02,lip.y,0xfff5df,12)
  for(const [k,r] of stones.entries()){
    const start=k?stones[k-1].y:lip.y
    const {x,z,u,v,y}=r
    // Re-entrant corners on all four courses, with the centre of each
    // tread projecting farther than both ends. All steps are solid.
    function piece(a,b,tint){
      const type=k?'stone':'red'
      base.box(type,eqX,a,0,2*u,b-a,2*z,tint)
      for(const s of [-1,1])base.box(type,eqX+s*(x+u)/2,a,0,x-u,b-a,2*v,tint)
    }
    piece(start,start+.011,k?0x91877d:0x765541)
    piece(start+.011,y,k?stone:0xffeac6)
    for(const s of [-1,1]){
      const line=k?joint:0x715244
      const rows=k?6:8
      for(let i=1;i<rows;i++){
        base.panel('stone',eqX+u*(2*i/rows-1),start,s*(z+.003),.009,y-start,0,line)
        base.panel('stone',eqX+s*(x+.003),start,v*(2*i/rows-1),.009,y-start,Math.PI/2,line)
      }
      if(k){
        base.box('stone',eqX,y-.032,s*z,2*u,.023,.018,0xece6d6)
        base.box('stone',eqX+s*x,y-.032,0,.018,.023,2*v,0xece6d6)
      }
    }
  }
  const plaqueTop=yAt(221),bedStart=plaqueTop+.079,bedEnd=yAt(197)
  const bandTop=yAt(91),coping=yAt(40)
  const width=144/46.5,depth=97/46.5
  function solid(y,h,x,z,c=stone){
    base.box('stone',eqX,y,0,2*x,h,2*z,c)
  }
  const patina=0x4a5047
  solid(plinth,plaqueTop-plinth,width,depth)
  solid(plaqueTop,.054,3.132,2.119)
  solid(plaqueTop+.054,.026,3.061,2.089)
  solid(bedEnd,.046,2.446,1.513,0xbeb29f)
  solid(bedEnd+.046,.047,2.431,1.497,0xfff6e8)
  solid(bedEnd+.093,.083,2.371,1.407,0x6e6e63)
  solid(bedEnd+.176,bandTop-bedEnd-.176,2.06,1.155,patina)
  solid(bandTop,.063,2.153,1.232,0x827a68)
  solid(bandTop+.063,.061,2.189,1.274)
  solid(bandTop+.124,.421,2.146,1.237)
  solid(bandTop+.545,.056,2.264,1.326)
  solid(bandTop+.601,.112,2.314,1.391)
  solid(bandTop+.713,.073,2.417,1.485)
  solid(bandTop+.786,.097,2.559,1.578)
  solid(bandTop+.883,.132,2.716,1.677)
  solid(bandTop+1.015,coping-bandTop-1.015,130/46.5,81/46.5)

  // The processional frieze surrounds the die. The original Gazette
  // places the eagles on the two longer faces only.
  for(const s of [-1,1]){
    for(let i=-11;i<=11;i++)base.box('stone',eqX+i*.202,bandTop+.574,s*1.402,.092,.149,.123,0xe7dfd8)
    for(let i=-6;i<=6;i++)base.box('stone',eqX+s*2.338,bandTop+.574,i*.198,.123,.149,.098,0xe7dfd8)
    for(const end of [false,true]){
      base.grid('parade',end?36:44,7,(u,v)=>{
        const bend=.044*Math.sin(v*Math.PI)
        const dx=3.069-.658*v+bend,dz=2.093-.611*v+bend
        const a=(u-.5)*2
        return [eqX+(end?s*dx:s*dx*a),bedStart+(bedEnd-bedStart)*v,end?-s*dz*a:s*dz,...uv(end?'scalesShort':'scales',u,v),1.038]
      })
      for(let k=0;k<2;k++)base.grid('parade',end?42:68,7,(u,v)=>{
        const a=2*(.5*k+.5*u)-1
        const q=.031+.037*Math.sin(v*Math.PI)-.005*Math.sin(49*u*Math.PI+v*5)
        const x=2.432+q,z=1.5+q
        return [eqX+(end?s*x:s*x*a),bedEnd+.083*v,end?-s*z*a:s*z,...uv('rope',u,v),1.12]
      })
      if(end){
        const sign=s>0?'front':'back'
        base.box('stone',eqX+s*3.119,3.551,0,.061,.976,1.993,0xc8bca9)
        base.box('stone',eqX+s*3.152,3.583,0,.052,.912,1.869,0xede5d8)
        base.box('stone',eqX+s*3.184,3.738,0,.032,.623,1.691,0xa69c8a)
        for(const r of [-1,1]){
          for(const y of [3.602,4.287]){
            base.box('stone',eqX+s*3.177,y,r*.886,.113,.174,.169,0xbcb5a7)
            base.box('stone',eqX+s*3.197,y+.022,r*.886,.109,.132,.124,0xe7e2d7)
          }
          base.box('stone',eqX+s*3.179,3.773,r*.902,.071,.523,.075,0xddd5c5)
        }
        base.grid(sign,1,1,(u,v)=>[eqX+3.205*s,3.79+.536*v,-s*1.628*(u-.5),u,v])
        for(const dir of [-1,1])base.grid('parade',21,9,(u,v)=>{
          const t=dir>0?.731+.265*u:.01+.261*u
          const z=dir*.989+(u-(dir<0?1:0))*1.09
          return [eqX+s*(3.102+.052*Math.sin(v*Math.PI)),plinth+.004+(plaqueTop-plinth-.007)*v,-s*z,...uv('palm',t,v),1.12]
        })
      }else{
        // The palm and shield course carries four distinct round bosses.
        base.grid('branch',96,24,(u,v)=>{
          const dist=(u*4%1-.5)**2+(v-.5)**2
          return [eqX+s*2*width*(u-.5),plinth+.003+(plaqueTop-plinth-.005)*v,s*(depth+.009+.055*Math.exp(-dist*16)),4*u,v,1.062]
        })
        for(let k=0;k<4;k++){
          const c=eqX+(k-1.5)*width*.5
          base.grid('stone',28,9,(u,v)=>{
            const a=tau*u,r=v*.388
            const relief=.061*Math.exp(-Math.pow((v-.919)*13,2))+.032*(1-v)
            return [c+s*r*Math.cos(a),(plaqueTop+plinth)*.5+r*Math.sin(a),s*(depth+.046+relief),u,v,.87+.117*v]
          },0xeee6d7)
        }
      }
      const label=end?(s>0?'east':'west'):(s>0?'south':'north')
      const units={
        west:[.051,.229,.357,.492,.625,.798,.922],
        east:[.074,.208,.348,.489,.624,.774,.91],
        south:[.056,.164,.233,.342,.461,.528,.629,.729,.816,.905,.969],
        north:[.053,.107,.164,.222,.283,.342,.389,.469,.557,.632,.72,.786,.844,.912,.959]
      }[label]
      base.grid('parade',end?64:92,38,(u,v)=>{
        const d=Math.min(...units.map(t=>Math.abs(t-u)))*units.length
        const head=Math.exp(-Math.pow((v-.765)*11,2))
        const body=Math.sin(Math.PI*v)**.64*(1.12-.5*v)
        const rim=Math.min(1,18*Math.min(u,1-u))
        const extent=.011+(.134*body+.092*head)*Math.exp(-d*d*3.6)*rim
        const x=2.073+.282*(1-v)+.033*body
        const z=1.166+.224*(1-v)+.024*body
        const length=(end?z:x)*(2*u-1)*s,side=((end?x:z)+extent)*s
        const y=bedEnd+.153+(bandTop-bedEnd-.153)*v
        return [eqX+(end?side:length),y,end?-length:side,...uv(label,u,v),1.097+.219*body]
      })
      if(!end){
        const key=s<0?'parade':'eagle'
        base.grid(key,62,18,(u,v)=>{
          const extent=.115*Math.exp(-((u-.5)**2*85+(v-.571)**2*1.8))
          return [eqX+s*4.305*(u-.5),bandTop+.088+.495*v,s*(1.249+extent),
            ...(s<0?uv('eagle',u,v):[u,v]),1.053]
        })
        // Taper each wing to the eagle's actual outline. Keep the wreath
        // proud of the horizontal frieze and outer dentils.
        const rows=[[.078,.012],[.126,.036],[.137,.102],[.177,.147],
          [.245,.273],[.416,.447],[.469,.689],[.472,.867],[.163,.878],[.13,.938],[.024,1]]
        for(let j=1;j<rows.length;j++){
          const [half0,v0]=rows[j-1],[half1,v1]=rows[j]
          base.grid('parade',36,2,(a,b)=>{
            const v=v0+(v1-v0)*b,u=(2*a-1)*(half0+(half1-half0)*b)
            const r=Math.hypot(u*2.4,(v-.516)*1.11)
            const nose=.129*Math.exp(-Math.abs(r-.418)*19)+.149*Math.exp(-r*r*13)
            const out=1.339+.354*v+.186*Math.exp(-u*u*40)+nose
            return [eqX+s*2.69*u,bandTop-.014+1.058*v,s*out,...uv(s<0?'northWreath':'garland',.5+u,v),1.142]
          })
        }
      }
    }
    for(let i=-1.5;i<=1.5;i++){
      for(let j=-1;j<=1;j++)base.box('stone',eqX+s*2.167,bandTop+.136,i*.642+j*.065,.052,.395,.045,0xb9ad98)
      if(i<1.5)base.grid('stone',17,6,(u,v)=>{
        const t=tau*u,r=.142*v
        return [eqX+s*(2.156+.041*(1-v)+.017*Math.sin(v*9)),bandTop+.34+r*Math.sin(t),
          .642*(i+.5)-s*r*Math.cos(t),u,v,.855+.112*v]
      },0xeee6d7)
    }
  }
  const profiles=[[coping,5.521,3.442],[coping+.048,5.455,3.372],[coping+.062,5.364,3.295],
    [pedestalTop-.069,4.557,2.485],[pedestalTop-.034,4.48,2.393],[pedestalTop,4.43,2.368]]
  for(let j=1;j<profiles.length;j++){
    const [a,b,c]=profiles[j-1],[y,w,d]=profiles[j]
    for(const s of [-1,1]){
      base.quad('stone',[eqX-s*b/2,a,s*c/2],[eqX+s*b/2,a,s*c/2],
        [eqX+s*w/2,y,s*d/2],[eqX-s*w/2,y,s*d/2],0xddd5ca)
      base.quad('stone',[eqX+s*b/2,a,s*c/2],[eqX+s*b/2,a,-s*c/2],
        [eqX+s*w/2,y,-s*d/2],[eqX+s*w/2,y,s*d/2],0xddd5ca)
    }
  }
  solid(pedestalTop-.013,.013,2.218,1.186,0xc2b7a8)
  base.finish(group)
  cast(group,marbleLion(-1,north),stoneFinish,eqX,plinth,-2.816,'Leone · 米兰纹章','north')
  cast(group,marbleLion(1,south),stoneFinish,eqX,plinth,2.816,'Leone · 罗马纹章','south')
  cast(group,bronzeFigure(body),castFinish,eqX,pedestalTop,0,'Ercole Rosa · 维托里奥·埃马努埃莱二世骑马像','bronze')
}
