async function inspectEasternTiles(points,hardware,variants){
  const land=home.atlas.outside.landscape,t=land.terrain
  const out={hardware,variants,clearance:{},expanded:0,filmBytes:0,shared:0,seam:0,normals:0,uv:0,legacy:0,
    position:0,floor:0,active:0,rock:0,changed:0,range:[1e3,-1e3],rise:0,fall:0,tiles:0,vert:0}
  const checked=q=>{if(!Number.isFinite(q))throw Error('Nonfinite coordinate')}
  const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a))).map(x=>x.toString(16).padStart(2,'0')).join('')
  for(const [k,track] of Object.entries(points)){
    let min=Infinity,worst=null
    for(const [e,n,z] of track){
      const h=land.heightAt(18-e,n+44)
      if(z-h<min){min=z-h;worst={e,n,z,h}}
    }
    out.clearance[k]={min,worst}
  }
  let summit=0
  for(let n=1210;n<1910;n+=.5)for(let e=99;e<380;e+=.5)
    summit=Math.max(summit,t.elevation(e,n))
  out.summit=summit
  const heights=[],stoneMap=[],controls=[]
  for(let n=927;n<=1950;n+=1)for(let e=278;e<=770;e+=1){
    const h=t.elevation(e,n),s=t.stoneLayout(e,n)
    if(e<473||e>597||n<1203||n>1627)controls.push(h)
    heights.push(h)
    stoneMap.push(s)
  }
  out.heightHash=await digest(new Float32Array(heights))
  out.controlHash=await digest(new Float32Array(controls))
  out.stoneHash=await digest(new Float32Array(stoneMap))
  for(let n=1204;n<=1626;n+=.5)for(let e=474;e<=596;e+=.5){
    const h=t.elevation(e,n),old=t.stoneLayout(e,n)
    checked(h);checked(old)
    const dz=h-old
    if(Math.abs(dz)<.002)continue
    out.changed++;out.range[0]=Math.min(out.range[0],old);out.range[1]=Math.max(out.range[1],old)
    out.rise=Math.max(out.rise,dz);out.fall=Math.min(out.fall,dz)
    out.floor=Math.max(out.floor,Math.abs(h-land.heightAt(18-e,n+44)))
  }
  const even=new Set(),edges=new Map(),prior=[]
  const scene=land.scene.getObjectByName('冰岛 · 分区地形')
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return
    const geo=mesh.geometry,attrs=geo.attributes
    const p=attrs.position.array,g=attrs.normal?.array,q=attrs.uv1?.array,w=attrs.uv1?.itemSize??0
    if(even.has(p))return
    even.add(p)
    if(w===4){
      out.expanded++;out.filmBytes+=q.byteLength
    }
    out.totalBytes=(out.totalBytes??0)+(q?.byteLength??0)
    const used=new Uint8Array(p.length/3)
    if(geo.index)for(const k of geo.index.array)used[k]=1
    else used.fill(1)
    let hit=false
    for(let i=0,j=0;i<p.length;i+=3,j+=w){
      const x=-p[i],n=p[i+2],h=p[i+1]
      if(x<270||x>755||n<803||n>1940||h<22||h>279||used[i/3]===0)continue
      checked(h)
      hit=true
      out.vert++
      out.position=Math.max(out.position,Math.abs(t.elevation(x,n)-h))
      const r=w?q[j]:0,b=w?q[j+1]:0,u=w===4?q[j+2]:0,v=w===4?q[j+3]:0
      prior.push(r,b)
      if(w===4&&(u||v))out.active++
      if(w===4&&v< -52)out.rock++
      const key=x*1e5+n
      if(!edges.has(key)){
        edges.set(key,[h,u,v,r,b,g[i],g[i+1],g[i+2]])
      }else{
        const a=edges.get(key)
        out.shared++
        out.seam=Math.max(out.seam,Math.abs(a[0]-h))
        out.uv=Math.max(out.uv,Math.abs(a[1]-u),Math.abs(a[2]-v))
        out.legacy=Math.max(out.legacy,Math.abs(a[3]-r),Math.abs(a[4]-b))
        const nd=Math.max(Math.abs(g[i]-a[5]),Math.abs(g[i+1]-a[6]),Math.abs(g[i+2]-a[7]))
        if(nd>.00002){
          const src=out.differences??={}
          const k=mesh.name+' '+(x===532?'532':x===680?'680':n===944?'944':n===1040?'1040':n===1112?'1112':x===612?'612':'other')
          const rec=src[k]??={count:0,max:0,sample:[x,n,h]}
          rec.count++;rec.max=Math.max(rec.max,nd)
        }
        if(nd>out.normals){out.normals=nd;out.worst=[x,n,h,mesh.name]}
        if(x>=474&&x<=596&&n>=1204&&n<=1626)out.localNormals=Math.max(out.localNormals||0,nd)
      }
    }
    if(hit)out.tiles++
  })
  out.priorHash=await digest(new Int8Array(prior))
  const stones=land.scene.getObjectByName('岩台 · 崩落岩块')
  const attr=stones.geometry.attributes
  const count=stones.geometry.instanceCount
  out.instances=count
  const c=attr.fragment.array,s=attr.lean.array,b=attr.deposit.array,a=attr.position.array
  let old=0,near=0,clipped=0,maxTop=0,minBase=1e3,floating=0
  const layout=[]
  for(let k=0;k<count;k++){
    const j=k*4
    const x=-c[j],n=c[j+2],h=c[j+1],radius=c[j+3]
    if(x<316||x>622||n<1056||n>1810||h<91||h>267||b[k*3+2]<.008){
      old++;layout.push(x,n,radius,s[j],s[j+1],s[j+2],s[j+3],b[k*3],b[k*3+1],b[k*3+2]);continue
    }
    near++
    const floor=t.elevation(x,n)
    if(h>floor+.002)floating++
    minBase=Math.min(minBase,floor-h)
    for(const scale of [.3,.66,1]){
      let highest=-1e3,deep=1e3
      for(let i=0;i<a.length;i+=3){
        const u=a[i],v=a[i+2]
        const xt=Math.min(a[i+1],.52-.27*u+.13*v)
        const dx=(s[j]*u-s[j+1]*v*s[j+2])*(1.247-.196*xt)
        const dn=(s[j+1]*u+s[j]*v*s[j+2])*(1.247-.196*xt)
        const y=h+radius*(scale*(xt*s[j+3]+b[k*3]*dx+b[k*3+1]*dn)-.07*(1-scale))
        const clearance=y-t.elevation(x-radius*scale*dx,n+radius*scale*dn)
        checked(clearance)
        highest=Math.max(highest,clearance);deep=Math.min(deep,clearance)
      }
      maxTop=Math.max(maxTop,highest)
      if(deep>.001)floating++
      if(scale===1&&highest<0)clipped++
    }
  }
  out.fragments={near,old,clipped,maxTop,minBase,floating,layout:await digest(new Float32Array(layout))}
  return out
}
