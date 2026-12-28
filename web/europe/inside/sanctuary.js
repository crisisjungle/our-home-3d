// Presbytery as refurbished in the 1980s. The two rings sit on the EAST
// crossing piers. See scripts/europe/choirfit.py for the camera estimates.
import {Color} from 'three'
import {altarBishop} from './altar-bishops.js'
import {altarFront,altarSlab} from './mensa.js'
import {ciboriumX as X,bronzeColumns,pyx,suspendedCross,embossedCupola} from './ciborium.js'
import {southernOrgan} from './organ/index.js'
import {retrocoro,retroBlocks} from './retrocoro/index.js'
import {northOrgan} from './northOrgan/index.js'
import atlas from './choir.json'
import {mantle} from './reliefs.js'
import {tau,line} from './stone.js'
const half=Math.PI/2,bronze=0x63513e,gold=0x9d784c,bright=0xdab270,
      wax=0xffefdd,black=0x2a2221,walnut=0x351f17,step=0xdac6ae
const {cos,sin}=Math
const pale=new Color(3.381,3.664,4.018),glint=new Color(2.389,2.473,2.562)
export const tableX=105.28,pulpitX=107.2
const floor=.98
function surfaces(k){
  const uv=(key,u,v)=>{
    const [x,y,w,h]=atlas[key]
    return [x+w*u,y+h*v]
  }
  const panel=(key,x,y,z,w,h,a=0,c=0xffffff)=>{
    const [u,v,U,V]=atlas[key]
    k.panel('choir',x,y,z,w,h,a,c,[U,V,u,v])
  }
  function drum(key,x,z,y,h,r,R=r,n=4,theta=0,c=0xffffff){
    for(let i=0;i<n;i++)k.grid('choir',Math.max(6,Math.ceil(48/n)),2,(u,v)=>{
      const t=theta+tau*(i+u-.5)/n,d=r+(R-r)*v
      return [x-d*cos(t),y+h*v,z+d*sin(t),...uv(key,u,v)]
    },c)
  }
  // Each row follows the outline of the named figure on the atlas. Use
  // a closed ribbed section in depth; only the front texture is measured.
  // The rear is shaded bronze, not the mirrored front of the figure.
  const silhouettes={
    incense:[[.02,.48,.56],[.05,.36,.61],[.17,.38,.61],[.22,.27,.73],[.32,.18,.79],[.41,.25,.83],[.53,.23,.71],[.65,.2,.77],[.73,.47,.68],[.89,.44,.59],[.978,.41,.55]],
    wing:[[.043,.47,.55],[.077,.36,.58],[.17,.35,.59],[.22,.22,.68],[.29,.18,.77],[.49,.23,.74],[.69,.21,.77],[.77,.38,.68],[.92,.38,.58],[.974,.39,.54]],
    crown:[[.12,.38,.48],[.146,.35,.55],[.21,.38,.57],[.26,.32,.66],[.33,.24,.72],[.44,.25,.81],[.59,.29,.75],[.76,.32,.73],[.92,.43,.7],[.97,.43,.7]],
    partner:[[.02,.47,.56],[.09,.41,.60],[.18,.42,.56],[.23,.36,.64],[.43,.34,.70],[.64,.39,.68],[.94,.42,.70]],
    bracket:[[.01,.29,.5],[.06,.25,.48],[.23,.3,.5],[.28,.33,.53],[.36,.23,.74],[.51,.34,.83],[.67,.43,.71],[.87,.52,.63],[.98,.56,.62]],
    teacher:[[.025,.4,.51],[.09,.28,.55],[.26,.34,.57],[.33,.22,.81],[.42,.14,.89],[.69,.18,.95],[.86,.22,.91],[1,.44,.77]],
    kneel:[[.12,.51,.58],[.18,.41,.68],[.21,.34,.63],[.29,.21,.72],[.52,.17,.87],[.67,.32,.77],[.78,.23,.83],[.87,.19,.89],[.94,.22,.76]]
  }
  function figure(key,x,y,z,h,angle=0,ratio,back=bronze){
    const right=[sin(angle),cos(angle)],front=[-cos(angle),sin(angle)]
    const point=(dx,dy,dz)=>[x+dx*right[0]+dz*front[0],y+dy,z+dx*right[1]+dz*front[1]]
    const tint=['kneel','wing','incense','partner'].includes(key)?glint:undefined
    mantle(k,'choir',atlas,key,silhouettes[key],(a,b,c)=>point(a*h,b*h,c*h),{ratio,back:'gold',tone:back,tint})
    // Wings project outside the body contour.
    const P=(a,b,c)=>point(a*h,b*h,c*h)
    if(['incense','wing','partner','kneel'].includes(key)){
      const r=key==='kneel'?.83:1
      for(const j of [-1,1]){
        k.rib('gold',[P(.06*j,.63,-.01),P(.17*j,.78,-.08),P(.168*j,.91*r,-.12),P(.178*j,.977*r,-.15)],h>.9?[.072,.097,.073,.025]:[.05,.068,.036,.008],0x433936,9)
        k.rib('gold',[P(.19*j,.82*r,-.1),P(.18*j,.6,-.14),P(.096*j,.35,-.12)],[.075*r,.067*r,.006],0x50443c)
      }
      k.rib('gold',[P(-.09,.57,.08),P(-.12,.25,.02),P(-.147,.065,-.015)],[h*.07,h*.05,h*.034],bronze)
    }
    if(key==='crown'){
      k.rib('gold',[P(.065,.80,.08),P(.22,.77,.09),P(.232,.982,.16)],[.062,.047,.034],bronze,8)
      k.rib('gold',[P(-.047,.825,.08),P(-.185,.7,.13),P(-.18,.86,.19)],[.073,.045,.03],bronze,8)
    }
  }
  return {panel,drum,figure,uv}
}
function steps(k){
  const lip=new Color(2.572,2.18,1.934)
  // Seven risers in two radii. The first two wrap the whole marble apron.
  for(let i=0;i<7;i++){
    const q=i<2,r=q?8.85-i*.42:4.29-(i-2)*.39,x=q?105.3:104.55,p=.14*(i+1)
    k.lathe('stone',x,0,[[p-.141,r,.316],[p-.043,r,.52],[p-.041,r+.022,1.24],
      [p-.018,r+.022,1.624],[p,r,2.174],[p,r-.19,1.626],[p,0,1]],80,lip)
    k.box('stone',x+(132-x)/2,p-.14,0,132-x,.139,2*r,step)
  }
  k.lathe('stone',131.5,0,[[0,7.48],[1.76,7.48],[1.76,0]],32,0x9e8876)
  k.box('stone',122.72,.23,0,21.8,1.53,14.74)
  for(const side of [-1,1]){
    k.box('stone',113.45,.27,side*5,4.07,1.48,5.83)
    k.box('oak',109.64,.32,side*5,2.28,.59,4.05,walnut)
    for(let i=0;i<7;i++){
      const z=side*(3.29+i*.598),x=109.31
      k.box('oak',x,.886,z,.76,.193,.548,0x663c26)
      k.box('oak',x+.34,.99,z,.113,1.062,.588,0x592c19)
      k.lathe('oak',x+.34,z,[[1.899,.289],[2.055,.29],[2.185,.214],[2.22,0]],10,0x663623)
      k.box('gold',x+.28,1.01,z+.288,.032,1.056,.022,gold)
    }
    k.box('oak',107.39,.287,side*5.26,.53,.443,4.92,0x623a24)
    k.box('oak',107.39,.73,side*5.26,.59,.05,5.02,0x875038)
    for(let i=0;i<=11;i++)k.box('gold',107.1,.317,side*(2.81+i*.439),.026,.392,.028,gold)
    if(side>0)for(let i=0;i<6;i++){
      const y=.97+i*.131
      k.box('stone',109.17+.45*i,y,0,.95,.135,5.36,step)
      k.box('gold',108.67+.45*i,y+.09,0,.045,.036,5.36,bright)
    }
  }
  // Cordons around the lower treads, including the returns.
  for(let i=0;i<=10;i++){
    const ang=-1.49+i*.298
    const at=(t,y)=>[105.30-8.20*cos(t),y,8.20*sin(t)]
    const [x,,z]=at(ang,0)
    k.lathe('iron',x,z,[[.28,.143],[.33,.136],[.392,.093],[.64,.042],[.94,.048],[.971,.067],[1.04,.047],[1.055,0]],10,0x332828)
    if(i<10)k.rib('dusk',line(14,t=>at(ang+.298*t,.94-.224*sin(t*Math.PI))),.022,0x760f20,6)
  }
}
export function behindCord(x,z){
  if(retroBlocks(x,z))return true
  // In the central return, the back of the carved stalls is at
  // x=139.85 m. Keep at least .68 m clear, then join the old boundary
  // at the spring of the end piers. The 2018 photos were taken here.
  const end=Math.min(141.3,140.55+.85*Math.max(0,Math.abs(z)-1.22))
  if(x>=105.3&&x<end&&Math.abs(z)<8.83||Math.hypot(x-105.3,z)<9.22)return true
  if(x>106.94&&x<127.35&&Math.abs(z)<11.67)return true
  if(x>108.02&&x<115.99&&z< -11.58&&z> -12.08)return true
  if(x>108.02&&x<115.99&&z>11.58&&z<(Math.abs(x-112)>1.074?12.58:11.97))return true
  return Math.hypot(x-pulpitX,Math.abs(z)-9.6)<3.47
}
// Dell'Orto's iw44 shows the long altar cloth and tall candles.
// The registered Chor series has the bare stone. Keep the two
// arrangements separate, without adding them to the fixed carving.
function vestments(k,x,y){
  k.box('dusk',x,y+1.198,0,2.66,.029,3.51,wax)
  k.panel('cloth',x-1.343,y+1.012,0,3.606,.215,half)
  for(const s of [-1,1]){
    k.box('dusk',x,y+1.021,s*1.759,2.66,.204,.015,wax)
    for(const i of [0,1,2]){
      const px=105.46+i*.35,z=s*(2.576+.315*i)
      k.lathe('gold',px,z,[[.28,.15],[.37,.156],[.46,.092],[.75,.052],[.82,.09],[1.1,.07],[1.31,.124],[1.4,.083],[1.58,.054],[1.74,.148],[1.78,.15]],12,gold)
      k.lathe('dusk',px,z,[[1.77,.042],[3.596,.043],[3.61,0]],8,wax)
    }
  }
}

