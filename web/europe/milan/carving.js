// Cusp mouldings, pinnacles and leaded lights are solid from both directions.
// Keeping openings through the balcony is important from the roof.
import {TAU,arch,oval,CAND,GLASS,marble,trim,shade,lintel,dark} from './stone.js'

export function bud(b,x,y,z,r,col=trim){
  b.shaft(x,y,z,[[0,r*.32],[r*.6,r],[r*1.4,r*.5],[r*1.64,0]],5,col)
}
export function finial(b,x,y,z,h,r){
  b.shaft(x,y,z,[[0,r],[.3*h,.82*r],[.45*h,1.08*r],[.51*h,.79*r],[h,0]],5,marble)
  if(b.level>1)bud(b,x,y+h*.86,z,.62*r)
}
export function rose(b,x,y,z,r,n,thickness=.08){
  const d=thickness*1.5,m=b.level===2?5:3
  b.band(oval(x,y,r,r,n*m),z,thickness,d,marble)
  if(!b.level)return
  b.band(oval(x,y,r*.24,r*.24,n*2),z+.03,thickness*.61,d,trim)
  const lobe=Math.sin(Math.PI/n)*.91,big=r/(1+lobe)
  for(let j=0;j<n;j++){
    const a=TAU*j/n,cs=Math.cos(a),sn=Math.sin(a)
    const cx=x+cs*big,cy=y+sn*big
    const angle=n===5?1.2:1.
    const p=[[x+r*.25*cs,y+r*.25*sn]]
    for(let i=0;i<=2*m;i++){
      const t=a+(i/m-1)*(Math.PI-angle)
      p.push([cx+Math.cos(t)*big*lobe,cy+Math.sin(t)*big*lobe])
    }
    p.push(p[0])
    b.band(p,z,thickness*.56,d,marble)
  }
}
export function windowBay(b,x,bottom,z,w,h,lights=3,roundel='rose') {
  const mode=b.level,rise=Math.min(.86*w,.46*h),spring=bottom+h-rise
  const outline=arch(x,spring,w,rise,mode?8:4),glass=0x36454a
  const path=[[x-w/2,bottom],...outline,[x+w/2,bottom]]
  b.polygon(path,z+.034,0,glass,GLASS)
  b.band(path,z+.135,w*.033,.27,shade)
  b.box(x,bottom-.03,z+.245,w*1.184,.206,.48,lintel)
  if(!mode){
    for(let j=1;j<lights;j++){
      const s=x+w*(j/lights-.5)
      b.box(s,(spring+bottom)*.5+.02,z+.111,.095,spring-bottom,.12,shade)
    }
    return
  }
  const k=w/lights
  const mullion=Math.min(.112,k*.083)
  const top=spring+.11*k
  for(let i=1;i<lights;i++){
    const u=x-w/2+k*i
    b.box(u,(top+bottom)*.5,z+.14,mullion*1.7,top-bottom,.2,marble)
    if(mode===2)b.pin(u,bottom,z+.26,top-bottom,mullion*.42,mullion*.42,trim,5)
  }
  for(let i=0;i<lights;i++){
    const p=x-w/2+k*(i+.5)
    const g=arch(p,top,k,k*.68,4)
    b.band(g,z+.135,mullion*.79,.16,marble)
    if(mode>1){
      b.band(arch(p,top-.14*k,k*.79,.41*k,3),z+.132,.04,.085,lintel)
    }
  }
  if(roundel!=='rose'){
    // Contemporary south elevation by Zairon. Three small circles in
    // the head of the light beside the San Giovanni Bono chapel.
    const y=spring+w*.442,r=w*.274
    b.band(oval(x,y,r,r,mode===2?30:16),z+.172,.068,.157,marble)
    if(roundel==='triple')for(let j=0;j<3;j++){
      const a=j*TAU/3
      const u=x+r*.532*Math.sin(a),v=y+r*.532*Math.cos(a)
      b.band(oval(u,v,r*.442,r*.442,mode===2?16:9),z+.197,.044,.112,trim)
      if(mode===2)for(let k=0;k<3;k++){
        const t=k*TAU/3
        b.band(oval(u+r*.207*Math.sin(t),v+r*.207*Math.cos(t),r*.199,r*.199,8),z+.156,.024,.078,lintel)
      }
    }
  }else if(w>3.25)rose(b,x,spring+w*.44,z+.19,w*.205,6,.064)
  else b.band(oval(x,spring+w*.397,.18*w,.18*w,9),z+.149,.044,.10,trim)
  b.band(path,z+.30,w>.0?Math.min(.12,.025*w):.075,.12,trim)
  if(mode===2){
    const outer=[[x-w*.56,bottom],...arch(x,spring,w*1.12,rise+.056*w,8),[x+w*.56,bottom]]
    b.band(outer,z+.103,.096,.205,marble)
    const rows=Math.ceil((spring-bottom)/.89)
    for(let i=1;i<=rows;i++)b.box(x,bottom+(spring-bottom)*i/rows,z+.092,w*.93,.037,.09,dark,CAND)
  }
}

