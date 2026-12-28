// Santa Maria del Fiore. The eight buttresses stand over the eight white
// ribs. The radial passages are open below the carved shell and volute.
// Heights and silhouettes use the Giotto station. Small carvings, gold
// leaf and grille are local samples from Rhododendrites' terrace view.
import {Color} from 'three'
import {PI,tex,ivory,cream,coal,ash} from './stonework.js'
import {mappedStone} from './fiore-costole.js'
import {terraceDeck} from './lanterna-visitors.js'

const C=Math.cos(PI/8),S=Math.sin(PI/8),sides=[-1,1]
const marble=0xf9f8f7,vein=tex('lIvoryF',0xeef8ff,null,1.14)
const capital=tex('lCapitalF',0xe7f1ff,null,1.117),reed=tex('lFlutesF',0xe0eafa,null,1.153),beads=tex('lBandF',0xc9cdd7,null,.77)
const underside=0x83786b

function balcony(b){
  b.lathe(0,0,[[90.552,7.512],[90.682,7.574,marble],[90.739,7.493,ash],
    [90.769,7.496,cream],[terraceDeck,3.55,0xada699]],ivory,8)
  // Across each *flat* octagon face. On the old, circular railing the
  // corner posts ended over a metre short of the lip.
  b.close(()=>b.around(0,0,7.36*C,8,()=>{
    const span=2*7.36*S
    for(let j=0;j<4;j++)b.box(0,91.343,span*(j/4-.5),.047,1.161,.043,coal)
    for(const y of [91.449,91.841,91.926])b.box(0,y,0,.044,.039,span+.027,coal)
  }))
}

function window(b,i){
  // Deep, arched window with two engaged shafts. The west grille is in
  // shade in Dudva's photograph. Keep the reveal dark on the other bays.
  const pane=tex('lGrilleF',0xb8bed4,null,i===4?.294:.839)
  const spring=97.781,r=.687
  for(let j=0;j<3;j++)b.wall(.171,91.076+j*2.235,0,1.386,2.235,pane)
  b.disc(.171,spring,0,r+.005,r+.008,pane,14,0,PI)
  for(const side of sides){
    b.box(.08,94.398,1.046*side,.442,6.782,.746,cream)
    b.wall(-.157,91.045,1.052*side,.698,6.747,vein)
    b.surface([[-.151,spring,r*side],[.169,spring,r*side],
      [.169,91.012,r*side],[-.151,91.012,r*side]],ivory,null,.47)
    const z=.883*side
    b.lathe(-.15,z,[[91.069,.258],[91.386,.221],[91.476,.256,ash],
      [91.546,.191,cream],[97.252,.179,marble],[97.326,.209,ash],
      [97.699,.265,capital],[97.777,.288,vein]],marble,8)
  }
  let prev
  for(let j=0;j<=16;j++){
    const t=j*PI/16,z=r*Math.cos(t),y=spring+r*Math.sin(t)
    const p=[[.176,y,z],[-.148,y,z],[-.148,99.382,z]]
    if(prev){
      b.surface([prev[0],prev[1],p[1],p[0]],ivory,null,.49)
      b.surface([prev[1],prev[2],p[2],p[1]],marble)
    }
    prev=p
  }
  for(const side of sides)b.box(.021,98.577,1.049*side,.332,1.607,.729,marble)
  b.ring(-.147,spring,0,1.025,1.039,.338,.102,marble,16,0,PI)
  b.close(()=>{
    b.ring(-.257,spring,0,.953,.966,.048,.041,ivory,16,0,PI)
    b.ring(-.256,spring,0,.868,.878,.052,.036,cream,16,0,PI)
    for(let j=0;j<21;j++)b.box(.143,91.226+j*.326,0, .042,.024,1.351,0x534d47)
  },2)
}

