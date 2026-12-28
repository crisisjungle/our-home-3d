  // Record uniforms actually linked on this browser, including shader variants.
  await p.addInitScript(()=>{
    const gl2=WebGL2RenderingContext.prototype
    const link=gl2.linkProgram,pending=new Map()
    gl2.linkProgram=function(program) {
      const ok=link.call(this,program)
      pending.set(program,this)
      return ok
    }
    window.samplerBudget=async points=>{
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
        if(!mesh.isMesh||!mesh.name.includes('教会山'))return
        const key=mesh.name+' '+Object.keys(mesh.material.defines??{}).join(' ')
        const s=meshes[key]??(meshes[key]={tiles:0,verts:0,triangles:0})
        s.tiles++
        const geo=mesh.geometry
        s.verts+=geo.getAttribute('position').count
        s.triangles+=(geo.index?.count??geo.getAttribute('position').count)/3
      })
      const land=home.atlas.outside.landscape
      const clearance={}
      for(const [name,track] of Object.entries(points)){
        let min=Infinity,worst=null
        for(const [e,n,z] of track){
          const h=land.heightAt(18-e,n+44)
          if(z-h<min){min=z-h;worst={e,n,z,h}}
        }
        clearance[name]={min,worst}
      }
      let summit=0
      for(let n=1350;n<=1580;n+=.5)for(let e=158;e<=310;e+=.5)
        summit=Math.max(summit,land.terrain.elevation(e,n))
      const state=new Float32Array(501*761*2)
      let index=0
      for(let n=1160;n<=1540;n+=.5){
        for(let e=108;e<=358;e+=.5){
          state[index++]=land.terrain.elevation(e,n)
          state[index++]=land.terrain.stoneLayout(e,n)
        }
      }
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',state))).map(x=>x.toString(16).padStart(2,'0')).join('')
      const sectors={}
      terrain.traverse(mesh=>{
        if(!mesh.isMesh||!mesh.name.includes('教会山'))return
        const flags=mesh.material.defines??{}
        if(!flags.KIRKJUFELL_PEAK&&!flags.KIRKJUFELL_WEST&&!flags.KIRKJUFELL_EAST)return
        const key=Object.keys(flags).join(' ')
        const roi=sectors[key]??(sectors[key]={minN:1e4,maxN:-1e4,left:1e4,right:-1e4})
        const pos=mesh.geometry.getAttribute('position').array
        for(let i=0;i<pos.length;i+=3){
          roi.minN=Math.min(roi.minN,pos[i+2])
          roi.maxN=Math.max(roi.maxN,pos[i+2])
          roi.left=Math.min(roi.left,-pos[i])
          roi.right=Math.max(roi.right,-pos[i])
        }
      })
      return {hardware,variants,meshes,clearance,summit,sectors,vertices:index/2,digest}
    }
  })
