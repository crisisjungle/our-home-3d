import {line,tau} from '../stone.js'
import {screen,front,point,material,uv,mix,archTop,gold,shadow,pale,ivory,salt,grey,bronze} from './yard.js'

function catherine(f){
  const {k,figure,beam,rod}=f
  // Grain of the petals and the three cherubs at the crown, rectified
  // from 3474. The blue field has visible losses under the gold leaf.
  const a=487,b=789,h=181
  const plate=(r,d,w,col,m)=>{
    const path=[]
    for(const s of [1,-1]){
      const ang=s>0?0:Math.PI
      for(let j=0;j<=28;j++){
        const t=ang+(j/28-.5)*Math.PI
        path.push([a+Math.sin(t)*r,b-s*h-Math.cos(t)*r])
      }
    }
    rod([...path,path[0]],d,w,col,m,7)
  }
  // The octagonal lower border is split from the gilded inner arris.
  beam(334,636,459,1115,.083,.193,shadow,'dusk')
  for(const s of [-1,1]){
    const x=s<0?336:628
    beam(x,x+9,462,1107,.194,.434,gold,'gold')
    rod([[x+4,463],[x+4,1106]],.459,.008,bronze)
  }
  k.grid(front,24,41,(u,v)=>{
    const r=99,t=2*u-1,y=b+(1-2*v)*(h+r*Math.sqrt(1-t*t)),x=a+r*t
    const q=y>918?.032*material('frame',(x-336)/297,1-(y-463)/647)/.025:0
    const d=.208+.041*t*t+q
    return [...screen(x,y,d),...uv('sky',(x-388)/204,1-(y-506)/564),1.05]
  })
  for(const sign of [-1,1]){
    const offset=sign<0?Math.PI:0
    for(const mode of [0,1]){
      k.grid(front,32,8,(u,v)=>{
        const t=offset+(u-.5)*Math.PI
        const r=mode?mix(94,103,v):mix(103,145,v)
        const x=a+r*Math.sin(t),y=b-sign*h-r*Math.cos(t)
        const q=material('frame',(x-336)/297,1-(y-463)/647)
        const d=mode?mix(.235,.51,v):.506+.044*Math.sin(Math.PI*v)+q
        return point(x,y,d,mode?.717:1.27)
      })
    }
    for(const mode of [0,1]){
      k.grid(front,6,37,(u,v)=>{
        const x=a+sign*(mode?mix(95,103,u):mix(103,145,u)),y=b+h*(1-2*v)
        const q=material('frame',(x-336)/297,1-(y-463)/647)
        const d=mode?mix(.235,.51,u):.506+.044*Math.sin(Math.PI*u)+q
        return point(x,y,d,mode?.717:1.27)
      })
    }
    // Dark gilded spandrels between the oval and the rectangular case.
    for(const vertical of [-1,1]){
      k.grid(front,15,1,(u,v)=>{
        const x=a+sign*145*u,y=b+vertical*(h+145*mix(Math.sqrt(1-u*u),1.003,v))
        return point(x,y,.448,1.06)
      })
    }
    k.grid('stone',1,1,(u,v)=>screen(a+145*sign,b+(1-2*v)*h,mix(.194,.514,u)),pale)
    // Side wall of the oval and its flat spandrels. Hide the hollow
    // undercut that otherwise shows when looking up from the rail.
    k.grid('stone',28,1,(u,v)=>{
      const t=offset+(u-.5)*Math.PI
      return screen(a+145*Math.sin(t),b-sign*h-145*Math.cos(t),mix(.409,.511,v))
    },pale)
  }
  plate(100,.497,.012,0xd9a746,'gold')
  plate(107,.52,.006,bronze,'gold')
  plate(144,.516,.008,ivory,'stone')
  // Halo and the tiny Latin cross are retained from the original
  // plate, with relief confined to the shaft, heart and the figure.
  rod([[420,651],[424,546]],.324,.006,0xdca83c)
  // The dark lily stalk runs from the plinth to the hand and flower.
  rod([[531,894,.331],[535,801,.346],[535,746,.386],[535,731,.429],
    [541,692,.332],[542,662,.302],[554,633,.299]],.326,.005,0x463520,'iron')
  rod([[541,686],[557,667],[564,649]],.31,.0047,0x534622,'iron')
  rod([[544,662],[532,653],[526,639]],.298,.0041,0x3b301c,'iron')
  rod([[405,554],[445,555]],.324,.006,0xe4bd6c)
  rod(line(20,t=>[461+31*Math.sin(tau*t),590+11*Math.cos(tau*t)-7*Math.sin(tau*t)]),.287,.005,bronze)
  figure([[599,465,477,.45],[603,456,487,.683],[617,451,493,.889],[630,450,495,.93],
    [643,442,496,.818],[656,439,500,.882],[676,434,505,.918],[691,427,515,1],[712,425,519,1],
    [727,428,514,.929],[741,431,516,.967],[758,423,514,.89],[773,426,517,.91],
    [793,430,524,.904],[824,430,524,.864],[847,425,522,.879],[871,425,515,.914],
    [889,419,511,.89],[901,434,506,.788],[914,456,502,.636]],.321,.122,0xcc9b31,1.247,20)
  figure([[655,414,427,.6],[663,407,430,.76],[683,400,431,.788],[706,397,438,.861],
    [720,397,441,1],[736,402,447,1],[751,418,441,.847]],.391,.067,0xcb942e,1.186,10)
  figure([[704,509,515,.4],[712,505,526,.72],[720,506,535,.88],[732,513,533,.87],[741,518,526,.54]],.414,.054,0xc69138,1.267,8)
  figure([[634,411,426,.49],[639,407,430,.87],[646,412,426,1],[655,418,423,.507]],.422,.027,0xa3211e,1.62,9)
  figure([[911,432,490,.636],[920,424,507,1],[930,423,509,1],[940,433,503,.74]],.302,.102,bronze,1.094,11)
  k.grid('caseGlass',20,1,(u,v)=>{
    const s=2*u-1
    return screen(a+s*97,b+(1-2*v)*(h+97*Math.sqrt(1-s*s)),.494)
  },0x796d51)
}