function shell(b,side){
  // Fluted scallop in the tympanum, with an open rectangular passage
  // below. In the near buttress the radial ornament is seen edge on.
  b.frame(4.972,.373*side,-side*PI/2,()=>{
    const cy=93.514
    let prev
    for(let k=0;k<=26;k++){
      const a=k*PI/26,r=k%2?-.032:.015
      const p=[[-.071+r,cy+.71*Math.sin(a),.768*Math.cos(a)],
        [-.025,cy+.764*Math.sin(a),.804*Math.cos(a)]]
      if(prev){
        b.surface([[.075,cy+.014,0],prev[0],p[0]],k%2?cream:ivory)
        b.surface([prev[0],p[0],p[1],prev[1]],ivory)
      }
      prev=p
    }
    b.ring(-.062,cy,0,.986,.942,.246,.107,cream,14,0,PI)
    b.ring(-.161,cy,0,.912,.868,.079,.058,marble,14,0,PI)
    b.box(-.084,cy-.058,0,.216,.134,1.961,ivory)
  })
}

function scroll(b,x,y,r,key){
  // Transverse cylinder shared by the two carved faces.
  for(const side of sides){
    b.frame(x,.438*side,-side*PI/2,()=>{
      b.ring(.444,y,0,r,r,.114,.511,marble,14)
      b.disc(-.082,y,0,r*.926,r*.926,tex(key,0xdde4ef,null,1.07),14)
      b.close(()=>b.ring(-.09,y,0,r*.943,r*.943,.035,.041,ivory,14),2)
    })
  }
}

// Three recessed channels in each narrow face, with a rounded shoulder.
// Do not stretch the roll at the end of the source down the pier.
function flutes(b,w,lo,hi){
  let prev
  for(let k=0;k<=21;k++){
    const u=k/21,v=Math.sin(PI*(k%7)/7),z=(u-.5)*w
    const d=-.011-.053*(1-v**1.3)
    const row=[[d,lo,z],[d,hi-.121+.078*v,z],[-.055,hi,z]]
    if(prev){
      const a=u-1/21
      b.surface([prev[0],row[0],row[1],prev[1]],reed,[[a,.321],[u,.321],[u,.906],[a,.906]])
      b.surface([prev[1],row[1],row[2],prev[2]],marble)
    }
    prev=row
  }
}

function buttress(b){
  b.box(3.754,95.093,0,.751,8.38,.906,marble)
  b.box(3.738,98.819,0,.879,.943,1.041,capital)
  b.box(3.779,98.352,0,.913,.048,.971,0xab9f91)
  b.box(4.182,97.712,0,.17,1.339,.903,ivory)
  b.frame(4.27,0,PI,()=>flutes(b,.892,97.035,98.342))
  b.box(3.728,99.303,0,1.022,.15,1.102,cream)
  b.box(6.154,92.539,0,.806,3.554,.952,marble)
  b.box(6.167,94.179,0,.949,.151,1.015,ivory)
  b.box(6.159,90.913,0,.902,.302,1.051,cream)
  b.box(6.154,91.115,0,.885,.111,1.017,ivory)
  b.frame(6.557,0,PI,()=>flutes(b,.941,91.187,94.123))
  b.box(4.972,93.491,0,1.817,.188,.881,ivory)
  // The channel tapers above the shell and turns into the smaller roll
  // over the outer pier. Its head is not a straight diagonal strut.
  let prev
  for(let k=0;k<=16;k++){
    const t=k/16,x=4.069+2.138*t
    const y=94.819+1.883*(1-t)**2.126+.164*t
    const p=side=>[[x,93.552,.368*side],[x,y-.163,.461*side],[x,y,.491*side]]
    const a=p(1),c=p(-1)
    if(prev){
      const [pa,pc]=prev
      b.surface([pa[2],pc[2],c[2],a[2]],vein,[[0,1-t+1/16],[1,1-t+1/16],[1,1-t],[0,1-t]])
      b.close(()=>{
        for(const offset of [-.279,0,.279]){
          const p=[pa[2][0],pa[2][1]-.011,offset],q=[a[2][0],a[2][1]-.011,offset]
          b.beam(p,q,.054,0xb9b2a6,.067,[0,0,1])
        }
      },2)
      for(const [l,m]of [[pa,a],[pc,c]]){
        b.surface([l[0],m[0],m[1],l[1]],cream)
        b.surface([l[1],m[1],m[2],l[2]],marble)
      }
    }
    prev=[a,c]
  }
  b.box(4.088,95.311,0,.113,2.355,.855,ivory)
  b.box(6.184,94.528,0,.185,.768,.87,marble)
  b.close(()=>{
    for(const side of sides){
      shell(b,side)
      b.frame(6.151,.478*side,-side*PI/2,()=>flutes(b,.793,91.195,94.106))
    }
  })
  scroll(b,4.137,96.611,.353,'lCurlF')
  scroll(b,6.199,94.546,.384,'lFlowerF')
  b.close(()=>scroll(b,4.212,94.561,.303,'lFlowerF'))
}

