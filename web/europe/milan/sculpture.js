// Close tier, Y in fractions of the statue height. Profiles and poses are
// fitted to the Fabbrica spire catalogue and the terrace film (352690805).
// They are interpretations of visible surfaces, not survey or scan meshes.
import {folds} from './screen-relief.js'
import {TAU,marble,trim,lintel,dark,CARVE,METAL,ATTIC_ROBE} from './stone.js'

const cos=Math.cos,sin=Math.sin,abs=Math.abs
const sides=[-1,1],dusk=0xb4a498,ivory=0xe9dfd3
function line(b,points,sizes,c=marble,n=6,k=1){
  b.sweep(points,sizes,c,CARVE,n,k)
}
function ellipses(b,rows,c=marble,n=12,ridge){
  const rings=rows.map(([y,w,d,x=0,z=0],i)=>Array.from({length:n},(_,j)=>{
    const a=j*TAU/n
    const p=[x+w*cos(a),y,z+d*sin(a)]
    if(ridge)ridge(p,i,a)
    return p
  }))
  b.skin(rings,c,CARVE)
}
function bead(b,x,y,z,w,h,d,c=marble,n=8){
  ellipses(b,[-1,-.64,0,.64,1].map(k=>{
    const r=Math.sqrt(Math.max(.002,1-k*k))
    return [y+k*h,w*r,d*r,x,z]
  }),c,n)
}
export function head(b,combat,beard,turn,watch=false,cropped=false){
  // Face front is Z+. Keep the brow, nose, cheek, philtrum and chin on
  // the same surface. The eyelids and lips follow that surface.
  b.at(0,0,0,turn,v=>{
    ellipses(v,[
      [.789,.039,.034,0,-.012],[.818,.035,.034,0,-.007],[.846,.031,.034,0,-.003],
      [.871,.033,.039,0,-.002],[.893,.038,.043,0,0]
    ])
    const skull=[
      [.847,.005,.013,.027],[.85,.019,.02,.03],[.856,.028,.029,.026],
      [.862,.034,.04,.016],[.868,.039,.049,.008],[.876,.043,.056,.003],
      [.884,.047,.058,.001],[.889,.049,.059,.001],[.894,.051,.06,.001],
      [.899,.052,.061,.001],[.905,.053,.061,.001],[.912,.053,.061,.001],
      [.918,.054,.062,.001],[.924,.054,.063,.001],[.931,.054,.064,.001],
      [.938,.053,.062,.001],[.949,.05,.06,-.001],[.962,.046,.055,-.002],
      [.975,.034,.044,-.005],[.984,.017,.026,-.006],[.986,.001,.001,-.007]
    ]
    const delta=[0,.001,.001,-.001,0,0,.001,.006,.016,.014,.009,.006,.005,.003,.001,0,0,0,0,0,0]
    const rings=skull.map(([y,w,d,z],i)=>Array.from({length:36},(_,j)=>{
      const a=j*TAU/36,x=w*cos(a),front=Math.max(0,sin(a)),ax=abs(x)
      const bump=(u,h,r,t)=>Math.exp(-(((ax-u)/r)**2+((y-h)/t)**2))
      const cheek=.0065*bump(.027,.899,.017,.017)
      const socket=.005*bump(.022,.914,.012,.006)
      const upper=.004*bump(.018,.923,.022,.005)
      const mouth=.0026*bump(.006,.877,.017,.01)
      const cleft=.0019*bump(.001,.884,.004,.004)
      return [x,y,z+d*sin(a)+front*(delta[i]*Math.exp(-((x/.007)**2))+cheek-socket+upper+mouth-cleft)]
    }))
    v.skin(rings,marble,CARVE)
    for(const s of sides){
      const p=(x,y,z)=>[s*x,y,z]
      line(v,[p(.008,.912,.061),p(.017,.915,.06),p(.026,.915,.057),p(.034,.912,.052)],[.0004,.002,.002,.0006],lintel,5)
      line(v,[p(.009,.911,.06),p(.018,.91,.059),p(.026,.91,.057),p(.033,.912,.052)],[.0003,.0012,.0014,.0003],ivory,5)
      line(v,[p(.006,.921,.065),p(.015,.924,.066),p(.026,.923,.062),p(.038,.919,.049)],[.001,.0025,.0028,.0008])
      bead(v,s*.022,.912,.056,.008,.0034,.0038,0xb5a799,6)
      bead(v,s*.007,.894,.064,.0044,.0038,.0054)
      bead(v,s*.006,.8915,.065,.0028,.0016,.0021,dusk,5)
      bead(v,s*.051,.902,.002,.008,.015,.009)
      line(v,[p(.055,.893,.004),p(.058,.9,-.002),p(.058,.91,0),p(.056,.913,.008),p(.053,.906,.009)],[.001,.003,.003,.002,.001],ivory)
    }
    line(v,[[-.016,.875,.058],[-.008,.877,.061],[0,.876,.062],[.008,.877,.061],[.016,.875,.058]],[.0004,.0024,.0021,.0024,.0004],ivory)
    line(v,[[-.015,.874,.058],[0,.873,.062],[.015,.874,.058]],[.0003,.0011,.0003],dusk,5,2)
    line(v,[[-.014,.873,.058],[0,.87,.061],[.014,.873,.058]],[.0004,.0029,.0004],marble,6,2)
    if(beard){
      for(let j=-4;j<=4;j++){
        const x=j*.009,z=.056-.0016*j*j
        if(beard==='short'){
          const low=.836+abs(x)*.48+.002*sin(2.13*j)
          line(v,[[x,.874,z],[x-.002,.866,z+.002],[x+.003,.856,z+.003],
            [x*.956,low,z-.002],[x*.832,low+.003,z-.009]],
            [.002,.005,.006,.005,.001],j%2?lintel:marble,6,2)
        }else line(v,[[x,.88,z],[x+.002,.857,z+.004],[x-.003,.835+abs(x)*.24,z+.004],[x*.66,.812+abs(x)*.85,z+.013]],
          [.003,.011,.008,.001],j%2?marble:lintel,6,2)
      }
    }
    if(combat)helmet(v,watch)
    else if(cropped)shortHair(v)
    else hair(v,beard)
  })
}
function hair(b,beard){
  // Locks turn over the crown, behind the ear and down into the nape.
  // The varying terminal heights stop the tips forming a straight fringe.
  ellipses(b,[[.896,.028,.023,0,-.033],[.922,.051,.041,0,-.026],[.953,.057,.06,0,-.007],
    [.98,.041,.055,0,-.008],[.993,.019,.029,0,-.011],[.994,.001,.001,0,-.01]],lintel,16)
  for(let j=0;j<19;j++){
    const a=1.55+j*TAU/19,dy=.006*sin(j*1.7)
    const t=sin(a),m=.88+.071*Math.max(0,t)+.007*cos(a*3.3)
    line(b,[
      [.015*cos(a),.982+dy,.021*sin(a)-.02],
      [.035*cos(a+.34),.979+dy,.042*sin(a+.34)-.011],
      [.051*cos(a-.181),.962+dy,.058*sin(a-.181)-.002],
      [.055*cos(a-.24),(m+.959)*.5,.064*sin(a-.24)-.001],
      [.053*cos(a+.006),m,.062*sin(a+.006)],
      [.045*cos(a+.19),m-.006,.058*sin(a+.19)]
    ],[.004,.012,.011,.009,.007,.001],j%3===0?lintel:marble,6,2)
  }
  for(const s of sides){
    const end=beard?.865:.821
    for(let k=0;k<4;k++){
      const x=s*(.058-.001*k*k),z=.019-.017*k
      line(b,[[x*.87,.941,z],[x,.927,z+.01],[x+.004,.902,z+.002],[x-.004,.884,z-.008],[x,.863,z+.002],[x*1.29,end+.009*k,-.02+z]],
        [.007,.011,.008,.009,.012,.0005],k%2?ivory:marble,5,2)
    }
  }
}
function helmet(b,watch){
  ellipses(b,[[.919,.053,.067],[.93,.059,.073],[.938,.062,.075],[.951,.06,.069],
    [.966,.052,.063],[.978,.034,.046],[.981,.015,.021],[.983,.001,.001]],lintel,20,(p,i,a)=>{
    p[1]+=.011*Math.max(0,sin(a))-.017*Math.max(0,-sin(a))
  })
  for(const s of sides){
    line(b,[[s*.05,.91,-.031],[s*.059,.928,.01],[s*.048,.935,.056],[s*.028,.938,.071],[0,.945,.078]],
      [.002,.006,.0065,.006,.004],ivory,7,2)
    line(b,[[s*.048,.927,.03],[s*.054,.91,.022],[s*.051,.889,.025],[s*.045,.872,.029]],
      [.008,.01,.008,.001],lintel)
    bead(b,s*.056,.927,.006,.007,.011,.01,ivory)
  }
  if(watch){
    // The diagonal ridge passes over the carved brow on the viewer's
    // left. No commander's crest can be seen in this pan.
    line(b,[[-.059,.912,.014],[-.053,.949,.039],[-.033,.976,.041],[-.012,.986,.032],[.014,.983,.011]],
      [.004,.011,.012,.009,.003],ivory,8,2)
    line(b,[[-.059,.918,.006],[-.047,.959,.021],[-.025,.979,.028],[-.002,.987,.019]],
      [.003,.007,.009,.002],lintel,6,2)
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      bead(b,-.052+.008*cos(a),.934+.009*sin(a),.042,.005,.005,.005,marble,6)
    }
    bead(b,-.052,.934,.044,.006,.006,.006,dusk,6)
  }else line(b,[[0,.97,.011],[0,.992,.01],[0,1.006,-.033],[0,.983,-.066],[0,.947,-.075],[0,.924,-.09]],
    [.009,.014,.018,.016,.011,.002],marble,6,2)
}
export function foot(b,s,x,z,combat,long){
  // The toe is wider than the heel. Advance the relaxed leg and swivel
  // its sandal outward, leaving the weight-bearing heel under its hip.
  b.at(x,0,z,s<0?-.168:.331,v=>{
    ellipses(v,[[0,.029,.062,0,.027],[.008,.032,.065,0,.027],[.018,.032,.066,0,.027],
      [.026,.029,.059,0,.023],[.042,.027,.036,0,.006],[.057,.025,.028],[.076,.022,.022]],marble,12)
    ellipses(v,[[0,.031,.065,0,.027],[.008,.033,.067,0,.027],[.012,.032,.067,0,.027]],lintel,12)
    if(long)return
    for(const d of [-1,1])line(v,[[.028*d,.015,.058],[.022*d,.03,.048],[0,.041,.034],[-.027*d,.037,.006],[-.03*d,.016,.0]],
       [.003,.0045,.005,.004,.002],ivory)
    if(combat)ellipses(v,[[.038,.026,.031],[.053,.032,.034],[.057,.032,.035],[.061,.026,.031]],lintel)
  })
}
function legs(b,combat,long,watch){
  for(const s of sides){
    const forward=s<0,x=watch?(forward?-.004:.076):forward?-.076:.058
    const z=watch?(forward?.069:-.075):forward?.029:-.039
    foot(b,s,x,z,combat,long)
    if(long)continue
    const kx=watch?(forward?-.038:.069):forward?-.066:.05
    const kz=watch?(forward?.061:-.014):forward?.067:.013
    ellipses(b,[[.037,.022,.021,x,z],[.069,.025,.029,x,z],[.081,.023,.027,x,z],
      [.127,.031,.042,(x+kx)*.5,z+(kz-z)*.19],[.168,.041,.051,(x+kx)*.5,z+(kz-z)*.34],
      [.203,.045,.056,kx,z+(kz-z)*.57],[.22,.041,.048,kx,z+(kz-z)*.71],
      [.242,.037,.039,kx,kz-.01],[.259,.037,.042,kx,kz],[.273,.036,.043,kx,kz],
      [.292,.043,.047,kx,kz-.003],[.321,.05,.055,kx,kz-.017],[.375,.056,.063,kx,.63*kz],
      [.421,.063,.076,s*.058+.01,.4*kz],[.493,.061,.078,s*.058+.01,.012]],marble,12,(p,i,a)=>{
        if(watch){
          const u=Math.max(0,Math.min(1,(p[1]-.055)/.2)),root=x+(kx-x)*u
          p[0]=root+(p[0]-root)*.811
          p[2]=z+(p[2]-z)*.921
          if(forward)p[1]+=.027*Math.exp(-(((p[1]-.277)/.065)**2))
        }
        if(i>2&&i<7)p[2]+=.004*Math.max(0,sin(a))**6
      })
    if(watch){
      // Visible right greave terminates well below the knee. The front
      // of the shin is a slim twist and a folded band rather than a tube.
      const leg=(t,dx,dz=0)=>[x+(kx-x)*t+dx,.052+.212*t,z+(kz-z)*t+dz]
      const band=leg(.536,0)
      ellipses(b,[[-.016,.033,.049],[-.007,.039,.054],[0,.037,.052],[.008,.04,.054],[.017,.035,.048]]
        .map(([a,w,d])=>[band[1]+a,w,d,band[0],band[2]]),lintel,16,(p,i,a)=>{
          p[1]+=.008*cos(a)+.004*sin(3*a)
        })
      for(const d of sides){
        line(b,[leg(.06,.002*d,.029),leg(.214,.018*d,.033),leg(.395,.026*d,.039),
          leg(.528,.031*d,.042),leg(.575,.013*d,.052),leg(.532,0,.059)],
          [.001,.002,.004,.005,.006,.003],ivory,6,2)
        line(b,[leg(.532,.001,.058),leg(.509,d*.014,.058),leg(.455,d*.024,.042),
          leg(.416,d*.02,.039)],[.005,.006,.004,.001],marble,5,2)
      }
      if(forward)bead(b,kx,.304,kz+.029,.024,.02,.012)
      continue
    }
    if(combat){
      const q=z+(kz-z)*.57
      ellipses(b,[[.057,.026,.031,x,z],[.098,.031,.035,x,z+(kz-z)*.092],
        [.153,.043,.05,(x+kx)*.5,z+(kz-z)*.255],[.198,.048,.057,kx,q-.006],[.208,.047,.055,kx,q],
        [.213,.051,.06,kx,q],[.22,.053,.06,kx,q],[.227,.048,.055,kx,q]],lintel,14,(p,i,a)=>{
          if(i>4)p[1]+=.02*sin(a)**4-.008*cos(a)*s
        })
      for(const d of [-1,1])line(b,[[x+.015*d,.054,z+.021],[x+.025*d,.091,z+.025],[kx+.034*d,.152,q+.026],[kx+.035*d,.205,q+.041],[kx,.232,q+.055]],
        [.002,.004,.004,.005,.001],ivory,5)
    }
  }
}
function dress(b,combat,long,watch){
  const hem=long?.033:watch?.336:combat?.355:.398
  const rows=[]
  const n=40
  for(let i=0;i<=13;i++){
    const t=i/13,x=.016*t-.009*(1-t),r=Math.sin(t*Math.PI)
    const w=(long?.15-.031*t:watch?.106-.013*t:.153-.041*t)-.006*r
    const d=(long?.107-.003*t:watch?.115-.029*t:.141-.042*t)+.009*r
    const y=hem+(.554-hem)*t
    const rings=[]
    for(let j=0;j<n;j++){
      const a=j*TAU/n,f=sin(a),g=cos(a),fr=Math.max(f,0)
      const phase=long?5.3*g+2.7*t-.7*sin(t*6):0
      const rise=watch?.011*g+.006*cos(a*4+.926):(long?.033:.015)*g+.012*cos(a*3+.765)-.012*fr
      const fold=sin((combat?10:8)*a+t*1.37+.52*sin(a*3)+phase*.34)
      const crimp=watch?.007*sin(a*12+t*.251):(.017+.006*cos(3*a))*(fold*.98+.34*sin(2*fold+a*7))*(1-.59*t)
      const valley=long?.018*fr*(.58-t*.24+r*.4)*cos(10.6*t+phase):0
      rings.push([x+(w+crimp)*g,y+rise*(1-t)+(i===0?.003:0),.011+(d+crimp)*f+valley])
    }
    rows.push(rings)
  }
  const inset=(r,scale,dy)=>r.map(([x,y,z])=>[x*scale,y+dy,z*scale])
  b.skin([inset(rows[0],.367,.006),inset(rows[0],.942,-.001),...rows],marble,CARVE)
  b.skin([inset(rows[0],1.018,.009),inset(rows[0],1.022,.013),inset(rows[0],.987,.019)],ivory,CARVE)
  if(watch){
    // Five long, overlapping lappets across the face of the skirt stand
    // proud of the turned hem. The small round-ended tabs hang over them.
    for(let j=-4;j<=4;j++){
      const angle=.424*j-.173
      const a=.121*sin(angle)-.006,z=.122*cos(angle)+.009
      b.at(a,0,z,angle,v=>{
        const y=.349+.011*sin(angle)+.004*cos(3*angle+.69)
        const panel=[[y,.022,.002],[y+.007,.026,.01],[y+.014,.026,.009],[y+.018,.025,.009],
          [y+.021,.026,.006],[y+.027,.026,.008],[.473,.023,.008],[.51,.024,.002]]
        ellipses(v,panel.map(([h,w,d])=>[h,w,d,.012*(h-y),-.059*(h-y)]),marble,10)
        ellipses(v,[[y+.01,.026,.01],[y+.015,.027,.011],[y+.019,.026,.01]],ivory,10)
        for(const s of sides)line(v,[[s*.023,y+.027,.002],[s*.023,.419,.003],[s*.021,.491,-.005]],
          [.002,.0018,.0014],lintel,5,1)
      })
    }
    for(let j=-6;j<=6;j++){
      const a=j*.29-.083
      b.at(.009+.119*sin(a),.004*cos(a*4),.014+.126*cos(a),a,v=>{
        ellipses(v,[[.476,.004,.006],[.479,.012,.008],[.486,.016,.009],[.498,.017,.011],[.518,.017,.008],[.529,.015,.002]],ivory,10)
        line(v,[[-.014,.503,.004],[-.013,.489,.006],[0,.481,.008],[.013,.49,.006],[.014,.505,.005]],
          [.001,.002,.002,.0018,.001],marble,5,2)
        if(j===2)bead(v,0,.501,.009,.009,.01,.005,lintel,7)
      })
    }
  }else if(combat){
    // Short pendent scale tabs above the longer pleated skirt.
    for(let i=0;i<16;i++){
      const a=TAU*(i+.5)/16
      const tab=[[.47,.004,.006],[.474,.014,.008],[.482,.021,.009],[.503,.023,.008],[.535,.021,.006]]
      b.at(.015+.121*sin(a),.008*cos(a*4),.009+.108*cos(a),a,v=>{
        ellipses(v,tab,ivory,8)
      })
    }
  }
  const torso=[
    [.495,.099,.079,.013,.003],[.517,.101,.086,.015,.003],[.536,.104,.092,.016,.006],
    [.554,.103,.089,.015,.006],[.572,.095,.085,.015,.003],[.593,.094,.085,.014,.002],
    [.615,.096,.088,.012,0],[.634,.098,.09,.01,0],[.65,.1,.092,.007,0],
    [.67,.106,.093,.005,0],[.689,.11,.095,.003,0],[.711,.119,.097,.001,0],
    [.734,.126,.099,-.002,0],[.754,.132,.096,-.004,-.001],[.77,.134,.091,-.005,0],
    [.788,.133,.081,-.005,0],[.802,.108,.065,-.003,-.002],[.812,.071,.05,-.002,-.004],
    [.82,.04,.039,0,-.004]
  ]
  ellipses(b,torso,marble,32,(p,i,a)=>{
    const y=p[1],k=1.8*cos(a),stretch=Math.max(0,sin(a))**2
    const tension=20*y-11-1.6*k-.39*k*k
    p[2]+=stretch*(.009*Math.sin(3.3*tension)+.004*cos(6*tension))*(i>1&&i<15?1:.17)
    p[0]+=.005*sin(a*6+9*y)
    p[1]+=cos(a)*.009
  })
  if(watch)ellipses(b,[[.505,.121,.121,.009,.009],[.516,.124,.126,.009,.009],
    [.529,.12,.124,.009,.009],[.536,.108,.098,.012,.008]],lintel,20)
  else if(combat)ellipses(b,[[.516,.114,.099,.016,.01],[.52,.118,.103,.016,.01],[.526,.116,.102,.016,.01],[.546,.111,.097,.016,.009],[.55,.112,.098,.016,.009],[.554,.109,.094,.016,.008]],lintel,18)
  // The cloth loops emerge from the belt, lie against the ribcage and
  // gather onto the fastening at the opposite shoulder.
  const stole=[]
  for(let j=0;j<=26;j++){
    const t=j/26,row=[]
    for(let i=0;i<=24;i++){
      const a=Math.PI*(.5-i/24),u=-sin(a),k=cos(a)
      const drape=watch?.231-.127*u-.114*u*u:.226-.047*u-.105*u*u-.043*u**3
      const y=watch?.802+.013*u-t*drape:.789+.011*u+.005*u*u-t*drape
      const p=t*19.1-.7*u-.47*u*u+sin(u*2+t*3)*.26
      const lobe=.009*sin(p)+.0026*sin(2*p)+.0012*sin(4*p)
      const width=watch?.109-.008*t:.129-.014*t+.005*u*t
      const depth=(watch?.085+.023*t:.105-.012*t)+.002*cos(5*t)+lobe
      row.push([(width+lobe)*u+.007*t,y,depth*k+(watch?.018:.008)])
    }
    stole.push(row)
  }
  const inner=row=>row.map(([x,y,z])=>[x*.927,y-.003,z*.812])
  b.skin([inner(stole[0]),...stole,inner(stole.at(-1))],ivory,CARVE,false)
  for(const index of [0,26]){
    const curve=stole[index].map(([x,y,z])=>[x,y+.002,z+.001])
    line(b,curve,curve.map((_,j)=>.002+.0035*Math.sin(Math.PI*j/24)),index?marble:ivory,6)
  }
  const pin=watch?[.094,.807,.055]:[.11,.789,.057]
  bead(b,...pin,.018,.019,.012,lintel)
  bead(b,pin[0],pin[1],pin[2]+.009,.012,.013,.006,ivory)
}
function guardMantle(b){
  // The gathered end falls from the right wrist into a roll by the knee.
  // Its opposite edge turns behind the calf. It does not meet the ground.
  const panels=[]
  for(let j=0;j<=14;j++){
    const t=j/14,row=[]
    for(let k=0;k<=28;k++){
      const u=k/28,a=2.542+u*3.471
      const wave=.009*sin(11*a+1.54*t)+.005*cos(19*a-.589*t)
      const low=.011+.156*Math.exp(-((u/.133)**2))+.159*u**3
      const top=.781-.175*Math.exp(-((u/.12)**2))
      const y=low+(top-low)*t
      const w=.159-.036*t+.017*sin(t*Math.PI)+wave-.039*u**3
      row.push([w*cos(a),y,.017+(.144+wave)*sin(a)-.016*t])
    }
    panels.push(row)
  }
  const inset=row=>row.map(([x,y,z])=>[x*.882,y+.005,z*.87])
  b.skin(panels,lintel,CARVE,false)
  b.skin(panels.map(inset),marble,CARVE,false)
  b.skin([panels[0],inset(panels[0])],marble,CARVE,false)
  for(const k of [0,28]){
    const seam=panels.map(row=>row[k])
    b.skin([seam,inset(seam)],marble,CARVE,false)
    line(b,seam,seam.map((_,j)=>.008+.003*sin(j*.31)),ivory)
  }
  for(let j=0;j<5;j++){
    const d=j*.009
    line(b,[[-.105,.604,.116-d],[-.142+d*.385,.59,.109-d],[-.149+d*.125,.554,.098-d],
      [-.154+d*.185,.298,.097-d],[-.151,.172,.098-d],[-.137,.156,.085-d],[-.128,.172,.082-d]],
      [.003,.009,.009,.007,.011,.008,.002],j%2?lintel:marble,6,2)
  }
}
function gatheredRobe(b){
  // The near edge of the toga crosses the tunic twice, first at the
  // collarbone, then by the hand that holds up the hem (Moser, b).
  for(let j=0;j<4;j++){
    const u=j*.013
    line(b,[[.083,.808,.067],[.052+u,.782,.098],[-.073+u,.682,.117],
      [-.113+u,.579,.097],[-.12+u,.506+.52*u,.072],[-.079+u,.491+.52*u,.047]],
      [.003,.012,.01,.013,.011,.001],j%2?marble:ivory,6,2)
    line(b,[[.109,.779,.073],[.097+u,.709,.091],[.071+u,.568,.114],
      [.036+u,.454,.124],[-.054+u,.214,.117],[-.075+u,.073,.122],
      [-.101+u,.046,.076]],[.005,.008,.01,.015,.014,.012,.002],j%2?marble:lintel,6,2)
    line(b,[[.109,.574,.108],[.147+u*.49,.599,.055],[.162,.54,.029],
      [.144,.4,.066],[.128-u,.182,.092],[.123-u,.07,.087]],
      [.004,.013,.017,.014,.009,.003],j%2?marble:ivory,6,2)
  }
}
function cloak(b,long,combat,mantle=false){
  // A folded mantle falls around the back of the arm. Its turnback has
  // its own inner face and hem, open along the moving leg.
  const outer=[]
  const base=long?.051:combat?.178:.263
  for(let j=0;j<=12;j++){
    const t=j/12,y=base+(.798-base)*t
    const row=[]
    for(let k=0;k<=25;k++){
      const a=2.808+3.587*k/25-.123*sin(t*4)+.158*cos(t*3.8+.45*k)
      const wave=.015*sin(a*9+2*t)+.007*cos(a*12-1.52*t)
      const radius=.139-.011*t+wave+.022*Math.sin(Math.PI*t)+.009*cos(4.2*t-.21*k)
      const edge=mantle?.108*t**3*Math.exp(-((k/6)**2)):0
      row.push([radius*cos(a),y+(1-t)*(.028*cos(5*a)+.121*cos(a))*(long?.26:1)-edge,.017+(.133+.016*(1-t)+wave)*sin(a)-.053*(1-t)])
    }
    outer.push(row)
  }
  b.skin(outer,lintel,CARVE,false)
  b.skin([outer[0].map(([x,y,z])=>[x*.957,y-.016,z*.945]),outer[0],outer[0].map(([x,y,z])=>[x*1.018,y+.011,z*1.021])],ivory,CARVE,false)
  for(const edge of [0,25])line(b,outer.map(row=>row[edge]),outer.map((_,i)=>i===12?.003:.011),marble,6)
}
export function hand(b,wrist,elbow,s,across,handle){
  let [x,y]=wrist.map((v,i)=>v-elbow[i])
  const len=Math.hypot(x,y)||1
  x/=len;y/=len
  if(across){x=.968;y=.25}
  const p=(u,v,z)=>[wrist[0]+x*u-y*v,wrist[1]+y*u+x*v,wrist[2]+z]
  // Fingers share the heel of the hand. Change the curvature for a
  // staff, a relaxed wrist at the thigh, and the hand on the mantle.
  const grip=handle?.014:across?.004:0
  line(b,[p(-.015,0,0),p(.006,0,0),p(.026,0,.003),p(.046,0,.003)],[.016,.019,.021,.011],marble,8,2)
  for(let i=0;i<4;i++){
    const v=(i-1.5)*.0093,tip=[.072,.081,.084,.079][i]
    line(b,[p(.023,v*.78,.007),p(.045,v,.011),p(.061,v*1.02,.006),p(tip-grip,v*.97,-.003-grip),p(tip-.002-grip,v*.897,-.009-grip)],
      [.0044,.0055,.005,.004,.001],ivory,5,1)
  }
  const d=across?1:s
  line(b,[p(.002,.009*d,.001),p(.019,.018*d,.002),p(.036,.028*d,.002),p(.047,.025*d,-.007),p(.049,.022*d,-.009)],
    [.009,.009,.007,.006,.001],marble,6)
}
function arms(b,type,pose,args,long){
  const watch=pose==='watch'
  const guard=type==='soldier'&&(pose==='hand'||watch)
  const staff=type==='banner'||type==='warrior'
  for(const s of sides){
    const j=s<0?0:2
    const shoulder=[s*(watch?.1:.114)-.003,.761,.002]
    let elbow=args[j].slice(),wrist=args[j+1].slice()
    const across=guard&&s<0
    if(across&&!watch){elbow=[-.156,.581,.034];wrist=[-.067,.627,.122]}
    else if(guard&&!watch){elbow=[.144,.612,-.023];wrist=[.142,.464,-.005]}
    else if(abs(wrist[0])<.119&&wrist[2]<.12)wrist[2]=.115
    if(staff&&s<0)wrist=[-.166,pose==='scepter'?.824:.586,.134]
    const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
    const upper=mix(shoulder,elbow,.33),lower=mix(shoulder,elbow,.77)
    upper[0]+=.006*s
    const p=mix(elbow,wrist,.26),q=mix(elbow,wrist,.69)
    p[2]+=.007
    if(abs(q[0])<.103&&q[2]<.108)q[2]=.113
    const shoulderTop=[s*.097,.793,-.008]
    line(b,[shoulderTop,shoulder,upper,lower,elbow,p,q,wrist,mix(wrist,q,-.17)],
      [.021,.048,.046,.032,.03,.032,.022,.017,.013],marble,10,2)
    const sleeve=long?.87:guard?.31:.5
    const band=mix(shoulder,elbow,sleeve),k=long?.049:.046
    line(b,[shoulderTop,shoulder,mix(shoulder,elbow,sleeve*.64),band,mix(shoulder,elbow,sleeve+.04)],
      [.024,.053,.052,k,.033],ivory,9,2)
    line(b,[mix(shoulder,elbow,sleeve-.106),mix(shoulder,elbow,sleeve-.048),band],[k-.001,k+.006,k-.002],lintel,9)
    if(s>0&&(pose==='borea'||pose==='cyprian')){
      const [x,y,z]=wrist
      b.at(x,y,z,0,v=>hand(v,[0,0,0],[.038,.076,-.037],s,false,true),1,1,1.12)
    }else if(pose==='mantle'&&s>0){
      const [x,y,z]=wrist
      b.at(x,y,z,0,v=>hand(v,[0,0,0],[.071,.029,-.036],s,false,false),.91,1,1)
    }else if(across&&watch){
      const [x,y,z]=wrist
      b.at(x,y,z,0,v=>hand(v,[0,0,0],elbow,s,true,false),1.06,1.167,1.14)
    }else hand(b,wrist,elbow,s,across,staff&&s<0)
  }
  if(staff){
    b.rod([-.146,.016,.112],[-.166,1.154,.137],.009,dark,8,.006,METAL)
    if(type==='banner')for(let j=0;j<3;j++)b.box(-.015,1.132-j*.045,.137,.309,.032,.014,dark,METAL)
  }
  if(type==='reader'){
    for(const s of sides)b.at(.018,.646,.174,s*.198,v=>{
      v.box(.046*s,0,0,.092,.123,.023,lintel,CARVE)
      v.box(.046*s,0,.012,.096,.128,.006,ivory,CARVE)
    })
  }
}
export function wings(b){
  for(const s of sides){
    const p=(x,y,z)=>[x*s,y,z]
    line(b,[p(.036,.678,-.057),p(.101,.749,-.119),p(.123,.899,-.154),p(.194,.963,-.192),p(.257,1.026,-.207)],
      [.014,.047,.048,.025,.002],marble,8,2)
    for(let j=0;j<12;j++){
      const t=j/11,r=.102*Math.sin(t*2.94)
      const tip=p(.335-.107*t+r*.49,1.168-.445*t,-.253+t*.195)
      const a=p(.11,.834-.124*t,-.116)
      const m=p(.182+.038*(1-t),.967-.249*t,-.176+.061*t)
      const q=tip.map((u,i)=>m[i]+.64*(u-m[i]))
      line(b,[a,m,q,tip],[.016,.031,.022,.001],marble,7,2)
      line(b,[a,[m[0],m[1],m[2]+.029],[q[0],q[1],q[2]+.022],tip],[.002,.005,.003,.0007],ivory,5)
    }
    for(let j=0;j<9;j++){
      const t=j/8
      line(b,[p(.064,.735,-.075),p(.14,.831-.114*t,-.087),p(.243-.041*t,.986-.26*t,-.124+.068*t)],
        [.01,.022,.001],ivory,6,2)
    }
  }
}
function garden(b,pose){
  const bloom=(x,y,z,r)=>{
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      bead(b,x+r*.611*cos(a),y+r*.611*sin(a),z,r*.487,r*.49,r*.528,marble,6)
    }
    bead(b,x,y,z+r*.257,r*.461,r*.47,r*.573,ivory,7)
  }
  if(pose==='wreath'){
    const p=a=>[.112+.126*cos(a),.743+.126*sin(a),.167+.027*sin(a)]
    for(let j=0;j<15;j++){
      const a=j*TAU/15
      b.rod(p(a),p(a+TAU/15),.019,lintel,5,.019,CARVE)
      bloom(...p(a),.028)
    }
  }else if(pose==='bouquet'||pose==='sprig'){
    const low=pose==='bouquet'
    const handle=low?[-.107,.56,.164]:[.117,.963,.142]
    for(let i=-2;i<=2;i++){
      const t=low?[-.112+.039*i,.454+.011*i*i,.172-.01*i]:[.138+.031*i,.864+.022*i,.174+.013*i]
      b.rod(handle,t,.009,lintel,5,.006,CARVE)
      bloom(...t,.031)
    }
    line(b,[handle,low?[-.124,.671,.145]:[.147,1.013,.146],low?[-.175,.731,.163]:[.118,1.057,.159]],
      [.014,.011,.002],marble,6)
  }
}
// Lower walk, profiles on the two sides of Zairon 2 and the east
// side in Moser c. Heights are fractions of the existing 1.287 m
// figure. Keep the hidden shoulder, back and heads as estimates.
// The lower terrace photographs see the right side of the long robe
// and the opposite sides of the two shorter mantles. Work in the
// statue frame, with the slab at y=0 and the carved chest towards +Z.
// Vary the section of the cloth itself. Leave its outline free below
// each wrist, so the photographed creases do not form separate rods.
function lowerStatue(b,pose){
  const first=b.p.length
  if(pose==='lowCloak')helmetedFigure(b)
  else if(pose==='lowRobe')gatheredFigure(b)
  else shortMantleFigure(b)
  folds(b,pose,first,b.p.length)
  if(pose==='lowCloak'){
    ellipses(b,[[.775,.062,.048,.005,-.07],[.862,.038,.037,.006,-.055]])
    b.at(.006,.024,-.039,0,v=>head(v,true,false,-.26,true),1.033,1.014,.933)
    line(b,[[.005,.985,-.064],[.012,1.049,-.072],[.017,1.091,-.055],
      [.024,1.116,-.046],[.013,1.123,-.033]],[.017,.031,.027,.017,.006],lintel,9,2)
  }else if(pose==='lowShawl'){
    b.at(0,-.008,.007,0,v=>head(v,false,false,.182,false,true),.982,.974,1.021)
  }else{
    b.at(-.005,-.024,-.017,0,v=>head(v,false,false,.218,false,true),1,.968,.934)
  }
}


