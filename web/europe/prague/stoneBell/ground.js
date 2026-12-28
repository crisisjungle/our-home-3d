import {PI,tex} from '../../domes/stonework.js'
import {mix} from '../../tyn/masonry.js'
import {wallPhoto,chip,panel,cut,pale,old,returnStone,mould,above,framePoint} from './tracery.js'
import fit from './survey.json'
const [low,high,shoulder,lip,cap]=fit.bands
const dark=0x212020,course=0x978066,silver=0x8e897d
const label=chip(432,280,112,182)
const hinge=0x524336
const end=11.989
// The house sign hangs out past the corner rather than lying flat
// on the string course. Use the surviving profile on GHMP p. 2.
function bell(B){
  const y=low-.179
  B.beam([.111,y-.023,end-.123],[-.311,y-.023,end+.026],.097,hinge,.103)
  B.box(-.267,y-.076,end+.009,.235,.095,.16,0x6c6356)
  for(const z of [end-.057,end+.063])
    B.ring(-.302,y-.143,z,.062,.106,.024,.057,hinge,16)
  const x=-.296,z=end+.017,bottom=y-.903
  const profile=[[0,.341],[.042,.343],[.072,.322],[.091,.292],
    [.117,.282],[.143,.268],[.248,.238],[.396,.205],[.506,.197],
    [.537,.19],[.579,.147],[.601,.108],[.614,.067],[.654,.052]]
  B.lathe(x,z,profile.map(([h,r])=>[bottom+h,r]),0x94816c,32,0,false)
  B.close(()=>{
    B.lathe(x,z,[[bottom+.39,.167],[bottom+.13,.23],[bottom,.297],[bottom,.341]],0x43352b,32)
    B.cylinder(x,z,bottom-.073,bottom+.33,.019,dark,8)
    B.bead(x,bottom-.05,z,.057,0x5a4537,10,.078)
    for(const [h,r]of [[.095,.303],[.157,.272],[.49,.21],[.526,.207]]){
      B.lathe(x,z,[[bottom+h-.013,r-.018],[bottom+h,r],[bottom+h+.012,r-.016]],0xb09979,24)
    }
  })
}
function notice(B,z){
  const w=.876,a=8.76,b=10.952
  const p=[[0,a,z-w],[0,a,z+w],[0,b,z+w],[0,b,z-w]]
  const v=[[.207,a+.176,z-w+.297],[.207,a+.176,z+w-.297],[.207,b-.252,z+w-.297],[.207,b-.252,z-w+.297]]
  for(let i=0;i<4;i++){
    const u=(i+1)%4
    B.surface([p[i],p[u],v[u],v[i]],i===0?pale:i===2?course:cut)
  }
  B.wall(.208,a+.171,z,w*2-.59,b-a-.42,0x3e362e)
  B.wall(.201,a+.188,z,1.035,1.571,label)
}
export function groundFloor(B){
  const [z,top,dh,r]=fit.entry
  const spring=11.23,rise=top-spring
  const R=1.517,step=.949
  let last=0
  for(const n of [1.927,z,9.557]){
    const door=n===z,W=door?R:.876
    panel(B,0,last,n-W,7.519,low)
    if(door){
      above(B,spring,n,W,rise+.311,low)
      mould(B,spring,n,1.088,rise-.118,[[0,.422],[0,.277,old],[.199,.077,cut],[.277,-.009,pale],
        [.304,-.011,course],[.371,.017,returnStone],[.429,0,cut]])
    }else{
      panel(B,0,n-W,n+W,7.519,8.76)
      panel(B,0,n-W,n+W,10.952,low)
      notice(B,n)
    }
    last=n+W
  }
  panel(B,0,last,end,7.519,low)
  for(const [a,b]of [[0,z-R],[z+R,end]]){
    B.box(.013,7.305,(a+b)/2,.107,.545,b-a,course)
    B.wall(-.041,7.225,(a+b)/2,b-a,.315,chip(319,879,511,120))
  }
  for(const s of [-1,1]){
    const a=z+s*R,b=z+s*1.088
    B.surface([[0,7.22,a],[0,spring,a],[.281,spring,b],[.281,7.22,b]],cut)
    B.box(.358,(spring+7.191)/2,z+s*(1.088+r)*.5,.24,spring-7.191,1.088-r,returnStone)
    B.box(.599,(dh+7.22)/2,z+s*(r+.068),.39,dh-7.22,.136,0x8d785f)
    B.box(.707,(dh+7.31)/2,z+s*r*.5,.186,dh-7.32,r-.012,0x282224)
    for(const v of [7.61,9.045,10.604]){
      B.box(.606,v,z+s*r*.518,.038,.081,r*.929,0x312727)
      for(let i=1;i<=5;i++)B.bead(.58,v,z+s*r*i*.17,.02,hinge,7)
    }
  }
  B.box(.398,(spring+dh)/2,z,.27,spring-dh,r*2+.014,returnStone)
  B.grid(24,1,(s,t)=>{
    const [v,u]=framePoint(s,spring,z,1.088,rise-.118)
    return [.42,mix(spring-.02,v,t),u]
  },0xb4aa9d)
  B.box(.494,7.185,z,1.297,.311,R*2,0xac9580)
  B.box(.605,7.335,z,.62,.065,r*2,cut)
  B.wall(.566,7.337,z,r*2,dh-7.337,chip(8,560,290,410,1.12))
  B.beam([.529,7.334,z],[.529,dh,z],.018,0x51413a)
  bell(B)
}
// Southern return to the alley, facing the school. Read the three
// pointed sills, both blind slits, rectangular grilles and enamel
// sign separately. The scale from a west window does not work here.
function passageWall(B){
  const edge=13.404
  const stucco=tex('bellReturn',0xffffff,([,y,z])=>[
    (13.51-z)*80/1088,1-(27.37-y)*80/1776])
  const detail=(x,k=1)=>tex('bellReturn',0xffffff,(_,i)=>[
    (x+(i===1||i===2?224:0))/1088,1-(1658+(i<2?108:0))/1776],k)
  const side=(z0,z1,y0,y1)=>panel(B,0,z0,z1,y0,y1,stucco)
  for(const [band,top,list] of [
    [7.122,low,[[2.523,.832,11.724,0],[7.682,.848,11.63,0]]],
    [low,high,[[2.643,1.015,18.092,1],[7.863,1.024,18.081,1]]],
    [high,lip-.266,[[2.673,1.015,24.429,1],[7.773,.483,22.86,2],[9.26,.472,23.309,2]]]
  ]){
    let cur=0
    for(const [z,r,tip,kind] of list){
      const a=z-r,b=z+r
      const sill=kind?band+.078:8.708
      side(cur,a,band,top)
      side(a,b,band,sill)
      cur=b
      if(!kind){
        side(a,b,tip,top)
        const w=r-.148,y=tip-.163
        // Bars lie in front of a deep screen, under four stone jambs.
        B.box(.052,sill+.097,z,.248,.194,r*2,returnStone)
        B.box(.06,tip-.082,z,.217,.164,r*2,cut)
        for(const s of [-1,1]){
          B.box(.111,(sill+tip)*.5,z+s*(r-.074),.294,tip-sill-.319,.148,0xb5a18b)
          B.box(.19,(sill+tip)*.5,z+s*(w-.024),.123,tip-sill-.303,.048,old)
        }
        for(let i=0;i<2;i++){
          const y0=mix(sill+.157,y,i*.5),y1=mix(sill+.157,y,(i+1)*.5)
          B.wall(.236,y0,z,w*2,y1-y0,detail(256,.855))
        }
        B.close(()=>{
          for(let i=-4;i<=4;i++)B.box(.075,(sill+y)*.5+.087,z+i*.144,.023,y-sill-.168,.024,0x372e28)
          for(let i=0;i<=11;i++)B.box(.057,mix(sill+.242,y-.034,i/11),z,.023,.029,w*2,0x413832)
        },2)
        continue
      }
      const blind=kind===2,rise=blind?.432:1.153
      const y=tip-rise,width=blind?.072:.233
      const n=r-width
      above(B,y,z,r,rise,top,stucco)
      const reveal=blind?.161:.273
      const outline=blind?[[0,reveal],[0,.038,returnStone],[.022,.018,old],[width,0,stucco]]:
        [[0,.31],[0,.221,old],[.059,.139,0xab957c],[.076,.052,returnStone],[.102,-.011,cut],[width,0,returnStone]]
      mould(B,y,z,n,rise-width,outline,1.04,24)
      for(const s of [-1,1]){
        for(let i=1;i<outline.length;i++){
          const [a,d]=outline[i-1],[b,e,stone]=outline[i]
          B.grid(1,1,(q,t)=>[mix(d,e,q),mix(sill,y,t),z+s*(n+mix(a,b,q))],stone)
        }
        if(!blind)for(let j=1;j<=6;j++){
          const u=(.477*j/7)+(s>0?.5:0)
          const [p,v]=framePoint(u,y,z,n+.106,rise-width+.106,1.04)
          const [p2,v2]=framePoint(u,y,z,r,rise,1.04)
          B.beam([-.012,p,v],[-.004,p2,v2],.009,old,.009,[1,0,0])
        }
      }
      B.box(.123,sill,z,.386,.099,r*2+.045,cut)
      B.grid(22,1,(s,t)=>{
        const [v,u]=framePoint(s,y,z,n,rise-width)
        return [reveal,mix(y,v,t),u]
      },blind?0xb7a389:stucco)
      if(blind){
        B.wall(reveal,sill,z,n*2,y-sill,0xbba891)
        for(let j=0;j<5;j++)B.box(.147,mix(sill+.1,y-.08,j/4),z,.03,.011,n*2,old)
      }else{
        const head=tip-1.218,w=.49
        // Lintel, pair of slit windows and stone mullion behind the arch.
        panel(B,reveal,z-n,z+n,head,y+.004,stucco)
        for(const s of [-1,1]){
          B.box(.281,.5*(head+sill),z+s*.5*(n+w),.224,head-sill,n-w,cut)
          B.box(.214,.5*(head+sill),z+s*(w+.014),.14,head-sill,.055,returnStone)
          B.wall(.458,sill,z+s*(w*.5+.038),w-.074,head-sill,chip(8,280,90,249,.555))
          B.box(.377,.5*(head+sill),z+s*w*.5,.091,.046,w,0x423831)
        }
        B.box(.341,sill+(head-sill)*.5,z,.275,head-sill,.182,0xb39d82)
        B.box(.178,sill+(head-sill)*.5,z,.095,head-sill,.113,0xd1c0a5)
        B.box(.302,head+.022,z,.322,.046,w*2,old)
      }
    }
    side(cur,edge,band,top)
  }
  B.box(-.029,10.656,1.047,.094,.413,.831,0x50362f)
  B.wall(-.079,10.463,1.047,.804,.388,detail(8))
}
function crest(B,length,number=20,publicFace=true){
  const y=lip-.25
  for(const [height,out,tone]of [[shoulder,.103,returnStone],[shoulder+.18,.18,old],[y-.225,.281,cut],
    [y-.042,.342,0xcdb595],[lip-.053,.431,course],[lip+.042,.465,silver]]){
    const h=height===shoulder?.132:height===shoulder+.18?.247:.16
    B.box(-out*.468,height,length*.5,out*1.27,h,length+out*1.56,tone)
  }
  if(publicFace)for(const h of [low,high]){
    B.box(-.069,h-.116,length*.5,.18,.147,length+.209,old)
    B.box(-.083,h-.035,length*.5,.265,.093,length+.264,returnStone)
    B.box(-.099,h+.012,length*.5,.286,.026,length+.282,silver)
  }
  const n=number
  const r=cap-lip
  B.box(-.109,lip+.5*r,length*.5,.567,r,length+.351,0xd1c5b1)
  for(let i=0;i<n;i++){
    const z0=(length+.294)*i/n-.147,z1=z0+(length+.294)/n
    B.wall(-.396,lip+.012,.5*(z0+z1),z1-z0-.017,r-.03,
      chip(8,8,409,254,1.06-(i%3)*.043))
    B.box(-.399,lip+.5*r,z0,.112,r,.055,returnStone)
  }
  B.box(-.107,cap-.023,length*.5,.75,.089,length+.679,0x68594b)
  B.box(-.103,cap+.042,length*.5,.79,.034,length+.716,0x676a63)
}
export function returns(B){
  B.frame(0,end,-Math.atan2(13.389,.547),()=>{
    passageWall(B);crest(B,13.403,22)
  })
  crest(B,end)
  B.frame(13.389,end+.547,Math.PI+.049,()=>crest(B,12.767,21,false))
  B.frame(14.016,-.21,Math.PI*.5-.016,()=>{
    crest(B,1.875,3,false)
    B.frame(0,6.041,0,()=>crest(B,7.956,13,false))
  })
  for(const [x,z]of [[-.067,-.041],[.013,12.044],[13.393,12.534],[14.014,-.21]]){
    B.box(x,26.487,z,.601,.995,.594,cut)
    B.box(x-.057,.5*(lip+cap),z,.775,cap-lip,.788,0xc6b899)
    B.box(x-.061,cap+.04,z,.884,.11,.873,0x5f5b52)
  }
}
