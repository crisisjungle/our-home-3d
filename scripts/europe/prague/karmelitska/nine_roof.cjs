// Confirm the perforations in the assembled street and check that the
// four dormers, two flues and gable are in the actual flight index.
const assert=require('node:assert/strict')
module.exports=({T,header,meshes,query,nine,karmelitskaRoof,houses,eastEyes,eastCentre,eyes,course,local})=>{
  const h=houses.find(h=>h.id==='77211')
  const owner=header.features.findIndex(item=>item[0]===h.id)
  const {f,baseLine:g}=h
  const retired=meshes.surveyRelief.owners.reduce((n,id,j)=>
    n+Number(id===owner&&meshes.surveyRelief.retired?.[j]===1),0)
  assert.equal(retired,44)
  const ray=new T.Raycaster()
  function through(x,y){
    ray.set(new T.Vector3(...f(x,y,.23)),new T.Vector3(g.dz,0,-g.dx))
    ray.far=.38
    return !ray.intersectObjects(nine,false).length
  }
  assert.equal(eastEyes.length,10)
  assert.equal(eyes.length,8)
  for(const [list,level,start]of [[eastEyes,eastCentre,null],[eyes,course,10.328]]){
    for(const [i,x]of list.entries()){
      assert(through(x,level(x)),'Blocked round eye '+x)
      assert(!through(x+.054,level(x)),'Lost rim '+x)
      if(i||start!=null){
        const gap=.5*(x+(list[i-1]??start))
        for(const rise of [-.2,0,.17])assert(through(gap,level(gap)+rise),'Lost arch '+gap)
      }
    }
  }
  for(const [u,t,lo,hi]of [[2.69,2.85,29.21,29.26],[5.27,2.85,29.21,29.27],
    [10.56,2.85,29.20,29.27],[13.55,2.85,29.17,29.23],[7.933,2,29.31,29.38],
    [7.64,7.65,32.95,32.96],[13.92,7.34,31.95,31.99],[.14,5.85,29.62,30.69]]){
    const hit=query.lookup(...g.plan(u,-t))
    assert(hit.y>=lo&&hit.y<=hi&&hit.id===h.id,'Bad roof height '+[u,t,hit.id,hit.y])
  }
  // Pixels at 1920 px width in the registered V111 and V112 originals.
  // Four lines must stay clear, two must end at a recessed front behind
  // the rail and the other two on the metal caps of the central flue.
  const views=require('../cupola/inn.json')
  const sightlines=[[111,254,1035],[111,306,1033],[112,65,550],[112,151,599],
    [111,102,1053,28.936],[111,152,1050,28.936],[111,118,946,33.163],[111,143,942,33.192]]
  ray.far=Infinity
  for(const [id,x,y,height]of sightlines){
    const {eye,target,up,frame:[w,h],fov,hShift,shift}=views.find(v=>v.key==='guest'+id)
    const camera=new T.PerspectiveCamera(fov,w/h,.092,4096)
    camera.position.fromArray(eye)
    camera.up.fromArray(up)
    camera.lookAt(...target)
    camera.setViewOffset(w,h,hShift*w*.5,shift*h*.5,w,h)
    camera.updateMatrixWorld()
    ray.setFromCamera(new T.Vector2(x/w-1,1-y/h),camera)
    const hit=ray.intersectObjects(nine,false)[0]
    if(height==null)assert(!hit,'Lost sky in '+[id,x,y])
    else assert(hit&&Math.abs(hit.point.y-height)<.035,'Lost roof detail in '+[id,x,y])
  }
  console.log({address:'262/9',roundEyes:18,fullLights:17,retired,heights:8,sightlines:sightlines.length})
  if(!process.argv.includes('--roof9'))return
  // Optional offline comparison with the original 2009 slopes and
  // the 2023 oblique survey. Do not export any source photographs.
  const output={}
  for(const [name,m]of Object.entries({roofs:meshes.roofs,relief:meshes.surveyRelief,
    ridge:meshes.clayRidge,model:karmelitskaRoof})){
    const triangles=[]
    for(const [i,id]of m.owners.entries()){
      if(id!==owner)continue
      const triangle=[0,1,2].map(j=>{
        const k=3*m.indices[3*i+j],p=m.position
        const [u,d]=local(g,p[k],p[k+2])
        return [u,p[k+1],-d].map(x=>+x.toFixed(5))
      })
      if(!triangle.some(([,y,t])=>y>26.3&&t>1.45&&t<10))continue
      triangles.push(triangle)
    }
    output[name]=triangles
  }
  console.log('roof9 '+JSON.stringify(output))
}