// Close the opening over the shoulders and carry the pair of small
// rolled edges back under the neck. The drop is deepest at the chest.
function collar(b,h,x,z,w,d,drop){
  const bands=[
    [-.047,w*.63,d*.68],[-.024,w*.94,d*.93],[-.015,w,d],
    [-.008,w*.97,d*.96],[-.003,w*.85,d*.9],[-.004,w*.766,d*.838],
    [.006,w*.746,d*.793],[.007,w*.663,d*.731],[.003,.028,.023]]
  ellipses(b,bands.map(([y,r,t])=>[h+y,r,t,x,z]),ivory,36,(p,i,a)=>{
    const front=Math.max(0,sin(a)),fold=Math.max(0,1-i/8)
    p[1]-=drop*(.39+.61*Math.sqrt(fold))*front+.012*fold*cos(a)**2
    p[2]+=.0035*crease(5*a+.4)*fold
  })
}

// FZ2, at x=40.585. The diagonal folds dip under the right elbow,
// then climb to the other shoulder. The far hand projects past the
// robe, visible as an isolated light contour in this side view.
function gatheredFigure(b){
  foot(b,-1,-.044,-.023,false,true)
  foot(b,1,.038,-.034,false,true)
  const body=[
    [.034,.074,.046,.003,-.009],[.047,.082,.052,.003,-.006],[.094,.081,.056,.006,-.003],
    [.175,.079,.052,.005,.001],[.232,.087,.061,.003,.011],[.294,.093,.066,.001,.01],
    [.388,.091,.056,.002,.0045],[.512,.082,.051,-.004,.001],[.586,.091,.059,-.01,-.011],
    [.678,.094,.048,-.017,-.027],[.733,.092,.048,-.021,-.041],
    [.774,.071,.04,-.013,-.046],[.816,.028,.031,0,-.024]]
  ellipses(b,body,marble,32,(p,i,a)=>{
    const r=.005*crease(11*a+1.1*sin(a*3.)+p[1])
    p[0]+=r*cos(a);p[2]+=r*sin(a)
    if(i<4)p[1]+=.006*cos(5*a)
  })
  // Sweep the material around to the back. Each row is a ring
  // rather than a flat apron ending in an open edge at the side.
  const cloth=[]
  for(let k=0;k<=60;k++){
    const v=k/60
    cloth.push(Array.from({length:48},(_,j)=>{
      const a=TAU*j/48,c=cos(a),s=sin(a)
      const front=Math.max(0,s),left=Math.max(0,-c)
      const d=raised(v,.728)
      const h=.069+.017*c+.043*(1-front)+.029*c*c
      const neckline=.772+.007*c-.141*front+.005*cos(a*4)
      const reach=.043*d+.113*v*v
      const y=h+(neckline-h)*v+reach*(c-.174*s)*d+.014*d*sin(4.7*a+v*1.67)
      const low=.5+.5*cos(7.36*y-1.96)
      const mid=Math.exp(-(((y-.512)/.099)**2))
      const high=Math.min(1,Math.max(0,(y-.55)/.2))
      const fold=TAU*(v*(8.3+.58*s)+.291*sin(a*2.+.2)-.246*left)
      const ridges=.003*crease(9*a+2*v)
      const r=(.003+.006*d+.004*mid)*crease(fold)+ridges
      const x=(.079+.014*low+.014*mid+.005*high+r)*c-.017*high
      const ankle=Math.max(0,1-y/.216)
      const z=-.004+.035*low-.058*high+.007*mid-.033*ankle+(.05+.009*low+.006*mid+r)*s
      const edge=Math.max(0,(v-.924)/.076)
      return [x*(1-.295*edge),y,z-.006*edge*s]
    }))
  }
  b.skin(cloth,ivory,CARVE)
  // Vertical folds from the neck down into the diagonal sash.
  ellipses(b,[[.553,.062,.043,-.002,-.016],[.62,.083,.052,-.006,-.024],
    [.713,.092,.047,-.019,-.042],[.765,.085,.041,-.015,-.049],
    [.778,.073,.035,-.013,-.046],[.79,.048,.031,-.008,-.032],
    [.803,.029,.026,-.005,-.028]],marble,36,(p,i,a)=>{
    p[1]-=.038*Math.max(0,sin(a))**2
    p[2]+=.005*cos(12*a+5*p[1])
  })
  // Carry the diagonal folds from the shoulder down to the inside
  // of the bent elbow, clear of the hand.
  mantleSheet(b,(u,v)=>{
    const a=-1.26+2.614*u,f=raised(u,.737)
    const h=.521+.074*u-.019*f
    const r=.006*crease(TAU*(4.86*u+.874*v-.226*f))
    const y=h+(.734-.005*f+.023*sin(3.1*u)-h)*v
    return [-.01+(.097-.046*v**4+r)*sin(a)-.009*v*(1-u),
      y,-.028-.016*v+(.074-.013*v+r)*cos(a)+.024*f*raised(v,.62)]
  },28,16)
  collar(b,.79,-.011,-.039,.086,.071,.058)
  // A lock behind the ear covers the upper edge of the mantle.
  for(const s of sides)for(let i=0;i<4;i++){
    const x=s*(.038-.008*i),z=-.061-.007*i
    line(b,[[x,.879,z+.01],[x*1.13,.844,z+.002],[x*1.31,.821,z-.004],
      [x*1.43,.785,z-.006],[x,.758,z+.006]],[.009,.012,.011,.012,.002],i%2?marble:lintel,6,3)
  }
  const elbow=[-.113,.612,-.023],wrist=[-.123,.571,.043]
  line(b,[[-.059,.754,-.057],[-.101,.733,-.045],[-.115,.667,-.033],
    elbow,[-.121,.581,.013],wrist],[.031,.044,.041,.034,.036,.022],marble,11,4)
  for(let j=0;j<4;j++){
    const t=j/4
    const at=u=>[-.12,.595-.027*u,-.009+.056*u]
    line(b,[at(t),at(t+.23),at(t+.32)],[.032,.035-.006*t,.023],ivory,11,1)
  }
  hand(b,wrist,[-.135,.539,.0],-1,false,true)
  const far=[.099,.511,.073]
  line(b,[[.041,.744,-.055],[.082,.704,-.046],[.096,.597,-.027],
    [.099,.531,.034],far],[.034,.038,.031,.028,.018],marble,11,3)
  hand(b,far,[.137,.525,.032],1,false,true)
  line(b,[[.079,.504,.055],[.09,.513,.079],[.113,.522,.094]],[.014,.013,.011],marble,9)
  bead(b,.114,.522,.094,.012,.013,.013,lintel)
}

