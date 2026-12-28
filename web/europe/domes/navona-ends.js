import { northGate } from './navona-north.js'
import { hip } from './rome-roofs.js'
// Piazza Navona is aligned with the shrine. Along the long axis local -Z
// faces the Museo di Roma and local +Z follows the curve of the ancient stadium.
import { PI, cream, ivory, ash, frame, tex } from './stonework.js'
import { front, sides, run, cornice, envelope, project } from './urban.js'
import { nicolaFront, feboLeft, feboRight } from './lorenesi.js'
import { navonaBlock, attic71, attic75, braschiLights } from './navona-roofs.js'

const signs=[-1,1], white=0xe6e1d9, edge=0xcaba9f, reddish=0xc78769
const travertine=0xd3c7ae, shutters=0x4d4940, plaster=0xd8b595
const tiled={slope:.29,map:'agneseTile',color:0xfff5ec,size:3.4,maxRise:2.41}

function context(b,site,h,far,col,route,bay,roof=tiled){
  envelope(b,site,h,col,far,roof)
  for(const ring of [site.outer,...site.holes]){
    sides(b,ring,(w,a,c)=>{
      if(w<2.72||site.shared?.(a,c)||route((a[0]+c[0])*.5,(a[1]+c[1])*.5,w,a,c))return
      const n=Math.max(1,Math.round(w/(bay==='torresBay'?3.54:4.21)))
      run(w,n,(z,d)=>{
        const high=bay==='torresBay'||bay==='braschiBay'
        const at=high?h*.32:3.951
        let face=tex(bay)
        if(bay==='navTerra'||bay==='nav60'||bay==='navCorsiaSide'){
          const [u,du]=bay==='navTerra'?[.491,.186]:bay==='nav60'?[.391,.309]:[.64,.29]
          face=bay==='navCorsiaSide'?tex('cuoreSouthBay'):tex(bay,0xffffff,([,y,p])=>[u+du*(p-z)/d,(y-at)/(h-at)])
        }
        b.wall(-.027,at,z,d+.009,h-at-.279,face,1.116)
        if(high&&!far)b.wall(-.024,.26,z,d+.008,at-.236,tex(bay==='torresBay'?'torresWindow':'braschiBase'),1.107)
        if(!high&&!far)b.wall(-.041,.182,z,d*.536,3.57,tex('nav76Gate'),.928)
      })
      if(!far)for(const y of [.38,h*.326,h-.32])cornice(b,w,y,.146,.178,edge)
    })
  }
}
function parapet(b,z,w,y,d,h,m){
  b.box(-d*.346,y+h*.5,z,d,h,w,m)
}
function attic(b,x,z,w,d,base,h,map,far,col=plaster){
  b.box(x+d*.5,base+h*.45,z,d,h*1.1,w,col)
  b.wall(x-.017,base,z,w,h,tex(map),1.03)
  if(far)return
  b.box(x+d*.5,base+h,z,d+.25,.24,w+.267,ash)
  const tile=tex('agneseTile',0xffeee3,null,2.196)
  b.surface([[x-.18,base+h+.14,z-w*.5-.15],[x-.18,base+h+.14,z+w*.5+.15],
    [x+d+.17,base+h+.71,z+w*.5+.15],[x+d+.17,base+h+.71,z-w*.5-.15]],tile,
    [[0,0],[w/4.55,0],[w/4.55,d/3.872],[0,d/3.872]])
}

