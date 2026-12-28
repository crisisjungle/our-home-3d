// The Mundt organ. Main case sits behind the balustrade. The positive
// hangs on the outer face of the gallery with its crest below the arch.
import { PI,tex } from '../domes/stonework.js'
import { gallery,tower } from './plan.js'
import { signs,interval,pale,head,archivolt,mix,stone } from './masonry.js'
import { traced,bright,bronze,gold,ebony } from './carving.js'

const scale=.01323, y=4.597
function pipes(b,body,l,r,u0,u1,end,n,d){
  // Trace the graduated organ pipes between the gilded screens. Leave the
  // scrolls on the upper ends of the pipes in the original photographic plane.
  const width=(r-l)/n
  for(let j=0;j<n;j++){
    const w=(j+.5)/n
    const top=mix(u0,u1,Math.abs(2*w-1))
    body.engaged(l+(j+.5)*width,top,end,width*.49,d,0xa79779)
    const [x,y,z]=body.pos(l+(j+.5)*width,end-(end-top)*.08,d+width*.51*scale)
    b.box(x,y,z,.009,.021,width*.695*scale,0x46382e)
  }
}
function instrument(b){
  const body=traced(b,'organ',500,686,0,y,0,scale)
  const {pos,section,statue,band,engaged}=body
  const mirror=(a,s)=>s===-1?a:a.map(([v,l,r])=>[v,500-r,500-l])
  section([[205,53,447],[222,62,438],[428,57,443],[436,30,470],
    [456,46,454],[488,53,447],[533,55,445],[546,63,437]],1.227,.03)
  section([[157,149,351],[185,161,339],[238,170,330],[425,167,333],[442,148,352]],1.41,.171)
  section([[107,229,271],[133,236,264],[157,234,266],[169,222,278]],.514,.181)
  for(const s of signs){
    section(mirror([[106,192,205],[125,168,189],[135,158,183],
      [159,144,171],[172,153,174]],s),.249,.154)
    statue(mirror([[209,49,63],[225,45,62],[251,34,64],[267,19,69],
      [288,23,64],[302,17,64],[314,23,64],[356,32,64],[394,21,68],[411,39,65],[422,45,71]],s),.197,.064)
    statue(mirror([[106,68,76],[120,56,74],[128,75,95],[132,74,101],[145,55,97],
      [151,55,105],[158,73,112],[167,60,94],[189,73,91],[198,60,110],[204,54,116]],s),.169,.113)
    statue(mirror([[74,171,180],[86,166,186],[99,170,184],[113,162,193]],s),.127,.19)
    const u=s<0?72:428
    engaged(u,249,330,7.83,.176,gold)
    engaged(s<0?177:323,207,356,10.39,.281,gold)
    const [x,z0,z]=pos(s<0?177:323,204,.285)
    b.cylinder(x,z,z0-.039,z0+.036,.181,bronze,10)
    b.cylinder(x,z,z0+.054,z0+.078,.196,bright,10)
    const a=s<0?87:346
    pipes(b,body,a,a+67,319,379,424,13,.048)
  }
  statue([[31,244,255],[42,233,268],[49,233,268],[55,208,292],
    [68,210,291],[75,207,295],[92,211,289],[101,214,286],[110,224,277],
    [122,239,265],[136,238,263]],.197,.244)
  pipes(b,body,196,304,227,306,407,13,.182)
  for(const [v,l,d,t,m]of [[535,51,.217,5.4,ebony],[465,46,.207,2.2,gold],
    [440,34,.337,6,ebony],[434,38,.328,2,gold],[210,52,.26,2,gold],[157,148,.298,3.8,bronze]]){
    band(l,500-l,v,t,d,m)
  }
  statue([[353,246,254],[368,228,272],[377,217,282],[394,210,292],
    [418,203,296],[426,207,292]],.146,.325)
  b.ring(-.453,pos(250,398)[1],0,.362,.372,.035,.046,bright,18)
  // Rectangular positive. Its smaller rows have independent pipe lengths.
  const low=traced(b,'organ',500,686,-1.487,y,0,scale)
  low.section([[427,215,285],[438,150,350],[458,157,343],[473,149,351],
    [564,153,347],[570,144,356],[583,150,350]],1.406)
  low.section([[434,216,284],[445,203,297],[565,207,293],[582,197,303]],.329,.133)
  low.statue([[578,144,356],[596,150,350],[613,161,339,.574],[644,194,306,.21],
    [657,226,274,.049],[673,235,265,.023],[683,247,253,.003]],.324,.054,0x39281f,.966,1.16)
  pipes(b,low,226,274,464,492,563,9,.136)
  for(const s of signs){
    const a=s<0?172:298
    pipes(b,low,a,a+30,491,513,558,7,.047)
    for(const u of [164,215])low.engaged(s<0?u:500-u,481,558,4.51,.113,gold)
  }
  for(const [v,m,j]of [[572,gold,1.9],[578,ebony,4.3],[454,gold,1.7]]){
    low.band(148,352,v,j,.213,m)
  }
  // Geometric return from the hanging case to the gallery structure.
  for(const s of signs){
    const a=low.pos(s<0?153:347,582),q=low.pos(250,678)
    const c=[-.415,a[1],a[2]]
    b.surface([a,c,q],0x302421)
    b.beam(c,q,.048,gold)
    b.beam(a,q,.039,bronze)
  }
}