function saint(f,x,left){
  const {k,beam,figure,rod}=f
  const y=716,h=1086,t=75
  // Deep round-headed niches. The left recess carries the small pale
  // painted cross; the right-hand inner return is almost black.
  k.grid('stone',16,1,(u,v)=>{
    const a=u*Math.PI
    return screen(x-t*Math.cos(a),mix(h,y,v),.439-.247*Math.sin(a))
  },left?0x574f47:0x534f4b)
  k.grid('stone',16,7,(u,v)=>{
    const a=u*Math.PI,b=v*1.568
    return screen(x-t*Math.cos(a)*Math.cos(b),y-78*Math.sin(b),.439-.247*Math.sin(a)*Math.cos(b))
  },left?0x574f47:0x534f4b)
  k.grid('stone',16,2,(u,v)=>{
    const a=u*Math.PI
    return screen(x-t*Math.cos(a),y-78*Math.sin(a),mix(.439,.504,v))
  },0x6d655e)
  for(const s of [-1,1]){
    const a=x+s*t
    beam(a-5,a+5,y-6,h,.117,.512,shadow,'dusk')
    k.grid(front,6,22,(u,v)=>{
      const X=x+s*(t+u*18)
      return point(X,mix(h,y,v),.493+.017*Math.sin(Math.PI*u),1.337)
    })
    k.grid(front,16,1,(u,v)=>{
      const X=x+s*91*u
      const Y=mix(y-102,y-97*Math.sqrt(1-u*u),v)
      return point(X,Y,.425,.887)
    })
  }
  k.grid(front,29,6,(u,v)=>{
    const a=Math.PI*u
    return point(x-Math.cos(a)*(t+20*v),y-Math.sin(a)*(t+26*v),.493+.029*Math.sin(v*Math.PI),1.288)
  })
  for(const [r,b,col,m] of [[73,.008,gold,'gold'],[82,.009,ivory,'stone'],[93,.01,grey,'stone']]){
    rod([[x-r,h],...archTop(x,y,r,1.049*r),[x+r,h]],.514,b,col,m)
  }
  if(left){
    beam(124,132,689,894,.227,.249,salt)
    beam(102,161,704,712,.225,.247,salt)
    figure([[685,186,202,.54],[690,177,210,.776],[701,166,219,1],[713,165,219,.942],
      [730,166,213,.871],[746,149,204,1],[762,143,203,.946],[783,149,204,1],
      [807,152,212,1],[826,144,219,1],[843,137,212,.978],[866,129,210,.91],
      [895,123,207,.96],[926,120,213,1],[948,119,216,1],[958,125,216,.914]],.361,.173,ivory,1.39,16)
    figure([[748,145,157,.52],[759,139,163,1],[773,125,157,1],[789,106,147,1],
      [801,98,145,1],[812,94,157,1],[822,122,154,.868]],.451,.069,pale,1.352)
    figure([[794,209,214,.31],[811,207,216,.75],[820,209,235,.81],[827,211,239,1],
      [839,214,235,.933],[848,220,231,.7]],.467,.052,pale,1.42)
    figure([[945,141,177,.804],[966,144,178,1],[991,143,171,1],[1024,148,170,.81],
      [1048,154,171,.674],[1065,151,180,.755]],.361,.071,ivory,1.387)
    figure([[945,186,216,.826],[976,185,216,1],[996,180,216,.913],[1033,178,207,.824],
      [1049,180,203,.741],[1062,184,222,.813],[1068,189,228,.442]],.384,.068,ivory,1.357)
  }else{
    figure([[665,792,805,.285],[676,781,817,.73],[690,770,828,.979],[701,770,829,1],
      [715,776,821,.844],[727,777,822,.822],[740,777,825,.887],[751,752,843,1],
      [779,741,863,.975],[811,733,865,1],[838,730,857,.967],[861,737,856,1],
      [894,742,849,.986],[935,747,842,.936],[977,752,844,.96],[1003,754,849,.991],
      [1026,763,849,.887],[1056,761,846,.91],[1064,758,845,.88]],.362,.176,ivory,1.51,18)
    figure([[810,857,863,.863],[827,851,871,.831],[841,854,879,1],[853,851,877,.812],
      [866,852,863,.599]],.447,.07,ivory,1.46)
    rod([[845,1066],[866,836],[888,751],[879,746]],.517,.008,0x684619)
  }
  // The cylindrical rear and hemispherical top share their seam.
  // A shallow base closes the gap under each plinth.
  beam(x-77,x+77,1086,1107,.13,.494,shadow,'dusk')
  const center=left?167:790
  k.grid(front,16,4,(u,v)=>{
    const a=(u-.5)*Math.PI,r=32+5*Math.cos(v*tau)
    return point(center+r*Math.sin(a),mix(1097,1064,v),.371+r/298*Math.cos(a),1.26)
  })
  beam(center-33,center+33,1097,1107,.147,.504,salt)
}
export function saints(f){
  catherine(f)
  saint(f,170,true)
  saint(f,792,false)
}
