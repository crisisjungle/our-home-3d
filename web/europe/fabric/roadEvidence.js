// Decode one ground cell only when a visitor asks for the sources.
// The picking image is never a texture unit on the terrain shader.
import plots from './plots.json'
import data from './plots.webp'
import {stripAt} from './valdstejn.js'

const labels={5:'车行道',7:'人行道',9:'自行车道',11:'停车区',17:'坡道',53:'站台',55:'作业区',320:'道路附属区'}
const finish={1:'沥青',2:'混凝土',3:'铺装石',4:'再生路面料',5:'砂或砂砾',6:'碎石',7:'未硬化',99:'未注明'}
const evidence=[
  '这格未叠加通用石纹。',
  '铺装范围依照开放街图的路面轮廓，近看会重复使用石材样本。',
  '路宽采用开放街图的标注，铺面纹理按同类石材补足。',
  '这里只查到道路中心线。路宽按道路类别估算，石纹取自同类路面。',
  '第三庭院按正射航片定位。大片方格约宽 3.5 米，石缝按照片推算。',
  '道路边界取自市政图。石纹和方向参考同一图斑内邻近的开放街图路段。',
  '对照市政路缘和开放街图的铺装面。近处石纹取自当地同类样本。',
  '市政记录标为铺装石。缝线参考附近石路，石块的大小和磨损有估算。'
]
export async function roadEvidence(mask){
  const photo=new Image()
  photo.src=data
  await photo.decode()
  if(photo.width!==mask.width||photo.height!==mask.height)throw Error('Street registration mismatch')
  let ctx
  function pixel(image,i,j){
    if(!ctx){
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=1
      ctx=canvas.getContext('2d',{willReadFrequently:true})
      ctx.imageSmoothingEnabled=false
    }
    ctx.drawImage(image,i,j,1,1,0,0,1,1)
    return ctx.getImageData(0,0,1,1).data
  }
  return (x,z)=>{
    const i=Math.floor((x+1280)/.625),j=Math.floor((z+800)/.625)
    if(!(i>=0&&j>=0&&i<mask.width&&j<mask.height))return null
    const [,hi,lo]=pixel(photo,i,j)
    const key=hi*256+lo
    const meta=plots[key]
    const source=pixel(mask,i,j)[0]%32
    const val=stripAt(x,z)
    if(!source&&!meta&&!val)return null
    const [id,type,code,quality,district]=meta||[]
    const name=val?'华伦斯坦街 · '+(val===1?'西段黑白拼石':'东段黑白拼石'):source===4?'城堡第三庭院':labels[type]||'地表'
    const note=val?'花格按市政航片定位，两道门前留出间隔。石纹取自 2017 年这条街的近照，画面以外重复取样。':evidence[source]
    return {name,id,district,source,quality,val,note,surface:finish[code]||'未注明'}
  }
}
