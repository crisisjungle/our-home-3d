// Runs in the packing browser. Crop coordinates are pixel edges on the
// oriented photograph. Use the very same framing in R and in the gallery.
module.exports=async function plate({file,src,w,h,photoHeight=h,photoCrop,quality,limit=Infinity}){
  const image=new Image()
  image.src='data:image/jpeg;base64,'+src
  await image.decode()
  const [x,y,a,b]=photoCrop||[0,0,image.width,image.height]
  if(!(x>=0&&y>=0&&a<=image.width&&b<=image.height&&x<a&&y<b&&h<=photoHeight))
    throw Error('Invalid reference bounds for '+file)
  if(Math.abs((a-x)/(b-y)-w/photoHeight)>.035)
    throw Error('Reference proportions differ for '+file+' '+image.width+' '+image.height)
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,(a-x)/w,limit/Math.max(w,h))
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(image,x,y,a-x,(b-y)*h/photoHeight,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/webp',quality)
}
