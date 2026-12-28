// Bottom of Ribeiro's Wglass. Profiles in source pixels, read in the
// same view as the projecting sill and the round window at 3.43 m wide.
// Depths and rear sections are estimates. Never mirror the two figures.
import {CAND,METAL,marble,trim,shade,lintel} from './stone.js'

const bodies=[
  [
    [[1268,300,302],[1271,296,307],[1276,295,307],[1281,294,308],[1285,293,308],
      [1289,289,310],[1293,286,312],[1298,288,312],[1306,289,313],[1312,290,314],
      [1320,290,314],[1329,289,313],[1336,289,312],[1345,289,312],[1354,288,310],
      [1364,289,307],[1377,289,306],[1381,288,309]],
    // Raised left arm and the long, narrow attribute beside the drapery.
    [[1271,281,284],[1274,279,282],[1278,275,280],[1283,275,279],[1288,276,287],
      [1291,278,291],[1294,284,291],[1299,287,294],[1305,289,293]],
    [[1293,308,311],[1297,309,313],[1302,310,314],[1311,311,316],[1316,312,317],
      [1320,314,317],[1325,313,318],[1335,310,321],[1339,315,319]],
    [[1352,309,312],[1357,308,317],[1363,307,321],[1379,304,321],[1382,304,321]]
  ],
  [
    [[1271,638,643],[1274,635,646],[1279,634,646],[1286,635,646],[1291,633,651],
      [1296,629,653],[1304,627,653],[1312,629,654],[1318,627,655],[1325,627,655],
      [1334,627,654],[1344,626,654],[1353,626,653],[1363,625,652],[1366,625,651],
      [1373,626,650],[1380,621,650],[1384,618,651]],
    [[1290,632,635],[1294,627,636],[1299,624,637],[1303,622,643],
      [1308,619,634],[1311,620,628],[1313,622,626]],
    // The broad sloping tablet is separate from the shoulder.
    [[1290,663,665],[1295,660,671],[1300,658,671],[1310,652,666],
      [1321,653,661],[1324,653,660],[1327,656,659]]
  ]
]

function attendant(b,j,uv,surface){
  const sign=j?1:-1,centre=sign*3.327,origin=j?641.8:301.8
  const x=u=>centre+(u-origin)*.01953
  const y=v=>20.069+(1395-v)*.01966
  const base=j?1384:1381
  b.box(centre,(y(base)+20.042)/2,.712,.673,y(base)-20.042,.636,marble,CAND)
  b.box(centre,y(base)-.042,.712,.717,.086,.661,lintel,CAND)
  if(b.level)b.box(centre,20.088,.712,.759,.065,.72,trim,CAND)
  const level=b.level
  for(const [part,profile] of bodies[j].entries()){
    const sides=[4,8,13][level],rows=[],tex=[]
    const z=part?(part===3?.634:.868):.731
    const first=b.uv.length
    const contour=level?profile:profile.filter((_,i)=>i%2===0||i===profile.length-1)
    for(const [v,l,r] of contour){
      const row=[]
      for(let k=0;k<=sides;k++){
        const t=-Math.cos(Math.PI*k/sides)
        const u=(l+r+(r-l)*t)*.5
        const d=Math.min(part?.082:.196,(r-l)*.00944)
        row.push([x(u),y(v),z+d*Math.sqrt(1-t*t)])
        tex.push(...uv((j?1752:1660)+u-(j?600:268),1040+v-1249),surface)
      }
      rows.push(row)
    }
    b.skin(rows,0xffffff,surface,false)
    for(let t=0;t<tex.length;t++)b.uv[first+t]=tex[t]
    if(!level)continue
    const rear=rows.map(row=>row.map(([u,h,d])=>[u,h,z-(d-z)*.92]).reverse())
    b.skin(rear,marble,CAND,false)
    for(const i of [0,rows.length-1])for(let t=0;t<sides;t++){
      b.face(rows[i][t],rows[i][t+1],rear[i][sides-t-1],rear[i][sides-t],marble,CAND)
    }
  }
  if(!j){
    b.rod([x(321),y(1362),.796],[x(327),y(1279),.796],.023,lintel,5)
    if(level)for(let i=-5;i<=5;i++){
      const a=i*.278
      const point=r=>[x(301)+r*Math.sin(a),y(1276)+r*Math.cos(a),.683]
      b.rod(point(.107),point(.243),.014,0x95724b,4,.005,METAL)
    }
  }
}

export function balcony(b,uv,surface){
  // Fourteen turned posts at 12.4 image pixels, the outermost partially
  // occluded. Both ends are solid down to the lower projecting course.
  b.box(0,18.903,.498,7.397,.225,1.109,shade,CAND)
  b.box(0,19.033,.435,7.453,.101,1.037,trim,CAND)
  b.box(0,19.929,.497,7.466,.149,1.102,lintel,CAND)
  b.box(0,19.48,-.068,3.481,.839,.213,marble,CAND)
  b.box(0,20.039,.523,7.563,.072,1.169,trim,CAND)
  for(let j=0;j<2;j++){
    const s=j?1:-1
    b.box(s*2.689,19.474,.429,1.921,.801,.925,marble,CAND)
    b.box(s*3.287,19.474,.891,.612,.801,.196,lintel,CAND)
    b.box(s*1.855,19.474,.897,.216,.801,.178,trim,CAND)
    attendant(b,j,uv,surface)
  }
  const profile=b.level?[[0,.028],[.191,.028],[.246,.057],[.302,.031],[.465,.027],
    [.522,.056],[.654,.059],[.707,.041],[.774,.032],[.805,.044]]:[[0,.027],[.555,.051],[.801,.035]]
  for(let i=0;i<14;i++)b.shaft((i-6.5)*.242,19.065,.888,profile,b.level===2?9:5,0x493f3a,0,METAL)
}
