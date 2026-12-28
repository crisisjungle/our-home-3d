      const land=home.atlas.outside.landscape
      const child=land.terrain.foreshore
      const out={hardware,variants}
      const ensureFinite=a=>{for(const v of a)if(!Number.isFinite(v))throw Error('Invalid mesh value')}
      const terrain=land.scene,clearance={}
      for(const [name,track] of Object.entries(points)){
        let min=Infinity,worst=null
        for(const [e,n,z] of track){
          const h=land.heightAt(18-e,n+44)
          if(z-h<min){min=z-h;worst={e,n,z,h}}
        }
        clearance[name]={min,worst}
      }
      out.clearance=clearance
      const digest=async seq=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Float32Array(seq)))).map(x=>x.toString(16).padStart(2,'0')).join('')
      let perimeter=[],landmarks=[],routes=[]
      for(let e=1140;e<=1360;e+=.5)for(const n of [-340,-480])perimeter.push(land.terrain.elevation(e,n))
      for(let n=-480;n<=-340;n+=.5)for(const e of [1140,1360])perimeter.push(land.terrain.elevation(e,n))
      for(let e=1000;e<=1500;e+=2)for(let n=-524;n<=-272;n+=2)if(e<=1140||e>=1360||n<=-480||n>=-340)landmarks.push(land.terrain.elevation(e,n))
      for(let e=0;e<=572;e+=4)for(let n=-100;n<=1808;n+=4)landmarks.push(land.terrain.elevation(e,n))
      for(const path of [[[1148.9,-477.0],[1219.2,-485.1],[1289.8,-483.4],[1333.6,-481.2]],[[1333.6,-481.2],[1330.5,-475.6],[1325.9,-471.1],[1320.3,-468.0],[1317.3,-467.1],[1310.9,-466.5],[1304.6,-467.7],[1298.9,-470.6],[1294.2,-474.9],[1292.4,-477.6],[1289.8,-483.4]]]){
        for(let j=1;j<path.length;j++){
          const [x,y]=path[j-1],[u,v]=path[j]
          const steps=Math.ceil(5*Math.hypot(u-x,v-y))
          for(let k=0;k<=steps;k++)routes.push(land.terrain.elevation(x+(u-x)*k/steps,y+(v-y)*k/steps))
        }
      }
      out.outside=await digest(landmarks)
      out.perimeter=await digest(perimeter)
      out.routes=routes
      out.half=perimeter
      if(!child)return out
      const meshList=[],seams=new Map(),errors=[]
      let worst=0,badNormals=0
      terrain.traverse(mesh=>{
        if(!mesh.isMesh)return
        const local=mesh.name.includes('双砾滩')
        if(!local&&!['峡湾','教会山'].includes(mesh.name))return
        const geo=mesh.geometry
        const pos=geo.attributes.position,norm=geo.attributes.normal,uv=geo.attributes.uv
        if(local){
          ensureFinite(pos.array);ensureFinite(norm.array)
          if(!uv||uv.count!==pos.count)throw Error('Invalid uv layout')
          meshList.push({vertices:pos.count,triangles:geo.index.count/3,bytes:pos.array.byteLength+norm.array.byteLength+uv.array.byteLength+geo.index.array.byteLength})
        }
        const index=geo.index.array
        for(let k=0;k<index.length;k++){
          const i=index[k],e=-pos.getX(i),n=pos.getZ(i),h=pos.getY(i)
          if(!child.contains(e,n))continue
          const rim=e===child.e||e===child.east||n===child.n||n===child.south
          if(!local&&!rim){errors.push([e,n]);break}
          if(!rim)continue
          const key=e+','+n
          let entry=seams.get(key)
          const normal=[norm.getX(i),norm.getY(i),norm.getZ(i)]
          if(!entry){entry={h,normal,sides:0};seams.set(key,entry)}
          entry.sides|=local?1:2
          worst=Math.max(worst,Math.abs(entry.h-h))
          if(Math.hypot(...normal.map((c,j)=>entry.normal[j]-c))>1e-5)badNormals++
        }
      })
      const lost=[...seams.values()].filter(q=>q.sides!==3&&q.h>-.42)
      out.edges={count:seams.size,maxH:worst,normals:badNormals,lost:lost.length,errors}
      out.tiles=meshList
      const geometry=terrain.getObjectByName('格伦达菲厄泽 · 浅滩礁石').geometry
      const {seated,scale,toe,position}=geometry.attributes
      let floaters=0,submerged=0,maxAbove=0,minGround=10,atCount=0,maxShift=0
      for(let i=0;i<seated.count;i++){
        const e=-seated.getX(i),h=seated.getY(i),n=seated.getZ(i),r=seated.getW(i)
        const a=scale.getX(i),b=scale.getY(i)
        const low=h-child.sample(e,n)
        if(low>.0001)atCount++
        minGround=Math.min(minGround,low)
        let lo=Infinity,hi=-Infinity
        for(let j=0;j<position.count;j++){
          const x=position.getX(j),z=position.getZ(j),y=position.getY(j)
          const high=Math.min(y,.67+.17*x-.14*z+.13*toe.getZ(i))
          const lean=1.17-.17*high+.089*x+.118*z
          const u=(a*x-b*z*scale.getZ(i))*lean
          const v=(b*x+a*z*scale.getZ(i))*lean
          const drop=high*scale.getW(i)+u*toe.getX(i)+v*toe.getY(i)
          const offset=h+r*drop-child.sample(e-r*u,n+r*v)
          lo=Math.min(lo,offset);hi=Math.max(hi,offset)
          maxShift=Math.max(maxShift,r*Math.hypot(u,v))
        }
        if(lo>0)floaters++
        if(hi<0)submerged++
        maxAbove=Math.max(maxAbove,hi)
      }
      out.instances={stones:seated.count,triangles:seated.count*position.count/3,maxAbove,maxShift,atCount,floaters,submerged,minGround}
      return out
