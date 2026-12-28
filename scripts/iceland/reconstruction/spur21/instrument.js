  // Record uniforms actually linked on this browser, including shader variants.
  await p.addInitScript(()=>{
    const gl2=WebGL2RenderingContext.prototype
    const link=gl2.linkProgram,pending=new Map()
    gl2.linkProgram=function(program) {
      const ok=link.call(this,program)
      pending.set(program,this)
      return ok
    }
    window.seams=()=>{
      const {terrain,scene}=home.atlas.outside.landscape
      const map=new Map(),edges=new Map()
      let check=0,repeated=0,faces=0,maxHeight=0,maxNormal=0,maxCentre=0
      const worst=[]
      function add(edgeA,edgeB){
        if(edgeA===edgeB)return
        const key=edgeA<edgeB?edgeA+':'+edgeB:edgeB+':'+edgeA
        edges.set(key,(edges.get(key)||0)+1)
      }
      scene.traverse(mesh=>{
        if(!mesh.isMesh || !['格伦达菲厄泽 · 镇西石堤','峡湾'].includes(mesh.name))return
        const geom=mesh.geometry
        const pos=geom.getAttribute('position').array,normal=geom.getAttribute('normal').array
        const idx=geom.index?.array
        if(!idx)return
        const keep=[]
        for(let i=0;i<pos.length;i+=3){
          const x=-pos[i],z=pos[i+1],y=pos[i+2]
          if(y< -360||y> -140||x<1480||x>1640)continue
          const k=x+','+y
          check++
          const n=normal.subarray(i,i+3)
          const rec=map.get(k)
          const dh=Math.abs(z-terrain.elevation(x,y))
          maxHeight=Math.max(dh,maxHeight)
          if(rec){
            repeated++
            maxHeight=Math.max(maxHeight,Math.abs(rec.z-z))
            const d=Math.hypot(...rec.n.map((a,k)=>a-n[k]))
            if(d>maxNormal){maxNormal=d;worst[0]={x,y,z,d,owners:[rec.name,mesh.name]}}
          }else map.set(k,{x,y,z,n,name:mesh.name})
          keep[i/3]=k
        }
        for(let i=0;i<idx.length;i+=3){
          const a=keep[idx[i]],b=keep[idx[i+1]],c=keep[idx[i+2]]
          if(!a||!b||!c)continue
          const m=[map.get(a),map.get(b),map.get(c)]
          if(m.every(r=>r.z<-.05))continue
          const avg=key=>m.reduce((sum,r)=>sum+r[key],0)/3
          const x=avg('x'),y=avg('y'),d=Math.abs(avg('z')-terrain.elevation(x,y))
          if(d>maxCentre){maxCentre=d;worst[1]={x,y,z:avg('z'),d,owner:mesh.name}}
          add(a,b);add(b,c);add(c,a)
          faces++
        }
      })
      const loose=[]
      for(const [key,v] of edges){
        if(v===2)continue
        const [a,b]=key.split(':').map(s=>map.get(s))
        if(Math.max(a.z,b.z)<0)continue
        if([a,b].every(r=>r.x>=1519&&r.x<=1601&&r.y>= -321&&r.y<= -179))loose.push([key,v])
      }
      return {check,repeated,faces,maxHeight,maxCentre,maxNormal,worst,open:loose.length,examples:loose.slice(0,10)}
    }

    window.samplerBudget=points=>{
      const hardware={},variants=[]
      for (const [program,g] of pending) {
        if (!g.isProgram(program))continue
        if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error('GL link failed')
        const frag=g.getAttachedShaders(program).find(s=>g.getShaderParameter(s,g.SHADER_TYPE)===g.FRAGMENT_SHADER)
        const shader=frag?g.getShaderSource(frag):''
        const flags=[...shader.matchAll(/#define (KIRKJUFELL_[A-Z_]+|BANK_GRID|MYRARHYRNA)\b/g)].map(m=>m[1])
        const samplers=[]
        Object.assign(hardware,{fragment:g.getParameter(g.MAX_TEXTURE_IMAGE_UNITS),vertex:g.getParameter(g.MAX_VERTEX_TEXTURE_IMAGE_UNITS),combined:g.getParameter(g.MAX_COMBINED_TEXTURE_IMAGE_UNITS)})
        for(let j=0;j<g.getProgramParameter(program,g.ACTIVE_UNIFORMS);j++) {
          const u=g.getActiveUniform(program,j)
          if([g.SAMPLER_2D,g.SAMPLER_2D_ARRAY,g.SAMPLER_3D,g.SAMPLER_CUBE,g.SAMPLER_2D_SHADOW,g.UNSIGNED_INT_SAMPLER_2D,g.INT_SAMPLER_2D].includes(u.type))
            samplers.push(...Array(u.size).fill(u.name))
        }
        if(flags.length||samplers.length>=11||samplers.includes('northPhoto'))
          variants.push({flags:flags.join(' '),samplers,count:samplers.length})
      }
      const terrain=home.atlas.outside.landscape.scene,meshes={}
      terrain.traverse(mesh=>{
        if(!mesh.isMesh||!mesh.name.includes('镇西')&&mesh.name!=='峡湾')return
        const key=mesh.name+' '+Object.keys(mesh.material.defines??{}).join(' ')
        const s=meshes[key]??(meshes[key]={tiles:0,verts:0,triangles:0})
        s.tiles++
        const geo=mesh.geometry
        s.verts+=geo.getAttribute('position').count
        s.triangles+=(geo.index?.count??geo.getAttribute('position').count)/3
      })
      const land=home.atlas.outside.landscape
      const lift=(e,n)=>land.heightAt(18-e,n+44)
      const clearance={},profiles={},safety={}
      for(const [name,poses] of Object.entries(points)){
        let min=Infinity,worst
        for(const [e,n,h]of poses){
          const floor=lift(e,n)
          if(h-floor<min){min=h-floor;worst={e,n,h,floor}}
        }
        clearance[name]={min,worst}
      }
      terrain.traverse(m=>{
        if(!m.isMesh||!m.name.includes('镇西')||m.name.includes('石堤'))return
        const pos=m.geometry.getAttribute('position').array
        let max=-Infinity,worst,violations=0
        for(let i=0;i<pos.length;i+=3){
          const e=-pos[i],n=pos[i+2],h=pos[i+1],floor=lift(e,n),d=h-floor
          if(d>max){max=d;worst={e,n,h,floor}}
          if(d>1e-4)violations++
        }
        safety[m.name]={verts:pos.length/3,max,worst,violations}
      })
      for(let t=-8;t<=92;t+=1){
        const arr=profiles[t]=[]
        for(let r=-12;r<=12;r+=.5){
          const e=1556.05+.17*t+Math.sqrt(1-.17*.17)*r,n=-214.6-Math.sqrt(1-.17*.17)*t+.17*r
          arr.push(land.terrain.elevation(e,n))
        }
      }
      const fringe=[],outside=[]
      for(let n=-140;n>=-360;n-=1)for(let e=1480;e<=1640;e+=1){
        if(e<1520||e>1600||n> -180||n< -320)outside.push(land.terrain.elevation(e,n))
        if(e>=1520&&e<=1600&&n<= -180&&n>= -320&&[e-1520,e-1600,n+180,n+320].includes(0))fringe.push(land.terrain.elevation(e,n))
      }
      return {hardware,variants,meshes,check:window.seams(),clearance,safety,profiles,fringe,outside}
    }
  })
