import {frame,mix,TAU} from './mesh.js'
import {archivolt,balustrade} from './stone.js'

// Contours are sampled in image coordinates from the bronze and silver
// pieces themselves. Each section is a closed ellipse in plan. Back and
// under sides were not measured and use the same photograph with muted
// lighting. The figures have a finite depth from every viewing direction.
export function sculpture(b,key,f,c,y,d,w,h,depth,rows,shade=1) {
  const count=24
  const row=t=>{
    const i=Math.min(Math.floor(t*(rows.length-1)),rows.length-2)
    const r=t*(rows.length-1)-i
    return rows[i].map((x,k)=>mix(x,rows[i+1][k],r))
  }
  b.grid(key,count,(rows.length-1)*2,(u,v)=>{
    const [py,l,r,a,off]=row(v),theta=TAU*u
    const t=.5+.5*Math.sin(theta)
    return f(c+w*(mix(l,r,t)-.5),y+h*(1-py),d+depth*(off+a*Math.cos(theta)))
  },(u,v)=>{
    const [py,l,r]=row(v)
    return [mix(l,r,.5+.5*Math.sin(u*TAU)),1-py]
  },(u,v)=>shade*(.81+.17*Math.cos(TAU*u)))
}

export function pews(b) {
  // The outermost ends, short central backs and kneelers are aligned to
  // the west-to-east paving reference. The centre aisle stays walkable.
  for(const s of [-1,1]){
    for(const [start,count] of [[24.86,19],[43.26,4]]){
      const a=s*4.03
      b.box('oakDark',start+count*.447,0,a,count*.9,.057,3.42,.63)
      for(let i=0;i<count;i++){
        const x=start+i*.905
        b.box('oak',x+.235,.424,a,.405,.076,3.35,1.29)
        b.box('oakDark',x+.038,.438,a,.11,.529,3.32)
        b.box('oak',x+.052,.904,a,.205,.081,3.43,1.41)
        b.box('oakDark',x+.57,.175,a,.182,.066,3.24)
        for(const side of [-1,1]){
          const z=a+side*1.61
          b.box('oak',x+.133,.034,z,.296,.44,.115)
          b.box('oakDark',x+.096,.43,z,.246,.602,.135)
          b.box('oak',x+.139,.073,z,.52,.09,.15)
          b.box('oakDark',x+.285,.517,z,.375,.075,.13)
          b.lathe('oak',x+.096,1.005,z,[[0,.102],[.043,.111],[.09,.089],[.135,.04],[.165,0]],7,1.31)
        }
        if(i===0||i===count-1){
          const t=frame([x,s<0?-5.73:2.36],[x,s<0?-2.36:5.73])
          b.box('oakDark',x,.024,a,.108,.93,3.43)
          b.panel('pew',t,0,t.w,.06,.975,.061,1.12)
          for(let k=0;k<6;k++){
            const q=t.w*k/5
            b.prism('oak',t,q-.044,q+.044,.15,.823,.061,.092,.91)
          }
          b.prism('oak',t,-.037,t.w+.037,.76,.835,.067,.128,.91)
          b.prism('oakDark',t,-.053,t.w+.053,.041,.127,.06,.14,.99)
        }
      }
    }
  }
}