// FZ2, at x=49.015. The long return of the cloak runs down behind
// the bare knee. Its folded point, not the leg, meets the rear corner
// of the slab. Only the near shoe and the edge of the far knee show.
function helmetedFigure(b){
  for(const s of sides){
    const near=s>0,x=near?.054:-.019,z=near?-.027:-.073
    foot(b,s,x,z,true,false)
    const leg=[
      [.044,.022,.027,x,z],[.074,.023,.026,x,z-.006],
      [.125,.028,.034,x,z-.014],[.162,.035,.038,x,z-.022],
      [.21,.037,.037,x-.001,z-.014],[.259,.033,.034,x+.005,z-.011],
      [.291,.034,.038,x+.006,z-.005],[.336,.039,.043,x+.002,z+.001],
      [.432,.048,.049,x,z-.006]]
    ellipses(b,leg,marble,18)
    for(let j=0;j<3;j++){
      const h=.07+j*.023,r=.026+j*.003
      ellipses(b,[[h,r,r+.002,x,z-.006-j*.003],[h+.003,r+.003,r+.007,x,z-.006-j*.003],
        [h+.017,r+.004,r+.008,x,z-.008-j*.003],[h+.022,r,r+.005,x,z-.009-j*.003]],ivory,18)
    }
  }
  // The tunic flares out below the belt. The pleats fade into the
  // overlapping scallops above it and bend towards the free hand.
  const trunk=[
    [.329,.082,.045,-.002,-.024],[.336,.095,.059,-.002,-.029],
    [.352,.102,.064,-.002,-.03],[.41,.095,.064,-.002,-.037],
    [.495,.094,.063,0,-.035],[.563,.082,.063,0,-.038],
    [.596,.078,.062,-.003,-.04],[.65,.09,.067,0,-.041],
    [.734,.109,.072,.002,-.043],[.796,.084,.054,.006,-.056],
    [.831,.053,.047,.006,-.052],[.862,.032,.029,.006,-.045]]
  ellipses(b,trunk,marble,56,(p,i,a)=>{
    if(i>6)return
    const u=p[1]-.32,r=(.006-.016*u)*crease(a*14+u*3+.213*sin(a*7))
    p[0]+=r*cos(a);p[2]+=r*sin(a)
    if(i<4)p[1]+=(i<3?.022:.01)*cos(a-.06)
  })
  ellipses(b,[[.565,.086,.066,0,-.037],[.572,.09,.069,0,-.036],
    [.624,.086,.064,0,-.037]],ivory,58,(p,i,a)=>{
    if(i!==2)p[1]+=.019*cos(a*10)-.007*sin(a)
  })
  const elbow=[.119,.565,-.036],wrist=[.102,.467,.006]
  line(b,[[.072,.754,-.056],[.112,.706,-.056],elbow,[.114,.531,-.008],wrist],
    [.039,.038,.035,.032,.02],marble,12,3)
  line(b,[[.118,.52,-.005],[.106,.481,.003],wrist],[.032,.033,.024],ivory,12)
  hand(b,wrist,elbow,1,false,false)
  // The collar rolls over the breast and returns to the neck.
  // Carry the diagonal bands over the elbow before tucking them
  // into the hanging rear part of the cloak.
  const cloth=[]
  for(let k=0;k<=34;k++){
    const v=k/34,q=.5-.5*cos(v*Math.PI),tip=q**6
    cloth.push(Array.from({length:48},(_,j)=>{
      const a=TAU*j/48,c=cos(a),s=sin(a),front=Math.max(0,s)
      const h=.613-.094*c-.035*s+.016*cos(a*3.)
      const collar=.87-.062*front-.003*c
      const y=h+(collar-h)*q-.037*front*raised(q,.93)
      const r=.006*crease(TAU*(4.27*q-.38*c-.08*sin(3.2*a)))+.0023*cos(7*a-.27)
      const upper=.5-.5*cos(q*Math.PI)
      const x=(.137+.012*raised(q,.68)-.003*upper+r*(1-tip)-.086*tip)*c
      const z=-.053+(.067+.023*front+.009*upper-.034*tip+r*(1-tip))*s+.002*tip
      return [x+.004,y,z]
    }))
  }
  b.skin(cloth,ivory,CARVE)
  collar(b,.873,.005,-.046,.087,.076,.061)
  // The outer fold hides the other elbow. Keep it against the tunic
  // within the recorded contour, under the diagonal fold.
  line(b,[[-.073,.793,-.056],[-.099,.724,-.039],[-.108,.649,-.035],
    [-.086,.604,-.019],[-.018,.631,.012]],[.035,.035,.026,.026,.02],marble,11,3)
  hand(b,[-.018,.631,.012],[-.089,.597,-.019],-1,true,true)
  // The lower rear corner forms two angled returns, one of which
  // rests on the plinth. Use a full rounded section at the edge.
  const rear=[]
  for(let k=0;k<=22;k++){
    const v=k/22
    rear.push(Array.from({length:44},(_,j)=>{
      const a=TAU*j/44,c=cos(a),s=sin(a),side=Math.max(0,c)
      const f=.004*crease(11*a+.818*v)+.004*cos(4*a-2*v)
      const h=.033+.051*Math.max(0,s)+.029*(1-side)+.034*cos(3*a+.262)-.024*side
      const y=Math.max(.003,h)+(.763-Math.max(.003,h))*v
      return [(.091+.023*v+f)*c+.016,y,
        -.083-.003*v+(.023+.01*v+.012*side+f)*s+.018*side]
    }))
  }
  b.skin(rear,marble,CARVE)
  mantleSheet(b,(u,v)=>{
    const r=.003*crease(TAU*(1.87*u+.017*v)),f=raised(u,.763)
    const y=.014+.098*u+(.217-.024*u)*v-.021*f
    return [.06+.056*u+.013*f+.008*v,y,-.102+.059*u-.019*v-.002*f+r]
  },17,12)
}

