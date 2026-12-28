// San Nicola dei Lorenesi, Largo Febo. The lower plates are from Jensens,
// the inscription and upper storey from Mujaddara. The coats of arms
// belong to Lalupa's later view. Camera control in scripts/.../lorenesi.py.
import {PI, tex, lit} from './stonework.js'
import {front, cornice, run} from './urban.js'
import {lorenesiDome} from './navona-roofs.js'

const signs=[-1,1],cream=0xe1d7c7,creamEdge=0xd4c6b4,travertine=0xc5b4a0
const bronze=0x393832,iron=0x323131,copper=0x624636

// Columns and arch reveals take their own coordinates on the rectified
// plate. The main window in the second photograph is slightly left of the
// geometric midpoint. Preserve it at z=0 and keep the niches symmetric.
function register(map,w,low,high,span,gain){
  return tex(map,0xffffff,([,y,z])=>{
    const a=Math.abs(z)
    let u
    for(let i=1;i<span.length;i++){
      const [p,l,r]=span[i-1],[q,c,d]=span[i]
      if(a>q&&i!==span.length-1)continue
      const t=(a-p)/(q-p)
      u=z<0?l+(c-l)*t:r+(d-r)*t
      break
    }
    return [u/w,(y-low)/(high-low)]
  },gain)
}

function storey(b,width,upper,far){
  const [low,high,f,s,r,c,x]=upper
    ?[6.132,11.266,7.634,9.057,.387,2.676,-.093]
    :[1.784,5.052,2.312,3.848,.409,2.687,-.075]
  const m=upper?
    register('lorenesi',478,low,high,[[0,237,237],[.478,208,273],[1.473,135,337],[2.676,87,400],[width*.5,12,460]],1.249):
    register('lorenesiBase',480,low,high,[[0,240,240],[.623,205,276],[1.473,147,331],[2.687,72,405],[width*.5,11,471]],1.123)
  const wall=(left,right,start=low,end=high,x0=x)=>b.wall(x0,start,(right+left)/2,right-left,end-start,m)
  for(const side of signs){
    const z=side*c
    if(!far){
      // Four empty round-headed niches, with a shallow concave back and
      // edge reveals. Keep the floor of each niche behind the wall face.
      const inner=-.05,steps=14
      wall(z-r,z+r,low,f)
      for(const p of [z-r,z+r])b.surface([[x,f,p],[inner,f,p],[inner,s,p],[x,s,p]],m,null,.786)
      let u=z-r,v=s,d=inner
      for(let j=1;j<=steps;j++){
        const a=j*PI/steps,t=z-r*Math.cos(a),k=s+r*Math.sin(a),e=inner+.042*Math.sin(a)
        b.surface([[x,v,u],[x,k,t],[x,high,t],[x,high,u]],m)
        b.surface([[x,v,u],[x,k,t],[e,k,t],[d,v,u]],m,null,.751)
        b.surface([[d,f,u],[e,f,t],[e,k,t],[d,v,u]],m,null,.951)
        b.surface([[x,f,u],[x,f,t],[e,f,t],[d,f,u]],creamEdge)
        u=t;v=k;d=e
      }
      b.box(x-.036,f-.048,z,.135,.096,1.123,m)
    }else wall(z-r,z+r)
    // Divide the plate again at the inner pilaster and edge of the light.
    const limits=[0,upper?.478:.623,1.473,c-r,c+r,width*.5]
    for(let i=1;i<limits.length;i++){
      if(i===4)continue
      const a=side*limits[i-1],d=side*limits[i]
      wall(Math.min(a,d),Math.max(a,d),!upper&&i===1?3.094:low)
    }
    if(far)continue
    for(const p of [1.47,3.643]){
      const pos=p*side,base=upper?6.664:low,top=upper?10.326:4.718
      b.box(x-.015,(base+top)/2,pos,.127,top-base,.494,m)
      b.box(x-.036,top+.065,pos,.183,.132,.594,m)
      b.box(x-.047,top+.186,pos,.204,.11,.635,m)
      if(upper){
        b.box(x-.018,6.473,pos,.188,.409,.605,m)
        b.box(x-.054,6.716,pos,.223,.087,.645,m)
      }
    }
  }
  if(far)return
  if(upper){
    b.box(-.138,7.073,0,.19,.158,1.537,m)
    b.box(-.184,6.952,0,.209,.096,1.741,m)
    for(const side of signs){
      b.box(-.131,8.092,.584*side,.146,1.906,.205,m)
      b.box(-.179,9.081,.784*side,.203,.285,.199,m)
    }
    b.box(-.204,9.443,0,.248,.204,2.211,m)
    b.ring(-.094,9.635,0,1.152,.856,.149,.182,m,22,0,PI)
    b.close(()=>{
      for(const a of [-.242,0,.242])b.box(-.111,8.023,a,.019,1.737,.012,bronze)
      for(let i=1;i<8;i++)b.box(-.112,7.154+i*.217,0,.019,.013,.941,bronze)
    })
  }else{
    for(const side of signs){
      b.box(-.164,3.224,.841*side,.213,.572,.208,m)
      b.beam([-.247,3.962,1.427*side],[-.247,4.665,0],.133,m,.319,[1,0,0])
    }
    b.box(-.202,3.863,0,.351,.189,2.768,m)
    b.box(-.118,3.491,0,.193,.496,2.097,m)
  }
}

