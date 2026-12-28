// Draw the photographic views, on-foot alternatives and nearby details.
const {spawnSync}=require('node:child_process')
const pose=(eye,target,fov)=>({eye,target,fov,w:1110,h:724})
const views={
  street:pose([-479.7,10.77,-246.4],[-471.5,13.4,-258.86],57),
  door:pose([-476.8,10.88,-258.9],[-471.5,12.15,-260.485],54),
  deer:pose([-475.876,11.361,-258.1],[-471.51,14.263,-260.66],42),
  gable:pose([-478,21.13,-261.5],[-471.46,21.57,-260.65],69),
  south:pose([-477.2,11.05,-250.3],[-471.6,13.86,-250.7],66),
  roof:pose([-479.2,30.6,-241],[-464.6,21.32,-257.53],43),
  upper:pose([-477,18,-259.7],[-471.5,17.9,-260.74],45),
  north:pose([-476.57,11.36,-266.07],[-471.56,14.22,-260.7],62),
  pair:pose([-479.1,11.149,-283.56],[-470,13.23,-283.233],52),
  pairfull:pose([-479.227,11.109,-297.34],[-470.271,14.589,-286.6],69),
  pairgate:pose([-474.32,11.095,-283.209],[-470.371,11.35,-283.18],64),
  pairfront:pose([-477.147,11.081,-266.326],[-469.931,13.845,-276.004],72),
  pairroof:pose([-476.227,33.109,-297.34],[-468.671,25.589,-284.6],58)
}
for(const q of [...require('./views.json'),...require('./north_views.json'),
    require('../schnell_views.json').find(q=>q.key==='schnell4')]){
  const [w,h]=q.frame
  views[q.key]={...q,w,h}
  // S4 is the fixed reference under the opposite arcade. The capture
  // helper's open-sky test would reject the roof above the walkway.
  // Walking clearance for that alcove belongs to the Velikovský route.
  if(q.key!=='schnell4')views[q.key+'fly']={...q.fly,w:1120,h:700,foot:true}
}
for(const k of ['street','door','deer','deer3','schnell4','north44fly']){
  views[k+'night']={...views[k],night:true}
}
if(!process.env.MLDIR)throw Error('Set MLDIR to a dated directory outside the repository')
const names=process.argv.length>2?process.argv.slice(2):Object.keys(views)
const result=spawnSync(process.execPath,[require.resolve('../mala_capture.cjs'),...names],
  {stdio:'inherit',env:{...process.env,MLPOSE:JSON.stringify(views)}})
if(result.error)throw result.error
process.exitCode=result.status??1

