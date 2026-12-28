import {line,tau} from '../stone.js'

// A small part of Chabe01 73 in ambulatorio.webp. The local coordinates
// start at (632,21) in that 2048 x 4096 plate. H maps the carving chart
// to directions per metre of Z in the 2022 survey. Nothing follows the
// visitor's camera. See scripts/europe/organCrown for the control rays.
function carved(a,b,z,gain=1){
  const t=(28.57352332-z)/(1+.000000217691*a+.00002170903*b)
  return [111.33112827+t*(.00037984822*a+.00000063092*b-.01361359),
    1.50919455+t*(1.42657006-.00000001531*a-.00037642239*b),z,
    (632+a)/2048,1-(21+b)/4096,gain]
}
export function crest(k){
  // Seen from below, the old projecting rectangular cap hid both feet.
  // Octagonal returns connect the dome to the stepped foot of the figure.
  const x=112.084,z=9.365
  k.lathe('oak',x,z,[[23.648,.338],[23.821,.529],[24.539,.674],
    [24.729,.607],[24.894,.497],[25.304,.515],[25.358,.435],
    [25.671,.206],[25.706,.194],[25.743,.218],[25.836,.192],[25.861,.007]],
    8,0x514d49,Math.PI/8,true)
  for(const [y,r] of [[25.23,.509],[25.309,.506],[25.4,.46],[25.717,.215]]){
    k.lathe('gold',x,z,[[y-.017,r-.026],[y,r+.015],[y+.014,r+.011],
      [y+.025,r-.015]],8,0x82796b,Math.PI/8,true)
  }
  // Cross sections follow individual limbs. The fourth ordinate is
  // half the depth, independent of width. Reverse sides are inferred.
  function section(rows,steps=14){
    k.grid('antoni',steps,rows.length-1,(u,v)=>{
      const [a,b,y,d,r]=rows[Math.round(v*(rows.length-1))]
      const t=-u*tau
      return carved(a+(b-a)*(.5+.5*Math.cos(t)),y,d+r*Math.sin(t),.79+.14*Math.sin(t))
    },0xe2dcd7)
  }
  // The dark opening between the ankles is visible in 72, 73 and 81.
  section([[123,147,391,9.471,.061],[123,147,371,9.439,.058],[123,139,351,9.451,.059],
    [127,143,320,9.437,.061],[120,147,304,9.402,.087],[126,151,283,9.375,.082]])
  section([[148,169,393,9.465,.056],[153,172,375,9.413,.057],[151,167,347,9.38,.055],
    [143,165,325,9.365,.056],[139,171,304,9.318,.087],[132,160,279,9.289,.077]])
  section([[136,156,309,9.302,.055],[117,175,298,9.312,.091],
    [110,185,275,9.306,.12],[113,195,247,9.27,.147],[119,194,226,9.25,.145],
    [104,181,195,9.237,.16],[96,185,166,9.209,.134],[114,173,149,9.187,.121],
    [129,158,136,9.185,.091]],20)
  // The cloth returns behind the outstretched sleeve on the viewer's right.
  section([[178,185,333,9.284,.034],[166,189,324,9.244,.064],
    [137,194,292,9.222,.078],[128,181,265,9.24,.061],[133,185,236,9.248,.053]])
  section([[208,233,223,9.118,.036],[192,231,204,9.08,.076],
    [182,216,184,9.058,.092],[160,199,158,9.073,.078],
    [181,197,128,9.091,.047],[185,192,115,9.094,.038]])
  section([[178,193,152,9.267,.049],[188,221,146,9.225,.07],
    [189,215,127,9.241,.065],[188,198,116,9.261,.048]])
  // Extended forearm, thumb and fingers silhouetted against the vault.
  section([[72,85,259,9.049,.035],[78,94,246,9.092,.051],
    [88,107,217,9.121,.054],[96,129,197,9.137,.064],
    [99,127,177,9.163,.071],[108,122,159,9.18,.056]])
  section([[66,80,272,9.062,.022],[68,85,260,9.058,.034],
    [72,87,249,9.042,.026]],10)
  for(const [a,b,y]of [[62,73,265],[63,74,275],[66,76,279],[72,79,278],[78,81,275]]){
    k.rib('oak',[carved(a,y,9.064),carved(b,y-9,9.071),carved(79,256,9.077)].map(p=>p.slice(0,3)),
      [.009,.014,.015],0x5e4e3a,6)
  }
  section([[136,157,155,9.18,.079],[130,162,135,9.19,.108],
    [128,154,117,9.201,.097],[133,144,108,9.196,.053]])
  // A narrow, tilted disk with a separate finial. The plate shows
  // the edge almost straight on, rather than a hoop facing the aisle.
  const halo=(u,v)=>{
    const t=-tau*u,w=28.5*Math.cos(t)*v
    return carved(138+w,97.6-w*.341+6.85*Math.sin(t)*v,9.19+.183*Math.sin(t)*v,.62)
  }
  k.grid('antoni',28,3,(u,v)=>halo(u,.003+.997*v))
  k.rib('oak',line(28,u=>halo(u,1).slice(0,3)),.009,0x43372c,6)
  section([[127,140,94,9.179,.032],[128,139,84,9.181,.043],
    [132,136,79,9.188,.019],[133,135,78,9.192,.005]],10)
}