// Palazzo Massimo Lancellotti de' Torres. Seven window axes and a small
// setback above the first two. Two courts are retained in the OSM plan.
function torres(b,far){
  const site=navonaBlock(1710627)
  context(b,site,19.925,far,travertine,(_,z)=>z>-114,'torresBay')
  front(b,[-55.52,-110.79],[-31.16,-113.32],w=>{
    b.wall(-.034,6.531,0,w,13.335,tex('torres'),1.142)
    run(w,7,(z,s,j)=>{
      const m=j===3?'torresDoor':'torresWindow'
      b.wall(-.033,.121,z,s+.025,6.419,tex(m),1.124)
      if(far)return
      if(j===3){
        b.ring(-.042,3.837,z,1.385,1.361,.099,.167,white,20,0,PI)
        for(let i=0;i<11;i++){
          const a=i*PI/10
          const p=t=>[-.175,3.79+t*Math.sin(a),t*Math.cos(a)]
          b.beam(p(1.39),p(1.906),.028,ash,.037)
        }
        for(const s of signs)b.box(-.097,2.079,z+1.23*s,.201,3.593,.181,edge)
      }else{
        b.box(-.113,1.529,z,.235,.194,1.68,white)
        b.box(-.096,5.283,z,.227,.155,1.822,white)
      }
      b.box(-.093,10.194,z,.282,.16,1.932,white)
      b.box(-.105,6.942,z,.209,.109,1.515,edge)
    })
    for(const y of [.121,6.623,12.576,16.245,19.615,19.893])cornice(b,w,y,y>19?.407:.144,.123,travertine)
    attic(b,1.124,-w*.326,w*.337,5.21,19.935,4.966,'torresAttic',far,0xd7c7ae)
    if(!far)b.close(()=>run(w,39,z=>b.box(-.232,19.461,z,.411,.238,.157,white)),2)
  })
}

// The five-bay monumental San Pantaleo front is the short face. The long
// opposite face has a different entrance, offset towards the Navona end.
function braschi(b,far){
  const site=navonaBlock(1709796),h=31.895
  context(b,site,h,far,travertine,(x,z)=>z>-116||z<-171.4,'braschiBay',
    {...tiled,slope:.317,maxRise:3.09})
  braschiLights(b,far)
  for(const north of [true,false]){
    const a=north?[-25.83,-114.74]:[11.75,-171.76]
    const c=north?[42.11,-115.68]:[-12.03,-171.96]
    front(b,a,c,w=>{
      const count=north?13:5,main=north?3:2
      const size=w/count
      if(north)b.wall(-.062,9.354,-4*w/count,w*5/count,22.305,tex('braschiNorth'),1.057)
      run(w,count,(z,step,i)=>{
        if(!north||i>4)b.wall(-.037,9.354,z,step+.015,22.305,tex('braschiBay'),1.05)
        if(i===main)b.wall(-.058,.142,z,step+.01,9.271,tex('braschiArch'),1.165)
        else b.wall(-.043,.143,z,step+.01,9.271,tex(north?'braschiBaseN':'braschiBase'),1.014)
        if(far)return
        b.box(-.169,15.652,z,.346,.109,step*.57,white)
        b.box(-.16,21.85,z,.345,.138,step*.579,white)
        b.box(-.154,28.703,z,.333,.181,step*.541,white)
        b.close(()=>{
          const g=step*.263
          b.ring(-.115,14.664,z,g,.949,.111,.132,white,13,0,PI)
          for(const s of signs)b.beam([-.119,21.786,z+g*s],[-.119,22.42,z],.127,white,.173)
          if(i===main){
            b.ring(-.102,6.003,z,1.94,1.982,.141,.207,travertine,19,0,PI)
          }else b.wall(-.083,5.999,z,.461,.706,tex('braschiLion'))
        },2)
      },0)
      for(const y of [.337,9.478,9.893,16.411,23.61,29.263,31.432,31.827]){
        cornice(b,w,y,y>31?.572:.245,y>31?.317:.199,travertine)
      }
      if(!far){
        const width=north?size*1.347:w,at=(width-w)*.5
        b.box(-.465,9.409,at,.951,.318,width,cream)
        run(width,Math.ceil(width/5.8),(z,d)=>b.wall(-.935,9.441,z+at,d,1.392,tex('braschiRail')))
        for(const s of signs){
          b.box(-.076,h*.492,(w*.5-.458)*s,.164,h-.39,.943,travertine)
          b.close(()=>run(10,13,z=>b.box(-.121,5.006+z,(w*.5-.516)*s,.269,.658,1.052,edge)))
        }
        b.close(()=>run(w,Math.round(w/.89),z=>b.box(-.237,31.125,z,.471,.427,.272,white)),2)
      }
    })
  }
}

