// Southern diagonal. The stone sheet crown51.jpg faces the ambulatory,
// 100 pixels/m, origin 500 px across and 23 m above the sill. Glass is
// sampled separately from two indoor exposures in its original order.
import {loop,curve,stone,warm,dark} from '../testament/craft.js'

const polar=([x,y])=>[(x-500)*.01,23-y*.01]
const border=curve([[500,37],[668,121],[808,244],[893,396],
  [953,511],[979.73745,629],[979.73745,761]],28)
const crown=border.map(polar)
export function glassHeight(s){
  const u=Math.abs(s)
  let i=1
  while(i<crown.length-1&&crown[i][0]<u)i++
  const [x,y]=crown[i-1],[X,Y]=crown[i]
  return y+(Y-y)*Math.min(1,(u-x)/(X-x))
}

function leaf({mould,fine,ball},i){
  const a=i*Math.PI*.25,c=Math.cos(a),s=Math.sin(a)
  const point=([u,v])=>{
    const x=u-500,y=v-513
    return polar([500+x*c-y*s,513+x*s+y*c])
  }
  const arc=(p,n=8)=>curve(p,n).map(point)
  // The large roll winds back twice. The shallow hollow beneath its
  // shoulder and the lozenge inside the outer leaf have separate beads.
  mould(arc([[375.5492,388.5492],[352,365],[340,351],[340,331],[343,207],[416,127],[491,127],
    [544,127],[577,189],[547,235],[525,269],[490,265],[453,262],
    [390,256],[352,297],[368,350],[378,385],[408,400],[436,400],
    [478,400],[500,370],[500,337]],10),.152,.144,stone)
  fine(arc([[342,329],[351,219],[417,115],[484,150],
    [511,163],[517,187],[552,184]],10),.063,.099,warm)
  fine(arc([[490,154],[487,177],[475,191],[453,198],
    [472,199],[488,211],[502,228],[504,208],[525,185],[550,184]]),.052,.082,stone)
  fine(arc([[350,321],[361,251],[400,197],[454,198]]),.063,.101,warm)
  fine(arc([[447,260],[481,259],[496,248],[502,227]]),.051,.087)
  // Form the three returns around the short carved finial inside
  // each heart. The backing is left at the depth of the stained glass.
  fine(arc([[422,263],[388,282],[387,323],[419,329],
    [436,333],[440,320],[453,319]]),.059,.09,warm)
  fine(arc([[425,330],[397,316],[363,348],[384,377],
    [402,399],[431,385],[431,356],[432,334],[440,325],[454,319]]),.060,.095,stone)
  fine(arc([[432,348],[433,383],[476,393],[492,353]]),.055,.092,warm)
  fine(arc([[445,321],[451,316],[455,314],[460,317]]),.078,.102,warm)
  ball(...point([454,319]),.119,.043,warm)
  mould(arc([[500,434],[489,410],[477,402],[455,396],
    [441,418],[440,443],[444,457]]),.119,.152,stone)
  // The centre is a thin straight eight-rayed fitting. Unlike a
  // roundel of stone it should not cover the red lights on its sides.
  fine(arc([[500,513],[500,505],[500,484],[500,466]],3),.037,.142,dark)
  fine(arc([[492,470],[495,464],[505,464],[508,470]],4),.046,.148,warm)
  ball(...point([500,466]),.146,.039,stone)
}

function wing({mould,fine},s){
  const p=(pts,n=9)=>curve(pts,n).map(([u,v])=>polar([500+s*(u-500),v]))
  // Two individual circles under the pointed head, the little oculi
  // on both sides of the wheel, and the long fork into the jamb.
  fine(p([[500,89],[502,55],[550,41],[567,74],
    [581,101],[562,122],[534,118],[514,116],[501,108],[500,88]]),.057,.075,warm)
  fine(p([[570,116],[574,83],[595,87],[626,113],
    [642,123],[665,139],[679,154]],7),.051,.071)
  fine(p([[500,127],[517,123],[526,120],[534,118]],6),.043,.086)
  mould(p([[868,410],[938,538],[845,602],[843,687],
    [842,738],[866,769],[907,771],[958,772],[980,733],[968,673]]),.131,.113,stone)
  fine(loop(s*4.055,15.696,.365,29),.082,.113,stone)
  fine(p([[906,693],[917,651],[914,589],[890,540]],10),.062,.085)
  fine(p([[906,693],[948,697],[953,668],[946,579]],10),.064,.086)
  fine(p([[906,693],[867,699],[857,677],[865,613]],10),.063,.087)
  fine(p([[832,718],[841,756],[831,796],[811,834]],8),.055,.084)
}

export function wheel(frame){
  frame.mould(loop(0,17.87,3.806,144),.163,.137,stone,'shaft')
  for(let i=0;i<8;i++)leaf(frame,i)
  frame.ball(0,17.87,.16,.088,warm)
  for(const s of [-1,1])wing(frame,s)
  frame.mould(border.slice(1).reverse().map(([u,v])=>polar([1000-u,v])).concat(crown),.133,.129,dark)
}
