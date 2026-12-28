// Recreate the three calibrated views, route and construction details
// with the actual Prague entry point and local WebGL renderer.
const {spawnSync}=require('node:child_process')
const pose=(eye,target,fov,foot=false)=>({eye,target,fov,w:1120,h:832,foot})
const views={
  c157:require('./c157.json'),
  side85:pose([-558.295,11.39,-60.71],[-561.532,10.27,-68.43],41),
  clockTop:pose([-561.54,16.72,-65.881],[-561.581,9.89,-69.62],58),
  nut:pose([-554,13,-78],[-566,16,-87],58),
  keySquare:pose([-534.83,13.32,-137.68],[-539.764,19.13,-121.606],79),
  keyEntry:pose([-543.44,0,-122.235],[-539.587,14.33,-122.761],73,true),
  turret:pose([-549.51,36.2,-134.31],[-540.242,25.126,-120.508],70),
  lane:pose([-547.13,0,-129.481],[-541.427,17.312,-111.382],74,true),
  // Capture has an open-sky test for foot:true. These two positions
  // are covered by a vault and independently swept in check.cjs.
  turn:pose([-532.81,12.894,-123.422],[-539.417,13.3,-122.851],81),
  passage:pose([-614.458,16.243,-131.417],[-583,15.5,-128.7],75),
  arcEast:pose([-610,0,-140.2],[-580,18.5,-130],52,true),
  arcWest:pose([-592,0,-139.84],[-612,18.7,-134],58,true),
  sRoof:pose([-603,38,-136.4],[-603,21,-126.4],70)
}
for(const q of require('./views.json')){
  const [w,h]=q.frame
  views[q.key]={...q,w,h}
  views[q.key+'Foot']={...q.fly,w:1120,h:700,foot:true}
}
const {origin:[x,y,z],grade,forward:[a,b]}=require('../../../../web/europe/prague/karmelitska/tram.json')
const car=(t,h,d=0)=>[x+a*t-b*d,y+h+t*grade,z+b*t+a*d]
views.tramFront=pose(car(12.07,1.599,-.86),car(6.917,1.86),46)
views.tramSide=pose(car(4.79,2.86,-8.57),car(0,2.33),64)
views.tramDoor=pose(car(3.421,1.741,3.068),car(1.425,1.583,1.119),84)
views.tramRear=pose(car(-11.888,1.625,1.374),car(-6.79,1.53),47)
views.tramAerial=pose(car(-7.2,11.85,-3.2),car(.18,2.03),61)
views.tramNight={...pose(car(14.575,2.472,-2.68),car(7.,1.983),44),night:true}
views.arcNight={...views.arcWest,night:true}
views.evening={...views.c157,night:true}
if(!process.env.MLDIR)throw Error('Set MLDIR to a dated directory outside the repository')
const names=process.argv.length>2?process.argv.slice(2):Object.keys(views)
for(const k of names)if(!views[k])throw Error('Unknown view '+k)
const result=spawnSync(process.execPath,[require.resolve('../mala_capture.cjs'),...names],
  {stdio:'inherit',env:{...process.env,MLPOSE:JSON.stringify(views)}})
if(result.error)throw result.error
process.exitCode=result.status??1