// FMc. A short shoulder wrap and two vertical folds draw together
// below the wrist. The silhouette pinches in above the ankles.
function shortMantleFigure(b){
  foot(b,-1,-.025,.019,false,true)
  foot(b,1,.036,.014,false,true)
  const body=[
    [.029,.05,.038,.004,.012],[.05,.067,.042,.008,.012],
    [.081,.069,.045,.007,-.011],[.151,.073,.054,.005,-.008],
    [.231,.076,.064,.004,.001],[.313,.079,.076,-.001,.006],
    [.416,.091,.073,-.006,.011],[.484,.085,.071,-.007,.01],
    [.566,.084,.063,-.009,.007],[.668,.096,.065,-.007,.008],
    [.723,.101,.061,-.006,.009],[.77,.084,.048,-.004,.001],[.786,.046,.034,-.002,.002],[.802,.03,.031,0,.006]]
  ellipses(b,body,marble,56,(p,i,a)=>{
    const r=(i>=10?.001:.0071)*crease(10*a+.61*sin(a*5.)+p[1]*3.612)
    p[0]+=r*cos(a);p[2]+=r*sin(a)
    if(i<4)p[1]+=.008*cos(a*5)
  })
  const cloth=[]
  for(let k=0;k<=23;k++){
    const v=k/23,t=v**14
    cloth.push(Array.from({length:48},(_,j)=>{
      const a=TAU*j/48,c=cos(a),s=sin(a),front=Math.max(0,s)
      const h=.417-.034*c+.029*s+.019*cos(4*a+.14)
      const hi=.796-.03*front+.003*cos(a*3)
      const r=.0065*crease(10*a-3.36*v+.57*cos(a*3))
      const x=(.131+.007*raised(v,1.23)-.014*v**3-.078*t+r*(1-t))*c
      const z=(.087-.013*v**3-.04*t+r*(1-t))*s
      return [x-.006,h+(hi-h)*v,z+.006-.018*v+.017*t]
    }))
  }
  b.skin(cloth,ivory,CARVE)
  collar(b,.795,.001,-.002,.077,.072,.024)
  // The low sweep turns inwards and is gathered by the far hand.
  mantleSheet(b,(u,v)=>{
    const f=raised(u,.844),r=(.004+.004*v)*crease(TAU*(2.82*u-.23*v))
    const h=.183+.085*u-.043*f
    return [-.061+.051*u+.023*v-.034*f*raised(v,.84),h+(.501-h)*v,
      .018+.021*f+.056*v+r]
  },20,17)
  const elbow=[.103,.535,-.02],wrist=[.106,.514,.064]
  line(b,[[.058,.749,-.02],[.089,.697,-.024],[.099,.619,-.018],elbow,
    [.111,.526,.02],wrist],[.033,.04,.032,.03,.026,.02],marble,12,3)
  hand(b,wrist,[.131,.549,.041],1,false,true)
  const far=[-.087,.444,.087]
  line(b,[[-.081,.693,.008],[-.102,.569,.017],far],[.042,.037,.022],marble,12,3)
  hand(b,far,[-.117,.527,.031],-1,false,true)
}

