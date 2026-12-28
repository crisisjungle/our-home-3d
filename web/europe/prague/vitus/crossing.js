import {sculpture} from './fittings.js'
import {frame,mix,TAU} from './mesh.js'

export {crossingFigures} from './piers.js'

export function pulpit(b) {
  // The polygonal pulpit stands against the first pier past the
  // crossing. The photographed stair descends east along the choir.
  const x=70,z=-5.673
  b.lathe('oakDark',x,1.02,z,[[0,.052],[.193,.146],[.301,.137],[.563,.443],[.762,.742],
    [.91,.83],[.99,.86],[1.033,.825],[2.22,.836],[2.283,.876],[2.341,.882],[2.341,0]],8)
  b.lathe('red',x,3.328,z,[[0,.842],[.07,.918],[.127,.843],[.129,0]],8,.85)
  b.lathe('oakDark',x,4.19,z,[[0,.036],[.08,.53],[.134,.898],[.32,1.016],[.397,.927],
    [.438,1.049],[.735,.89],[.88,.954],[1.01,.793],[1.186,.625],[1.32,.04]],8)
  for(let i=0;i<8;i++){
    const a=i*TAU/8,nx=Math.cos(a),nz=Math.sin(a)
    const g=(d,u)=>[x+d*nx+u*nz,z+d*nz-u*nx]
    const f=frame(g(.78,-.355),g(.78,.355))
    const h=f.w
    b.panel(i%2?'pulpitFace':'pulpitBack',f,0,h,2.007,3.265,.017,1.33)
    b.panel('pulpitBase',f,0,h,1.72,2.02,.016,1.16)
    b.panel('pulpitFrieze',f,0,h,4.289,5.013,.203,1.12)
    b.prism('oakDark',f,-.052,.055,1.961,3.27,-.02,.07)
    for(const y of [1.984,2.266,3.14,3.313,4.453,4.825]) {
      const d=y>4?.221:.055
      b.line('brass',f(-.04,y,d),f(h+.046,y,d),.021,5,.68)
    }
    const [px,pz]=g(.71,0)
    b.lathe('brass',px,4.871,pz,[[0,.115],[.184,.129],[.242,.083],[.519,.05],
      [.664,.098],[.712,.063],[.744,0]],7,.82)
  }
  sculpture(b,'pulpitCrown',frame([x-1.17,z],[x+1.17,z]),1.17,4.05,0,2.046,3.067,.962,[
    [.008,.514,.534,.014,0],[.067,.476,.566,.076,0],[.171,.489,.56,.082,0],
    [.195,.429,.606,.143,0],[.242,.329,.669,.223,0],[.307,.292,.646,.358,0],
    [.371,.239,.707,.446,0],[.413,.257,.686,.637,0],[.489,.113,.851,.776,0],
    [.542,.171,.802,.836,0],[.669,.075,.854,.934,0],[.772,.112,.829,.982,0],
    [.914,.214,.783,.834,0],[.976,.31,.641,.591,0],
  ],1.34)
  const a=x+.45,d=3.18
  for(let k=0;k<12;k++){
    b.box('oakDark',a+d*k/12,.0,z,.276,.172*(12-k),.891,.789)
  }
  for(const s of [-1,1]){
    const f=frame([a,z+s*.475],[a+d,z+s*.475])
    const at=(u,v)=>f(d*u,2.038-1.916*u+v*1.289,.034*s)
    b.grid('pulpitSide',12,3,at,null,1.26)
    for(const y of [0,.14,.93,1.0])b.line(y===.14?'brass':'oakDark',at(0,y),at(1,y),y===.14?.021:.061,6)
    for(let k=0;k<=4;k++)b.line('oak',at(k/4,0),at(k/4,1),.051,6)
  }
  b.box('oakDark',a+d,.0,z,.176,1.92,1.13)
}