// Open triangular crest above each level of the terrace.
export function crest(b,x,y,z,w,h,n,uplift=0){
  const step=w/n
  b.box(x,y+.079,z,w,.158,.37,lintel)
  for(let i=0;i<n;i++){
    const lo=x-w*.5+step*i,mid=lo+.5*step,hi=lo+step
    const lift=u=>uplift>0?Math.max(0,1-Math.abs(2*(u-x)/w))*uplift:uplift*(.5-(u-x)/w)
    const l1=lift(lo),l2=lift(hi),u=Math.max(0,lift(mid)),hh=h+u
    const a=step*.076
    const peak=y+hh*.92
    b.band([[lo,y+.12],[mid,peak],[hi,y+.12]],z,a,b.level?.26:0,marble)
    if(!b.level)continue
    if(u>.2||uplift<0){
      b.pin(lo,y,z,Math.max(.6,h*.28+l1),a,a,lintel,4)
      b.pin(hi,y,z,Math.max(.6,h*.28+l2),a,a,lintel,4)
    }
    const heel=Math.min(h*.416,1.371)
    b.pin(lo,y+.105,z,heel,.147,.124,marble,5)
    b.band(arch(mid,y+heel-.086,step*.914,Math.min(h*.28,.826),4),z,a*.94,.222,marble)
    if(u>.81){
      const up=y+heel+1.397
      b.band(arch(mid,up,step*.606,1.192,5),z,a*.703,.194,trim)
      if(u>2.14)b.band(oval(mid,up+1.696,step*.194,.323,12),z,.063,.242,marble)
    }
    if(b.level>1){
      for(const k of [-1,1]){
        const bx=mid+k*step*.231
        b.band(arch(bx,y+heel+.08,step*.426,.374,2),z,a*.578,.14,lintel)
      }
    }
    b.pin(mid,peak-.22,z,.47,.078,.058,trim,4)
    if(b.level>1){
      b.band([[lo,y+.02],[mid,peak-.14],[hi,y+.02]],z+.135,a*.29,.07,trim)
      bud(b,mid,peak+.18,z,.136)
      if(hh>3.3)b.band(oval(mid,peak-.93,.13*step,.13*step,8),z,.034,.085,trim)
      for(const k of [-1,1]){
        bud(b,mid+k*step*.204,peak-hh*.364,z,.093)
        bud(b,mid+k*step*.345,peak-hh*.615,z,.087)
      }
    }
  }
}
export function eaves(b,x,y,z,w,count){
  b.box(x,y-.32,z+.117,w,.35,.38,shade)
  b.box(x,y-.22,z+.228,w,.127,.55,trim)
  if(!b.level)return
  const bay=w/count
  for(let i=0;i<count;i++){
    const u=x-w/2+bay*i
    b.box(u,y-.495,z+.166,.138,.748,.43,lintel)
    if(b.level===2){
      b.pin(u,y-.99,z+.311,.52,.093,.166,trim,5)
      b.band(arch(u+bay*.5,y-.859,bay,.451,3),z+.268,.068,.163,marble)
    }
  }
}