// The lamp is hung from the right return wall, above the opening to the
// lateral passage. Keep all of the supports on the church side of the lane.
function bracket(b,z){
  const u=.246,v=z+1.166
  b.beam([u,4.556,z],[u,4.597,v],.045,bronze)
  b.beam([u,4.248,z],[u,4.597,v-.407],.038,bronze)
  b.beam([u,4.516,z+.043],[u,4.348,z+.397],.039,bronze)
  b.lathe(u,v,[[4.541,.075],[4.653,.152],[4.735,.148],[4.767,.192],
    [5.112,.252,lit(0xffe2ae)],[5.167,.278],[5.327,.094],[5.398,.02]],bronze,6)
  for(let i=0;i<6;i++){
    const a=i*PI/3+PI/6,c=Math.cos(a),s=Math.sin(a)
    b.beam([u+.191*c,4.759,v+.191*s],[u+.251*c,5.118,v+.251*s],.02,iron)
  }
}

export function nicolaFront(b,far){
  lorenesiDome(b,far)
  front(b,[30.11,124.86],[30.53,116.8],w=>{
    const half=w*.519,y=11.244,rise=2.043
    const base=tex('lorenesiStone',0xfffefa,null,1.123),patch=tex('lorenesiPatch',0xfffcf4,null,1.102)
    for(const side of signs)for(let j=0;j<3;j++){
      const d=(w*.5-.619)/3
      const uv=(_,i)=>[Number((i===1||i===2)!==Boolean(j%2)),i<2?0:1]
      b.wall(-.074,-.017,side*(.619+(j+.5)*d),d+.002,1.804,tex('lorenesiStone',0xfffefa,uv,1.106))
    }
    // Cars obscure the bottom panels of the door in both photographs.
    // Keep the letterboxes in their observed row and extend only the
    // last strip of dark wood to meet the sill.
    b.wall(-.045,.991,0,1.278,2.109,tex('lorenesiDoor'),1.154)
    b.wall(-.045,.026,0,1.278,.969,tex('lorenesiDoor',0xffffff,([,h,t])=>[.5+t/1.278,.271*h]),1.154)
    storey(b,w,false,far)
    storey(b,w,true,far)
    const band=tex('lorenesiBand',0xffffff,([,y,z])=>[.5+z/w,(y-5.042)/1.131],1.392)
    b.box(-.091,5.611,0,.192,1.146,w,band)
    b.box(.171,10.12,0,.35,2.281,w,cream)
    b.surface([[-.21,y,-half],[-.21,y,half],[-.21,y+rise,0]],tex('lorenesiGable'),
      [[.025,.04],[.99,.641],[.456,.942]],1.068)
    b.surface([[.398,y,-half],[.398,y,half],[.398,y+rise,0]],cream)
    for(const side of signs){
      b.surface([[-.21,y,side*half],[-.21,y+rise,0],[.398,y+rise,0],[.398,y,side*half]],cream)
      b.beam([-.178,y,side*half],[-.178,y+rise,0],.133,creamEdge,.22,[1,0,0])
      const h=y+.308
      b.lathe(.112,side*w*.456,[[h-.111,.14],[h+.019,.14],[h+.151,.121],
        [h+.246,.074],[h+.357,.132],[h+.478,.103],[h+.537,.056],[h+.576,.069],[h+.663,.012]],cream,far?5:12)
    }
    for(const [h,d,t]of [[5.039,.222,.103],[5.168,.234,.059],[5.774,.253,.062],[5.895,.294,.112],
      [6.049,.375,.115],[6.168,.408,.098],[10.588,.215,.084],[11.063,.311,.135],[11.236,.381,.133]]){
      cornice(b,w,h,d,t,h===5.168||h===10.588?travertine:creamEdge)
    }
    if(far)return
    for(const side of signs){
      b.box(-.088,.741,side*1.47,.235,1.583,.494,patch)
      b.box(-.094,1.642,side*1.47,.228,.279,.534,base)
      b.box(-.078,.804,side*3.643,.212,1.969,.494,patch)
      b.box(-.104,.187,side*2.496,.297,.101,3.132,0xbfac94)
      b.box(-.087,.531,side*2.496,.213,.053,3.149,0xb8a68f)
      b.box(-.123,1.568,side*.736,.211,3.063,.211,patch)
      b.disc(-.317,4.988,.987*side,.266,.331,tex(side<0?'lorenesiLeft':'lorenesiRight'),20)
    }
    b.box(-.128,3.113,0,.201,.136,1.666,creamEdge)
    b.box(-.158,.046,0,.434,.099,1.534,travertine)
    b.box(-.132,1.398,2.652,.163,1.166,.596,iron)
    b.wall(-.216,.819,2.652,.576,1.146,tex('lorenesiNotice'))
    bracket(b,w*.5)
  })
  front(b,[30.53,116.8],[12.73,115.88],w=>{
    const side=tex('lorenesiStone',0xefdfcc,null,1.166)
    for(const h of [.246,.894,4.994,5.824,6.163]){
      b.box(-.086,h,-w*.5+2.836,.228,h<1?.096:.154,5.831,travertine)
    }
    for(const v of [.43,2.231,5.249]){
      b.box(-.046,3.038,-w*.5+v,.164,5.91,.419,side)
      b.box(-.073,8.495,-w*.5+v,.194,4.399,.416,side)
    }
    if(!far){
      b.box(-.091,10.977,-w*.5+2.733,.246,.278,5.604,creamEdge)
      b.box(-.127,11.281,-w*.5+2.733,.301,.137,5.642,copper)
    }
  })
}

