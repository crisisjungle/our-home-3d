// Restore only already-framed reference pixels from a trusted local copy.
// No page code is evaluated. Camera geometry, model images, descriptions,
// thumbnails and the lower half of each film are always built afresh.
const fs=require('node:fs'),path=require('node:path')
const {isDeepStrictEqual}=require('node:util')
const [guide,cache]=process.argv.slice(2)
if(!guide||!cache)throw Error('reuse-study.cjs previous.html external-cache')
const root=path.resolve(cache)
if((root+path.sep).startsWith(path.resolve(__dirname,'../..')+path.sep))throw Error('Use a temporary cache')
const bytes=fs.readFileSync(guide),marker='<script id="study" type="application/json">'
const at=bytes.indexOf(marker),end=bytes.indexOf('</script>',at+marker.length)
if(at<0||end<0)throw Error('No study data')
const source=JSON.parse(bytes.toString('utf8',at+marker.length,end)).pairs
const byKey=new Map(source.map(row=>[row.key,row]))
const refs=path.join(root,'framed'),motion=path.join(root,'reportage')
fs.mkdirSync(refs,{recursive:true})
fs.mkdirSync(motion,{recursive:true})
function save(file,uri,type){
  const prefix='data:'+type+';base64,'
  if(!uri?.startsWith(prefix))throw Error('Unexpected content for '+file)
  fs.writeFileSync(file,Buffer.from(uri.slice(prefix.length),'base64'))
}
const fields=['key','id','index','indoor','source','author','license','terms','frame','photoHeight','photoCrop','clipStart']
function identity(row){return Object.fromEntries(fields.filter(k=>row[k]!=null).map(k=>[k,row[k]]))}
const restored={}
for(const row of require('./pairs.cjs')){
  const old=byKey.get(row.key)
  if(!old||!isDeepStrictEqual(identity(row),identity(old)))continue
  if(!/^[a-zA-Z0-9_-]+$/.test(row.key))throw Error('Bad reference id')
  save(path.join(refs,row.key+'.webp'),old.real,'image/webp')
  if(row.clipStart!=null)save(path.join(motion,row.key+'-study.mp4'),old.film,'video/mp4')
  restored[row.key]=identity(row)
}
fs.writeFileSync(path.join(refs,'records.json'),JSON.stringify({fields,restored}))
console.log('Verified reference plates',Object.keys(restored).length,'of',source.length)