// Current Piazza Navona elevation of the former San Giacomo degli Spagnoli.
// The main entrance now faces Corso del Rinascimento. Convert the rectified
// photograph's pixel heights to the surveyed 27.84 m frontage.
function cuore(b,far){
  const site=navonaBlock(52333244)
  context(b,site,17.64,far,white,x=>x>-55.84,'cuoreBay',
    {...tiled,maxRise:2.05,slope:.161})
  front(b,[-55.6,-50.31],[-55.58,-78.15],w=>{
    const k=w/887,y=p=>(733-p)*k,top=y(146),foot=y(679)
    const m=project('cuore',w,foot,top-foot)
    b.wall(-.063,foot,0,w,top-foot,m,1.13)
    b.box(1.431,17.798,0,2.99,1.125,w,white)
    b.wall(-.071,17.224,0,w,y(157)-17.224,m,1.122)
    b.box(3.891,18.726,0,.554,1.377,w*.821,0xcfc5b4)
    b.box(3.858,19.419,0,.691,.122,w*.846,travertine)
    for(const side of signs)b.wall(3.584,18.378,side*w*.205,w*.411,.986,tex('cuoreScreen'))
    run(w,12,(z,d)=>b.wall(-.064,.096,z,d+.01,foot-.074,tex('cuoreBase'),1.156))
    const v=y(151),rise=y(82)-v,half=5.267
    b.surface([[-.133,v,-half],[-.133,v,half],[-.133,v+rise,0]],tex('cuoreGable'),
      [[.016,.014],[.99,.014],[.5,.978]],1.147)
    b.box(-.129,y(59),0,.164,1.76,.142,travertine)
    b.box(-.129,y(47),0,.163,.136,.981,travertine)
    for(const s of signs)b.beam([-.122,v,s*half],[-.122,v+rise,0],.238,white,.368,[1,0,0])
    for(const p of [152,173,188,372,388,406,651,698,730]){
      const thick=[372,152,730].includes(p)
      if(p<630)cornice(b,w+.39,y(p),thick?.429:.201,thick?.168:.092,cream)
      else for(const s of signs){
        parapet(b,4.465*s,5.443,y(p)-.05,.224,.106,cream)
        parapet(b,11.591*s,4.756,y(p)-.05,.224,.106,cream)
      }
    }
    for(const i of [-1,0,1]){
      const z=i*260*k,rx=(i?43:51)*k
      b.wall(-.099,.299,z,i?1.37:2.536,i?2.893:4.112,tex(i?'cuoreClosedSide':'cuoreClosed'),1.139)
      if(far)continue
      b.ring(-.112,y(285),z,rx,rx,.11,.147,white,29)
      b.ring(-.089,y(445),z,1.029,1.041,.123,.124,cream,16,0,PI)
      b.box(-.145,y(519),z,.283,.083,2.19,cream)
      if(i)b.ring(-.081,y(604),z,.964,.881,.091,.114,travertine,16,0,PI)
      else{
        for(const s of signs)b.beam([-.149,y(554),2.126*s],[-.149,y(521),0],.139,cream,.216,[1,0,0])
        b.box(-.189,y(553),0,.412,.128,4.219,cream)
      }
      b.close(()=>{
        frame(b,-.096,.286,z,i?1.713:3.281,i?3.253:4.537,.148,.174,travertine)
        b.ring(-.133,y(285),z,.227,.227,.081,.145,ivory,12)
        for(let j=0;j<8;j++){
          const a=PI*j/4
          const point=r=>[-.214,y(285)+r*Math.sin(a),z+r*Math.cos(a)]
          b.beam(point(.19),point(rx*.577),.077,white)
        }
      },2)
    }
    if(far)return
    for(const s of signs)for(const q of [4.46,11.734,13.39]){
      const z=s*q
      b.box(-.083,y(533),z,.215,y(435)-y(632),.82,m)
      b.box(-.083,y(282),z,.201,y(210)-y(354),.679,m)
      for(const a of [198,420])b.box(-.096,y(a),z,.303,.647,.914,m)
      for(const a of [362,431,645,654])b.box(-.219,y(a),z,.271,.147,1.089,travertine)
    }
    b.beam([-.114,y(86),0],[3.88,y(127),0],.171,edge)
  })
}

