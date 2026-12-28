// Sant'Agnese in Agone. The lower openings on the Piazza axis are
// round-headed; the returns towards the drum have a recessed square light.
// See the opposed views by Fallaner and Jebulon before changing either.
import {PI,frame} from './stonework.js'
import {relief} from './carved-relief.js'
import {sample,spindle} from './agone-terrace.js'

const stone=0xd5cfc6,light=0xe9e4dc,base=0xbab3a8,shade=0x786e61
const ivory=0xede7dc,iron=0x242527,both=[-1,1]

export function dial(b,z){
  const h=21.15,face=sample(z>0?'dialN':'dialS',([,y,t])=>[.5+(t-z)/2.21,.5+(y-h)/2.279],1.76)
  // The overview plate used to show a second dial above the projecting
  // ring. Give the numbered band, inner face and indicator one shared axis.
  for(let i=-8;i<8;i++){
    const pt=(k,y)=>[-3.161+.066*(k*.271)**2,y,z+k*.271]
    for(const [y,v,d,m] of [[19.344,19.507,.08,light],[19.507,22.714,0,sample('attic',([,y,u])=>[.5+(u-z)/4.336,(y-19.507)/3.207],1.423)],
      [22.713,22.775,.092,base],[22.775,22.926,.139,light]]){
      const p=[pt(i,y),pt(i+1,y),pt(i+1,v),pt(i,v)]
      for(const a of p)a[0]-=d
      b.surface(p,m)
    }
  }
  for(const sign of both){
    for(const w of [2.471,4.247]){
      const t=z+sign*w
      b.box(-2.802,21.151,t,.444,3.475,.843,stone)
      b.wall(-3.033,19.591,t,.681,3.164,sample('jamb'))
      frame(b,-3.047,19.525,t,.73,3.237,.062,.054,light)
      for(const y of [19.422,22.819])b.box(-2.96,y,t,.374,.191,.894,light)
    }
  }
  b.disc(-3.179,h,z,1.105,1.139,face,44)
  b.ring(-3.061,h,z,1.226,1.259,.145,.157,shade,44)
  b.ring(-3.213,h,z,1.212,1.245,.093,.055,light,44)
  b.ring(-3.224,h,z,1.111,1.144,.031,.032,base,44)
  b.close(()=>{
    if(z>0){
      // Open dial with the hanging iron pointer seen in Wilfredor.
      b.box(-3.217,h,z,.056,1.056,.047,shade)
      b.bead(-3.249,h-.395,z,.056,base,8)
      b.ring(-3.203,h,z,.56,.586,.03,.027,shade,34)
    }else{
      b.ring(-3.193,h,z,.543,.554,.024,.017,base,34)
      b.box(-3.223,h,z,.041,.917,.038,iron)
    }
    b.bead(-3.243,h,z,.067,z>0?base:iron,9)
  })
}

function rail(b,x,y,w,h,count){
  const point=(t,l,d)=>[x+.118*t*t+d,l,t*w*.5]
  for(const [u,v,d]of [[0,.135,.184],[.753,.828,.163],[.828,.884,.185],[.884,.953,.211],[.953,1,.241]]){
    for(let j=-4;j<4;j++){
      const lo=j/4,hi=(j+1)/4
      const A=point(lo,y+u*h,-d),B=point(hi,y+u*h,-d),C=point(hi,y+v*h,-d),D=point(lo,y+v*h,-d)
      const P=point(lo,y+u*h,d),Q=point(hi,y+u*h,d),R=point(hi,y+v*h,d),S=point(lo,y+v*h,d)
      b.surface([A,B,C,D],u>.94?base:stone)
      b.surface([P,Q,R,S],base)
      b.surface([D,C,R,S],light)
      b.surface([A,B,Q,P],shade)
    }
  }
  b.close(()=>{
    for(let i=0;i<count;i++){
      const [u,,v]=point(2*(i+.5)/count-1,y,0)
      spindle(b,u,v,y+.119*h,.647*h,Math.min(w/count*.316,.105*h),7)
    }
  })
}

const crests={
  // The heraldic devices skew in opposite directions in the frontal
  // panorama. Trace the angels individually, leaving the arch unobscured.
  S:[[488,600],[240,444],
    [[42,147,191],[74,160,249],[98,155,252],[142,149,254],[197,168,277],[276,181,289],
      [338,192,278],[406,211,266],[435,223,255]],
    [[129,154,165],[166,108,167],[201,91,163],[237,83,169],[279,66,172],[318,44,175],
      [337,101,176],[376,115,172],[406,107,169],[448,69,144],[483,78,117],[494,84,104]],
    [[113,289,306],[152,260,307],[176,255,332],[218,266,382],[255,274,402],[291,285,419],
      [320,303,445],[337,301,382],[375,317,400],[417,344,434],[454,369,433],[494,389,418]]],
  N:[[506,598],[274,424],
    [[44,277,304],[68,263,323],[101,249,341],[148,260,357],[219,250,365],[277,246,345],
      [334,250,323],[388,252,300],[417,268,285]],
    [[107,254,271],[145,212,261],[178,151,248],[202,138,262],[239,112,255],[274,109,247],
      [301,104,236],[346,99,215],[391,93,198],[437,97,160],[484,107,127]],
    [[117,351,360],[163,344,392],[193,335,427],[232,333,443],[288,327,451],[324,310,464],
      [355,334,461],[396,349,451],[425,388,451],[463,405,440]]]
}
function shield(b,key){
  const [size,anchor,core,l,r]=crests[key],scale=.00929
  const uv=([,y,z])=>[(z/scale+anchor[0])/size[0],1-(anchor[1]+(28.442-y)/scale)/size[1]]
  const m=sample('arms'+key,uv,1.606)
  for(const rows of [l,r,core]){
    relief(b,m,size,rows,[rows===core?-4.36:-4.154,28.442,0],anchor,scale,
      rows===core?.492:.348,stone,1,.82)
  }
}

