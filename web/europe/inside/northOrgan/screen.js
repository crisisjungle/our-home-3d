import {tau} from '../stone.js'
import {black,bronze,chalk,shadow,stone,umber,warm} from './bench.js'
const {sin,cos,PI}=Math

function grilles({block,slab,mould,oak,rib,boss}){
  slab(0,.002,7.52,6.849,11.158,10.47,stone)
  slab(0,.002,7.66,.114,11.859,11.098,warm)
  // The central gate has two cross pieces. Both side openings stop
  // below its lintel. Their obscured interiors remain in shadow.
  for(const s of [-1,0,1]){
    const x=s*2.079,w=s?.864:1.632,t=s?1.954:2.185
    oak(x,.117,w+.06,t+.035,11.229,11.115,black)
    mould(x,.089,w+.279,t+.13,11.552,.14)
    for(const j of [-1,1]){
      slab(x+j*(w*.5+.08),.11,.16,t,11.541,11.132)
      slab(x+j*(w*.5+.101),.09,.216,.234,11.617,11.143,warm)
    }
    slab(x,t,w+.32,t+.167,11.514,11.142,warm)
    slab(x,t+.157,w+.386,t+.216,11.601,11.142,chalk)
    if(s)continue
    for(let i=-4;i<=4;i++){
      const u=x+i*.169
      block('iron',u,.115,.025,t,11.419,11.381,0x685445)
      for(const y of [1.103,1.992])boss('iron',u,y,11.437,.022,.022,.021,bronze,6)
    }
    for(const y of [1.103,1.992]){
      block('iron',0,y-.022,1.63,y+.022,11.429,11.365,0x574436)
      rib('gold',[[-.806,y+.016,11.43],[.806,y+.016,11.43]],.007,bronze)
    }
  }
  for(const j of [-1,1]){
    slab(j*1.194,.127,.491,2.948,11.574,11.141,warm)
    slab(j*1.501,.118,.223,2.97,11.479,11.14,warm)
    slab(j*2.765,.12,.318,2.967,11.495,11.141,warm)
    mould(j*1.18,.347,.355,2.139,11.587,.056)
    slab(j*2.068,2.14,1.388,2.95,11.492,11.134,warm)
    mould(j*2.091,2.34,1.242,2.793,11.509,.084)
  }
  slab(0,2.396,1.914,2.917,11.464,11.14,warm)
  mould(0,2.452,1.747,2.838,11.47,.065)
  for(const [b,t,w,d,c]of [[2.87,2.961,6.05,11.687,stone],[2.953,3.024,7.542,11.844,chalk],
    [3.015,3.102,7.558,11.902,warm],[3.101,3.163,7.456,11.826,stone]]){
    slab(0,b,w,t,d,11.131,c)
  }
}

function brackets({front,slab,rib,boss},s){
  // Lower brackets and stone consoles framing the upper window.
  // The two full-height supports below are in plate XLII, row 3.
  const x=s*1.075
  function section(x,rows,col){
    front('stone',13,rows.length-1,(u,v)=>{
      const [y,w,d,t,b=0]=rows[Math.round(v*(rows.length-1))],a=-u*tau
      return [x+b+w*cos(a),y,d+t*sin(a),.79+.21*sin(a)]
    },col)
  }
  section(x,[[2.256,.117,11.552,.089],[2.371,.16,11.591,.134],[2.599,.186,11.655,.185],
    [2.783,.217,11.612,.176],[2.89,.245,11.599,.116]],stone)
  for(const j of [-1,1]){
    rib('stone',[[x+j*.082,2.45,11.669],[x+j*.203,2.638,11.717],[x+j*.249,2.849,11.696]],
      [.072,.076,.092],warm)
  }
  boss('stone',x-.013*s,2.729,11.698,.119,.143,.132,warm)
  section(x,[[4.884,.113,11.398,.094],[5.001,.151,11.422,.134],[5.209,.109,11.474,.125],
    [5.568,.139,11.538,.146],[5.796,.168,11.591,.151],[6.066,.225,11.65,.187],
    [6.284,.257,11.698,.192],[6.452,.202,11.658,.178],[6.687,.282,11.638,.181]],stone)
  for(const j of [-1,1]){
    rib('stone',[[x+j*.115,5.589,11.66],[x+j*.208,5.906,11.692],[x+j*.255,6.122,11.728],
      [x+j*.211,6.347,11.737],[x+j*.149,6.411,11.715]],
      [.033,.039,.056,.069,.071],chalk)
  }
  boss('stone',x,6.19,11.772,.138,.176,.126,chalk)
  slab(x,6.511,.469,6.672,11.853,11.219,warm)
  slab(x,6.659,.563,6.812,11.909,11.138,chalk)
}

