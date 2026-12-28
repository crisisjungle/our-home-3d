// Height profiles in metres. See scripts/europe/domes/firenze.py and
// CREDITS.txt for the 27 June 2023 city survey and reference photographs.
import {PI,tex,cream,ivory,ash} from './stonework.js'
import {crest,terracotta} from './tiling.js'

// In each of eight local frames the range is measured normal to a sail,
// then divided by cos(π/8). Exclude the marble ribs and the lantern, whose
// own projected masonry is visible in the point cloud. Using a single
// circular arc made most of the upper shell about two metres too high.
const ribs=[
  [55.15,27.4],[57.86,27.265],[60.29,27],[63.46,26.5],
  [65.28,26],[66.78,25.5],[68.25,25],[69.58,24.5],[70.78,24],
  [74.45,22],[77.62,20],[80.17,18],[82.33,16],[84.38,14],
  [86.18,12],[87.73,10],[89.35,8],[90.84,6],[90.91,5.79],
]
export function profile(t){
  const y=55.15+35.76*t
  let k=1
  while(k<ribs.length-1&&y>ribs[k][0])k++
  const [a,r]=ribs[k-1],[u,s]=ribs[k]
  return [r+(s-r)*(y-a)/(u-a),y]
}

const crestStone=0xbfb5a6,strip=0xafa595
const start=1.27,end=80.66,peak=47.424,eave=43.748,half=10.504
export function naveRoof(b,side,far=false){
  // Rectified north and south slopes in Sailko’s photograph. About
  // 140 channels are legible between the west gable and the lower crop.
  // The last 19 m at the crossing reuse a strip of that same slope.
  const mat=tex(side===1?'tileNaveSouth':'tileNaveNorth',0xfff8f4,null,1.131)
  const pitch=.432,join=start+140*pitch
  const v=x=>x<=join?1-(x-start)/(140*pitch):.637-(x-join)/(140*pitch)
  const u=z=>side===1?1-z/half:z/half
  const surface=(x,z,h=0)=>[x,peak-(peak-eave)*z/half+h,side*z]
  for(const [a,c,t]of [[start,join,1],[join,end,.637]]){
    b.surface([surface(a,half),surface(c,half),surface(c,0),surface(a,0)],mat,
      [[u(half),t],[u(half),v(c)],[u(0),v(c)],[u(0),t]])
  }
  b.surface([[start,eave,side*half],[start,eave,0],[start,peak,0]],cream)
  // The 2023 surface raster drops into a narrow strip at the western
  // oculus. End the ridge here, before it occludes the window at the drum.
  b.surface([[end,eave,side*half],[end,eave,0],[end,peak,0]],cream)
  b.box(end,42.634,side*5.215,.108,2.219,10.445,cream)
  b.box(81.564,42.552,side*5.113,1.92,.411,10.286,0x857e70)
  b.box(42,42.844,side*10.134,81.404,1.865,.519,cream)
  b.box(42,43.734,side*10.342,81.387,.254,.944,strip)
  if(far)return
  if(side===1)crest(b,[start,peak,0],[end,peak,0],.139,.8)
  // The marble margins are paler than the tiled eaves. Above the
  // clerestory are a moulded band, corbels and a narrow stone gutter.
  b.frame(41.975,side*10.3,-side*PI/2,()=>{
    for(const [y,w,h,m]of [[42.115,.24,.111,ash],[42.325,.36,.16,ivory],[42.542,.398,.21,cream],
      [43.222,.541,.104,ivory],[43.408,.634,.178,strip],[43.627,.861,.152,cream]]){
      b.box(-w*.36,y,0,w,h,81.299,m)
    }
    b.close(()=>{
      for(let j=0;j<22;j++){
        const z=(j-10.5)*3.693
        b.wall(-.329,42.613,z,3.701,.545,tex('naveDentils'),2.172)
        b.wall(-.221,41.578,z,3.701,.524,tex('foliageF'),1.452)
        b.box(.028,43.867,z,1.061,.098,3.681,j%3===0?strip:0x8a837d)
      }
    })
  })
  // The raised covers share the photographic registration of the
  // pans. Keep their cross-sections visible on a low pass down the nave.
  b.close(()=>{
    for(let i=0;i<184;i++){
      const x=start+(i+.5)*pitch
      const at=(k,r)=>surface(x+.083*Math.cos(k*PI/3),r,.011+.069*Math.sin(k*PI/3))
      const uv=([x,,z])=>[u(Math.abs(z)),v(x)]
      for(let k=0;k<3;k++){
        const row=[at(k,9.965),at(k+1,9.965),at(k+1,.081),at(k,.081)]
        b.surface(row,mat,row.map(uv))
      }
      b.surface([0,1,2,3].map(k=>at(k,9.965)),0x58362b)
    }
  },2)

}

// Each of the fifteen lower chapels has a shallow sloping roof behind
// the projecting marble screen. The pitched covers of the buttresses
// rise independently towards the octagonal upper storey.
export function chapelRoof(b){
  const wall=17.25,outer=wall/Math.cos(PI/8)
  b.lathe(0,0,[[-.65,outer+.2],[.67,outer+.22]],ash,8)
  b.lathe(0,0,[[.56,outer],[19.846,outer],[19.846,17.746],[17.414,17.746]],cream,8,PI/8,false)
  b.lathe(0,0,[[16.89,11.31],[30.62,11.31]],cream,8)
  const mat=terracotta(-.296,0,125)
  for(let i=0;i<8;i++)b.frame(0,0,i*PI/4,()=>{
    const point=(d,sign,y)=>[d,y,sign*d*Math.tan(PI/8)]
    b.surface([point(10.436,-1,18.994),point(16.54,-1,17.187),
      point(16.54,1,17.187),point(10.436,1,18.994)],mat)
  })
  // The tile-bearing slopes are visible even when looking up from
  // ground level. Stone coping separates them from the stained façade.
  const hip=tex('buttressTiles',0xe5d7ce)
  for(let i=0;i<=5;i++){
    const a=(i-2.5)*PI/4
    b.frame(0,0,a,()=>{
      const edge=outer-.442,toe=21.489,top=28.178
      b.surface([[edge,toe,-.557],[edge,toe,.557],[11.24,top,.557],[11.24,top,-.557]],hip)
      for(const s of [-1,1]){
        b.surface([[edge,17.239,.562*s],[11.24,18.89,.562*s],[11.24,top,.562*s],[edge,toe,.562*s]],
          tex('buttressSide'),[[.934,.014],[.065,.014],[.065,.928],[.934,.088]])
        b.beam([edge,toe,.569*s],[11.24,top,.569*s],.129,crestStone)
        b.beam([edge,toe-.309,.572*s],[11.24,top-.309,.572*s],.111,ash)
      }
      b.box(outer,10.642,0,.8,21.284,1.18,cream)
      b.box(outer+.408,10.45,0,.13,17.33,.42,0x3e514a)
      b.box(outer,21.348,0,1.36,.26,1.36,cream)
      b.box(outer,19.75,0,1.21,.11,1.28,ash)
      b.box(outer,20.494,0,1.06,1.382,1.08,0x3d5048)
      for(const s of [-1,1]){
        b.wall(outer+.54,19.937,.257*s,.504,.889,tex('buttressPanel'))
        b.frame(outer,.548*s,-s*PI/2,()=>{
          b.wall(-.006,19.937,0,.982,.889,tex('buttressPanel'))
        })
      }
    })
  }
}