// Bundled vertical ribs and small canopied niches down each counterfort.
export function pier(b,x,y,z,w,h,d,ornate=true){
  if(y===0){
    b.box(x,-.485,z,w*1.25,1.04,d+.62,lintel)
    b.box(x,-.812,z,w*1.31,.412,d+.753,shade)
    b.box(x,-.148,z,w*1.269,.143,d+.666,marble)
  }
  b.box(x,y+h/2,z,w,h,d,marble)
  const f=z+d*.5
  for(const [e,t,k,c] of [[.47,.94,1.23,shade],[1.17,.43,1.16,marble],[4.21,.46,1.21,trim],[4.68,.41,1.12,lintel]]){
    if(e<h)b.box(x,y+e,z,w*k,t,d+.54,c)
  }
  for(const side of [-1,1]){
    const u=x+side*w*.388
    b.pin(u,y+4.65,f,h-4.65,w*.161,w*.124,lintel,5)
    if(b.level){
      b.pin(u,y+4.69,f+w*.094,h-4.69,w*.081,w*.073,trim,6)
      b.pin(x+side*w*.145,y+4.68,f,h-4.68,.11,.10,trim,5)
      if(ornate)finial(b,u,h-.32,f,w*1.26,w*.162)
    }
  }
  if(!b.level||!ornate)return
  for(const side of [-1,1]){
    for(const p of [8.973,15.09,22.047,28.774,36.916,42.426]){
      if(p+2.037>=h)continue
      aedicule(b,x+side*w*.362,y+p,f+.291,.938)
    }
    const gx=x+side*w*.431
    b.at(gx,0,z+1.031,side*Math.PI*.5,v=>{
      v.pin(.05,4.31,.218,h-4.31,.123,.128,trim,6)
      if(b.level===2)for(const p of [8.13,15.791,20.258])aedicule(v,0,p,.219,.977)
    })
  }
  spout(b,x,y+h-.851,f+.076,1.18)
  const u=w*.517
  for(const k of [-1,1]){
    const c=x+k*u*.5
    b.band([[c-u*.5,h-.271],[c,h+2.49],[c+u*.5,h-.271]],f+.151,.133,.254,trim)
    b.band(arch(c,h-1.037,u*.927,.881,5),f+.156,.108,.171,marble)
    finial(b,c,h+1.883,f+.181,1.286,.159)
  }
  for(const pos of [7.3,16.7,25.6]){
    if(pos+4>h)continue
    const v=y+pos
    b.shaft(x,v-.7,f+.16,[[0,.15],[.42,.52],[.62,.58],[.74,.43]],6,trim)
    b.shaft(x,v+2.36,f+.154,[[0,.5],[.168,.63],[.48,.57],[.643,.51],[.99,.55],[1.99,.222],[2.2,.056]],6,lintel)
    b.pin(x,v,f+.159,2.36,.31,.29,shade,8)
    if(b.level===2)for(const k of [-1,1]){
      b.pin(x+k*.482,v+.01,f+.26,2.44,.066,.065,trim,5)
      finial(b,x+k*.458,v+2.89,f+.276,1.17,.108)
    }
  }
}