function lanternTop(b){
  const blind=mappedStone('blind',([,y,z])=>[.5+z/1.522,(103.71-y)/2.08],0xf1f4fa,1.061)
  const beadLine=mappedStone('beads',([,y,z])=>[.5+z/.936,(103-y)/.136])
  const plaque=mappedStone('blindPost',([,y,z])=>[.5+z/.781,(102.9-y)/1.29])
  const creamStone=0xeadfcd
  // The standing cornice, bead-and-reel band and blind round-headed
  // niches are visible above the high windows from the bell tower.
  b.lathe(0,0,[[99.243,4.104],[99.294,4.377,underside],[99.412,4.289,ivory],[99.501,4.235,marble],
    [99.597,4.053,ivory],[99.719,4.095,marble],[99.811,3.833,ash],
    [100.573,3.839,tex('lIvoryF',0xbbbfc8)],[100.638,3.934,ivory],[101.053,4.289,beads],
    [101.103,4.481,underside],[101.328,4.495,cream],[101.438,4.651,ivory],
    [101.492,4.683,0x817166],[101.585,4.661,marble],[101.637,3.607,ivory]],cream,8)
  b.lathe(0,0,[[101.58,3.264],[103.038,3.264]],ivory,8)
  b.around(0,0,3.105,8,(i)=>{
    // The backing of the recess meets the marble steeple under the
    // mouldings. A small service opening is visible on the SW return.
    b.wall(.077,101.636,0,1.508,1.342,blind)
    b.disc(.077,102.975,0,.757,.729,blind,16,0,PI)
    b.ring(.076,102.975,0,1.037,1.007,.292,.294,marble,16,0,PI)
    for(const side of sides)b.box(-.073,102.302,.883*side,.298,1.377,.294,marble)
    b.close(()=>{
      b.ring(-.23,102.975,0,.935,.905,.088,.036,ivory,16,0,PI)
      b.ring(-.23,102.975,0,.828,.797,.061,.033,cream,16,0,PI)
      // Small bosses inside each arch are visible between the two fillets.
      for(let j=0;j<15;j++){
        const a=(j+.5)*PI/15
        b.bead(-.277,102.975+.834*Math.sin(a),.867*Math.cos(a),.037,creamStone,6)
      }
    },2)
    if(i===3)b.wall(-.235,101.759,-.906,.275,.767,0x423429)
  })
  b.around(0,0,3.387,8,()=>{
    b.box(0,102.252,0,.766,1.289,.778,plaque)
    b.box(0,102.934,0,.943,.154,.949,beads)
    b.wall(-.479,102.866,0,.931,.133,beadLine)
    b.lathe(0,0,[[102.997,.347],[103.372,.207],[103.68,.307],[103.881,.164],
      [104.033,.339,ivory],[104.212,.202],[104.297,.097]],marble,8)
    b.bead(0,104.591,0,.202,marble,8,.243)
  },PI/8)
  // Constant XY correspondence within a taper, cropped inside the actual
  // stone on every row. A rectangular UV projection would sample the sky.
  for(let k=0;k<8;k++)b.frame(0,0,k*PI/4,()=>{
    const row=(y,r)=>[[r*C,y,r*S],[r*C,y,-r*S]]
    const uv=(v,l,r)=>[[(l-1588)/117,(1080-v)/222],[(r-1588)/117,(1080-v)/222]]
    let prev
    for(const [h,x,y,l,r,color,gain]of [
      [102.948,3.153,1071,1594,1693,0xdde0dc,1.07],[104.783,2.578,1026,1609,1693,0xeaf3ff,1.196],
      [108.751,1.294,924,1653,1693,0xe3f3ff,1.281],
      [110.004,.872,893,1663,1693,0xdbeaff,1.239],
      [110.649,.653,877,1668,1694,0xb5d3dd,1.142],
      [111.241,.442,866,1674,1693,0xa7c4cb,.927],
    ]){
      const p=row(h,x),q=uv(y,l,r),tone=new Color(color).multiplyScalar(gain).toArray()
      if(prev){
        const [[a,c],[v,w],below]=prev
        const spire=mappedStone(k===4?'leftSpire':'rightSpire',([x,y,z])=>[.5-z*C/(2*S*x),(111.241-y)/8.293])
        const cone={...(k===4||k===3?spire:tex('lPinnacleF')),vertex:(_,i)=>i<2?below:tone}
        b.surface([a,c,p[1],p[0]],cone,[v,w,q[1],q[0]])
      }
      prev=[p,q,tone]
    }
    b.close(()=>{
      // Two narrow iron ties over the marble, and a longitudinal cable
      // descending the west slope from the gilt base.
      for(const [y,r]of [[106.38,2.076],[108.381,1.435]]){
        b.beam([r*C,y,-r*S],[r*C,y,r*S],.016,0x5c5a54,.024)
      }
      if(k===4){
        const path=[[.476,111.241,.074],[.827,110.004,.155],[1.209,108.751,.245],
          [2.403,104.783,.521],[2.928,102.948,.649],[3.516,102.74,.732],[3.67,101.66,.82]]
        for(let i=1;i<path.length;i++)b.beam(path[i-1],path[i],.022,0x6d726a,.023)
      }
    })
  })
}