// The photographs dated 3 March 2007 show light through the western
// oculus. The eastern inset in Caironi is treated as a shallow blind disc.
function oculus({rib,round},s){
  const x=s*2.071,y=5.881,z=11.524
  round('stone',x,y,.262,z,[[-.032,-.033,.5],[0,.02,.68],[.011,.038],
    [.031,.046],[.067,.027,.9],[.094,.026],[.119,-.012,.68]],chalk,34)
  round('stone',x,y,.39,z,[[0,0,.65],[.012,.017],[.022,.019],[.031,-.023,.81]],warm,30)
  round(s>0?'lit':'stone',x,y,.251,z,[[0,-.009],[-.251,-.009]],s>0?0xbabfc3:0x847769,34)
  if(s<0)return
  for(const h of [-.095,.096]){
    const r=.233
    rib('iron',[[x-r,y+h,z+.02],[x+r,y+h,z+.02]],.0105,black)
    rib('iron',[[x+h,y-r,z+.019],[x+h,y+r,z+.019]],.0105,black)
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2+PI/4
    rib('iron',[[x+cos(a)*.129,y+sin(a)*.129,z+.02],
      [x+cos(a)*.266,y+sin(a)*.266,z+.02]],.0105,black)
  }
  round('iron',x,y,.119,z,[[.021,.014],[.009,.029],[0,.014]],black,8)
}
function chamber(work){
  const {slab,mould,oak,block,striae,boss,rib,front}=work
  for(const [b,t,w,d,c]of [[4.621,4.714,7.57,11.788,stone],[4.702,4.793,7.692,11.938,chalk],
    [4.791,4.886,7.537,11.811,warm],[4.882,4.952,6.1,11.598,stone]]){
    slab(0,b,w,t,d,11.118,c)
  }
  oak(0,4.91,1.873,6.768,11.252,11.097,black)
  for(let i=-2;i<=2;i++)oak(.445*i,4.922,.035,6.721,11.493,11.23,umber)
  for(let i=0;i<=4;i++)oak(0,4.911+.433*i,1.82,4.936+.433*i,11.499,11.23,umber)
  block('caseGlass',0,4.946,1.749,6.689,11.351,11.336,0x96816c)
  for(const s of [-1,1]){
    const x=s*3.316
    slab(s*1.956,4.902,2.122,6.925,11.492,11.139,warm)
    mould(s*2.088,5.037,1.734,6.676,11.508,.079)
    oculus(work,s)
    for(const [b,t,d] of [[.091,2.914,11.78],[3.124,4.236,11.788]]){
      slab(x,b,.861,t,d-.005,11.122)
      striae('stone',x,b+.023,.764,t-.029,d+.028,6,.031,chalk)
    }
    slab(x,.023,.954,.229,11.891,11.117,warm)
    slab(x,.209,.908,.28,11.824,11.115,chalk)
    slab(x,2.834,.947,3.151,11.904,11.261,stone)
    slab(x,2.889,1.008,2.951,11.962,11.295,chalk)
    slab(x,4.22,.927,6.892,11.743,11.113,warm)
    slab(x,4.249,.963,4.294,11.813,11.58,chalk)
    mould(x,4.344,.805,5.438,11.76,.061,stone)
    const profile=[[5.253,11.808,.275],[5.47,11.899,.331],[5.68,11.944,.411],
      [5.789,11.925,.418],[5.853,11.974,.467],[6.034,12.062,.581],
      [6.26,12.279,.607],[6.667,12.402,.629],[6.925,12.575,.664]]
    front('stone',17,profile.length-1,(u,v)=>{
      const [h,d,w]=profile[Math.round(v*(profile.length-1))]
      const a=(u-.5)*PI
      return [x+w*sin(a),h,11.829+(d-11.829)*cos(a),.58+.42*cos(a)]
    },chalk)
    for(const y of [5.85,6.085,6.762,6.894])slab(x,y,1.278,y+.085,y<6.2?12.053:12.57,11.321,stone)
    boss('stone',x,6.483,12.285,.326,.321,.299,warm)
    boss('stone',x,6.266,12.304,.228,.196,.29,warm)
    for(const j of [-1,1]){
      rib('stone',[[x+j*.155,6.778,12.34],[x+j*.309,6.718,12.29],
        [x+j*.322,6.552,12.319],[x+j*.276,6.409,12.326]],
        [.116,.137,.117,.088],chalk)
    }
    boss('stone',x,5.591,11.938,.156,.209,.111,warm)
  }
}

export function northScreen(work){
  grilles(work)
  work.slab(0,3.135,6.43,4.831,11.276,11.127,shadow)
  chamber(work)
  for(const s of [-1,1])brackets(work,s)
}
