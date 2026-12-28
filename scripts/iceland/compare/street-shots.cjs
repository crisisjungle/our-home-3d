// Re-render the same street-level matrices in two offline builds.
// CAPTURE_ROOT=/tmp/ai-runs/home/... node scripts/iceland/compare/street-shots.cjs old.html current.html
// If the original frames are missing, add --fetch to request only
// the privacy-processed KartaView versions listed in the source manifest.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const survey=require('../reconstruction/saebol36/street.json')
const work=()=>path.resolve(process.env.CAPTURE_ROOT||'/tmp/ai-runs/home/kirk-real')
const name=(i)=>'kv'+i
const comments={
  41:['抵近东侧安全岛','沿右侧路灯看过街标志和两段式安全岛。过街标线、安全岛及路缘按较新的航片处理。'],
  43:['驶过路口','留意路口开口的宽度、近处转角和远端房屋。路牌文字不在还原范围内。'],
  47:['红顶屋外的白栏','看白色檐板和公路侧的矮栏。房屋背面及相邻门洞只有局部参照。'],
  49:['住宅街入口','看右手转角的行人标志、白围栏和前方停着的车。院里的车按 2025 年位置摆放。'],
  51:['黄屋前转向','沿左侧黄屋的蓝顶看向教会山。院前低墙靠近街道的一侧留有步行缺口。'],
  53:['街尽头的山','沿左侧屋脊看到教会山山尖。右侧树丛的品种、高度和枝条均为近似。'],
  64:['住宅街中段','比对车道、草肩与围墙。车辆来自几种通用模型，前景遮挡随视点不同。'],
  75:['沿路灯望向海面','从街北侧转角往后看低墙和屋顶。相机横滚和镜头畸变没有单独标定。'],
  79:['短臂灯下','用三盏路灯和前后两帧重新估计位置，近处路灯仍容易受深度误差影响。'],
  84:['海边转角','看近处的篱笆、车库和后方双层楼。实拍与模型的树篱疏密不同。'],
  105:['转弯前的树篱','看两侧街道前后错开的位置。树干与开口为实物几何，叶片随风轻动。'],
  115:['向海边望去','对照两棵针叶树的间距，远处露出白色六角屋的屋顶。'],
  122:['两棵松树之间','沿两棵树的树梢往右看，白色六角屋两翼上翘。屋顶中部和背面仍依据有限的视角估计。'],
  139:['六角屋与海缝','看左侧松树、上翘檐角和海面。右侧 32 号在旧街景里是红顶，游戏按 2025 年正射图采用浅顶。'],
  146:['联排楼的楼梯间','比较凸出的红色楼梯间和入口。近处停车数量、车型及颜色与街景拍摄当天不同。'],
  150:['楼前停车位','用侧面的山墙和车位核对街道纵深，车轮贴合院内地坪。楼内空间未重建。'],
  155:['从联排楼看向街口','对比长墙的退距与车库入口。门窗间距参考外观，未逐窗量测。'],
  376:['从镇里驶向西侧','看右手边的蓝顶黄屋与近处安全岛。在另一张航片中可见一部分更新过的过街设施。'],
  401:['出镇的安全岛','比较安全岛开口、弯臂灯和边线。步行指引从两块岛之间穿过，远处楼房高度为估计。'],
  407:['临海步道','比较主路和步行道的相对高差，游戏中的人行连接依据较新航片。'],
  417:['桥东的路牌','从桥头往东行，左侧的三角牌、方牌和圆牌装在同一根立柱上。照片只拍到背面。'],
  425:['护岸的起点','沿左侧的石堤往前看。公路线形取自航片，石块的高度和密度参考街景，单块位置为推算。'],
  433:['公路两侧的水','左手是海，右手是堤后浅水。两侧各有自己的水面和倒影，右侧水位及水下形状为估计。'],
  445:['从石堤上岸','看两侧植被如何接回路面。山侧的草坡、沟底和石块缺少贴地实测。'],
  450:['通往 Fellsendi 的支路','看右侧的蓝色门牌和支路开口。相机沿公路的位置会影响能看到多少路面。'],
  458:['海边回转处','看左手碎石空地的两处开口。停车带的外沿按较新航片，草芯参考街景，宽度有出入。'],
  462:['西入口前的缓坡','沿左侧的圆牌看向前方的窄口。右侧的屋顶和草坡有遮挡，无法从这张照片量准高度。'],
  469:['进镇的双蓝牌','按圆牌和下一盏灯调整相机，位置与记录的 GPS 相差约九米。'],
  475:['靠近钢格栅','看左手海面和右侧草坡之间的公路线形。实拍里还有低矮的围栏和路边植被。'],
  479:['格栅与黄门','核对路面横条、标线缺口和黄门。横栅条数与警示牌高度为估计。'],
  492:['进入小镇','沿灯柱看弯道和左手的房屋轮廓。原片有一定横滚角，游戏相机保持水平。']
}
function originals(fetch=false){
  const dir=path.join(work(),'airRef/review/west-street/out')
  fs.mkdirSync(dir,{recursive:true})
  const views=Object.entries(survey.views)
  assert.equal(views.length,Object.keys(comments).length)
  for(const [key,q] of views){
    const file=path.join(dir,key+'.jpg')
    if(fetch&&!fs.existsSync(file)){
      const image=execFileSync('curl',['-fsSL','--retry','2','--max-time','60',q.source],{maxBuffer:10e6})
      assert.equal(createHash('sha256').update(image).digest('hex'),q.sha256,key)
      fs.writeFileSync(file,image)
    }
    assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),q.sha256,key)
    assert(comments[q.index])
  }
  return views
}
function append(view){
  const frames=originals()
  const highlights=[139,49,433,84,146,479,401,458]
  const order=q=>highlights.includes(q.index)?highlights.indexOf(q.index):q.index
  for(const [key,q] of frames.sort(([,a],[,b])=>order(a)-order(b))){
    const [title,caption]=comments[q.index]
    view('小镇','Street',key,title,'airRef/review/west-street/out/'+key+'.jpg',name(q.index),
      '2019 年街景 · '+q.index+'　'+caption,{baseline:'old',release:'new',key:name(q.index),expected:q.camera,flow:'晴昼'})
  }
}
function render(){
  const rows=originals(process.argv.includes('--fetch'))
  const poses=Object.fromEntries(rows.map(([key,{camera}])=>[key,[camera,camera,5]]))
  const extra=path.join(work(),'street-angles.json')
  fs.writeFileSync(extra,JSON.stringify(poses))
  const [w,h]=survey.projection.render
  const env={...process.env,EXTRA:extra,WIDTH:w,HEIGHT:h,SAMPLES:1,SECONDS_PER:1}
  for(const [i,folder] of ['old','new'].entries()){
    const file=process.argv[i+2]
    if(file==='-')continue
    assert(file&&fs.existsSync(file),'Supply both build paths or - to skip one')
    const out=path.join(work(),folder,'Street')
    execFileSync(process.execPath,[path.resolve(__dirname,'../survey.cjs'),file,out,'still',Object.keys(poses).join(',')],{env,stdio:'inherit'})
  }
}
if(require.main===module)render()
module.exports={append}