function archway(b,front,north){
  const r=1.392,spring=26.97,apex=29.66
  // Continue the arch through deep, dark reveals to the inner well.
  for(let i=0;i<20;i++){
    const point=(k,x,top)=>{
      const a=PI*k/20,z=Math.cos(a)*r
      return [x+.066*z*z,top?apex:spring+Math.sin(a)*1.55,z]
    }
    const p=point(i,-4.058),q=point(i+1,-4.058),u=point(i,-2.24),v=point(i+1,-2.24)
    b.surface([p,q,point(i+1,-4.058,true),point(i,-4.058,true)],stone)
    b.surface([u,v,q,p],0x665c50)
    b.surface([v,u,point(i,-2.24,true),point(i+1,-2.24,true)],shade)
  }
  for(const [x,rx,ry,t,d,m] of [[-3.826,1.726,1.878,.345,.209,base],
    [-3.927,1.681,1.83,.194,.19,light],[-4.053,1.519,1.671,.089,.063,stone],
    [-4.057,1.446,1.592,.068,.089,ivory]]){
    b.ring(x,spring,0,rx,ry,t,d,m,22,0,PI)
  }
  for(const s of both){
    b.box(-3.075,25.022,s*1.589,1.72,3.901,.402,base)
    b.box(-3.965,25.021,s*1.536,.081,3.912,.292,stone)
    b.box(-3.946,spring,s*1.522,.411,.111,.477,light)
    b.box(-3.885,spring-.126,s*1.567,.368,.103,.389,base)
    b.box(-3.759,spring-.236,s*1.53,.419,.076,.419,light)
    b.box(-2.842,spring,s*1.451,1.511,.163,.244,base)
  }
  b.box(-3.002,30.613,0,1.992,2.136,4.059,stone)
  // Join to the opposite spring with a barrel soffit. The opening remains
  // visible through the far wall, including the strip of sky at the base.
  for(let j=0;j<16;j++){
    const at=(i,u)=>[u,spring+1.56*Math.sin(i*PI/16),r*Math.cos(i*PI/16)]
    b.surface([at(j,-2.244),at(j+1,-2.244),at(j+1,.004),at(j,.004)],0x594f41)
  }
  rail(b,-4.116,23.087,2.867,1.241,8)
  if(front)b.close(()=>shield(b,north?'N':'S'))
}
function sideReturn(b){
  // Small recessed, unglazed return above a blind panel. Neither side
  // carries another copy of the pair of angels over the entrance arch.
  b.box(-2.647,27.294,0,.993,8.66,3.932,0x736455)
  b.box(-3.462,25.513,0,.901,4.861,3.874,stone)
  b.box(-3.478,30.728,0,.893,2.018,3.887,stone)
  for(const s of both)b.box(-3.446,28.841,s*1.176,.975,1.826,1.273,stone)
  b.wall(-3.183,27.928,0,1.139,1.828,sample('well',null,.531))
  frame(b,-3.92,27.804,0,1.361,2.055,.131,.105,light)
  frame(b,-3.926,23.358,0,1.526,4.277,.146,.105,stone)
  for(const y of [27.619,27.802,29.932])b.box(-3.968,y,0,.312,.084,1.725,light)
}
export function lowerOpening(b,i,north){
  if(i%2)sideReturn(b)
  else archway(b,i===2,north)
  for(const s of both){
    for(const [at,out,width] of [[3.461,3.889,.716],[2.583,4.135,.901]]){
      const pos=s*at
      b.box(-out+.138,27.418,pos,.452,8.553,width,stone)
      b.wall(-out-.097,23.426,pos,width,6.418,sample('arrises'))
      b.box(-out+.021,23.235,pos,.531,.293,width+.231,light)
      b.box(-out+.005,23.474,pos,.302,.157,width+.086,base)
      const cap=sample('leaf',([,y,z])=>[.5+(z-pos)/(width+.372),(y-29.931)/1.152],1.508)
      b.box(-out-.01,30.573,pos,.518,.945,width+.204,cap)
      b.box(-out-.023,30.018,pos,.48,.151,width+.162,stone)
      b.box(-out-.064,31.141,pos,.579,.181,width+.434,light)
      b.box(-out+.011,31.507,pos,.423,.581,width+.159,stone)
      b.close(()=>{
        for(const e of both){
          b.ring(-out-.259,30.832,pos+e*width*.438,.158,.175,.051,.078,cap,9)
          b.box(-out-.135,31.628,pos,.424,.177,width+.273,light)
        }
      },2)
    }
  }
  b.close(()=>{
    for(let j=-12;j<=12;j++){
      const z=.146*j
      b.box(-4.163+.064*z*z,32.023,z,.219,.175,.097,light)
    }
    for(const z of [-3.536,-2.565,2.565,3.536]){
      const x=Math.abs(z)<3?-4.41:-4.204
      b.box(x+.248,32.144,z,.449,.188,1.139,sample('eggs'))
      for(let i=-3;i<=3;i++)b.box(x+.16,31.98,z+.145*i,.165,.179,.093,ivory)
    }
  })
}
function shaft(b,x,z,r){
  const h=34.533,top=40.06,foot=r*.47
  const body=sample('shaft',([,y,q])=>[.5+(q-z)/(r*2),(y-h)/(top-h)],1.444)
  const head=sample('capital',([,y,q])=>[.5+(q-z)/(r*2.81),(y-top+.585)/.64],1.425)
  b.lathe(x,z,[[h-.084,r*1.29],[h+.04,r*1.245,ivory],[h+.104,r,stone],[h+foot*1.24,r*1.093,stone],
    [h+.292,r],[top-.6,r*.924,body],[top-.551,r*.979,stone],[top-.49,r*.965,head],
    [top-.182,r*1.183,head],[top-.024,r*1.462,head],[top+.058,r*1.53,stone]],body,14)
  b.close(()=>{
    for(const sign of both)b.ring(x-r*.91,top-.198,z+r*sign,.128,.166,.041,.095,head,10)
  },2)
}
export function upperOpening(b,i){
  // The side lights are narrower in both long views. Keep the inner
  // column attached to a wider reveal on each of those two faces.
  const delta=i%2?.278:0
  // Two engaged colonnettes edge each light. The larger shafts sit beyond
  // a narrow reveal and pair up with those of the adjoining opening.
  for(const s of both){
    b.box(-2.041,37.256,s*2.041,1.349,5.847,1.349,stone)
    b.box(-2.532,37.241,s*(1.572-delta/2),.761,5.787,1.192+delta,base)
    b.box(-2.364,33.851,s*(1.886-delta/2),1.342,1.404,1.864+delta,stone)
    b.box(-2.412,34.414,s*(1.879-delta/2),1.416,.167,1.983+delta,light)
    b.box(-2.424,34.523,s*(1.88-delta/2),1.273,.073,1.987+delta,base)
    shaft(b,-2.853,s*(1.176-delta),.275)
    shaft(b,-2.673,s*2.102,.365)
  }
  rail(b,-3.025,33.171,1.982-2*delta,1.414,4)
}