function loft(b){
  const top=5.572,foot=3.293,span=4.06,cap=5.217
  const rear=gallery-tower+.162
  head(b,-.109,rear,foot,0,span,cap-foot,top,pale)
  archivolt(b,-.081,foot,0,span,cap-foot,.088,.096,0xd7c9b2)
  interval(b,-.064,rear,top-.04,top+.299,-4.389,4.389,pale)
  interval(b,-.117,rear,foot-.412,top,-4.397,-span,stone)
  interval(b,-.117,rear,foot-.412,top,span,4.397,stone)
  for(const [level,h,d,m] of [[5.583,.156,.349,pale],[5.725,.066,.482,stone],
    [5.802,.112,.438,pale],[6.421,.114,.463,stone],[6.513,.079,.498,pale]]){
    b.box(-.066,level,0,d,h,8.82,m)
  }
  for(const s of signs){
    for(let j=1;j<=8;j++){
      const z=s*(1.12+j*.346)
      b.lathe(-.093,z,[[5.837,.128],[5.914,.118],[5.987,.061],
        [6.224,.108],[6.308,.074],[6.385,.136]],0xdccfb9,8)
    }
    b.box(-.038,6.125,s*4.14,.362,.593,.488,pale)
    b.box(.015,6.719,s*3.059,.043,.036,1.969,ebony)
    for(let j=0;j<=4;j++)b.box(.015,6.597,s*(2.19+j*.451),.029,.201,.029,ebony)
    b.box(2.298,6.773,s*3.474,1.393,1.839,1.013,pale)
    for(let i=0;i<3;i++){
      const a=1.235+i*.384,z=s*3.571
      b.lathe(a,z,[[6.44,.143],[6.564,.108],[6.897,.082],[7.121,.125]],pale,7)
    }
    b.box(1.64,7.25,s*3.591,1.28,.134,.554,pale)
  }
}
export function organ(b){
  // A fresco survives on the south tower wall above the organ gallery.
  // Its outline is visible in ČT 05:38. This foreshortened fragment comes
  // from the view looking back towards the west window (Prague, 2022).
  b.frame(5.25,3.948,PI/2,()=>{
    b.wall(-.006,8.19,0,5.152,8.677,tex('muralCorner',0xfff5e5,null,.81))
    b.box(.021,8.08,0,.077,.161,5.207,0xcbbba4)
    b.box(.021,8.225,0,.078,.111,5.187,0x9e8670)
  })
  b.frame(gallery,0,PI,()=>{
    loft(b)
    b.frame(1.082,0,0,()=>instrument(b))
    // Iron lattice in the west opening, photographed below the organ.
    const wall=gallery-tower-.187
    b.wall(wall,2.613,0,1.868,1.248,tex('eastQuarry',0xffffff,null,1.6))
    b.disc(wall,3.861,0,.934,.949,tex('eastQuarry',0xffffff,null,1.6),19,0,PI)
    b.ring(wall-.046,3.86,0,1.074,1.116,.146,.04,stone,18,0,PI)
    b.box(wall-.066,3.511,0,.075,2.755,.09,ebony)
    for(let i=0;i<2;i++)b.box(wall-.057,2.976+i*.804,0,.063,.074,1.905,ebony)
  })
}