// Neighbour to the left. The corner bends part-way along the second bay.
// npNic_12 records the door jamb, grille, balconies, shutters and eaves.
// One measured segment is carried round the blind left part of the bend.
export function feboLeft(b,far){
  front(b,[28.27,132.09],[30.11,124.86],w=>{
    const clay=0xcdac8b,patch=tex('lorenesiTufa',0xe2ccb6,null,1.01)
    const plate=(map,d,a,h,w,z,u=0,v=1,gain=1)=>b.wall(-d,a,z,w,h,
      tex(map,0xffffff,([,,p],i)=>[u+(v-u)*(.5+(p-z)/w),i>=2?1:0],gain))
    const e=w*.5,step=w/2
    for(const side of signs){
      const z=side*w*.25
      plate('lorenesiShutters',.071,7.546,8.478,step,z)
      plate('lorenesiGrilles',.072,4.034,3.545,step,z,.006,.992,1.094)
    }
    const centre=e-2.566
    for(const side of signs){
      const d=e-side*centre
      const ext=Math.min(d,2.572)
      plate('lorenesiGate',.068,1.291,2.753,ext,centre+side*ext*.5,
        side>0?.019:.998,side>0?.996:.019,1.263)
      if(d>ext)b.wall(-.067,.067,centre+side*(d+ext)/2,d-ext,3.977,patch)
      b.wall(-.067,.001,centre+side*(ext*.5+.162),ext-.324,1.318,patch)
      b.box(-.093,1.265,centre+side*.466,.123,2.658,.283,0xcbb597)
      b.box(-.092,.655,centre+side*.165,.096,1.332,.331,0x572e21)
    }
    b.box(-.076,16.458,0,.169,.984,w,clay)
    b.box(-.198,17.331,0,.43,.911,w,copper)
    for(const h of [.286,4.043,7.543,10.608,13.287,15.773,16.631,16.775]){
      if(h>.3)cornice(b,w,h,h>15?.362:.159,h>15?.146:.076,h>15?travertine:creamEdge)
      else for(const side of signs)b.box(-.083,h,(side*e+centre+side*.354)/2,.187,.083,e-side*centre-.354,travertine)
    }
    if(far)return
    for(const i of [0,1,2,3]){
      const z=e-(i+.454)*w*.25
      b.box(-.211,4.086,z,.385,.11,.944,travertine)
      b.box(-.292,4.902,z,.037,.039,.894,iron)
      for(const s of signs)b.box(-.187,4.902,z+s*.443,.255,.037,.032,iron)
      for(let j=0;j<=7;j++)b.box(-.283,4.496,z+(j-3.5)*.123,.019,.803,.019,iron)
    }
    b.box(-.192,10.111,e-.194,.123,13.166,.124,copper)
    b.beam([-.192,16.589,e-.194],[-.492,17.142,e-.194],.115,copper)
    b.box(-.312,17.711,0,.618,.172,w,copper)
    b.close(()=>{
      run(w,20,z=>b.box(-.316,17.526,z,.716,.137,.101,0x674b39))
    })
  })
  front(b,[30.11,124.86],[17.93,124.24],w=>{
    // One high shuttered window is visible past the pediment in both
    // photographs. Its height in the uncalibrated roof return is approximate.
    const z=-w*.5+1.63
    b.wall(-.042,15.741,z,1.567,1.592,tex('lorenesiUpperSide',0xfffffa))
    b.box(-.082,15.746,z,.188,.087,1.582,creamEdge)
  })
  // SteO153's oblique photograph shows the same floor datums along
  // the return, with a plain base. The precise spacing is unresolved.
  front(b,[20.42,148.33],[28.27,132.09],w=>{
    const patch=tex('lorenesiTufa',0xe0cdbb,null,1.041)
    run(w,4,(z,d)=>{
      b.wall(-.048,7.546,z,d+.005,8.478,tex('lorenesiShutters'))
      b.wall(-.046,4.041,z,d+.005,3.516,tex('lorenesiGrilles'))
      for(const side of signs){
        const pos=z+side*d*.25
        b.wall(-.044,.005,pos,d*.502,4.055,patch)
        if(far)continue
        b.wall(-.095,1.178,pos,.743,1.574,tex('lorenesiGate',0xffffff,
          ([,y,p])=>[.746+(p-pos)*.352,.415+.221*(y-1.178)]),1.227)
        b.box(-.124,4.902,pos,.058,.046,.973,iron)
      }
    },0)
    for(const h of [.286,4.043,7.543,10.608,13.287,15.773,16.631,16.775])
      cornice(b,w,h,h>15?.345:.159,h>15?.146:.076,h>15?travertine:creamEdge)
    b.box(-.198,17.331,0,.43,.911,w,copper)
    b.box(-.312,17.711,0,.618,.172,w,copper)
  })
}

