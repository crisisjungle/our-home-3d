// Sample the actual, phase-offset pedestrians, including the stationary
// groups, against the assembled city's walk surface. Distances use metres.
module.exports=function northPavement(){
  const {world:w,flight:f}=europe,m=w.byId.milan
  f.view('milan',0)
  const lanes=w.people.routes.filter(a=>a.district==='northNave'||a.district==='northPavement')
  const walkers=w.people.actors.filter(a=>lanes.some(b=>a.line===b.line))
  const resting=w.people.actors.filter(a=>a.stopped&&a.id==='milan'&&!a.room&&
    a.x-m.x>-8&&a.x-m.x<54&&a.z-m.z< -33&&a.z-m.z> -57)
  const actors=[...resting,...walkers]
  const last=Math.ceil(Math.max(...lanes.map(a=>10*(a.line.total+1.2)/a.speed)))
  const obstacles=[[4.1047,-46.1227],[37.2403,-46.3659],[6.61,-53.13],[-3.95,-52.65],
    [26.6,-46.5],[32.95,-46.58],[29.56,-46.52]]
  const open=[[5.28,-46.12],[3,-46.12],[38.4,-46.37],[36.14,-46.37],[29.5,-44.1],[29.5,-49]]
  const floor=([x,z])=>w.land(m.x+x,m.z+z)
  const round=a=>+a.toFixed(4)
  const failures=[]
  let closest=Infinity,near,samples=0,blocked=0,delta=0,rise=0
  for(let j=0;j<=last;j++){
    const t=j/10,points=[]
    for(const [i,a] of actors.entries()){
      const {x,z}=a.stopped?a:a.line.sample(a.base+t*a.rate+a.amplitude*Math.sin(.26*t+a.offset),a.side)
      for(let k=0;k<points.length;k++){
        const b=points[k],d=(b.x-x)**2+(b.z-z)**2
        if(d<closest){
          closest=d
          near=[t,i,k,round(x-m.x),round(z-m.z),round(b.x-m.x),round(b.z-m.z)]
        }
      }
      points.push({x,z})
      if(a.stopped&&j)continue
      const y=w.land(x,z)
      if(y==null){
        if(blocked++<4)failures.push([t,i,round(x-m.x),round(z-m.z),round(w.surface(x,z)-m.y)])
      }else{
        delta=Math.max(delta,Math.abs(y-w.ground(x,z)))
        rise=Math.max(rise,Math.abs(y-m.y))
      }
      samples++
    }
  }
  return {walkers:walkers.length,resting:resting.length,seconds:last/10,samples,blocked,failures,
    delta:round(delta),rise:round(rise),closest:round(Math.sqrt(closest)),near,
    passable:obstacles.filter(a=>floor(a)!=null),inaccessible:open.filter(a=>floor(a)==null)}
}