function shortHair(b){
  // Close to the skull at the temple, deepening only at the nape.
  // Curl the ends under instead of leaving isolated strands.
  ellipses(b,[[.867,.022,.019,0,-.048],[.876,.049,.028,0,-.043],
    [.913,.059,.041,0,-.029],[.943,.06,.062,0,-.007],
    [.961,.056,.065,0,-.004],[.981,.043,.056,0,-.006],
    [.992,.022,.034,0,-.005],[.994,.001,.001,0,-.007]],lintel,28)
  for(let j=0;j<22;j++){
    const a=TAU*j/22,f=sin(a),h=.89+.051*Math.max(0,f)+.021*f-.004*cos(3*a)
    line(b,[[.005+.012*cos(a),.99,.016*sin(a)],
      [.041*cos(a-.246),.979,.054*sin(a-.246)],
      [.055*cos(a-.067),.959,.062*sin(a-.067)-.006],
      [.059*cos(a+.1),h*.66+.318,.061*sin(a+.1)-.008],
      [.055*cos(a+.31),h,.055*sin(a+.31)-.013],
      [.045*cos(a+.11),h+.005,.049*sin(a+.11)-.005]],
      [.001,.006,.0056,.0043,.0041,.0006],j%3?marble:lintel,6,2)
  }
}

