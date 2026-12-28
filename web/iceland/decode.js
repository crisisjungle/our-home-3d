import {unzlibSync} from 'three/addons/libs/fflate.module.js'

// Byte arrays include several million samples. Avoid allocating a JS
// array or iterating over Unicode code points in the fallback path.
export function inflateMap(text){
  if(typeof Uint8Array.fromBase64==='function')
    return unzlibSync(Uint8Array.fromBase64(text))
  const raw=atob(text),bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  return unzlibSync(bytes)
}