export function adalbert(b){
  // Cenotaph of St Adalbert with Radim and Radla, in the axis of the nave.
  const f=frame([26.02,-.768],[26.02,.768])
  b.prism('marble',f,0,f.w,0,.64,-2.23,.0,.78)
  b.prism('marble',f,0,f.w,.64,.815,-2.23,-.351,.87)
  b.panel('inscription',f,.04,f.w-.04,.03,.618,.008,1.28)
  b.prism('silverMetal',f,.09,f.w-.09,.816,.846,-2.12,-.415,.64)
  const side=frame([28.28,0],[26.56,0])
  sculpture(b,'adalbert',side,.86,.81,0,1.64,.74,.52,[
    [.39,.23,.37,.28,0],[.48,.07,.45,.48,0],[.55,.03,.64,.59,0],
    [.65,.025,.74,.7,0],[.77,.02,.88,.82,0],[.85,.064,.97,.95,0],
    [.94,.127,.96,.85,0],[.997,.43,.77,0,0],
  ],1.16)
  sculpture(b,'adalbertFace',f,.78,.81,-1.47,1.44,.962,.42,[
    [.036,.525,.526,0,0],[.092,.48,.569,.19,0],[.148,.455,.599,.28,0],
    [.197,.449,.593,.36,0],[.254,.466,.58,.28,0],[.32,.47,.563,.23,0],
    [.383,.46,.56,.3,0],[.421,.381,.654,.47,0],[.499,.331,.71,.51,.19],
    [.615,.315,.683,.65,.56],[.723,.304,.683,.70,1.1],
    [.789,.305,.661,.62,1.54],[.895,.309,.58,.58,1.72],[.955,.311,.554,.49,1.54],[.989,.34,.516,.0,1.33],
  ],1.4)
  for(const rows of [[
    [.252,.238,.248,0,0],[.287,.182,.268,.26,0],[.352,.163,.282,.39,0],
    [.405,.141,.27,.37,0],[.469,.098,.28,.48,.1],[.56,.079,.311,.75,.3],
    [.78,.098,.34,.95,.3],[.902,.131,.278,.75,.23],
  ],[
    [.253,.826,.836,0,0],[.29,.78,.878,.32,0],[.4,.787,.914,.4,0],
    [.48,.782,.903,.47,0],[.533,.709,.93,.62,.1],[.608,.669,.934,.92,.4],
    [.77,.72,.909,.72,.42],[.921,.73,.88,.52,.22],
  ]]){
    sculpture(b,'adalbertFace',f,.781,.81,-1.43,1.445,.964,.36,rows,1.3)
  }
}

function railing(b,f,offset,h=1.56,ornate=false){
  b.prism('iron',f,-.05,f.w+.05,.08,.166,offset-.044,offset+.044)
  const n=Math.ceil(f.w/.19)
  for(let i=0;i<=n;i++){
    const x=i*f.w/n
    const [px,pz]=f.plan(x,offset)
    b.post('iron',px,pz,i%4===0?.033:.018,.12,h,5)
    if(i%2===0)b.lathe('brass',px,h,pz,[[0,.034],[.046,.047],[.091,.025],[.126,.004]],5)
    if(i<n&&ornate){
      b.ring('brass',f,x+f.w/(2*n),h-.21,offset,.082,.014,7)
      b.ring('brass',f,x+f.w/(2*n),.44,offset,.08,.015,7)
    }
  }
  for(const y of [.221,h-.32,h-.038])b.line('iron',f(0,y,offset),f(f.w,y,offset),.031,5)
}

export function royalTomb(b){
  const x=73.45
  b.box('block',x,.001,0,4.9,.15,4.66)
  b.box('trim',x,.15,0,3.88,.113,3.81)
  b.box('ivory',x,.262,0,3.52,.704,3.46,.88)
  b.box('ivory',x,.96,0,3.69,.175,3.59,1.01)
  b.box('ivory',x,1.138,0,3.38,.114,3.27)
  b.grid('mausoleum',36,28,(u,v)=>{
    const profile=Math.sin(Math.PI*u)**.46*(.64+.31*Math.cos(6*Math.PI*v))
    return [x+(u-.5)*3.3,1.253+.33*profile,3.2*(v-.5)]
  },(u,v)=>[1-u,1-v],1.21)
  const g=frame([x-2.38,-2.36],[x-2.38,2.36])
  for(const s of [-1,1]){
    railing(b,frame([x+2.385*s,-2.36],[x+2.385*s,2.36]),0,1.49,true)
    railing(b,frame([x-2.38,2.36*s],[x+2.38,2.36*s]),0,1.49,true)
    b.box('ivory',x+1.66,s>0?1.213:1.219,s*1.19,.268,.72,.215)
    b.box('ivory',x+1.65,1.41,s*.98,.248,.129,.68)
  }
  b.panel('mausoleumRail',g,.11,g.w-.11,.72,1.281,-.036,1.22)
  for(const z of [-2.34,0,2.34])for(const s of [-1,1]){
    b.post('iron',x+2.37*s,z,.076,.03,1.82,8)
    b.lathe('brass',x+2.37*s,1.83,z,[[0,.06],[.043,.12],[.107,.097],[.21,.03],[.252,0]],6)
  }
}