// A broad sheet with a returned edge. The seam has constant thickness,
// but the distance between folds goes to zero at the gathering hand.
// u runs across the body, v from the lower to the upper hem.
function mantleSheet(b,at,n=32,m=27){
  const cloth=[]
  for(let j=0;j<=n;j++){
    const front=[]
    for(let k=0;k<=m;k++)front.push(at(j/n,k/m))
    cloth.push(front.concat(front.slice().reverse().map(([x,y,z])=>[x,y,z-.006])))
  }
  b.skin(cloth,ivory,CARVE)
}
const raised=(a,k)=>Math.pow(Math.max(.0001,sin(a*Math.PI)),k)
function crease(a){return .77*cos(a)+.23*cos(2*a+.736)}
function northMantle(b,youth){
  // The low point on G53 lies to the right of the saint, well below
  // his left hand. On G52 the free end has blown beyond the knee.
  mantleSheet(b,(u,v)=>{
    const f=raised(u,.854),s=sin(u*Math.PI),wave=u+(youth?.091:.132)*s
    const x=youth?-.147+.225*u+.018*v*(1-u):-.156+.242*u+.011*v
    const low=(youth?.335:.389)+(youth?.121:.073)*u-(youth?.112:.255)*sin(wave*Math.PI)
    const high=(youth?.617:.728)-(youth?.11:.208)*u-(youth?.113:.08)*sin(Math.PI*u)
    const y=low+(high-low)*v+.013*f*sin(4.6*v+.349+u*4.52)-.009*v
    const phase=TAU*(v*(youth?2.39:3.671)+.112*s+.112*sin(v*6.74+u*3.12))
    const face=.027+(youth?.09:.108)*f+(youth?.134:.143)*u
    const fold=(.0025+.016*f)*crease(phase)+.006*f*sin(4.7*u+8.7*v)
    return [x-.014*s*(1-v),y,face+fold+.006*f*(1-v)-.018*v*v*f]
  },38,youth?29:39)
  mantleSheet(b,(u,v)=>{
    // The upper edge returns into the collar. Drape over the near arm
    // with the deep end of the folds to the right of each figure.
    const f=raised(u,.664)
    const lo=youth?.529+.228*u-.048*f:.689+.014*u-.092*f
    const hi=.795+.019*f-(youth?.026:.021)*raised(u+.048,.97)
    const y=lo+(hi-lo)*v+.011*f*sin(4.2*u+4.17*v)
    const x=-.15+.3*u+.032*cos(TAU*u)*(.5-u)*v-.011*f*f
    const rib=crease(TAU*((youth?3.226:2.497)*v+.39*u-.277*f+.127*sin(4.4*v+2.33*u)))
    const depth=.012+.106*f+.012*raised(u+.12,.66)+(.001+.016*f)*rib
    return [x,y,depth-.005*v-(v**7)*(.011+.043*f)]
  },42,34)
  mantleSheet(b,(u,v)=>{
    // Wrap the tail over the left forearm and bring the inside edge
    // round behind the hand. Pinch its top, leave the lower edge free.
    const bottom=youth?.187:.09
    const y=bottom+(.487-bottom)*v+.067*u+.02*sin(u*5.73+1.3*v)*(1-v)
    const drift=youth?.047*sin(Math.PI*v)-.04*v:.032*sin(6.47*v)-.027*v
    const x=(youth?.114:.108)+u*(youth?.105:.087)+drift-.035*v*u
    const z=.103-.177*u+.024*sin(4.32*v)+.074*v*v+.017*crease(17.*u+4.87*v)
    return [x,y,z]
  },29,21)
}

