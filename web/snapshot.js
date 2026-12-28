// Issue the transfer in the same frame as the shutter. Reading the
// displayed WebGL canvas with toBlob can block until the GPU drains.
// Poll the fence on later frames and encode on a CPU-backed 2D canvas.
function readPhoto(gl){
  if(!gl?.fenceSync||gl.isContextLost()||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING))return null
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,row=w*4
  if(!w||!h||gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING))return null
  const buffer=gl.createBuffer()
  if(!buffer)return null
  let sync
  try{
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer)
    gl.bufferData(gl.PIXEL_PACK_BUFFER,row*h,gl.STREAM_READ)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,0)
    sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    gl.flush()
  }finally{
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
    if(!sync)gl.deleteBuffer(buffer)
  }
  if(!sync)return null
  async function collect(){
    const stop=performance.now()+6000
    const image=new ImageData(w,h)
    try{
      for(;;){
        await new Promise(requestAnimationFrame)
        const status=gl.clientWaitSync(sync,0,0)
        if(status===gl.ALREADY_SIGNALED||status===gl.CONDITION_SATISFIED)break
        if(status===gl.WAIT_FAILED||gl.isContextLost()||performance.now()>stop)throw Error('Photo readback failed')
      }
      const prior=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer)
      try{gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,image.data)}
      finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,prior)}
    }finally{
      gl.deleteSync(sync)
      gl.deleteBuffer(buffer)
    }
    // GL starts at the bottom. Keep all four channels of every pixel.
    const bytes=image.data,tmp=new Uint8ClampedArray(row)
    for(let y=0;y<Math.floor(h/2);y++){
      const a=y*row,b=(h-1-y)*row
      tmp.set(bytes.subarray(a,a+row))
      bytes.copyWithin(a,b,b+row)
      bytes.set(tmp,b)
    }
    const frame=document.createElement('canvas')
    frame.width=w;frame.height=h
    frame.getContext('2d',{willReadFrequently:true}).putImageData(image,0,0)
    return new Promise(resolve=>frame.toBlob(resolve,'image/png'))
  }
  return collect()
}

// Only the composited frame is saved, without DOM controls.
export function photograph(canvas,name,feedback,gl){
  const file=name+'-'+new Date().toISOString().replace(/[-:]/g,'').replace('T','-').slice(0,18)+'.png'
  try{
    const save=blob=>{
      if(!blob){feedback('照片生成失败，请重试');return}
      const url=URL.createObjectURL(blob),a=document.createElement('a')
      a.href=url;a.download=file;a.hidden=true
      document.body.append(a)
      try{a.click();feedback('已拍照　·　'+name)}
      finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),22000)}
    }
    const pending=readPhoto(gl)
    if(pending)pending.then(save,()=>save(null))
    else canvas.toBlob(save,'image/png')
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      canvas.animate?.([{opacity:.62},{opacity:1}],{duration:210,easing:'ease-out'})
  }catch{feedback('照片生成失败，请重试')}
}