function pinnacle(b,x,z,y,h,r){
  b.lathe('gilt',x,y,z,[[0,r],[.41*h,r*.79],[.48*h,r*1.17],[.53*h,r*1.21],[.56*h,r*.73],[.91*h,r*.262],[h,.002]],6,1.27)
  for(let j=2;j<5;j++){
    const a=.36+j*.111
    b.lathe('gilt',x,y+a*h,z,[[0,.63*r],[.046,.98*r],[.096,.53*r]],5,1.14)
  }
}

export function sanctuary(b){
  // Six rises, U-shaped choir steps and the polygonal eastern altar.
  for(let i=0;i<6;i++){
    const a=81.95+i*.37,e=103.66-.035*i,w=11.35-i*.21
    b.box('block',(a+e)/2,i*.129,0,e-a,.132,w,.85)
    b.box('trim',a,i*.129+.075,0,.092,.061,w,.91)
  }
  const h=.78
  b.grid('choirFloor',18,14,(u,v)=>[83.905+19.58*u,h,10.1*(v-.5)],(u,v)=>[u*14.3,v*7.4],.91)
  const f=frame([95.72,-2.43],[95.72,2.43])
  b.prism('oakDark',f,0,f.w,h,2.11,-1.72,.0)
  b.prism('gilt',f,-.15,f.w+.15,2.08,2.24,-1.75,.13)
  b.panel('altar',f,0,f.w,1.09,7.78,.051,.96)
  for(const sign of [-1,1]){
    const g=frame([95.72,2.43*sign],[97.45,2.43*sign])
    b.panel('altarSouth',g,0,g.w,1.22,6.37,0,.83)
    b.prism('oak',g,0,g.w,h,1.245,-.083,.083)
  }
  for(let i=0;i<=7;i++){
    const c=f.w*i/7
    const [x,z]=f.plan(c,.085)
    const high=i===3||i===4
    b.post('gildedOak',x,z,.057,h,high?7.48:4.62,8,1.34)
    pinnacle(b,x,z,high?5.91:3.92,high?2.28:1.57,high?.121:.085)
    if(i<7){
      const a=f.sub(c,c+f.w/7)
      archivolt(b,a,a.w*.443,2.19,2.93,i===3?3.94:3.436,.126,.043,'gilt',12,1.27)
    }
  }
  const [x,z]=f.plan(f.w*.5,.126)
  pinnacle(b,x,z,6.72,1.681,.126)
  b.line('gilt',[x,8.04,z-.218],[x,8.04,z+.218],.042)
  for(const s of [-1,1]) {
    b.box('oakDark',91.11,h,s*4.74,12.6,.423,.5)
    b.box('oak',91.11,h+.39,s*4.98,12.6,.89,.132)
    for(let k=0;k<14;k++){
      b.box('oakDark',85+k*.926,h,s*4.72,.086,1.36,.476)
    }
  }
  b.box('limestone',90.53,h,0,1.27,.91,2.84)
  b.box('ivory',90.53,h+.91,0,1.44,.125,3.03)
  b.box('red',90.50,h+.568,0,1.389,.361,.778,.87)
  for(let i=0;i<6;i++){
    const p=[91.08,h+1.028,-1.24+i*.488]
    b.post('gilt',p[0],p[2],.046,p[1],p[1]+.336,7)
    b.post('ivory',p[0],p[2],.037,p[1]+.332,p[1]+.581,7)
    b.post('candle',p[0],p[2],.022,p[1]+.592,p[1]+.666,6)
  }
}