// Opposite the church. Edoardo64 shows the open shutters under the
// two tiers of white window frames at the north end of the alley. Only
// that return is visible, so keep the long rear in the de Cupis palette.
export function feboRight(b,far){
  front(b,[-2.07,112.36],[32.43,113.72],w=>{
    run(w,5,(z,d,i)=>{
      b.wall(-.062,10.217,z,d+.005,9.866,tex('lorenesiRear'),1.056)
      for(const side of signs){
        const pos=z+side*d*.253
        b.wall(-.063,5.114,pos,d*.502,5.141,tex('lorenesiBlind'),1.079)
        if(!far){
          b.box(-.091,2.268,pos,.163,1.273,.664,0x48372d)
          for(let j=-2;j<=2;j++)b.box(-.184,2.268,pos+j*.108,.056,1.284,.044,iron)
          b.box(-.096,1.563,pos,.242,.116,.894,travertine)
        }
      }
      if(!far&&(i===1||i===3||i===4))b.box(-.141,10.456,z+d*.418,.12,19.911,.117,copper)
    },0)
    for(const y of [.456,5.116,10.327,19.797,20.042])cornice(b,w,y,y>19?.329:.186,.141,y>19?copper:creamEdge)
  })
  front(b,[32.43,113.72],[31.8,48.98],w=>{
    run(w,4,(z,d)=>{
      b.wall(-.034,5.131,z,d+.007,14.842,tex('navDeCupis',0xe9d2bc),1.107)
    },0)
    run(w,15,(z,d,j)=>{
      b.wall(-.036,.326,z,d*.453,4.118,tex('navDeCupis',0xe3d5c8,
        ([,y,p])=>[.57+.061*(p-z),(y-.326)/9.097]),1.03)
      if(j<4||j>9)b.wall(-.056,13.486,z,d+.005,6.428,tex(j%2?'cupisPair':'cupisWindow'),2.065)
    })
    for(const h of [.354,5.017,9.268,13.287,19.853])cornice(b,w,h,h>19?.388:.148,.158,h>19?copper:creamEdge)
  })
}