function northOfMoro(b,far,balcony){
  const site=navonaBlock(125988152)
  context(b,site,19.72,far,plaster,x=>x>-55.91,'cuoreBay')
  front(b,[-55.58,-78.15],[-55.6,-107.52],w=>{
    b.wall(-.032,3.676,0,w,15.889,tex('cuoreSouth'),1.156)
    b.wall(-.031,.093,0,w,3.638,0xd1b28e)
    cornice(b,w,19.69,.424,.312,edge)
    if(far)return
    run(w,5,(z,d,i)=>{
      b.wall(-.093,.153,z,d*.463,3.431,tex(i===2?'nav93Door':'nav76Gate'))
      b.box(-.157,4.667,z,.31,.156,d*.684,edge)
      b.box(-.116,19.871,z,.447,.386,.547,white)
      b.box(-.106,20.391,z,.353,.714,.367,travertine)
      b.bead(-.106,20.952,z,.231,white,8,.314)
    })
    for(const y of [3.616,9.519,14.615])cornice(b,w,y,.275,.19,edge)
    for(const y of [7.133,12.637])balcony(b,1.029,w*.872,y,.809,false)
  })
}

// Roman cafe fronts. The little entrance arches sit behind the detachable
// awnings, leaving the lengthwise pale paving band clear.
function table(b,z,red){
  const x=-1.521
  const cloth=red?0xc14639:cream
  b.box(x,.753,z,.816,.067,.816,cloth)
  b.box(x,.548,z,.784,.373,.784,cloth)
  b.box(x,.232,z,.123,.447,.123,shutters)
  b.box(x,.051,z,.477,.071,.477,shutters)
  for(const s of signs){
    const at=z+.61*s
    b.box(x,.428,at,.409,.06,.395,0xa76636)
    b.box(x,.647,at+.18*s,.416,.412,.043,0x70422b)
    for(const j of signs)b.box(x+.157*j,.201,at,.028,.431,.309,shutters)
  }
}
function shopfront(b,z,w,h,arch,awning=null,seats=false){
  const g=Math.min(w-.42,3.174)
  const round=arch==='nav93Arch'||arch==='nav93ArchDoor'
  if(round){
    b.wall(-.12,.11,z,g*.749,h*.698,tex('nav93Door'),.844)
    b.wall(-.125,h*.438,z,g,h*.555,tex(arch),1.11)
  }else b.wall(-.127,.106,z,g*.849,h-.19,tex(arch==='nav93Door'?'nav76Gate':arch),1.116)
  if(round)b.close(()=>{
    b.ring(-.148,h*.629,z,g*.431,h*.331,.118,.11,cream,13,0,PI)
    for(const s of signs)b.box(-.159,h*.344,z+s*g*.413,.147,h*.615,.104,cream)
  })
  if(!awning)return
  const l=z-w*.495,r=z+w*.495,e=-2.236,y=3.069
  const peak=[-1.201,y+.661,z]
  const corners=[[-.153,y,l],[-.153,y,r],[e,y,r],[e,y,l]]
  for(let i=0;i<4;i++)b.surface([corners[i],corners[(i+1)%4],peak],i%2?0xe0d9c8:cream)
  b.wall(e-.011,y-.236,z,w-.018,.251,awning===true?0xe1d8c5:tex(awning),1.035)
  b.box(-.999,1.851,z-w*.417,.041,3.626,.043,edge)
  if(seats)b.close(()=>table(b,z,seats===2),2)
  b.close(()=>b.beam([-.129,2.852,r],[e,3.23,r],.031,shutters),2)
}