// G52 and G53, Veneranda Fabbrica's individual catalogue photographs.
// Work from the silhouettes, without wrapping a picture around a statue.
// The folds turn continuously towards the unphotographed rear surface.
function northPortrait(b,type,pose,args){
  const youth=pose==='borea',turn=youth?.836:.618
  legs(b,false,!youth,false)
  const rows=youth?
    [[.298,.129,.099,-.012,.011],[.319,.138,.108,-.009,.015],[.402,.14,.096,-.004,.016],
     [.473,.117,.084,.002,.012],[.504,.104,.086,.006,.016],[.534,.099,.078,.004,.014],
     [.555,.106,.084,.003,.012],[.592,.1,.079,.004,.009],[.665,.118,.082,.001,.007],
     [.741,.126,.091,-.002,.003],[.788,.124,.083,-.005,0],[.813,.109,.069,-.006,-.002],
     [.828,.066,.048,0,0],[.834,.034,.029]]:
    [[.018,.11,.097,-.014,.023],[.032,.142,.121,-.014,.024],[.062,.152,.127,-.012,.025],
     [.122,.142,.117,-.011,.028],[.185,.137,.111,-.007,.031],[.243,.135,.111,-.004,.028],
     [.305,.136,.113,-.004,.022],[.357,.141,.116,-.003,.018],[.43,.132,.1,.003,.021],
     [.482,.116,.086,.012,.012],[.511,.104,.084,.012,.012],[.55,.101,.084,.008,.007],
     [.609,.104,.081,0,.009],[.67,.117,.088,.003,.012],[.753,.131,.084,-.003,.007],
     [.785,.139,.082,-.005,.002],[.811,.113,.069,-.004,-.002],[.836,.041,.04]]
  const pleat=(p,i,a)=>{
    const front=Math.max(0,sin(a)),h=p[1]
    const tuck=Math.max(0,1-abs(h-.534)*22.)
    const t=youth?(.533-h)*5.22:(.55-h)*1.94
    const shift=front*(sin(h*10.+.7)+.62*cos(a*2+h*3.1))
    const r=youth?.0087:.0115
    const dr=r*(.63+.57*Math.min(1,abs(t))+tuck*.33)*
      (sin(a*9.+shift+.96*t)+.357*cos(a*16.-t*2.3))
    p[0]+=dr*cos(a)
    const chest=Math.max(0,Math.min(1,(h-.641)*14))
    p[2]+=dr*sin(a)*(1.-chest*.66)+front*(.013*sin(h*34.+3.4*cos(a))*(1.-tuck)*(1.-chest)-.032*chest)
    if(youth&&i<4)p[1]+=(1-i/4)*(.019*sin(a*4-.512)+.017*cos(a)-.036*front)
    if(!youth&&i>2&&i<11)p[1]+=.014*cos(2*a+i*.425)*front
  }
  ellipses(b,rows,marble,56,pleat)
  // A heavy band over the shoulder, doubled where it comes up from
  // the hip and caught again in the hand. Its outlines differ at the hem.
  const drape=youth?[
    [.112,.117,.048,.036,-.077],[.139,.13,.059,.029,-.089],[.172,.141,.064,.016,-.063],
    [.283,.142,.079,.025,-.042],[.384,.151,.081,.021,-.037],[.511,.151,.076,.013,-.031],
    [.624,.161,.077,-.002,-.031],[.706,.161,.081,-.005,-.022],[.807,.128,.056,-.004,-.018],
    [.829,.076,.063,0,-.009],[.835,.034,.03,0,0]]:[
    [.184,.136,.089,.037,-.022],[.216,.167,.107,.026,-.017],[.273,.157,.112,.021,-.014],
    [.345,.166,.111,.011,-.015],[.431,.149,.101,.004,-.01],[.541,.149,.079,.002,-.026],
    [.666,.166,.078,-.003,-.022],[.763,.153,.08,-.006,-.014],[.808,.124,.063,-.004,-.014],
    [.824,.068,.063,0,-.005],[.83,.026,.032,0,0]]
  ellipses(b,drape,ivory,48,(p,i,a)=>{
    const r=.011*sin(8*a+i*.518)+.005*cos(15*a+i)
    if(youth){
      p[1]=Math.max(.014,p[1]+.029*(1-i/10)*sin(3*a+.44)+.059*cos(a)*Math.max(0.,.6-p[1]))
    }else p[1]+=.061*cos(a)*Math.max(0,1-i/8)+.023*(1.-i/10)*sin(a*2+i*.276)
    p[0]+=r*cos(a);p[2]+=r*sin(a)
  })
  northMantle(b,youth)
  arms(b,type,pose,args,!youth)
  head(b,false,!youth,turn)
  if(!youth)return
  // The curls lift off the temples rather than ending at helmet height.
  b.at(0,-.003,0,turn,v=>{
    for(let j=0;j<18;j++){
      const a=j*TAU/18,h=.958+.011*sin(j*3.84)
      const p=(x,y,z)=>[(.056+x)*cos(a)-z*sin(a),h+y,(.061+x)*sin(a)+z*cos(a)]
      line(v,[p(-.011,.009,-.019),p(-.002,.024,-.003),p(.008,.017,.013),
        p(.011,.002,.008),p(.009,-.001,-.006),p(.004,.006,-.009)],
        [.003,.008,.008,.006,.005,.001],j%3===0?lintel:ivory,6,2)
    }
  })
}

