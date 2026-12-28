// WGS84 in metres, with north at the top. No names, resident data or OSM user metadata.
export function streetData(raw,lat,lon){
 const byId=new Map()
 const buildings=[],roads=[],water=[]
 const roadWidths={motorway:16,trunk:14,primary:12,secondary:10,tertiary:8,unclassified:6,residential:6,service:4,living_street:4,pedestrian:3,footway:2,cycleway:2,path:2}
 const metres=111320*Math.cos(lat*Math.PI/180)
 const point=n=>[Math.round((n.lon-lon)*metres*10)/10,Math.round((lat-n.lat)*111200*10)/10]
 for(const n of raw.elements)if(n.type==='node')byId.set(n.id,n)
 for(const way of raw.elements){
   if(way.type!=='way'||!way.tags)continue
   const t=way.tags
   const nodes=way.geometry||way.nodes?.map(i=>byId.get(i))
   if(!Array.isArray(nodes)||nodes.length>4000||!Number.isSafeInteger(way.id))continue
   const p=nodes.filter(v=>v&&Number.isFinite(v.lat)&&Number.isFinite(v.lon)&&Math.abs(v.lat)<=90&&Math.abs(v.lon)<=180).map(point)
   if(p.length<2||!p.some(([x,z])=>Math.hypot(x,z)<600))continue
   const closed=p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1]
   if(t.building&&t.building!=='no'&&closed&&p.length>=4){
     if(p.some(([x,z])=>Math.hypot(x,z)>780))continue
     p.pop()
     const levels=parseFloat(t['building:levels']),height=parseFloat(t.height)
     const estimate=({apartments:15+way.id%12,school:5,hospital:9,house:3,retail:3,office:15,commercial:6})[t.building]||4+way.id%9
     buildings.push({points:p,height:Math.min(350,Math.max(3,height||levels*3.1||estimate*3)),source:height?'height':levels?'levels':'estimate',id:way.id,...(t.building==='school'?{kind:'school'}:{})})
   }else if(t.highway&&Object.hasOwn(roadWidths,t.highway)&&t.tunnel!=='yes'&&!(+t.layer<0)){
     const points=p.filter(([x,z],i)=>[p[i-1],p[i],p[i+1]].some(q=>q&&Math.hypot(...q)<660))
     if(points.length>1)roads.push({points,width:roadWidths[t.highway]})
   }else if(t.natural==='water'&&closed&&p.length>3&&p.length<180&&p.every(q=>Math.hypot(...q)<750))water.push(p.slice(0,-1))
 }
 const dist=a=>Math.min(...a.points.map(p=>Math.hypot(...p)))
 const nearest=(a,b)=>dist(a)-dist(b)
 return {buildings:buildings.sort(nearest).slice(0,360),roads:roads.sort((a,b)=>b.width-a.width||nearest(a,b)).slice(0,108),water}
}
export function centroid(b){
 const sum=b.points.reduce((s,p)=>[s[0]+p[0],s[1]+p[1]],[0,0])
 return sum.map(v=>v/b.points.length)
}
function coversHome(p){
 let inside=false
 for(let j=p.length-1,i=0;i<p.length;j=i++){
  const [x,y]=p[j],[u,v]=p[i]
  if((y>0)!==(v>0)&&x-y*(u-x)/(v-y)>0)inside=!inside
  const t=Math.min(1,Math.max(0,(-x*(u-x)-y*(v-y))/((u-x)**2+(v-y)**2||1)))
  if(Math.hypot(x+(u-x)*t,y+(v-y)*t)<8)return true
 }
 return inside
}
export function orient(data,{bearing,base,origin=[0,0]}){
 // The large balcony faces +Z in the house model.
 const a=(bearing-180)*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 function turn([east,south]){
  const x=east-origin[0],z=south-origin[1]
  return [x*c+z*s,-x*s+z*c]
 }
 const map=b=>({...b,points:b.points.map(turn)})
 return {base,buildings:data.buildings.map(map).filter(b=>!coversHome(b.points)),roads:data.roads.map(map),water:data.water.map(p=>p.map(turn))}
}
