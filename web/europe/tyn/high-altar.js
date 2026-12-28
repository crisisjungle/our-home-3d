// High retable (1649) with Karel Škréta's Assumption and Trinity. The wall
// is modelled in stepped sections from the dedicated frontal photograph,
// with projecting shafts, figures, crown and a separate sacrament house.
import { PI,lit,tex } from '../domes/stonework.js'
import { relief } from '../domes/carved-relief.js'
import { mix,pale,signs } from './masonry.js'
import { traced,ebony,bronze,gold,bright,volute } from './carving.js'

const scale=.01613, x=50.356, base=.681
const mirrored=(rows,s)=>s<0?rows:rows.map(([v,l,r,k=1])=>[v,500-r,500-l,k])
export function highAltar(b){
  const {pos,section,statue,engaged,band,panel}=traced(b,'highAltar',500,1061,x,base,0,scale)
  section([[614,9,489],[626,18,483],[647,26,473],[690,37,462],
    [873,36,464],[887,21,480],[1046,21,480],[1060,37,463]],.907)
  section([[381,170,331],[407,101,399],[425,109,391],[572,112,388],
    [583,58,442],[613,57,443],[627,116,384]],.701,.021)
  section([[195,219,281],[215,218,283],[218,207,293],[281,208,292],
    [284,171,328],[299,183,317],[399,183,317],[411,180,321]],.572,.053)
  for(const s of signs){
    section(mirrored([[352,137,165],[371,138,167],[378,132,176],[392,116,184],
      [397,102,187],[404,103,187]],s),.299,.052)
    section(mirrored([[435,108,122],[457,104,123],[531,99,119],[544,83,119],
      [551,71,117],[567,67,122],[584,74,117]],s),.217,.094)
    // Ministers on cantilevered plinths.
    section(mirrored([[579,35,63],[615,27,69],[632,31,69]],s),.532,.069)
    statue(mirrored([[476,44,55],[483,43,57],[499,45,58],[507,38,63],
      [513,29,65],[525,35,66],[536,38,64],[566,36,64],[584,33,65]],s),.143,.145)
    statue(mirrored([[284,151,159],[290,147,163],[300,143,162],[313,136,163],
      [338,139,162],[359,138,165],[367,144,163]],s),.176,.116)
    statue(mirrored([[236,184,192],[244,181,199],[250,168,204],[267,182,207],
      [278,185,206],[282,191,207]],s),.108,.136)
    const px=n=>s<0?n:500-n
    for(const [u,w,v0,v1,d]of [[46,9.9,696,879,.104],[124,9.2,694,880,.138],
      [146,11.3,693,879,.174],[127,6.6,448,571,.146],[176,6.8,448,571,.154]]){
      engaged(px(u),v0,v1,w,d,gold)
      const [cx,cy,cz]=pos(px(u),v0,d)
      b.lathe(cx,cz,[[cy,.145],[cy+.099,.181],[cy+.172,.219],[cy+.221,.213]],gold,9)
      for(let i=-1;i<=1;i++)b.bead(cx-.14,cy+.109,cz+.111*i,.043,bronze,7,.058)
    }
    // Flanking full-length statues standing in gilded niches.
    const fig=s<0?'baroqueLeft':'baroqueRight'
    relief(b,fig,[54,160],[[6,23,34],[11,15,41],[21,9,47],[34,14,39],
      [43,20,34],[54,9,41],[67,2,49],[79,2,48],[100,5,45],[122,9,41],
      [150,4,44],[156,9,44]],pos(px(89),861,.146),[27,160],scale,.215,bronze,1.083)
    statue(mirrored([[457,144,157],[466,142,161],[475,135,168],
      [491,135,165],[505,141,166],[539,140,161],[556,139,165]],s),.154,.169)
    volute(b,...pos(px(148),389,.166),.203,s,bronze)
    volute(b,...pos(px(87),562,.186),.239,s)
    const [a,c,d]=pos(px(96),623,.074)
    b.beam([a,c,d],pos(px(174),575,.128),.122,ebony,.16,[1,0,0])
    b.beam(pos(px(96),618,.182),pos(px(174),570,.189),.028,gold,.041,[1,0,0])
  }
  // Crown. Wing silhouettes are separate so that light from the two tall
  // choir windows is visible through the gaps under the angel's wings.
  const a=traced(b,'archangel',145,186,x-.099,base+(1061-203)*scale,6*scale,scale,bronze)
  a.statue([[30,60,73],[37,56,80],[51,55,79],[66,59,81],[76,40,91],
    [86,29,94],[91,25,84],[96,46,83],[113,42,96],[136,46,92],
    [163,54,85],[180,55,84],[185,50,85]],.229,.014)
  a.statue([[5,5,13],[19,9,39],[30,19,44],[49,31,49],[68,42,60],[81,48,66]],.113,.003)
  a.statue([[4,129,140],[18,108,133],[33,99,124],[49,89,113],[68,72,102],[84,65,90]],.138)
  a.statue([[40,21,28],[48,22,31],[70,23,32],[84,26,55],[92,28,47]],.121,.033)
  b.beam(a.pos(18,42,.19),a.pos(77,2,.19),.031,bright,.035)
  for(const [v,l,d,t,m]of [[1050,15,.5,8,ebony],[893,21,.331,3,gold],
    [675,31,.278,4.2,ebony],[648,27,.347,3,gold],[620,9,.452,6.5,ebony],
    [615,9,.391,2,gold],[431,111,.351,4,ebony],[406,104,.436,3,gold],
    [288,177,.272,3,gold],[214,217,.224,3,gold]]){
    const skip=v===675?162:v===648?193:v===431?191:v===406?204:250
    if(skip===250)band(l,500-l,v,t,d,m)
    else{
      band(l,skip,v,t,d,m)
      band(500-skip,500-l,v,t,d,m)
    }
  }
  // Two independently photographed paintings, aligned to their gilt frames.
  // The lower canvas has a rounded head and straight sides.
  for(const [key,v0,v1,r,hr,d,gain] of [['assumption',645,880,74.9,68,.071,.86],
    ['trinity',394,556,54.9,54,.122,1.06]]){
    const center=v0+hr,h=v1-v0,top=key==='trinity'
    b.grid(36,2,(u,t)=>{
      const a=Math.sin(PI*(u-.5)),edge=hr*(1-Math.cos(PI*(u-.5)))
      return pos(250+a*r,mix(v1-(top?edge:0),v0+edge,t),d+.018*(1-a*a))
    },tex(key,0xffffff,null,gain),(u,v,p)=>[.5+p[2]/(r*scale*2),(p[1]-base-(1061-v1)*scale)/(h*scale)])
    const [cx,cy]=pos(250,center,d+.012)
    b.ring(cx,cy,0,(r+1.5)*scale,(hr+1.5)*scale,.031,.039,gold,32,0,PI)
    for(const s of signs)b.box(cx-.004,(cy+pos(250,v1)[1])/2,s*(r+1)*scale,.025,(v1-center)*scale,.026,gold)
  }
  // Projecting inscription and the sacrament house take their carvings
  // directly from the original. The small mensa has its own depth.
  b.wall(x-.143,pos(0,393)[1],0,122*scale,80*scale,'frieze')
  section([[852,223,277],[869,224,276],[876,204,296],[887,211,289],[976,208,292]],.41,.368)
  for(const s of signs){
    b.cylinder(x-.381,.389*s,base+1.426,base+2.516,.056,gold,8)
  }
  b.box(x-1.019,base+.547,0,1.236,1.067,4.073,ebony)
  b.box(x-1.097,base+1.107,0,1.395,.097,4.434,pale)
  panel([[105,981,1.826],[395,981,1.826],[392,1060,1.826],[106,1060,1.826]])
  for(const s of signs)for(const [i,u]of [1.381,1.721,2.026].entries()){
    const z=s*u,y=base+1.156,h=.488+.236*i
    b.cylinder(x-1.43,z,y,y+.037,.067,bronze,9)
    b.cylinder(x-1.43,z,y+.038,y+h,.04,pale,10)
    b.bead(x-1.43,y+h+.059,z,.026,lit(0xffda8d),6,.069)
  }
  b.box(x-1.228,base+.059,0,3.846,.13,5.508,0x8b2430)
  for(const s of signs)b.box(x-1.851,base+.142,s*2.42,2.415,.165,.236,0x88303a)
}
