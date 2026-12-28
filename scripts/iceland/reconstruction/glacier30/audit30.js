      const land=home.atlas.outside.landscape,terrain=land.terrain
      const counts={},clearance={},vertexMap=new Map(),snowMap=new Map()
      const out={hardware,variants,counts,clearance}
      const digest=async arr=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',arr))).map(x=>x.toString(16).padStart(2,'0')).join('')
      const checked=arr=>{for(const n of arr)if(!Number.isFinite(n))throw Error('Invalid vertex')}
      for(const [k,track] of Object.entries(points)){
        let min=Infinity,worst=null
        for(const [e,n,z] of track){
          const h=land.heightAt(18-e,n+44)
          if(z-h<min){min=z-h;worst={e,n,z,h}}
        }
        clearance[k]={min,worst}
      }
      const stacks=[],orig=[],south=[]
      let snowCount=0,sharedSnow=0,worstSnow=0
      let ring=0,sharedEdges=0,maxDelta=0,gradDelta=0,heightError=0,terrainVertices=0
      let summit=0
      for(let n=1350;n<=1580;n+=.5)for(let e=158;e<=310;e+=.5)
        summit=Math.max(summit,terrain.elevation(e,n))
      out.summit=summit
      const geometry=land.scene.getObjectByName('冰岛 · 分区地形')
      geometry.traverse(mesh=>{
        if(!mesh.isMesh)return
        const geo=mesh.geometry,attr=geo.attributes
        const a=attr.position.array,g=attr.normal?.array,q=attr.uv1?.array
        const key=mesh.name
        if(key==='格伦达菲厄泽 · 双砾滩'){
          const stats=counts[key]??={tiles:0,verts:0,faces:0}
          stats.tiles++;stats.verts+=a.length/3;stats.faces+=(geo.index?.count??a.length/3)/3
          if(!q)checked(a)
        }
        if(!['格伦达菲厄泽 · 双砾滩','教会山','峡湾','Mýrarhyrna · 东坡'].includes(key))return
        checked(a);if(g)checked(g)
        for(let i=0,j=0;i<a.length;i+=3,j+=2){
          const x=-a[i],z=a[i+2],y=a[i+1]
          if(x< -118&&z<235&&y>102){
            const value=q?256*q[j]+q[j+1]:0
            const key=10000*x+z
            const old=snowMap.get(key)
            if(old!==undefined){
              sharedSnow++
              worstSnow=Math.max(worstSnow,Math.abs(value-old))
            }
            snowMap.set(key,value)
            if(value)snowCount++
          }
          if(x<1140||x>1360||z< -500||z> -340)continue
          if(key==='格伦达菲厄泽 · 双砾滩'){
            terrainVertices++
            heightError=Math.max(heightError,Math.abs(y-terrain.elevation(x,z)))
            if(z>=-459)orig.push(x,z,y)
            if(z<=-460)south.push(x,z,y)
          }
          if(x!==1140&&x!==1360&&z!==-340&&z!==-500)continue
          const k=x*10000+z
          const obj=vertexMap.get(k)
          if(!obj)vertexMap.set(k,{h:y,n:g?.slice(i,i+3),key})
          else if(obj.key!==key){
            maxDelta=Math.max(maxDelta,Math.abs(obj.h-y))
            if(g&&obj.n)for(let r=0;r<3;r++)gradDelta=Math.max(gradDelta,Math.abs(g[i+r]-obj.n[r]))
            sharedEdges++
          }
        }
      })
      out.ring={terrainVertices,heightError,sharedEdges,maxDelta,gradDelta}
      out.snow={snowCount,sharedSnow,worstSnow}
      out.waterField=await digest(terrain.foreshore.heights)
      out.north=await digest(new Float32Array(orig))
      out.road=await digest(new Float32Array(south))
      const town=[]
      for(const k of ['格伦达菲厄泽 · 岸边村镇','54 号公路 · 步桥与山脚农庄','Hálsaból · 两座木屋与白色农舍','Hálsaból · 防风林和牧场']){
        const obj=land.scene.getObjectByName(k)
        if(!obj)continue
        const geo=obj.geometry,pos=geo.attributes.position.array
        checked(pos)
        counts[k]={verts:pos.length/3,faces:(geo.index?.count??pos.length/3)/3}
        if(k==='格伦达菲厄泽 · 岸边村镇'){
          for(let i=0;i<pos.length;i+=3){
            if(-pos[i]<980||-pos[i]>1383||pos[i+2]> -430)town.push(pos[i],pos[i+1],pos[i+2])
          }
        }
      }
      out.otherHouses=await digest(new Float32Array(town))
      const roads=[]
      for(let e=1140;e<=1360;e++){
        let y=e<1148.9?-477-(e-1148.9)*6.1/37.5:e<1219.2?-477-(e-1148.9)*8.1/70.3:e<1289.8?-485.1+(e-1219.2)*1.7/70.6:e<1333.6?-483.4+(e-1289.8)*2.2/43.8:-481.2+(e-1333.6)*5/67.2
        roads.push([e,y,terrain.elevation(e,y),terrain.elevation(e,y+3.6),terrain.elevation(e,y-3.6)])
      }
      out.roadline=roads
      return out