// Carved niches are integrated with the stone jambs in both side aisles.
// The small figures here are reliefs. The free-standing figures on the
// corresponding counterfort are separate sculptures.
export function aedicule(b,x,y,z,s=1){
  b.at(x,y,z,0,v=>{
    v.box(0,.69,-.033,.581,1.381,.102,dark,CAND)
    v.shaft(0,-.224,0,[[0,.072],[.216,.337],[.313,.338]],5,trim)
    v.shaft(0,.051,.138,[[0,.19],[.598,.141],[.811,.174],[.883,.064],[1.012,.139],[1.136,.032]],5,marble)
    if(v.level===2){
      v.rod([-.168,.866,.156],[-.087,.702,.309],.071,trim,4,.048)
      v.rod([-.087,.702,.309],[.113,.542,.213],.048,trim,4,.034)
      v.pin(-.054,.121,.231,.556,.064,.046,lintel,5)
      v.pin(.093,.138,.227,.521,.053,.061,trim,5)
      for(const k of [-1,1])v.pin(k*.271,.021,.17,1.396,.044,.041,trim,4)
    }
    v.shaft(0,1.304,.048,[[0,.354],[.152,.298],[.303,.226],[.73,.047]],5,trim)
    if(v.level===2){
      v.band(arch(0,1.153,.556,.271,3),.282,.054,.103,marble)
      v.pin(0,1.41,.267,.396,.073,.019,trim,5)
    }
  },s,s,s)
}
export function sideWindow(b,x,y,z,w,h,roundel='rose',recess=false){
  // The long south elevation has three lights in the high opening.
  // The centre cusp at the lower transom sits one course higher.
  const wide=w*1.423,spring=y+h-.84*w
  const base=y-.39
  const path=(width,rise)=>[[x-width*.5,base],...arch(x,spring,width,rise,8),[x+width*.5,base]]
  if(b.level){
    if(!recess)b.polygon(path(w*1.32,w*1.11),z+.012,0,dark,CAND)
    b.band(path(w*1.34,w*1.138),z+.155,.143,.366,lintel)
    b.band(path(wide,w*1.194),z+.319,.123,.508,trim)
    b.band(path(wide+.327,w*1.23),z+.091,.104,.25,marble)
    b.box(x,base-.111,z+.172,wide+.883,.383,1.111,marble)
    b.box(x,base+.092,z+.208,wide+.436,.153,.691,trim)
  }
  // A null roundel leaves the clear opening for the measured V series,
  // including their own shafts, roses and lower pointed transoms.
  if(roundel)windowBay(b,x,y,z+.017,w,h,3,roundel)
  if(!b.level)return
  const count=Math.max(3,Math.floor((spring-y)/2.694))
  for(const k of [-1,1]){
    const u=x+k*w*.599
    for(let j=0;j<count;j++)aedicule(b,u,y+.647+j*(spring-y)/count,z+.183,.854)
    b.pin(x+k*w*.73,y,z+.44,spring-y,.105,.095,trim,5)
    b.pin(x+k*w*.787,base,z+.123,spring-base,.128,.101,lintel,5)
    if(b.level===2){
      const guide=arch(x,spring,wide+.578,w*1.346,10)
      for(let j=1;j<=10;j++){
        const [p,q]=guide[k<0?j:20-j]
        bud(b,p,q-.106,z+.239,.139)
      }
    }
  }
  if(roundel)for(let j=-1;j<=1;j++){
    const c=spring-(j===0?5.432:6.452)
    b.band(arch(x+j*w/3,c,w/3,w*.217,4),z+.264,.066,.169,marble)
    if(b.level===2)b.band(arch(x+j*w/3,c-.14,w*.231,w*.165,3),z+.246,.041,.063,trim)
  }
  finial(b,x,spring+w*1.155,z+.433,.982,.167)
}

// Winged waterspout with an open mouth. Compare the views from the
// piazza (Ibex73) and Bramfab's profile of the pierced throat.
export function spout(b,x,y,z,scale=1){
  if(!b.level)return
  b.at(x,y,z,0,v=>{
    const high=v.level===2
    const shape=[
      [0,.02,.329,.254],[.276,-.035,.297,.268],[.674,.028,.202,.196],[.811,.015,.212,.181],
      [1.078,.064,.161,.176],[1.256,.096,.245,.215],[1.502,.095,.209,.208],[1.574,.089,.183,.17],[1.54,.083,.132,.124]
    ]
    const n=high?11:7
    v.skin(shape.map(([d,dy,w,h])=>Array.from({length:n},(_,i)=>{
      const a=i*TAU/n
      return [w*Math.cos(a),dy-h*Math.sin(a),d]
    })),marble)
    v.polygon(oval(0,.087,.133,.121,n),1.535,0,0x322825,CAND)
    for(const s of [-1,1]){
      v.pin(.189*s,.154,1.383,.095,.066,.037,trim,5)
      const tip=[.507*s,.404,.395]
      const elbow=[.294*s,-.087,.592]
      v.face(elbow,tip,[.141*s,.058,1.15],null,marble)
      v.rod([.115*s,.144,.712],tip,.078,lintel,4,.029)
      v.rod(elbow,tip,.086,trim,5,.032)
      v.rod([.135*s,.119,1.037],[.267*s,-.079,1.114],.081,marble,5,.059)
      v.rod([.267*s,-.079,1.114],[.153*s,-.088,1.461],.061,marble,5,.033)
      if(high){
        for(let j=1;j<=3;j++){
          const t=j/4
          v.rod(elbow,[(.507-.366*t)*s,.404-.346*t,.395+.755*t],.026,trim,4,.017)
        }
        v.rod([.069*s,.282,1.196],[.153*s,.347,1.036],.068,trim,5,.008)
        v.pin(.177*s,.175,1.411,.043,.044,.029,dark,5)
        v.rod([.188*s,.165,1.497],[.158*s,.173,1.559],.032,lintel,5,.014)
      }
    }
  },scale,scale,scale)
}
