// node scripts/europe/domes/navona_walk.cjs [single-file release.html]
// Exercise the actual city collision and inspect triangle clearances in both
// models. This is a regression test for a layer=1 building over a footway.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const blocks=require('../../../web/europe/domes/blocks.json').agnese
const ways=require('../../../web/europe/domes/piazzas.json').agnese.ways
const benches=require('../../../web/europe/place/street-objects.json').agnese.filter(r=>
  r.kind==='bench'&&Math.abs(r.line[0][1]-17.25)<19)
const pool=require('../../../web/europe/place/navona/site.json')
const spec=Object.fromEntries(Object.entries(require('./navona_sections.json')).map(([key,v])=>[key,{faces:v.faces}]))
const file=path.resolve(process.argv[2]||process.env.EUROPE_RELEASE||'教堂之城·飞屋旅行.html')
const road=id=>ways.find(r=>r.id==='way/'+id)
const step=road(31981718),open=road(125988147),via=road(208980090)
assert.ok(fs.existsSync(file),'Build an offline HTML release first')
assert.equal(step.tunnel,'building_passage')
assert.equal(blocks[125988189].layer,1)
assert.deepEqual(step.line.at(-1),open.line[0])
assert.deepEqual(open.line.at(-1),via.line[0])

async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const errors=[]
    const page=await browser.newPage({viewport:{width:960,height:720}})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,460))})
    await page.context().setOffline(true)
    await page.goto(pathToFileURL(file).href+'?qa&clean',{timeout:130000})
    await page.waitForFunction(()=>window.europe&&document.documentElement.dataset.ready==='true',null,{timeout:130000})
    const report=await page.evaluate(({via,open,step,pool,spec,benches})=>{
      const {flight,world:w}=window.europe
      flight.view('agnese',0)
      const {x,y,z}=w.byId.agnese
      const rooms=w.neighbours.find(n=>n.id==='agnese'&&n.bounds[3]>170)
      const result={samples:0,overhead:0,indoors:0,rays:0,errors:[]}
      const check=(ok,...a)=>{
        if(ok)return
        const t=a[0]
        const prior=result.errors.find(v=>v[0]===t)
        if(prior){prior[1]++;prior[3]=a.slice(1)}
        else result.errors.push([t,1,a.slice(1)])
      }
      function ground(u,v,label){
        const k=w.land(x+u,z+v)
        check(k!=null&&Math.abs(k-y)<.02,label??'camera',u,v,k)
        result.samples++
      }
      const rays=[]
      function segment([u,v],[p,q],mode){
        const len=Math.hypot(p-u,q-v),n=Math.ceil(len/.01)
        const dx=(p-u)/len,dz=(q-v)/len
        for(const s of [-1.15,-.54,0,.54,1.15]){
          const sx=u+dz*s,sz=v-dx*s
          for(let i=0;i<=n;i++){
            const a=sx+(p-u)*i/n,b=sz+(q-v)*i/n
            ground(a,b,mode+' '+s)
            if(mode==='covered'&&i/n>.21&&i/n<.79){
              const top=w.surface(x+a,z+b)
              check(top>y+12&&top<y+21,'roof',a,b,top)
              result.overhead++
            }
          }
          if(mode!=='street')for(const h of [.26,1.68,2.07])rays.push([sx,h,sz,p-u,0,q-v])
        }
        if(mode==='covered'){
          // Test points inside the flanking buildings. Their visible roof
          // cannot be used as an excuse to let walkers enter either house.
          for(const d of [.24,.42,.56,.74]){
            for(const s of [-3.26,3.88]){
              const a=u+(p-u)*d+dz*s,b=v+(q-v)*d-dx*s
              check(w.land(x+a,z+b)==null,'walked into wall',a,b)
              result.indoors++
            }
            rays.push([u+(p-u)*d,1.84,v+(q-v)*d,0,7.4,0])
          }
        }
      }
      // These lines are in their survey order, from Corso del Rinascimento
      // through the covered way to the junction beside Via Agonale.
      segment([-66.7,160.4],step[0],'exit')
      segment(step[0],step[1],'covered')
      segment(open[0],open[1],'open')
      segment(via[0],via[1],'street')
      // Check the three walkable comparison positions without overriding
      // the normal pilot height logic.
      for(const a of [[-44,144.8],[-27.4618,94.9892],[-48.6474,149.4729]])ground(...a)

      // Four Rivers: two complete rings at foot level, the optical station
      // and an independent guard against walking into the stone basin.
      const groupsOb=rooms.output.group.children.filter(m=>m.name.endsWith(' · obelisco'))
      const ob=result.obelisk={surfaces:groupsOb.length,circuit:0,inside:0,highest:0}
      check(groupsOb.length===2,'missing near/far obelisk')
      for(const mesh of groupsOb){
        const g=mesh.geometry
        const uv=g.attributes.uv.array,verts=g.attributes.position.array
        check(verts.every(Number.isFinite)&&uv.every(a=>a>=0&&a<=1),'obelisk coordinates')
        const faces=new Set()
        for(let j=0;j<uv.length;j+=2){
          if(1-uv[j+1]<1664/2304)faces.add(Math.floor(uv[j]*4))
        }
        check(faces.size===4,'unmapped granite side')
      }
      for(let j=0;j<720;j++){
        const a=j*Math.PI/360
        const at=r=>[-28.5+(9.98+r)*Math.cos(a),17.25+(11.49+r)*Math.sin(a)]
        // One path on the inner side and one outside the four surveyed
        // benches. A circle at ~1.3 m would cross the southern seat.
        for(const r of [.51,5]){
          ground(...at(r),'Four Rivers circuit')
          ob.circuit++
        }
        const [u,v]=at(-2.25)
        check(w.land(x+u,z+v)==null,'crossed outer basin',u,v)
        ob.inside++
      }
      ob.benches=benches.length
      check(benches.length===4,'Four Rivers bench count')
      for(const {id,line:[[u,v]]} of benches)check(w.land(x+u,z+v)==null,'walked through seat',id)
      ground(-53.78,9.9448434,'d3_2')
      ob.highest=rooms.output.height(-28.5,17.4)
      check(ob.highest>29.08&&ob.highest<30.22,'missing crest',ob.highest)

      // A navigation exception alone could hide a sealed doorway. Trace
      // finite segments against the actual street geometry independently.
      const sub=([a,b,c],[d,e,f])=>[a-d,b-e,c-f]
      const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
      const dot=([a,b,c],[d,e,f])=>a*d+b*e+c*f
      const hit=(o,d,a,e,f)=>{
        const p=cross(d,f),det=dot(e,p)
        if(Math.abs(det)<1e-9)return null
        const t=sub(o,a),u=dot(t,p)/det
        if(u<0||u>1)return null
        const q=cross(t,e),v=dot(d,q)/det
        if(v<0||v+u>1)return null
        const distance=dot(f,q)/det
        return distance>=0&&distance<=1?distance:null
      }
      const groups=[[],[]]
      for(const mesh of rooms.output.group.children){
        const geo=mesh.geometry,pts=geo.attributes.position.array,idx=geo.index.array
        const group=groups[mesh.userData.level<0?1:0]
        for(let i=0;i<idx.length;i+=3){
          const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
          if(Math.min(pts[a],pts[b],pts[c])>-42||Math.max(pts[a],pts[b],pts[c])<-69||
             Math.max(pts[a+2],pts[b+2],pts[c+2])<141||Math.min(pts[a+2],pts[b+2],pts[c+2])>163||
             Math.min(pts[a+1],pts[b+1],pts[c+1])>10)continue
          const origin=pts.slice(a,a+3)
          group.push([origin,sub(pts.slice(b,b+3),origin),sub(pts.slice(c,c+3),origin)])
        }
      }
      result.triangles=groups.map(g=>g.length)
      for(const [k,group]of groups.entries()){
        for(const ray of rays){
          const o=ray.slice(0,3),d=ray.slice(3)
          let closest=Infinity
          for(const [a,e,f]of group){
            const t=hit(o,d,a,e,f)
            if(t!=null)closest=Math.min(t,closest)
          }
          if(d[1]){
            const h=o[1]+closest*d[1]
            check(h>3.15&&h<7.12,'missing or low soffit',k,o,h)
          }else check(closest===Infinity,'blocked opening',k,o,d,closest)
          result.rays++
        }
      }
      const site=w.neighbours.find(s=>s.id==='agnese'&&s.output.group.children.some(m=>m.name.endsWith(' · netNettuno'))).output
      const nets=site.group.children.filter(m=>m.name.includes(' · net'))
      const layers=name=>nets.filter(m=>m.name.endsWith(' · '+name))
      const stats=result.neptune={figures:0,triangles:0,railSamples:0,outside:0,arcs:0,inner:0,lower:0}
      const solids=[]
      for(const [key,{at:[u,v],node}] of Object.entries(pool.objects)){
        const layer=layers('net'+key[0].toUpperCase()+key.slice(1))
        check(layer.length===1,'missing or repeated group',node,key,layer.length)
        if(layer.length!==1)continue
        const g=layer[0].geometry,p=g.attributes.position.array,uv=g.attributes.uv.array,n=g.attributes.normal.array
        check(p.every(Number.isFinite)&&uv.every(a=>a>=0&&a<=1)&&n.every(Number.isFinite),'material coordinates',key)
        g.computeBoundingBox()
        const {min,max}=g.boundingBox
        check(u>=min.x&&u<=max.x&&v>=min.z&&v<=max.z,'misplaced OSM sculpture',node)
        check(min.y<1.177&&min.y>.88&&max.y>1.9,'invalid sculpture contact',node,min.y,max.y)
        check(w.land(x+u,z+v)==null,'walked into sculpture',node)
        check(g.index.count/3===spec[key].faces,'stale mesh',key,g.index.count/3)
        solids.push(p)
        stats.figures++
        stats.triangles+=g.index.count/3
      }
      const fence=pool.fence.path
      fence.forEach(([a,b],j)=>{
        const [u,v]=fence[(j+1)%fence.length],length=Math.hypot(u-a,v-b)
        for(let i=0;i<=10;i++){
          const r=a+(u-a)*i/10,t=b+(v-b)*i/10
          check(w.land(x+r,z+t)==null,'walked through iron rail',j,i)
          stats.railSamples++
        }
        const outside=[(a+u)/2+(v-b)*.77/length,(b+v)/2-(u-a)*.77/length]
        check(w.land(x+outside[0],z+outside[1])!=null,'blocked by rail outside',j,...outside)
        stats.outside++
      })
      const inside=(u,v,poly)=>{
        let yes=false
        for(let j=0;j<poly.length;j++){
          const [p,q]=poly[j],[r,s]=poly[(j+1)%poly.length]
          if((q>v)!==(s>v)&&u<(r-p)*(v-q)/(s-q)+p)yes=!yes
        }
        return yes
      }
      for(const layer of layers('netSpray')){
        const g=layer.geometry,p=g.attributes.position.array,t=g.attributes.uv.array
        check(layer.material.transparent&&!layer.material.depthWrite,'opaque spray')
        for(let i=0;i<p.length;i+=12){
          const h=i/3*2
          if(t[h]!==0||t[h+1]>1.8)continue
          check(p[i+1]>=p[i+10]-.03,'uphill stream',i,p[i+1],p[i+10])
          if(t[h+1]===0){
            const d=solids.reduce((d,q)=>{
              for(let j=0;j<q.length;j+=3){
                const x=p[i]-q[j],y=p[i+1]-q[j+1],z=p[i+2]-q[j+2]
                d=Math.min(d,x*x+y*y+z*z)
              }
              return d
            },Infinity)
            check(d<.21**2,'disconnected spout',p[i],p[i+1],p[i+2],Math.sqrt(d))
            stats.arcs++
          }
          if(Math.abs(t[h+7]-1.68)<.001){
            const U=p[i+9],V=p[i+11],upper=inside(U,V,pool.rim.path)
            check(inside(U,V,fence),'water strikes paving',U,V)
            check(Math.abs(p[i+10]-(upper?1.044:.137))<.025,'missed water surface',p[i+10],U,V)
            if(upper)stats.inner++
            else stats.lower++
          }
        }
      }
      check(stats.figures===9&&stats.arcs===28&&stats.inner===24&&stats.lower===4,'spray count',stats)
      check(layers('netPool').length===1&&layers('netPortasanta').length===1,'missing basin')
      const probes=['netSpray','netPool'].map(name=>{
        const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'}
        layers(name)[0].material.onBeforeCompile(shader)
        if(name==='netPool'){
          const field=shader.uniforms.netEdges?.value?.image
          check(field?.width===206&&field.data.length===206*206*4,'contact field')
          check(shader.vertexShader.includes('netUpper=step('),'missing pool tier')
          for(let c=0;c<4;c++){
            let lo=255,hi=0
            for(let k=c;k<(field?.data?.length||0);k+=4){
              lo=Math.min(lo,field.data[k])
              hi=Math.max(hi,field.data[k])
            }
            check(lo<13&&hi===255,'missing coping or sculpture contact',c,lo,hi)
          }
        }
        return shader.uniforms.netTime
      })
      site.update(4.62,.24,w.camera)
      check(probes.every(t=>t?.value===4.62),'still water')
      return result
    },{via:via.line,open:open.line,step:step.line,pool,spec,benches})
    console.log(JSON.stringify(report,null,2))
    assert.deepEqual(errors,[])
    assert.deepEqual(report.errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
