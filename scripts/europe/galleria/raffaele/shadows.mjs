// Apply the same directional visibility sampling used on the Duomo. Store
// two 4-bit coefficients per byte, omitting any runtime baking dependency.
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const src=process.env.SAN_RAFFAELE_JS?pathToFileURL(resolve(process.env.SAN_RAFFAELE_JS)+'/'):new URL('../../../../web/europe/galleria/',import.meta.url)
const scripts=process.env.SAN_RAFFAELE_BAKE?pathToFileURL(resolve(process.env.SAN_RAFFAELE_BAKE)+'/'):new URL('../../milan/',import.meta.url)
const {bake}=await import(new URL('occlude.mjs',scripts))
const {fingerprint}=await import(new URL('../milan/fingerprint.js',src))
const {raffaele}=await import(new URL('raffaele.js',src))
const {Batch}=await import(new URL('stone.js',src))
const values={}
for(const close of [false,true]){
  const b=new Batch(close)
  raffaele(b,null)
  const g=b.output(),v=bake(g,false,15,64)
  const packed=Buffer.alloc(Math.ceil(v.length/2))
  for(let i=0;i<v.length;i++)packed[i>>1]|=v[i]<<(4*(i&1))
  values[fingerprint(g)]=packed.toString('base64')
  console.log(fingerprint(g),v.length,'samples')
}
writeFileSync(new URL('raffaele-ao.json',src),JSON.stringify(values)+'\n')