export function well(b,north){
  if(!north){
    // South tower. A warm inner screen is visible through the upper openings
    // from both long sides of the Piazza. Leave the east-west arch clear.
    const m=sample('well',null,.678)
    b.box(.47,37.191,-.398,2.379,5.867,2.521,m)
    b.box(.47,39.977,-.398,2.578,.221,2.523,shade)
    return
  }
  // Exposed steel frame at north. The bell hangs high enough to see
  // daylight between the lateral braces of the cage and its skirt.
  const frame=0x332e2c
  for(const s of both){
    for(const t of both){
      b.box(.969*s,36.957,1.152*t,.118,7.218,.121,iron)
      for(const h of [35.163,37.414]){
        b.beam([.96*s,h-1.123,1.148*t],[.96*s,h+1.127,-1.148*t],.084,iron,.089)
        b.beam([.96*s,h-1.123,1.148*t],[-.96*s,h+1.127,1.148*t],.084,iron,.089)
      }
    }
    for(const y of [34.39,36.232,38.502]){
      b.box(1.01*s,y,0,.142,.149,2.454,iron)
      b.box(0,y,1.121*s,2.208,.146,.134,frame)
    }
  }
  b.box(.003,38.37,0,2.511,.253,.262,frame)
  b.lathe(0,0,[[36.336,.598],[36.37,.631],[36.457,.624],[36.714,.458],[37.051,.403],
    [37.748,.327],[37.932,.248],[38.009,.113],[38.386,.089]],0x595047,20)
  b.bead(0,36.144,0,.085,iron,7,.166)
  b.close(()=>{
    for(const s of both){
      for(let h=24.21;h<28.28;h+=1.22){
        b.beam([.329,h-.591,1.133*s],[.331,h+.582,-1.133*s],.034,iron,.041)
        b.box(.331,h,0,.071,.054,2.296,iron)
      }
      b.box(.298,26.246,.388*s,.057,5.465,.071,iron)
      b.beam([.333,23.328,.071*s],[.333,28.66,1.077*s],.053,iron,.052)
    }
  })
}