// The survey runs north to south on the eastern side. The upper floor
// heights and bay counts are independent on either side of Via Agonale.
function northernEast(b,far,balcony){
  const records=[
    [1710631,16.841,plaster,'cuoreBay'],
    [1710632,18.718,0xe1b27b,'cuoreBay'],
    [1710629,20.314,0xbd7952,'nav60'],
    [1710628,19.673,0xd0a476,'navCorsiaShops']
  ]
  for(const [key,h,tint,map]of records){
    const site=navonaBlock(key)
    context(b,site,h,far,tint,(x,z)=>x>-55.86&&(z<144||key===1710628&&z<148),map)
  }
  // No. 75–84, eight bays with a rusticated corner. The first floor
  // balcony connects the whole row and ends just before the cross street.
  front(b,[-55.33,58.31],[-55.18,37.14],w=>{
    b.wall(-.091,4.443,0,w,12.39,tex('nav75'),1.14)
    cornice(b,w,16.836,.439,.223,travertine)
    attic75(b,w,far)
    if(far)return
    balcony(b,-.228,w-.789,4.462,.762,false)
    run(w,8,(z,d,i)=>{
      shopfront(b,z,d,4.51,'nav93Door',i>0&&i<5?(i===1?'nav75Stall':true):null,i>0&&i<5)
      if(i>=5)b.wall(-.19,3.892,z,d,.477,tex('nav75Gate'))
      b.close(()=>{
        b.wall(-.114,7.679,z,d*.926,4.259,tex('nav75Bay'),1.112)
        b.box(-.172,7.611,z,.271,d*.069,d*.81,edge)
        b.box(-.125,11.339,z,.264,.139,d*.696,white)
      })
    })
    for(const y of [7.563,12.384])cornice(b,w,y,.167,.135,white)
    b.box(-.097,8.331,w*.476,.226,16.566,.24,edge)
    b.close(()=>run(w,35,z=>b.box(-.142,16.566,z,.309,.225,.117,travertine)),2)
  })
  front(b,[-55.52,84.08],[-55.33,58.31],w=>{
    b.wall(-.09,3.812,0,w,12.934,tex('nav71'),1.079)
    cornice(b,w,16.736,.257,.253,ash)
    attic71(b,w,far)
    if(far)return
    run(w,10,(z,d,i)=>{
      if(i>7)return
      shopfront(b,z,d,4.065,i===7?'nav93ArchDoor':'nav93Door',i<7,i<7?2:false)
    })
    b.wall(-.127,.106,w*.404,w*.191,4.384,tex('nav76'))
    b.wall(-.154,4.489,w*.404,w*.19,2.34,tex('nav76Top'))
    balcony(b,-w*.192,w*.578,4.264,.516,false)
    balcony(b,w*.247,4.251,7.108,.726,false)
    b.close(()=>{
      b.wall(-.202,4.613,-w*.273,w*.402,7.97,tex('navVine'))
      for(const y of [7.014,12.329])cornice(b,w,y,.182,.111,white)
    })
  })
  front(b,[-55.6,90.89],[-55.52,84.08],w=>{
    b.wall(-.083,3.691,0,w,14.977,tex('nav69'))
    attic(b,.891,0,w-.14,7.347,18.719,2.253,'nav69Roof',far)
    if(far)return
    run(w,3,(z,d)=>shopfront(b,z,d,3.834,'nav93Door'))
    balcony(b,0,1.942,4.693,.632,false)
    for(const y of [9.039,12.284,15.453,18.487])cornice(b,w,y,.178,.138)
  })
  front(b,[-55.63,107.08],[-55.6,90.89],w=>{
    b.wall(-.069,4.409,0,w,14.225,tex('nav65'),1.071)
    cornice(b,w,18.573,.332,.277,cream)
    if(far)return
    run(w,6,(z,d,i)=>shopfront(b,z,d,4.561,i===1?'nav93ArchDoor':'nav65Door',i>1,i>1))
    balcony(b,-w*.191,3.532,5.127,.974,false)
    for(const y of [4.35,10.92,14.329])cornice(b,w,y,.146,.126,white)
  })
  const school=[[-52.81,128.36],[-54.04,118.86],[-54.46,107.59]]
  for(let i=0;i<2;i++)front(b,school[i],school[i+1],w=>{
    b.wall(-.056,3.667,0,w,16.499,
      tex('navEFR',0xffffff,([,y,z])=>[(.5+z/w+i)*.5,(y-3.667)/16.49]),1.159)
    if(far)return
    for(const y of [.414,7.337,11.195,15.879,20.075])cornice(b,w,y,.21,.177,0xc89876)
    run(w,i?3:2,(z,d,j)=>{
      b.wall(-.095,.18,z,d*.607,3.63,tex(i?'nav93Door':'nav65Door'),.986)
      if(i===1&&j===2)balcony(b,z,d,7.072,.97,false)
    })
  })
  // The end house and the Passetto return are registered together in navona-north.js.
}