function palla(b){
  const gold=0xc9a764
  b.lathe(0,0,[[110.972,.561],[111.069,.616,0xb69e6a],[111.167,.649,0x845c2a],
    [111.332,.675,0xe8b651],[111.439,.571,0xffde84],[111.505,.394,0x74532b],
    [111.677,.401,0xb08033],[111.829,.518,0xffdb6c]],gold,20)
  // Project the gilded surface about the same axis as the two western
  // photos. Use the unlit part of the leaf on the reverse.
  const front=mappedStone('ball',([x,y,z])=>[
    .5+(.309*x+.951*z)*.398,.5-(.955*(y-112.8)-.266*x+.087*z)*.394],0xfff9f2,1.452)
  const back=tex('lBallF',0xfff5db,([x,y,z])=>[
    .213+(.309*x+.951*z)*.142,.551+(y-112.8)*.375],1.049)
  // Opera di Santa Maria del Fiore gives an approximate 2.5 m diameter.
  const point=(a,t)=>[1.25*Math.cos(t)*Math.cos(a),112.8+1.25*Math.sin(t),1.25*Math.cos(t)*Math.sin(a)]
  for(let k=0;k<24;k++){
    const a=k*PI/12-PI/10,u=a+PI/12
    let left=point(a,-PI*.499),right=point(u,-PI*.499)
    for(let j=1;j<=14;j++){
      const t=PI*(j/14-.5)*.998
      const l=point(a,t),r=point(u,t)
      const lit=k>=6&&k<18
      const m=lit?front:back
      const tone=lit?1.129:j<=4?1.371:j===5?.729:j<=7?.841:1.
      b.surface([right,left,l,r],m,null,tone)
      left=l;right=r
    }
  }
  const gilding=mappedStone('cross',([,y,z])=>[.5+z*.521,(116-y)/2.1],0xe6d4a1,1.109)
  b.box(0,114.958,0,.209,2.084,.253,gilding)
  b.box(0,115.121,0,.216,.261,1.824,gilding)
  b.lathe(0,0,[[113.902,.172],[113.973,.202],[114.092,.143],[114.219,.143]],gold,12)
  b.close(()=>{
    b.cylinder(0,0,115.952,116.583,.013,0xb4bac2,6,.01)
    b.cylinder(0,0,114.187,114.228,.156,0x58462c,9)
  },2)
}

export function lanterna(b){
  balcony(b)
  b.lathe(0,0,[[90.758,3.793],[91.078,3.793,ivory],[91.139,3.628,marble],
    [91.229,3.289,ash],[99.364,3.281,underside]],ivory,8)
  b.around(0,0,3.278,8,i=>window(b,i))
  for(let k=0;k<8;k++)b.frame(0,0,(k+.5)*PI/4,()=>buttress(b))
  lanternTop(b)
  palla(b)
}