export function carve(b,type,pose,args){
  if(pose==='borea'||pose==='cyprian')return northPortrait(b,type,pose,args)
  if(pose==='lowRobe'||pose==='lowCloak'||pose==='lowShawl')return lowerStatue(b,pose)
  const first=b.p.length
  const combat=type==='soldier'||type==='warrior'
  const long=['robe','reader','angel'].includes(type)
  const watch=pose==='watch'
  legs(b,combat,long,watch)
  if(watch)guardMantle(b)
  else cloak(b,long,combat,pose==='mantle')
  dress(b,combat,long,watch)
  if(pose==='mantle')gatheredRobe(b)
  const draperyEnd=b.p.length
  arms(b,type,pose,args,long)
  if(watch)b.at(0,.011,0,0,t=>head(t,true,false,.319,true))
  else if(pose==='mantle'){
    head(b,false,'short',.318)
    // Project only the carved detail visible from the stairs. The side
    // and back recede to plain stone as local Z approaches the midplane.
    for(let i=first;i<draperyEnd;i+=3){
      b.uv[i]=.5+b.p[i]/.44
      b.uv[i+1]=b.p[i+1]
      b.uv[i+2]=ATTIC_ROBE+.25*Math.min(1,Math.max(0,(b.p[i+2]-.006)*17))
    }
  }
  else head(b,combat,type==='reader'||pose==='chin',pose==='carryL'||pose==='chin'?.371:pose==='carryR'?-.423:
    pose==='hand'?.219:pose==='offered'?.407:pose==='signal'?-.451:-.154)
  if(type==='angel'){
    if(['wreath','bouquet','sprig','wave'].includes(pose)){
      // The four capocroce statues have short upright wings, very
      // different from the long wings of the archangel by the choir.
      b.at(0,.222,.009,0,wings,.587,.679,.628)
      garden(b,pose)
    }else wings(b)
  }
}