function mensa(k,dressed){
  // Veneranda Fabbrica del Duomo: 3.40 m by 2.60 m monolith over ten
  // half-octagonal pilasters. ccs19 shows the brocatello without the cloth.
  const x=tableX,y=floor
  k.box('stone',x,y,0,2.05,1.04,2.89,0xd0a775)
  k.box('stone',x,y,0,2.31,.084,3.1,0xe8c693)
  for(const side of [-1,1]){
    for(const n of [-1.46,-.5,.5,1.46]){
      const u=x+side*1.02
      k.lathe('gold',u,n,[[y,.142],[y+.102,.142],[y+.129,.118],[y+.86,.095],[y+.916,.125],[y+.983,.157],[y+1.018,.149]],8,0xbe9659,Math.PI/8,true)
    }
    k.lathe('gold',x,side*1.45,[[y,.15],[y+.12,.101],[y+.867,.093],[y+.966,.14],[y+1.01,.138]],8,0xc59a61,Math.PI/8,true)
    altarFront(k,x,y,side)
  }
  altarSlab(k,x,y)
  if(dressed)vestments(k,x,y)
  // Liturgical lectern to the north of the altar.
  const d=101.2
  k.lathe('gold',d,-4.21,[[.28,.47],[.37,.45],[.49,.25],[1.12,.154],[1.4,.36],[1.51,.47],[1.59,.48],[1.6,.01]],12,bronze)
  k.box('stone',d,1.59,-4.21,.69,.087,1.03,step)
}
function ciborium(k,{drum,panel,figure,uv}){
  const profile=(list,n=32,col=bronze,phase=0)=>k.lathe('gold',X,0,list,n,col,phase)
  // Stepped podium in two colours with the small flight between its turrets.
  k.box('stone',X,1.73,0,3.02,.13,8.84,0xe0c6aa)
  k.box('gold',X+.31,1.86,0,1.94,1.41,7.9,bronze)
  k.box('gold',X+.27,3.21,0,2.15,.097,8.29,gold)
  profile([[1.77,1.55],[2.02,1.51],[2.12,1.44],[3.19,1.47],[3.27,1.54],[3.33,1.54],[3.33,0]],8,0x80554a,Math.PI/8)
  for(let i=0;i<8;i++){
    const t=tau*i/8
    panel('tablet',X-1.41*cos(t),2.07,1.41*sin(t),1.048,1.091,half-t,pale)
  }
  for(let i=0;i<5;i++){
    const px=X-2.27+.266*i,y=1.86+i*.296
    k.box('gold',px,y,0,.48,.291,.92,bronze)
    k.box('gold',px,y+.281,0,.52,.034,.97,gold)
    panel('flight',px-.277,y,0,.914,.287,half,pale)
  }
  for(const s of [-1,1]){
    for(const [key,u,w] of [['relief',1.979,.704],['carving',2.649,.66],['relief',3.376,.728]]){
      panel(key,X-.674,2.012,s*u,w,1.16,half,glint)
    }
    for(const q of [1.59,2.26,3.02,3.72])k.box('gold',X-.72,1.87,s*q,.066,1.41,.061,gold)
    const z=4.12*s
    k.box('oak',X,1.76,z,.88,2.02,.68,black)
    panel('pedestal',X-.46,1.92,z,.61,1.75,half,glint)
    for(const y of [1.78,2.03,3.56,3.71])k.box('gold',X,y,z,.97,.077,.826,bronze)
    altarBishop(k,X,z)
    const v=s*2.513
    k.lathe('gold',X-.15,v,[[3.26,.33],[3.39,.27],[3.42,0]],10,bright)
    figure(s<0?'incense':'wing',X-.19,3.398,v,1.72)
    k.rib('gold',[[X-.27,4.46,v+s*.19],[X-.4,4.66,v+s*.39],[X-.478,4.69,v+s*.477]],.049,gold)
    const u=v+s*.478
    k.lathe('gold',X-.479,u,[[4.67,.04],[4.81,.103],[4.85,.081],[4.89,.098]],12,bright)
    k.lathe('lit',X-.479,u,[[4.83,.059],[5.085,.108],[5.1,.087],[5.12,.01]],10,0xe4251e)
    k.lathe('gold',X-.479,u,[[5.058,.111],[5.081,.112]],12,gold)
  }
  bronzeColumns(k,uv)
  profile([[3.317,.61],[3.47,.59],[3.52,.65],[3.62,.54],[3.629,0]],16,bronze)
  for(let j=0;j<4;j++){
    const t=tau*(j+.5)/4
    const x=X-.655*cos(t),z=.655*sin(t)
    figure('kneel',x,3.6,z,1.094,t,.478)
    k.rib('gold',[[x,4.28,z],[x+.08*cos(t),4.56,z-.08*sin(t)],[x+.24*cos(t),4.63,z-.24*sin(t)]],.056,gold)
  }
  pyx(k)
  suspendedCross(k)
  profile([[6.64,0],[6.638,1.38],[6.707,1.56],[6.806,1.56],[6.839,1.493],[6.959,1.465],[7.142,1.493],[7.311,1.467],[7.409,1.59],[7.489,1.678],[7.568,1.705],[7.606,1.599],[7.91,1.519],[7.956,1.554],[7.982,1.483]],48,0x5a4b3a)
  drum('rose',X,0,6.912,.394,1.528,1.524,5,0,pale)
  drum('mould',X,0,7.477,.483,1.749,1.577,5,0,pale)
  for(let i=0;i<72;i++){
    const t=tau*i/72
    k.box('alloy',X-1.571*cos(t),7.394,1.571*sin(t),.071,.054,.051,0xbcae94,-t)
  }
  profile([[6.594,.63],[6.614,1.14],[6.637,1.295],[6.668,1.477]],48,bright)
  profile([[6.657,1.552],[6.708,1.574],[6.737,1.572],[6.741,1.533]],48,0xb6a483)
  embossedCupola(k,uv,figure)
}
function pulpits(k,{drum,panel,figure},side){
  const x=pulpitX,z=side*9.6
  for(let i=0;i<5;i++){
    const r=3.37-.25*i,y=.143*i
    k.lathe('stone',x,z,[[y,r,.72],[y+.115,r,.95],[y+.127,r+.019],[y+.144,r],[y+.144,.54]],42,step)
  }
  const ring=(list,col=gold)=>k.lathe('gold',x,z,list,56,col)
  ring([[4.668,1.21],[4.669,2.112],[4.73,2.303],[4.787,2.384],[4.855,2.42],[4.946,2.508],[5.01,2.579],[5.124,2.602],[5.569,2.599],[5.697,2.562],[5.811,2.421],[5.948,2.408],[6.024,2.512],[6.084,2.492],[6.095,1.23]],bronze)
  drum('soffit',x,z,4.776,.276,2.38,2.632,4)
  drum('stories',x,z,5.048,.676,2.662,2.642,4,0,0xf3e4ca)
  drum('sermon',x,z,5.72,.325,2.599,2.49,4)
  ring([[6.006,2.51],[6.052,2.53],[6.084,2.532],[6.123,2.486],[6.123,2.412]],bright)
  // Gilded acoustic canopy with radiating coffers, borne on consoles.
  ring([[8.643,1.28],[8.648,2.57],[8.704,2.672],[8.751,2.737],[8.811,2.757],[8.857,2.824],[8.961,2.818],[9.005,2.76],[9.016,1.28]],bronze)
  drum('cover',x,z,8.704,.262,2.679,2.843,4)
  for(let i=0;i<24;i++){
    const a=tau*i/24
    k.box('gold',x-2.076*cos(a),8.571,z+2.076*sin(a),1.095,.083,.064,gold,-a)
    k.lathe('gold',x-2.25*cos(a),z+2.25*sin(a),[[4.425,.012],[4.521,.065],[4.556,.049],[4.655,.104],[4.712,.089]],8,gold)
    if(i%3)continue
    k.rib('gold',line(12,v=>[x-(1.44+.39*v*v)*cos(a),8.165+.461*v,z+(1.44+.39*v*v)*sin(a)]),[.058,.07,.07,.08,.08,.11,.14,.14,.125,.131,.155,.157,.14],gold,8)
    const r=2.023,u=x-r*cos(a),w=z+r*sin(a)
    figure(i%2?'bracket':'teacher',u,3.02,w,1.684,a,.592,black)
    const R=(dp,h,off=0)=>[x-dp*cos(a)+off*sin(a),h,z+dp*sin(a)+off*cos(a)]
    k.rib('iron',[R(1.63,.71),R(1.64,.855),R(1.636,.89),R(1.703,1.488),R(1.792,2.883),R(1.811,3.2),R(1.719,3.67),R(1.665,4.694)],[.221,.21,.151,.118,.147,.186,.174,.198],black,9)
    for(const j of [-1,1])k.rib('iron',[R(r,4.176,j*.135),R(r+.062,3.762,j*.339),R(r+.309,3.611,j*.188),R(r+.362,3.704,j*.08)],[.13,.097,.084,.061],0x353333)
    k.box('iron',x-1.91*cos(a),4.611,z+1.91*sin(a),.81,.124,.65,0x362d22,-a)
  }
  for(const t of [side*.657,-side*.764]){
    const u=x-1.688*cos(t),w=z+1.688*sin(t)
    k.grid('choir',24,4,(a,v)=>{
      const r=(a-.5)*.617*(1.045-.346*v),j=t+r,rad=1.94+.051*sin(a*36)
      const [s,b,m,n]=atlas.satin
      return [x-rad*cos(j),.71+3.948*v,z+rad*sin(j),s+m*a,b+n*v,.71+.246*sin(a*36)]
    },0xd08a82)
    k.box('oak',u,.703,w,1.386,.084,.51,walnut,half-t)
  }
  if(side>0){
    // The episcopal chair and its crouching footstool.
    const u=x-2.146
    k.box('oak',u,.71,z,.65,.64,.758,walnut)
    k.box('oak',u+.269,1.35,z,.166,1.42,.703,0x5b331e)
    k.box('gold',u,1.299,z,.619,.087,.765,0xb88842)
    panel('throne',u+.179,1.398,z,.652,1.37,half)
    for(const s of [-1,1]){
      k.rib('oak',[[u-.281,.824,z+s*.358],[u-.272,1.466,z+s*.358],[u-.033,1.529,z+s*.358],[u+.118,1.66,z+s*.358],[u+.201,2.622,z+s*.322]],.041,gold)
    }
    k.box('oak',u-.4,.571,z,.428,.18,.64,walnut)
  }
  const a=x-2.817,b=z+side*1.726
  k.box('stone',a,.1,b,.553,.486,1.821,step)
  for(const j of [-1,1])k.box('stone',a,.561,b+j*.881,.286,.811,.19,step)
  for(let i=-3;i<=3;i++)k.lathe('gold',a,b+i*.212,[[.571,.083],[.598,.091],[.669,.066],[.932,.091],[1.008,.048],[1.193,.082],[1.24,.058],[1.31,.09]],9,gold)
  k.box('stone',a,1.3,b,.378,.092,2,step)
}
function organ(k,{panel},s){
  const x=112,z=s*9.6
  // The modern pipework in the second bay sits behind the painted shutters.
  // In the first, the two levels of pipes alternate with the relief panels.
  // Church-facing joinery backs up to the stone enclosure. Leave its
  // ambulatory side clear for the gates under the two modern cases.
  k.box('oak',x+.262,.27,z,8.79,5.125,2.063,walnut)
  k.box('oak',x+9.287,.27,8.913*s,9.30,5.125,.714,walnut)
  k.box('oak',x,5.4,9.212*s,8.29,12.36,2.324,walnut)
  k.box('oak',x+9.47,6.13,z,8.97,10.84,1.86,walnut)
  for(const a of [x,x+9.5]){
    for(let j=-3;j<=3;j++)panel('organwood',a+j*1.18,1.48,s*8.187,1.18,4.478,s>0?Math.PI:0,0xb59370)
    k.box('oak',a,6.12,z-.455*s,9.63,.34,2.50,0x68412e)
    if(a!==x)for(const j of [-3,-1.5,0,1.5,3]){
      panel('pipe',x+9.5+j,6.5,s*8.454,1.51,10.22,0,0xb0a6a6)
      for(let i=-3;i<=3;i++){
        const px=x+9.5+j+.179*i,h=14.67-.43*Math.abs(i)+(j%3===0?.41:-1.26)
        k.lathe('iron',px,8.412*s,[[6.52,.019],[7.42,.065],[h,.065],[h+.16,.052]],9,0x90857b)
      }
      k.box('oak',x+9.5+j+.718,6.45,8.39*s,.125,10.38,.21,0x4b2d21)
    }
    for(let j=0;j<9;j++){
      const px=a-4.1+j*1.016
      k.box('oak',px,1.32,s*7.911,.96,2.37,.33,walnut)
      k.box('oak',px,1.92,s*7.605,.96,.123,.715,0x583628)
      k.box('oak',px,3.85,s*7.919,1.016,.132,.49,0x5b3a26)
      k.lathe('oak',px-.494,7.773*s,[[1.39,.08],[2.143,.093],[2.246,.108],[3.738,.071],[3.942,.128]],8,0x472511)
    }
    k.panel('stall',a,2.343,7.682*s,8.894,1.44,s>0?Math.PI:0,0xd2aa84)
  }
  // Carved balcony, side jambs, entablature and case.
  for(const y of [5.8,6.18,7.49,16.53,17.54,17.93]){
    const depth=y<7.6?5.33:4.31
    const trim=depth*.5-.731
    k.box('oak',x,y,z-s*trim*.5,9.269,.186,depth-trim,0x563825)
    k.box('gold',x,y+.152,z-s*trim*.5,9.334,.079,depth-trim+.09,gold)
  }
  panel('lintel',x,16.769,s*7.412,8.31,.779,s>0?Math.PI:0)
  panel('balusters',x,6.433,s*7.136,8.765,1.031,0)
  for(let i=-11;i<=11;i++)k.lathe('gold',x+i*.366,s*6.944,[[6.42,.101],[6.561,.095],[6.86,.138],[7.066,.083],[7.158,.125],[7.403,.062],[7.49,.109]],8,0x946932)
  for(const j of [-1,1]){
    const a=x+3.49*j
    k.lathe('gold',a,7.705*s,[[7.66,.437],[7.998,.419],[8.164,.339],[8.266,.384],[8.379,.32],[15.818,.284],[15.91,.32],[15.992,.398],[16.391,.43],[16.53,.472]],20,gold)
    for(let i=0;i<20;i++){
      const t=tau*i/20
      k.lathe('gold',a+.304*cos(t),7.705*s+.304*sin(t),[[8.28,.023],[15.87,.025]],5,bright)
    }
  }
  panel(s<0?'front':'case',x,7.78,7.765*s,6.834,8.78,s>0?Math.PI:0)
  k.box('gold',x,11.981,7.637*s,5.47,.137,.251,bronze)
  for(let i=-2;i<=2;i++){
    const c=x+1.218*i
    for(const j of [0,1]){
      const bottom=8.205+j*4.094,height=4.078-j*.465
      k.rib('gold',line(10,u=>[c+.561*cos(Math.PI*u),bottom+height-.78+.536*sin(Math.PI*u),s*7.596]),.052,gold)
      for(let l=-2;l<=2;l++){
        if(i!==0&&Math.abs(l)===2)continue
        const px=c+.173*l
        const h=bottom+height-(.771+.19*(l%2)+.21*Math.abs(l)+(i%2===0?.192:.68)+(.36*j))
        k.lathe('iron',px,s*7.599,[[bottom,.02],[bottom+.287,.066],[h,.066],[h+.096,.05]],9,0x8d8782)
      }
    }
    for(const n of [-1,1])k.box('gold',c+n*.511,8.156,7.64*s,.083,8.14,.134,gold)
  }
  if(s>0)southernOrgan(k)
  else northOrgan(k)
  // The two sets of organ doors belong to the cases. Keep them separate
  // from the movable festival canvases. See the paired Chor 2/3 stations.
  for(const j of [-1,1]){
    const east=j===1,h=east?3.693:3.647
    const alpha=s*(east?-.803:.456)
    const c=cos(alpha),d=sin(alpha)
    const hingeX=x+j*4.149,hingeZ=s*(east?7.516:7.614)
    const xx=hingeX+j*c*h*.5,zz=hingeZ+j*d*h*.5
    const key=s<0?(east?'starboard':'port'):(east?'south':'small')
    const theta=s*j>0?Math.PI+alpha:alpha
    const low=east?10.378:10.17,high=east?17.169:16.903
    k.box('oak',xx,low,zz,h,high-low,.132,black,alpha)
    // Separate the canvas from the wood backing. At the west station
    // the 7.5 mm former gap was smaller than a single depth-buffer step.
    const face=east?(s<0?new Color(1.67,1.89,2.08):new Color(1.961,2.459,3.133)):
      (s<0?0xa298a6:0x92796c)
    panel(key,xx-.115*sin(theta),low+.064,zz+.115*cos(theta),h-.111,high-low-.128,theta,face)
    for(const y of [low,high-.062])k.box('oak',xx,y,zz,h+.017,.062,.232,black,alpha)
    for(const n of [-1,1]){
      const gap=n*(h-.056)*.5
      k.box('oak',xx+c*gap,low,zz+d*gap,.056,high-low,.232,black,alpha)
    }
    for(const y of [low+.271,(low+high)*.5,high-.433]){
      k.lathe('iron',hingeX,hingeZ,[[y,.079],[y+.217,.079]],10,0x595048)
    }
  }
  // Octagonal upper lantern with figures on the crest of the case.
  if(s<0)k.lathe('oak',x,z,[[17.82,1.984],[18.45,2.13],[20.56,1.95],[20.92,2.16],[21,2.164],[21.58,1.66],[22.114,.284],[22.181,0]],8,bronze,Math.PI/8,true)
  for(let i=0;i<8;i++){
    if(s>0&&i>0&&i<4)continue
    const a=tau*i/8
    k.panel('niches',x-1.913*cos(a),18.518,z+1.913*sin(a),1.287,2.131,half-a,0xd7b475,[.5,1,i%2*.5,0])
    k.lathe('gold',x-2.025*cos(a+.393),z+2.025*sin(a+.393),[[18.34,.127],[18.636,.143],[18.754,.085],[20.548,.101],[20.752,.145]],8,gold)
  }
}
function stalls(k,{panel}){
  // Return stalls round the east end and the opaque back behind the main altar.
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const x=121.2+4.45*j
      k.box('oak',x,1.64,7.35*side,4.46,3.99,.21,walnut)
      k.box('oak',x,5.48,7.36*side,4.48,.175,.47,0x5a3a29)
      k.panel('stall',x,3.06,7.188*side,4.43,2.37,side>0?Math.PI:0)
      k.box('oak',x,2.14,6.905*side,4.44,.166,.73,0x543422)
      for(let i=0;i<5;i++)k.box('oak',x+(i-2.455)*.89,2.04,7.01*side,.077,3.29,.462,0x462d1f)
    }
    for(const j of [0,1]){
      const x=111.02+6.14*j
      k.box('oak',x,2.923,side*7.44,6.143,2.824,.141,walnut)
      panel('ornament',x,3.711,side*7.354,6.144,1.74,side>0?Math.PI:0,0xb99679)
      k.box('oak',x,5.522,side*7.418,6.21,.168,.331,0x52311d)
    }
  }
  for(let i=0;i<15;i++){
    const a=(i+.5)/15*Math.PI,r=7.33
    const x=132.38+Math.sin(a)*r,z=Math.cos(a)*r
    k.box('oak',x,1.73,z,1.562,3.831,.279,walnut,-a)
    k.box('oak',x,5.521,z,1.589,.166,.462,0x4a3329,-a)
    const u=x-.166*Math.sin(a),v=z-.166*Math.cos(a)
    k.panel('stall',u,2.638,v,1.5,2.76,-a,0xb38e71,[.34,1,(i%3)*.33,0])
    k.box('oak',x-.438*Math.sin(a),2.202,z-.438*Math.cos(a),1.47,.124,.703,walnut,-a)
    const t=i/15*Math.PI
    k.lathe('oak',132.38+Math.sin(t)*7.129,Math.cos(t)*7.129,[[1.81,.075],[3.062,.091],[5.453,.078]],8,0x533421)
  }
}
function arrangements(k){
  const pos=(x,y,z,r,ang)=>[x+r*cos(ang),y,z+r*sin(ang)]
  for(const side of [-1,1]){
    function pot(x,y,z,r,h,N){
      k.lathe('dusk',x,z,[[y,r*.47],[y+h*.17,r*.549],[y+h*.97,r*.76],[y+h,r*.77],[y+h,.16*r]],16,0x7e1221)
      for(let i=0;i<N;i++){
        const t=tau*i*.6180339,d=Math.sqrt(i/N),a=d*r
        const level=y+h*(1.79-.66*d*d)
        const [u,,w]=pos(x,level,z,a,t),dy=.06+.12*d
        k.rib('dusk',[[x,y+.88*h,z],[u,level,w]],.01,0x455129,4)
        for(const j of [-1,1]){
          const v=t+j*1.37,b=r*.349
          const b1=pos(u,level-.07,w,b*.47,v-.49),b2=pos(u,level-.072,w,b*.47,v+.49)
          k.quad('dusk',[u,level-.111,w],b1,pos(u,level-dy,w,b,v),b2,i%3===0?0x456826:0x304418)
        }
        if(i%3===0||d>.86)continue
        for(let j=0;j<4;j++){
          const [p,b,q]=pos(u,level+.023*sin(j*2+t),w,j*.022,j*2.411)
          k.lathe('dusk',p,q,[[b-.041,.01],[b,.047],[b+.041,.02],[b+.043,.001]],6,i%7?0xe9e7c7:0xf8c3b4,.23*i)
        }
      }
    }
    pot(103.34,.543,2.158*side,.315,.411,38)
    pot(99.014,.286,3.467*side,.56,.319,51)
    pot(98.527,.286,3.12*side,.435,.33,31)
    pot(107.44,5.966,side*7.398,.32,.139,19)
  }
}
export function sanctuary(k,{dressed=false}={}){
  const deco=surfaces(k)
  steps(k)
  stalls(k,deco)
  retrocoro(k)
  arrangements(k)
  mensa(k,dressed)
  ciborium(k,deco)
  for(const s of [-1,1]){
    pulpits(k,deco,s)
    organ(k,deco,s)
  }
}
