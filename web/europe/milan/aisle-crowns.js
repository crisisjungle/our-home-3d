// The western five north pinnacles. ZN49 sets the bends of the profile,
// ZN48 the side silhouette and rectangular returns. The little openings
// below the last shaft are through slots. No dark faces behind the posts.
// Angles on the reverse, ledges below the crest and six-leaf count are
// estimates. See scripts/europe/milan/flank/{survey,crowns}.py.
import {TAU,HALF,arch,marble,lintel,trim,CARVE} from './stone.js'
export {g54Label} from './gallery-jamb.js'
import {bud} from './carving.js'
import {scallop} from './north-pinnacles.js'

const step=TAU/8,stone=0xc5b9ae,cream=0xe7d9ca,stops=[-1,1]
export const outerCrown={x:.056,z:-30.815,head:41.647,height:1.728}
const foot=outerCrown.head-outerCrown.height

function crocket(b,y,z,scale){
  b.shaft(0,y,z,[[0,.044],[.047,.086],[.105,.059],[.134,0]],6,lintel,0,CARVE)
  if(b.level>1)scallop(b,0,y,z+.014,scale)
}

function lantern(b,wide){
  const e=wide?.161:.109,r=wide?.675:.664
  // Two free posts and the window in between, beneath the crocketed hood.
  const bench=32.487,gable=33.823
  b.shaft(0,0,r,[[32.117,.047],[32.266,e+.032],[32.319,e+.079],
    [32.387,e+.044],[32.412,e+.076],[bench,e+.061]],6,marble,step,CARVE)
  for(const d of stops){
    const x=d*e
    b.shaft(x,0,r,[[bench,.077],[32.585,.048],[33.566,.043],[33.633,.059],
      [33.689,.073],[33.723,.056]],6,trim,0,CARVE)
    b.rod([x,bench,r],[x,bench,.427],.061,marble,4,.085,CARVE)
    b.rod([x,33.685,r],[x,33.685,.424],.058,marble,4,.075,CARVE)
    if(b.level<2)continue
    b.pin(x+d*.029,33.678,r,.35,.061,.019,cream,6,CARVE)
    const a=[x,33.609],p=[x*.31,33.719]
    b.band([a,[x*.791,33.672],p,[0,33.816]],r+.04,.014,.041,trim,CARVE)
    bud(b,d*(e+.022),34.021,r,.04)
  }
  b.band(arch(0,33.59,e*2,.245,5),r,.038,.094,trim,CARVE)
  const tip=wide?35.329:35.146
  b.shaft(0,0,r-.043,[[33.724,e+.052],[gable,e+.076],[33.899,e+.059],
    [34.168,e+.023],[tip-.158,.052],[tip-.147,.069],[tip,0]],6,marble,0,CARVE)
  b.pin(0,33.836,r-.172,.138,.214,.16,stone,5,CARVE)
  if(b.level>1)for(let i=0;i<4;i++){
    const q=i/4
    crocket(b,33.904+q*(tip-34.04),r+e+.003-q*e,.093-.024*q)
  }
}

function stem(b){
  // The springing, prismatic returns and changes of width are especially
  // clear on G55 and G57, respectively front-on and oblique.
  const near=b.level===2
  b.shaft(0,0,0,[[25.272,.92],[25.544,.933],[25.601,.803],
    [28.162,.803],[28.266,.866],[28.328,.799],[29.793,.774],
    [29.956,.739],[30.057,.601],[32.088,.6],[32.264,.653],
    [32.419,.585],[32.52,.463],[34.036,.465],[34.11,.547],
    [35.312,.476],[35.671,.45],[35.799,.395],[35.853,.418],
    [35.94,.408],[35.992,.238],[37.923,.231],[38.039,.258],
    [38.274,.239],[38.36,.202],[39.237,.122],[39.289,.184],
    [39.356,.182],[39.384,.149],[39.469,.168],[39.552,.235],
    [39.592,.223],[39.634,.282],[foot-.181,.29],[foot-.176,0]],
    8,lintel,step/2,CARVE)
  for(let j=0;j<8;j++)b.at(0,0,0,j*step,v=>{
    const wide=!(j%2)
    // Two shoulders carry each corner of the octagon down through the
    // flat run. Offset the steps in depth so they receive a thin shadow.
    v.shaft(0,0,.595,[[28.314,.057],[28.571,.164],[28.813,.182],
      [30.028,.18],[30.086,.214],[30.203,.235],[30.258,.22],
      [31.821,.204],[31.934,.226],[32.246,.146],[32.317,.076]],5,
      wide?cream:marble,HALF-step*.8,CARVE)
    v.pin(0,28.16,.761,4.271,.076,.043,trim,6,CARVE)
    v.pin(0,35.844,.246,2.052,.064,.043,marble,5,CARVE)
    v.rod([0,37.84,.247],[0,39.324,.126],.044,cream,5,.021,CARVE)
    lantern(v,wide)
    if(!near)return
    v.band([[-.15,30.263],[0,30.013],[.15,30.263]],.706,.049,.124,trim,CARVE)
    v.band(arch(0,31.788,.319,.267,5),.741,.037,.117,trim,CARVE)
    v.band(arch(0,37.27,.179,.23,5),.211,.023,.071,marble,CARVE)
    for(const s of stops)v.pin(s*.165,30.158,.708,1.708,.03,.03,trim,5,CARVE)
    for(let i=0;i<6;i++){
      const f=(i+.5)/6
      const y=38.124+1.146*f,r=.226-.101*f
      if(wide)crocket(v,y,r,.102-.035*f)
      else scallop(v,0,y,r,.082-.029*f)
    }
    scallop(v,0,39.443,.184,.113)
    v.shaft(0,0,.308,[[35.34,.045],[35.613,.067],[35.729,.111],
      [35.78,.116],[35.851,.092],[36.107,0]],5,cream,0,CARVE)
  })
}

export function aisleCrown(b,{id,x,z}){
  b.repeat('北侧廊尖塔 G54–58',x,0,z,0,v=>{
    if(v.level)return stem(v)
    v.shaft(0,0,0,[[25.291,.932],[28.25,.806],[30.18,.783],[32.41,.788],[33.944,.721],
      [35.824,.377],[36.011,.307],[38.19,.262],[39.367,.155],[foot-.169,.269],
      [foot-.168,0]],8,marble,step/2,CARVE)
  })
}
