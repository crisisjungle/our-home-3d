      const land=home.atlas.outside.landscape
      const sky=land.scene.getObjectByName("云层 · 极光")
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

      const uniforms=sky.material.uniforms
      const unpack=(a)=>{
        const image=a?.value?.image
        if(!image)return null
        const {data,width,height,depth}=image
        const ok=data.length===width*height*(depth??1)
        const channels=data.length/(width*height*(depth??1))
        return {bytes:data.byteLength,width,height,depth,channels}
      }
      out.cloud={volume:unpack(uniforms.cloudVolume),noise:unpack(uniforms.cloudNoise),grain:unpack(uniforms.grain)}
      const g=uniforms.grain.value.image.data
      const asDigest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v))).map(x=>x.toString(16).padStart(2,'0')).join('')
      const sun=new Uint8Array(64*32)
      for(let j=0;j<32;j++)for(let i=0;i<64;i++){
        const y=j<16?Math.floor(j/8):252+Math.floor(j/8)
        const x=64*(Math.floor(j/2)%4)+i
        sun[j*64+i]=g[4*(256*y+x)+(j%2===0?2:3)]
      }
      out.sun=await asDigest(sun)
      out.red=await asDigest(g.filter((v,i)=>i%4===0))
      out.green=await asDigest(g.filter((v,i)=>i%4===1))
      out.mask=await asDigest(g.filter((v,i)=>i%4>1&&i>=2048&&i<4*256*254))
      return out
