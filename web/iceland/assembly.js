// The geometry tests and the synchronous scene API consume exactly the
// same constructors as a visit through the window or the flight menu.
export function finishBuild(work){
  let step=work.next()
  while(!step.done)step=work.next()
  return step.value
}

function repaint(){
  return new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
}

// TextureLoader retains its HTML image for context restoration. Chrome
// otherwise decodes the large aerials synchronously during the first draw.
// Only use embedded WebP sources with the default texture orientation.
function decodeForUpload(texture){
  if(typeof createImageBitmap!=='function'||!Uint8Array.fromBase64||
     !texture.flipY||texture.premultiplyAlpha)return null
  const src=texture.image.src,prefix='data:image/webp;base64,'
  if(!src.startsWith(prefix))return null
  const blob=new Blob([Uint8Array.fromBase64(src.slice(prefix.length))],{type:'image/webp'})
  return createImageBitmap(blob,{
    imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'
  })
}

// Overlap decoding with mesh construction. Keep just a few uncompressed
// aerials in flight, and close each bitmap as soon as it is on the GPU.
function earlyTextures(tex,renderer){
  const images=Object.values(tex).map(v=>v.value).filter(t=>t.image?.naturalWidth>0)
  let index=0,stopped=false,error
  async function upload(){
    while(!stopped&&index<images.length){
      const texture=images[index++],image=texture.image
      let bitmap
      try{bitmap=await decodeForUpload(texture)}catch{ /* Use the loaded HTML image. */ }
      try{
        if(stopped)return
        if(bitmap)texture.image=bitmap
        renderer.initTexture(texture)
      }catch(e){
        error=e;stopped=true
      }finally{
        texture.image=image
        bitmap?.close()
      }
      if(!bitmap)await repaint()
    }
  }
  const ready=Promise.all(Array.from({length:3},upload))
  return {stop(){stopped=true},async wait(){await ready;if(error)throw error}}
}

// A cancelled visit must never replace the current view. The previous
// backdrop remains active until every image, mesh and program is ready.
export async function buildInStages(work,tex,studio,onStep){
  let step=work.next(),complete=false
  const loading=earlyTextures(tex,studio.renderer)
  try{
    while(!step.done){
      const {label,ready}=step.value
      const active=onStep(label)
      if(ready)await ready
      if(!active)return null
      await repaint()
      if(!onStep())return null
      step=work.next()
    }
    await loading.wait()
    if(!onStep())return null
    if(step.value?.prepareArrival){
      if(!onStep('准备峡湾倒影…'))return null
      step.value.prepareArrival(studio.renderer)
      await repaint()
      if(!onStep())return null
    }
    complete=true
    return step.value
  }finally{
    loading.stop()
    if(!complete){
      work.return()
      await step.value?.dispose()
    }
  }
}
