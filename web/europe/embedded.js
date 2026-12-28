// Each asset is a small, inert script node in the standalone HTML.
// Consume it once per ES module. Retain the same import types used by
// the ordinary esbuild binary and dataurl loaders in the test harness.
export function embedded(id,mime){
  const node=document.getElementById(id)
  if(!node)throw Error('Missing embedded data '+id)
  const data=node.textContent
  node.remove()
  if(mime)return 'data:'+mime+';base64,'+data
  if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(data)
  const raw=atob(data),bytes=new Uint8Array(raw.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
  return bytes
}