function lorenesi(b,far){
  const site=navonaBlock(220589071)
  envelope(b,site,11.373,0xb8a183,far,{...tiled,maxRise:1.226})
  nicolaFront(b,far)
  feboLeft(b,far)
  feboRight(b,far)
}

// The west side of the square, former Palazzo de Cupis. The glass bay window
// in the measured panorama is offset from the axis of the central balcony.
function deCupis(source,far,balcony){
  const b=source.elevation([[0,0],[7.501,7.501],[16.633,15.39],[22.663,20.615]])
  const site=navonaBlock(1710630)
  context(b,site,22.663,far,0xddba8d,(x,z)=>x<-2.03||x>30||z>112.64,'cuoreBay',
    {...tiled,maxRise:1.984,slope:.207})
  const pts=[[-2.5,48.67],[-2.32,74.86],[-2.21,91.94],[-2.07,112.36]]
  for(let i=0;i<3;i++)front(b,pts[i],pts[i+1],w=>{
    const n=[6,4,5][i]
    run(w,i?1:2,(z,d)=>b.wall(-.051,7.501,z,d+.012,15.061,tex('navDeCupis',0xd9c9b4),.931),0)
    b.wall(-.043,.071,0,w,7.451,0xdcac71)
    for(const y of [7.011,11.621,14.487,22.46])cornice(b,w,y,y>22?.414:.113,.171,travertine)
    if(far)return
    run(w,n,(z,d,j)=>{
      const door=i===1&&j===3
      shopfront(b,z,d,4.397,door?'navDeCupisDoor':'nav93Door',door?null:(i===0&&j===2?'navDeCupisStall':true),!door)
      if(!door)b.wall(-.127,4.862,z,1.309,1.628,tex('navDeCupis',0xffffff,
        ([,y,u])=>[.569+(u-z)*.069,.058+(y-4.862)*.17]))
      if(i===0&&j<2)b.box(-.229,4.594,z,.533,.172,d,travertine)
    })
    // Closely spaced top lights and closed shutters on the church end
    // follow the northward sightline in vetD, above the older open bays.
    run(w,n,(z,d,j)=>{
      const close=(i===0&&j>1)||(i===1&&j<3)
      if(close){
        b.wall(-.084,14.491,z,d+.003,7.973,tex(j%2?'cupisPair':'cupisWindow',0xf9eee8),2.645)
        b.box(-.101,18.449,z,.218,.118,1.894,0xd9c6ab)
      }
      if((i===1&&j===1)||(j===0&&i===0)||(j===2&&i===2)){
        b.box(-.147,14.989,z+d*.481,.098,14.898,.114,0x644d3d)
        b.beam([-.147,22.434,z+d*.481],[-.538,22.734,z+d*.481],.118,0x644d3d)
      }
    })
    b.box(-.282,22.619,0,.588,.146,w,0x624634)
    if(i===0){
      balcony(b,-w*.306,w*.361,4.545,1.036,false)
      balcony(b,w*.317,w*.32,4.682,1.072,false)
      b.box(-.637,8.922,w*.399,1.342,2.296,4.587,cream)
      b.wall(-1.312,7.791,w*.399,4.57,2.23,tex('navDeCupisGlass'))
    }else{
      balcony(b,-w*.234,w*.471,4.674,.792,false)
      if(i===2){
        const q=w*.374
        b.box(-.527,7.097,q,1.096,.311,4.48,cream)
        b.wall(-1.085,6.587,q,4.409,1.941,tex('navDeCupisBalcony'))
      }
    }
  })
  hip(source,[[-2.91,48.451],[-2.471,112.579],[11.631,112.791],[11.132,48.761]],20.712,
    [4.227,22.947,55.493],[4.597,22.947,105.66],far,true)
  if(!far){
    // The two low chimney caps and the large pierced pot break the eave
    // line in the same order as the closed shutters viewed from the north.
    for(const [x,z,w,h]of [[-.562,65.457,1.914,22.079],[-.488,68.974,1.974,22.211],
      [-.844,78.251,2.336,22.271]]){
      source.box(x,(h+20.669)/2,z,1.081,h-20.669,w,0xb28e71)
      source.box(x,h,z,1.221,.119,w+.181,0x795b48)
      run(w,3,p=>source.wall(x-.548,h-.401,z+p,.245,.278,0x4e372a))
    }
  }
}

// The red building follows the actual rounded end of the stadium. Each
// planar section samples the corresponding interval of the continuous photo.
function arc(b,id,points,map,h,n,far,balcony,bal=false,start=0,stop=1){
  const dist=[0]
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i],p=points[i-1]
    dist.push(dist.at(-1)+Math.hypot(x-p[0],z-p[1]))
  }
  const length=dist.at(-1)
  for(let i=1;i<points.length;i++)front(b,points[i-1],points[i],w=>{
    const at=dist[i-1],height=h-3.911
    const band=(u)=>start+(stop-start)*u/length
    const finish=tex(map,0xffffff,([,y,z])=>[band(at+z+w*.5),(y-3.822)/height])
    b.wall(-.082,3.822,0,w+.019,height,finish,id===220589076?1.12:1.063)
    cornice(b,w,h-.119,.305,.25,edge)
    if(far)return
    for(const y of [3.816,7.663,h-4.316])cornice(b,w,y,.189,.113,travertine)
    const step=length/n
    for(let j=0;j<n;j++){
      const p=(j+.5)*step
      if(p<at||p>=at+w)continue
      const z=p-at-w*.5
      shopfront(b,z,step*.865,3.934,j===2?'nav93ArchDoor':'nav93Arch')
      if(bal&&j===2)balcony(b,z,step*1.367,7.564,.863,false)
    }
  })
}
function northernCurve(b,far,balcony){
  const blocks=[
    [125988157,18.529,0xe8d6b3,'navCorsiaSide',(x,z)=>x<-1.9&&z<122.4],
    [220589072,18.529,0xe8d6b3,'navCorsiaSide',x=>x<-3.06],
    [220589074,18.388,plaster,'cuoreBay',(x,z)=>x>28.5||x>23&&z>132],
    [220589076,20.019,reddish,'navTerra',(x,z)=>x<-5.18&&z<140.52],
    [220589075,14.896,0xe5ba91,'navCorsiaSide',(x,z)=>z<143.04&&x<-23.11||x<-39.83&&z>143&&z<172.52]
  ]
  for(const [id,h,col,map,where]of blocks)context(b,navonaBlock(id),h,far,col,where,map)
  arc(b,125988157,[[-2.16,115.11],[-3.21,122],[-5.2,129.68]],'navWhite',18.529,5,far,balcony)
  arc(b,220589076,[[-5.2,129.68],[-7.52,132.69],[-15.7,137.85],[-20.89,139.83],[-24.48,140.41]],
    'navTerra',20.019,5,far,balcony,true)

  lorenesi(b,far)
  northGate(b,far,balcony)
}

export function navonaEnds(b,far,balcony){
  torres(b,far)
  braschi(b,far)
  cuore(b,far)
  northOfMoro(b,far,balcony)
  northernEast(b,far,balcony)
  deCupis(b,far,balcony)
  northernCurve(b,far,balcony)
}
