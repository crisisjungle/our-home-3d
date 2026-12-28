// Reference photographs are read from the external study cache. Keep commercial
// footage out of this manifest. It is linked at the publisher, not embedded.
const {registerStation}=require('../../web/europe/inside/ambulatory/facets.js')
const fabric=require('./fabric.json'),plates=require('./plates.json')
const {views}=require('./prague/nicholas_registered.json')
const {photographs}=require('./prague/nicholas_media.json')
const commons='https://commons.wikimedia.org/wiki/File:'
const license='CC BY-SA 4.0'
const scenes=[]
function add(key,place,index,title,read,photo,credit,frame,options={}){
  const [id,part]=place.split('/')
  const {author,license,terms}=credit
  if(!author||!license||!(credit.page||credit.source))throw Error('Missing credit for '+photo)
  const licenceCode=license.match(/^CC (BY(?:-SA)?) (\d+\.\d+)(?: ([a-z]{2}))?$/)
  const link=terms||(licenceCode?
    'https://creativecommons.org/licenses/'+licenceCode[1].toLowerCase()+'/'+licenceCode[2]+'/'+(licenceCode[3]?licenceCode[3]+'/':''):
    license==='CC0'?'https://creativecommons.org/publicdomain/zero/1.0/':credit.page||credit.source)
  scenes.push({key,id,index,indoor:part==='in',title,read,photo,frame,author,license,terms:link,source:credit.page||credit.source,...options})
}
{
 const q=require('./milan/flank/wide.json')[0]
 const world=([x,y,z])=>[331+x,6.61+y,320+z]
 add('west','milan',36,'大理石西立面','把分界线横移过左右的小山花、侧塔和正中的石雕。广场与两侧街坊属于合成城市。','milan/terrace/windows/front.jpg',
   {author:'Skarkkai',license:'CC0',page:commons+'Milan-duomo-front-facade.jpg'},q.frame,
   {camera:{eye:world(q.eye),target:world(q.target),up:q.up},fov:q.fov,hShift:q.hShift,shift:q.shift,returnToView:true,
    stat:'以 1920 像素宽原照计，两翼八个花顶的均方根偏差为 1.69 像素。四枚未参与本轮相机拟合的塔尖为 5.57 像素。'})
}
{
  const fromRoof='milan/study71/north72/plates/'
  const fromWest='milan/terrace/windows/'
  const original='Daniel Case',caseLicense='CC BY-SA 3.0'
  const sources={
    DC110:[fromRoof+'DC110.jpg',original,caseLicense,require('./milan/flank/summit.json').source,
      '沿中央铺石的接缝向西，比较两侧横墙的内角和外角。西端的人群按照片安排，使用另有来源的三维人物。',
      '在原片上定位了 93 段直边和 48 处石角。其中内侧 12 个角的横向和竖向拟合均方根偏差约 1.4 和 1.6 像素。另六个塔尖仍差约 23 像素。已校正镜头并裁边。'],
    DC54:[fromRoof+'DC54.jpg',original,caseLicense,commons+'View_through_buttresses_on_roof_of_Milan_Duomo.jpg',
      '从右侧的 54 号铭牌和 1979 年刻字向下看，找出两层斜拱下不同的卷叶。走廊尽头的光线、人物和铁栏仍有差异。',
      '用 23 条竖线和三排石边定位。原照宽 3840 像素，近处三个、稍远九个石花中心的投影均方根偏差分别为 3.26 和 2.05 像素。'],
    DC196:[fromRoof+'DC196.jpg',original,caseLicense,commons+'Tourists_looking_at_flying_buttresses_on_roof_of_Milan_Duomo.jpg',
      '同一条北廊的竖幅照片多拍到了石拱下的人和地面。比较前后两朵垂花、柱脚收边和连续九个孔心。',
      '按横幅里的花心坐标检查竖幅，在宽 3824 像素原照上，九处投影的均方根偏差为 2.9 像素。两次曝光位置很近，不能准确量出石刻进深。'],
    Z44:[fromRoof+'Z44.jpg','Zairon',license,require('./milan/flank/facade.json').source,
      '从黑色题铭向上看中央群像，再看石屏两边递减的十字与翼像。网后的城市由不同地点拼合。',
      '对照宽 4392 像素的原照。按远处屋顶照片转算，七座花顶的投影均方根偏差为 4.3 像素，拱尖为 25.9 像素。两张照片均参与建模。'],
    Pe5:[fromWest+'glass5.jpg','Pequod76','Public domain',commons+'Facciata_del_Duomo_(MI)_(part.).JPG',
      '沿南翼斜边的四朵石花逐一比较。最靠近广场的是外侧塔，细长的另一座位于它后面。',
      '三张正立面照片共同估高。宽 1920 像素的工作图上，四座花顶的投影均方根偏差由 38.69 降到 4.06 像素。'],
    Pa8:[fromWest+'glass8.jpg','Saptarshi Pal',license,commons+'Duomo_Di_Milano,_Front_Facade,_Milan,_Italy.jpg',
      '从中央高窗往两旁看，比较八朵石花和两根藏在后面的尖塔。近处台阶和广场人群仍与实景有别。',
      '工作图宽 1920 像素。八座花顶的投影均方根偏差约 1.96 像素，首跨两塔的轴顶另用这张照片复核，偏差为 7.34 像素，按石像外轮廓为 8.60 像素。']
  }
  const world=([x,y,z])=>[331+x,6.61+y,320+z]
  for(const [j,q] of require('../../web/europe/milan/summit-visits.json').entries()){
    if(!q.frame)continue
    const {key,frame,title,eye,target,up,hShift,shift,fov}=q
    const [path,author,license,page,read,stat]=sources[key]
    add(key,'milan',206+j,title,read,path,{author,license,page},frame,
      {camera:{eye:world(eye),target:world(target),up},reference:key,hShift,shift,fov,stat,returnToView:true})
  }
  const q=require('../../web/europe/inside/west-axis.json')
  add('sg23L','milan/in',21,'从中殿回望西墙高窗',
    '沿两侧的石框往上看，留意星心、圆拱和窗下题铭之间的距离。深色玻璃还会透出一点光。',fromWest+'inside/sg23L.jpg',
    plates.sg23L,[1080,1440],{camera:q,fov:q.fov,stat:'原照宽 1920 像素。渲染中星心的水平和竖向偏差约为 −1.5 和 −5.9 像素，窗台竖向偏差为 2.3 像素。这张照片也用于相机定位和玻璃取色。',returnToView:true})
}
{
 const page=commons+'Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Strebewek_10.jpg'
 const world=v=>[v[0]+331,v[1]+6.61,v[2]+320]
 const q=require('./milan/terrace-fit.json')
 const eye=world(q.eye),target=world(q.target)
 add('flight','milan',37,'从露台俯看扶壁','沿两道斜栏向下数四叶开口，再看六格平栏和脚下石板的分缝。远处王宫的转角与实拍仍有偏差。','milan/close176.jpg',{author:'Zairon',page,license},[960,752],{fov:q.fov,shift:q.shift,camera:{eye,target,up:q.up},returnToView:true,
   stat:'宽 960 像素的照片中，远端石栏 27 个标记的拟合均方根偏差为 3.80 像素。王宫背景 6 点偏差为 26.06 像素。'})
}
{
  const windows=[
    ['西立面上层的五瓣花窗','从窗心向外数五瓣花，再看尖顶两边的人物与下缘四颗托头像。','grill1','Window_-_Facade_of_the_Duomo_-_Milan_2014',
      '在宽 960 像素的照片上，用 5 处框角和窗沿定位相机，框角拟合偏差为 3.53 像素。18 处局部图案的匹配偏差为 2.03 像素。'],
    ['北侧花窗的八根石肋','细看窗心的八个分支、三座尖山和两侧立像。石框后能看到玻璃的横杆。','reliefCat87-960','Window_-_Facade_of_the_Duomo_-_Milan_2014_(2)',
      '在宽 960 像素的照片上，17 处局部图案的匹配偏差为 1.68 像素。南面的细孔沿用了北窗结构，尚待同等清晰度的照片验证。'],
    ['上下两层窗与两尊立像','从下面的挑台和栏柱看起，沿石框向上看五瓣花。两扇窗开在不同深度。','glass2','Windows_-_Facade_of_the_Duomo_-_Milan_2014',
      '上层窗纹没有用这张图作贴图。按宽 960 像素计算，上部 18 处局部匹配的均方根偏差为 2.27 像素。下部两尊立像的背面按正面估计。']
  ]
  const world=v=>[v[0]+331,v[1]+6.61,v[2]+320]
  for(const [i,r] of require('./milan/west-views.json').entries()){
    const [title,read,file,page,stat]=windows[i]
    add(r.key,'milan',97+i,title,read,'milan/terrace/windows/'+file+'.jpg',
      {page:commons+page+'.jpg',author:'José Luiz Bernardes Ribeiro · 2014',license:'CC BY-SA 3.0'},
      r.frame,{fov:r.fov,camera:{eye:world(r.eye),target:world(r.target),up:r.up},stat,returnToView:true})
  }
}
{
  const frames=require('./ambulatory/eastViews.json')
  const world=v=>[v[0]+331,v[1]+6.61,v[2]+320]
  for(const [j,[k,title,read,file,stat]] of [
    [56,'从东面看维斯孔蒂太阳','从十道火焰向外看，先找四个四叶圆花，再找两侧的报喜人物和十面小盾牌。','Chorrosette_1','花窗内侧和外侧共用石肋轴线。这张照片用于石刻和材质，结合北侧照片估算深度。按宽 1280 像素计算，预留 73 处特征的中位投影偏差约 0.56 像素。'],
    [48,'窗台和十三根竖框','从下往上看，两边的四列窗格各有两座小尖山。照片里有修缮脚手架，游览时保留了裸露的尖塔。','Chor_4','30 处横竖框交点用于相机定位。宽 1280 像素时，另留 8 处标记点的均方根偏差约 1.12 像素。两边的扶壁和尖塔仍有差距。'],
    [47,'在北侧看两扇后殿大窗','窗心向前凸起，玻璃在石框深处。沿两扇窗之间的折角看上去，比较扶壁、石栏和屋顶的高低。','Chor_3','斜向照片与三个正面机位共同估计中心窗石刻的厚度。照片摄于修缮期间，工棚和脚手架没有纳入复原。'],
    [57,'隔天再看东窗','留意左右两端雕像的影子和圆窗里的卷叶。两天的日照方向不同。','Chorrosette_2','这张照片用于复核，没有贴在石刻上。宽 1280 像素时，另留 205 处与正面广角图匹配的特征，投影偏差中位数约 0.25 像素。']
  ].entries()){
    const {eye,target,up,frame,hShift,shift,fov}=frames[k]
    add('raza'+k,'milan',83+j,title,read,'milan/study-axial/east'+k+'.jpg',
      {author:'Zairon · 2018',license,page:commons+'Milano_Cattedrale_di_Santa_Maria_Nascente_'+file+'.jpg'},
      frame,{camera:{eye:world(eye),target:world(target),up},fov,hShift,shift,stat,returnToView:true})
  }
}
{
  const frames=require('./ambulatory/inclinedViews.json')
  const world=v=>[v[0]+331,v[1]+6.61,v[2]+320]
  for(const [j,[k,title,read]] of [
    [50,'从南侧看十跨石栏','从窗顶数上方石栏的开口，再看两侧扶壁上的小尖塔。远处高墙和临时脚手架仍有差异。'],
    [51,'南侧斜窗 · 新约','沿底部数十二列长窗。两边各有两列细竖框在小尖山下中断。顺着竖框向下找石窗台，再看两侧的雕像和托座。'],
    [53,'新约窗的卷叶和窗心','顺着向上翻卷的石肋找到八圈叶尖，再看花心的形状。留意石肋和后方玻璃之间的距离。'],
    [54,'北侧斜窗 · 旧约','沿两侧分层的雕像向上，经过四座窗内小尖山，最后看整轮花窗。树遮住的右下角参考另一角度。'],
    [55,'旧约窗的八瓣花饰','先从窗心的星形数出八瓣，再看每一瓣内侧的三叶。不同照片里的光影会移动。']
  ].entries()){
    const {eye,target,up,frame,hShift,shift,fov,n,median,p90}=frames[k]
    const claim=k===53||k===55?'按同一窗面与另一张外景配准，留出 '+n+' 对特征复查。':'用 '+n+' 处窗格标记拟合机位。'
    add('incline'+k,'milan',92+j,title,read,'milan/study-axial/east'+k+'.jpg',
      {author:'Zairon · 2018',license,page:commons+'Milano_Cattedrale_di_Santa_Maria_Nascente_Chorfenster_'+(k-49)+'.jpg'},
      frame,{camera:{eye:world(eye),target:world(target),up},fov,hShift,shift,returnToView:true,
        stat:claim+'在 1280 像素宽度下，位置偏差中位数 '+median.toFixed(2)+' 像素，九成在 '+p90.toFixed(2)+' 像素以内。这个数值只反映照片对齐程度。'})
  }
}
for(const [key,i,author,title,dx,dy,read] of [
  ['con',46,'Con-19111','从南侧看中央门洞',.05670647,.02467757,'先看青铜门下半部的浮雕和四叶饰，再看左侧石垛与门槛的弧线。用于复核铜门起伏的这张照片也提供了门洞侧面的石材。'],
  ['dattola',47,'Antonina Dattola','从北侧仰望门楣',.0131348,-.06712259,'对齐门框内缘和铜门中缝。靠近照片上端会看到狮首与卷叶。镜头畸变、顶部防护网与门垛侧像仍有差异。']
]){
  const m=require('./milan/facade.json')[key]
  const size=[990,Math.round(990*m.size[1]/m.size[0])]
  add(key,'milan',i,title,read,'milan/'+m.file,{author,license,page:m.page},size,{
    hShift:2*dx,shift:2*dy,fov:i===46?90.3279:106.07718,
    stat:i===46?'这幅的青铜门区域留作复核。可匹配的 1,070 个位置在校正后的正视图上，投影均方根偏差由平面时的 5.13 像素降至 3.46 像素。':'用这张照片与另外两幅照片的视差估计铜门下部的浮雕。无法匹配的细节按明暗和轮廓估算。'
  })
}
const {lowerView}=require('../../web/europe/milan/north-frame.js')
for(const [i,[key,eye,target,fov,,up,[dx,dy]]]of require('./milan/lowerGallery.json').map(lowerView).entries()){
  const world=([x,y,z])=>[331+x,6.61+y,320+z]
  const [file,author,page,size]=i?['Roof_details125','Josef Moser','Mail%C3%A4nder_Dom_Dachaufgang_c.jpg',[1440,1080]]:
    ['Roof39','Zairon','Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Falconatura_2.jpg',[1440,1019]]
  add(key,'milan',59+i,i?'飞扶壁下的石板':'下廊的透雕石栏',i?
    '从石板的斜缝看到右上方的花格，再找拱下的垂叶和投光灯。两排各十二块，第二排只拍到一部分。照片只拍到局部，斜栏的十九孔按可见间距推算，向上另续四孔。':
    '先看两尊像脚下的石座，再比较左侧长袍的斜褶和右侧武士的护腿。面部和背面按轮廓补形。栏杆后面的街景仍有偏差。',
    'milan/'+file+'-full.jpg',{author,page:commons+page,license},size,{
      camera:{eye:world(eye),target:world(target),up},fov,hShift:2*dx,shift:2*dy,
      stat:i?'图宽 1440 像素。右侧斜排八个孔心的均方根偏差从 61.3 降至 2.4 像素，石栏旧轴线的 39 个测点从 6.2 增至 10.9 像素。远景四点最大偏差 59.7 像素。':
        '原图宽 4537 像素。两尊像各取 32 个轮廓点，长袍像与武士的水平拟合均方根偏差分别为 6.8、7.0 像素。'
    })
}
{
  const records=require('./survey3d/west.json')
  const world=a=>a.map((v,i)=>v+[331,6.61,320][i])
  const camera=q=>({eye:world(q.eye),target:world(q.target),up:q.up})
  const q=records.kaufmann,a=records.underwood
  add('kaufmann','milan',66,'主门的双垛和台阶 · 2012 年',
    '从门槛往前数五级踏步，再比对两侧八块浮雕和托座。人群来自其他三维扫描，停留位置和穿着与原片不同。',
    'milan/frontWork/br45-full.jpg',{author:'Bert Kaufmann',license:'CC BY-SA 2.0',page:require('./milan/facade.json').kaufmann.page},[1399,1060],
    {camera:camera(q),fov:q.fov,hShift:q.hShift,shift:q.shift,stat:'用 2016 年局部扫描与原片配准。保留的 '+q.controls+' 个匹配点在 3,595 像素宽原片上拟合均方根偏差为 '+q.rms.toFixed(2)+' 像素。另标的八个浮雕中心偏差约 '+q.held.toFixed(1)+' 像素。原片也用于人物石雕的纹理。'})
  add('underwood','milan',67,'西北望大教堂 · 1905 年',
    '从金圣母往下看北翼的飞扶壁，再沿四座高塔找到中门。1905 年尚未启用波利亚吉的铜门。对照时裁去合成街区遮挡，退出后回到广场上方。',
    'survey3d/underwood.jpg',{author:'Underwood & Underwood · 美国国会图书馆',license:'No known restrictions on publication',page:'https://www.loc.gov/item/2020682947/'},[1190,1210],
    {camera:camera(a),fov:a.fov,hShift:a.hShift,shift:a.shift,nearClip:134,
      stat:'取立体照片左幅 2,380 × 2,420 像素。'+a.controls+' 处门窗、塔尖等控制点的拟合均方根偏差为 '+a.rms.toFixed(1)+' 像素。八处另标的门垛浮雕中心偏差约 '+a.held.toFixed(1)+' 像素。保留旧图透视与年代差异。'})
}
add('shell','milan/in',30,'扇贝与花心','从前景的八瓣花心开始，沿两条深色嵌线移到柱脚。实拍没有标明具体柱跨，位置按透视推算。椅列与拍摄当日有别。','reference/floor14L.jpg',plates.floor14L,[1280,1022],{fov:47.6172})
add('inlay','milan/in',31,'四叶纹与圆盘','把分界线放到画面下部的多色圆点上。对照黑色边框的转折和两侧花带的宽度。石块的天然纹路有重复。','reference/floor15L.jpg',plates.floor15L,[1280,971],{fov:47.6109})
add('transept','milan/in',44,'南横厅的三面花窗','从四级台阶往上看，沿镂空铁门、主教像和石拱找三扇花窗。照片宽 720 像素时，48 处对应点的均方根偏差约 6.1 像素。雕像背面和栏杆转角仍有推估。','reference/tr80L.jpg',plates.tr80L,[960,1284],{fov:60.15})
add('tarchetta','milan/in',50,'壁龛和第五跨花心','从塔尔凯塔壁龛顺着台座往下看，第一排是扇贝，第二排是深底圆花。照片中窗下暗部较大，右侧贴墙柱和窗台仍有偏差。','reference/im52L.jpg',plates.im52L,[1440,1080],
  {fov:55.18117,stat:'按 694 像素宽的照片计算，21 个地面点的拟合均方根偏差为 2.9 像素，含柱脚和窗框在内的 36 个点为 10.0 像素。'})
const registered=require('./aisles/altars.json')
const westAisle=require('./aisles/west.json')
const ottone=require('../../web/europe/inside/aisles/ottone.json')
function ottonePose(key){
  const {eye,target,hShift,shift,roll,fov}=ottone.frames[key]
  return {camera:{eye,target},hShift,shift,bearing:roll,fov}
}
for(const [n,title,read,extra] of [
  [1,'阿里贝托十字架','比较十字架四端的轮廓。门边的 1386 年铭牌另有细节照。'],
  [2,'红石棺下的两根柱子','先看两根红石柱与地面花心的位置，再看斜盖和棺身交界的暗线。'],
  [3,'历任总主教名录','三条纵向铭文的边缘各有细柱。文字清晰度受原片分辨率限制。'],
  [4,'卡雷利墓的壁龛','沿着正面六道拱楣比较低头像和手持物。侧面另有两龛，转身可看。'],
  [5,'维梅尔卡蒂纪念碑','从下部浮雕向上看石刻、侧边站像与最上面的小壁龛。它在三座纪念碑的左侧。'],
  [5,'布伦塔诺纪念碑','对比当中的文字石板、两侧矮墙和上方分层的石座。','brentano'],
  [5,'米兰敕令碑','同一面墙的右侧，比较碑文与上方边框的留白。','editto']
]){
  const q=extra?westAisle.fittings[n].adjacent[extra]:westAisle.fittings[n],src=westAisle.sources[q.source]
  const [u,y,d,tilt,f,cx,cy]=q.camera,X=6.4+9.6*(n-1)-u-(q.offset||0),Z=28.8-d
  const w=Math.min(src.width,880),h=Math.round(w*src.height/src.width)
  add(extra||'south'+n,'milan/in',n<5?71+n:extra==='editto'?79:extra?78:77,title,read,'milan/aisle/'+src.path,
    {...src,author:src.attribution||src.author,page:src.url},[w,h],{
      camera:{eye:[X,y,Z],target:[X,y+Math.tan(tilt),Z+1]},
      fov:2*Math.atan(h*250/(w*f))*180/Math.PI,shift:1-w*cy/(250*h),hShift:1-cx/250,
      stat:'以实拍正面校正轮廓与贴图，转角和浮雕深度由照片推算。漫游入口会稍稍退开，便于看清整座纪念碑。',
      ...(n===2?{
        ...ottonePose('south2'),visitorTime:8,
        stat:'在 880 像素宽的照片中，柱颈与柱脚共 8 个标记的拟合偏差中位数为 3.8 像素，最大 10.8 像素。柱身亮斑按拍摄机位模拟。'
      }:{})
    })
}
for(const [index,key,file,title,read,stat] of [
  [317,'ottone3303','da34','石棺两端的鹰与天使',
   '沿着石棺上缘，左边的鹰用爪子抓着书，右边的天使用手托书。再往上看三格彩窗。',
   '窗框、双翼和铭文都参考了这张照片。四处柱头标记在宽 1280 像素的图中，拟合偏差中位数为 7.3 像素。反光和背面由现有资料推算。'],
  [318,'ottone6927','da35','左柱头的卷叶与铁拉杆',
   '从左上角的石花找到两层卷叶。铁拉杆横过棺底，后面留有一道矩形接缝。',
   '两张近照按铭文对齐。左柱头和棺底取自这张三月的照片，卷叶背面、铁杆截面与接缝深度仍是推估。']
]){
  const src=westAisle.sources[file],pose=ottone.frames[key]
  if(pose.w!==src.width||pose.h!==src.height)throw Error('Check '+key+' dimensions')
  add(key,'milan/in',index,title,read,'milan/terrace/pavement/'+file+'.jpg',
    {...src,author:src.attribution||src.author,page:src.url,terms:'https://commons.wikimedia.org/wiki/Template:Attribution'},
    [pose.w,pose.h],{...ottonePose(key),stat})
}
{
  const src=require('./aisles/north.json').sources.floor17
  add('meridian','milan/in',67,'太阳移过黄铜线','顺着铜线找到两侧的狮子和双子图案。初始光斑对应 2024 年 5 月 21 日 13 时 17 分 37 秒的照片。在白天停留约两分十秒，就能看见它的中心过线。','milan/aisle/'+src.path,
    {...src,page:src.url},[900,1200],{fov:60.37166,shift:.00149693,hShift:.00296018,stat:'以 818 像素宽的照片为准，11 个角点的拟合均方根偏差为 1.15 像素。仅复演这一次过线，日照并未与设备的时钟同步。'})
}
for(const [n,index,title,read] of [
  [6,54,'圣亚加大祭坛','沿着祭坛画边的两根深色柱子移到上面的三角山花。留意雕像和外侧柱子之间的凹槽。'],
  [7,55,'圣心与供烛台','把两个供烛台之间的铁门对齐，再看白色浮雕和上方三联窗。实际烛光会随现场点亮的蜡烛变化。'],
  [8,56,'圣母大能祭坛','抬头看两边没有合拢的弧形檐口。实拍取景偏向一侧，石材的红棕色纹理和相邻花窗可作参照。'],
  [32,58,'圣安布罗斯祭坛','不同于旁边两座祭坛，这里的绘画被两根赭色石柱夹在中间。栏杆前后距离根据门的位置修订。'],
  [33,59,'圣若瑟祭坛','沿着上端独立站像和左右天使的肩部比较三道檐口，最后回到中央祭坛画。'],
  [37,66,'三位主教的纪念碑','看石框上方的装饰、三个人像和下缘铭文。展窗照片与主教像的照片拍摄曝光不同。'],
  [34,60,'圣嘉禄的十字架','从金色十字架向上看彩窗底边，留意柱道宽窄和墙边日光衰减。']
]){
  const north=require('./aisles/north.json')
  const plate=registered.altars[n]||north.fittings[n],src=(registered.altars[n]?registered:north).sources[plate.source]
  const side=n<10?1:-1,origin=6.4+9.6*(side>0?n-1:39-n)
  // The north plate has a different focal-length solution when the
  // measured floor centres are included. See bay37.py.
  const [u,y,d,tilt,f,cx,cy,yaw=0,roll=0]=n===37?
    [-.1791181,1.5883999,9.9786945,.0512903,1069.62146,238.10963,382.85567,.0091314,-.0000898]:
    plate.camera
  const X=origin-u*side,Z=(28.8-d)*side
  const w=880,h=Math.round(w*src.height/src.width)
  add('altar'+n,'milan/in',index,title,read,'milan/aisle/'+src.path,{...src,page:src.url},[w,h],{
    camera:{eye:[X,y,Z],target:[X+Math.sin(yaw),y+Math.tan(tilt),Z+side*Math.cos(yaw)]},bearing:roll,
    fov:2*Math.atan(h*250/(w*f))*180/Math.PI,shift:1-w*cy/(250*h),hShift:1-cx/250,
    stat:n===37?'按 500 像素宽的原图计算，13 个地面点的拟合均方根偏差为 3.34 像素。石框和人物浮雕的进深由照片估计。':
      n===6?'左侧纹章有单独近照。另两块来自这张全景，清晰度有限。画外部分留作素石，石板进深、铁门和台阶位置仍有偏差。':
      '相机与投影中心按原片估计。主体使用这张照片校正过的材质，背面和浮雕深度根据轮廓推算。'
  })
}
for(const [i,r] of [...require('./prague/roofline/views.json'),...require('./prague/roofline/angles.json')].entries()){
  add(r.key,'mala',18+i,r.title,r.read,r.photo.file,r.photo,r.frame,{
    camera:r,fov:r.fov,shift:r.shift,hShift:r.hShift,nearClip:r.nearClip,returnToView:true,stat:r.stat
  })
}
{
  const r=require('./prague/roofline/lens48.json')
  add(r.key,'mala',21,r.title,r.read,r.photo.file,r.photo,r.frame,{
    camera:r,fov:r.fov,shift:r.shift,hShift:r.hShift,nearClip:r.nearClip,
    photoCrop:r.crop,reference:'roof19',returnToView:true,stat:r.stat
  })
}
add('tiles','mala',5,'帕尔菲宫的红瓦','横向看老虎窗、屋脊和烟囱的位置，再放大看瓦垄朝向。现场样本可以约束这栋房子，其他街区的红瓦仍会共用样本。','tiled/mal12.jpg',fabric.mal12,[1120,840],{fov:14.779})
{
  const {camera:q}=require('./prague/valdstejn.json')
  add('valStone','mala',15,'华伦斯坦街的黑白方格','先看中间四乘四的小黑石，再看白色方格与深色石带交接的位置。走向右侧花园门，花格会在门前断开。','tiled/stone0-full.jpg',fabric.stone0,[1344,896],{
    camera:q,fov:q.fov,returnToView:true,
    stat:'2017 年实拍用于取样。宽 1344 像素时，'+q.marks+' 处拟合的均方根偏差约 '+q.rms.toFixed(2)+' 像素，预留 '+q.check+' 处复查约 '+q.checkRms.toFixed(2)+' 像素。重复花格的确切格位和朝向是推算的。'
  })
}
const most=require('./prague/mostecka_media.json')
for(const [i,q]of require('./prague/arcadeCameras.json').entries()){
  const description=[
    '从宫殿近角对到远处透亮的桥门。沿墙数拱门与成对的窗户，注意檐口和石路消失的方向。',
    '先看蓝色山墙和两侧檐口的高度，再看坡道与远处的钟楼。照片里的雨篷、广告和临时遮挡会有变化。',
    '沿着雨伞和斑马线看向黄色出租车。三辆车、转角店门和磨损的地面标记按 2016 年实拍布置。车型和被遮挡的玻璃为估计。',
    '从屋脊的烟道沿四扇老虎窗看向三座拱门。2012 年的露天座席、指示牌、银色车和带行李架的黑轿车会随日期切换。座次、车身背面和行人姿势有推算。'
  ][i]
  const ref=most.photographs[q.key],w=1200,h=Math.round(w*ref.size[1]/ref.size[0])
  add(q.key,'mala',11+i,q.label,description,'prague/'+ref.file,ref,[w,h],{
    fov:q.fov,camera:q,hShift:q.hShift,shift:q.shift,
    stat:q.check?'两张街景共用同一栋建筑的尺寸。宽 1200 像素时，'+q.check+' 处复查点的均方根偏差为 '+q.checkRms.toFixed(1)+' 像素。部分窗位经同一墙面的照片配准换算。':'在 '+q.size.toLocaleString('en-US')+' 像素宽的照片上，'+q.anchors+' 个标记点的拟合均方根偏差为 '+q.rms.toFixed(1)+' 像素。'
  })
}
add('portal','nicholas',5,'小城广场的三座门','先对齐中央窗，再看二层石像和入口弧形踏步。实拍有车辆遮挡，场景恢复其下的石面。两边街屋与教堂来自不同年份。','portal/w79-1920.jpg',fabric.w79,[880,1320],{fov:59.79542681})
for(const [key,i,j,title,read] of [
  ['entrance',0,0,'由西门看主祭坛','跟着石地的中线望向主祭坛，左边是金色讲道坛。柱脚、栏杆和拱肩有位置依据，灯光与侧堂局部为估算。'],
  ['organ',1,8,'回望西廊管风琴','从主祭坛附近回头。把深浅相间的纵向石带、拱门和西廊的管风琴依次叠到一起。'],
  ['seats',4,0,'从楼廊俯看石地','两列长椅中间的长条石纹是校正地面的依据。座椅在不同年份有移动，近景门廊的遮挡和色温仍有差异。']
]){
  const ref=views[i]
  const meta=Object.values(photographs).find(p=>p.source===ref.url)
  add(key,'nicholas/in',j,title,read,'prague/'+meta.file,meta,ref.frame,{camera:ref,fov:ref.fov,stat:'在 '+ref.frame[0]+' 像素宽的照片上，拟合点投影的均方根偏差为 '+ref.rmsPx.toFixed(1)+' 像素。'})
}
for(const [i,q] of require('./cross/views.json').entries()){
  const ref=require('./cross/photographs.json')[q.key]
  const title=i?'从桥塔望查理四世':'查理四世与四大学院'
  const read=i?'顺着围栏看两侧的铜像、座下的拱洞，再移到国王头顶。深度由多张实拍推定，人物背面仍有简化。':
    '先对齐八角围栏和白色石座，再看教堂一侧的立像、拱券和查理四世手中的文书。'
  add(q.key,'bridge',23+i,title,read,'reference/'+q.key+'.jpg',ref,q.size,{
    camera:q,fov:q.fov,stat:'在 '+q.size[0]+' 像素宽的照片上，'+q.marks+' 个标记点的拟合均方根偏差为 '+q.rmsPx.toFixed(2)+' 像素。'
  })
}
for(const [i,q] of require('./prague/bridgeChurch.json').entries()){
  const {photo}=q,w=i?960:900,h=Math.round(w*photo.size[1]/photo.size[0])
  const read=i?'沿铜穹顶往下看，方济各堂的两道石扶手之间有五级门阶。注意两边方向相反的十字与星。':
    '沿中央的红色大门看向上层雕像，再看铜穹顶。门前石带和十字拼花按俯拍校正，灯柱和店面来自不同年份。'
  add(q.key,'bridge',27+i,q.label,read,'prague/'+photo.file,photo,[w,h],{
    fov:q.fov,camera:q,stat:'原片宽 '+photo.size[0].toLocaleString('en-US')+' 像素，'+q.marks+' 个标记点的拟合均方根偏差为 '+q.rms.toFixed(2)+' 像素。'
  })
}
for(const [i,key]of ['ks51L','ks34L'].entries()){
  const q=require('./prague/monastery.json').frames[key]
  const read=i?'入夜的灯光按不同时期的照片估色。注意檐口以上的素壁柱与下方两层共用的带形壁柱。':'先看临河三角山花、旧城一侧的窗组，再看转角遮住的部分。花池与外墙参考不同季节，石栏高度及窗内陈设仍有误差。'
  add(key,'bridge',31+i,i?'灯下的修道院':'桥头与临河山花',read,'reference/'+key+'.jpg',fabric[key],q.frame,{
    fov:q.fov,camera:q,shift:q.shift,hShift:q.hShift,sky:i?2:0,
    stat:'在原片缩至 '+q.frame[0]+' 像素宽时，'+q.windows+' 处窗角拟合的均方根偏差为 '+q.windowError.toFixed(2)+' 像素。所有 '+q.points+' 个标记点为 '+q.rms.toFixed(2)+' 像素。'
  })
}
for(const [i,key]of ['ks85L','ks83L','sv143L'].entries()){
  const q=require('./salvator/views.json').find(t=>t.key===key)
  const ref=require('./salvator/photographs.json')[key]
  const title=['圣救主堂的门廊与双塔','从桥塔看圣救主堂','从纪念碑望向圣救主堂'][i]
  const read=['沿正中拱券看十四位立像的排列，再对比双塔和圆顶。','向下看门廊里的黑白方石，再比较立像基座与屋脊的相互遮挡。','在斜角观察柱间的深浅变化和台阶。附近店面、广告与人流有差异。'][i]
  add(key,'bridge',35+i,title,read,'domes/salvator/im/'+key+'.jpg',
    ref,q.size,{
      camera:q,fov:q.fov,stat:'在 '+q.size[0]+' 像素宽的照片上，'+q.marks+' 个标记点的'+(q.fitted?'拟合':'复核')+'均方根偏差为 '+q.rmsPx.toFixed(2)+' 像素。'
    })
}
{
  const key='sv35L'
  const q=require('./salvator/views.json').find(t=>t.key===key)
  const ref=require('./salvator/photographs.json')[key]
  add(key,'bridge',44,'从塔拱里看两列圣人','把拱下的阴影和圣救主堂叠在一起。桥塔檐口、远处的雕像和透过券洞露出的天际线分别核对。','domes/salvator/im/'+key+'.jpg',ref,q.size,{
    camera:q,fov:q.fov,stat:'照片缩至 900 像素宽。用桥洞的 6 项观测校正取景，圣救主堂另有 56 个标记点，复核均方根偏差为 '+q.rmsPx.toFixed(2)+' 像素。'
  })
}
{
  const q=require('./prague/museum.json')
  add(q.key,'bridge',50,'博物馆的镂空数字','看招牌上的九个数字、门楣的涡卷和中间的红星。前厅取自另一幅公开照片，地基、右侧墙厚与台阶仍为推算。','reference/'+q.key+'.jpg',fabric[q.key],q.frame,{
    camera:q,fov:q.fov,shift:q.shift,hShift:q.hShift,stat:'按 810 像素宽的照片拟合，12 个窗角的均方根偏差为 '+q.windowError.toFixed(2)+' 像素。全部 25 个标记点为 '+q.rms.toFixed(2)+' 像素。'
  })
}
{
  const credits=require('./prague/francis_inside_media.json')
  const labels={
    i4:[0,'圣方济各堂的黑白菱格','沿着过道数地砖，看菱形花心、雕刻的长椅和高处檐口。原照有较多坐席上的听众。'],
    i6:[3,'主祭坛与台阶','比较圣像画两边的石柱和上端的放射形金饰。侧光、人物与祭桌陈设有别。'],
    i16:[7,'长椅、地栅与石材','看过道中央的圆形地栅、石板转角和菱形纹饰相接的位置。纹理在重复的砖块上复用。'],
    i15:[0,'从木讲坛望穹窿','从下方的金饰一路向上看拱顶。上方壁画、檐口和两侧石纹的误差较明显。'],
    i29:[3,'背光的祭坛画','注意高处的十字架、彩绘拱顶与环绕的金色光芒。原照片的深暖色与漫游里的日光有差别。'],
    i14:[1,'赖纳的《最后的审判》','从圆环中央的光孔沿画面向外看，比较曲面上人物的方向、鼓座和四角的穹隅。这张照片也用于穹顶的图像映射。']
  }
  for(const q of require('./prague/francisInterior.json')){
    const [n,title,read]=labels[q.key],key='fr'+q.key.slice(1)
    const w=Math.min(1050,Math.round(1792*q.size[0]/q.size[1]))
    const h=Math.round(w*q.size[1]/q.size[0])
    add(key,'francis/in',n,title,read,'prague/'+q.file,credits[q.key.slice(1)],[w,h],{
      camera:q,shift:-q.offsetY,fov:q.fov,
      stat:'在 '+q.fitWidth+' 像素宽的照片上，'+q.marks+' 个标记点拟合均方根偏差为 '+q.rms.toFixed(2)+' 像素。'
    })
  }
}
for(const q of require('./salvator/interior/views.json').filter(v=>['in27L','in34L'].includes(v.key))){
  const photo=require('./salvator/interior/photographs.json')[q.key]
  const middle=q.key==='in27L'
  add(q.key,'salvator/in',middle?0:3,middle?'圣救主堂的连续拱券':'逆光中的八角鼓座',middle?
    '沿中轴比较两边的线脚、拱券和穹顶的前后遮挡。拍摄时前方的光线比这里暗。':
    '向上看穹顶的天窗，比较高处卷饰、后殿和画面两侧的窗。照片按亮窗曝光，阴影较深。',
    'domes/salvator/im/'+q.key+'.jpg',photo,q.size,{
      camera:q,fov:q.fov,stat:'在 '+q.size[0]+' 像素宽的照片上，'+q.marks+' 个标记点拟合均方根偏差为 '+q.rmsPx.toFixed(2)+' 像素。'
    })
}
for(const [i,q] of require('./prague/oldSquare.json').entries()){
  const key='ot'+(i+1),title=i?'从圣母柱回看胡斯像':'乳白灯球与泰恩双塔'
  const read=i?'沿右侧圣母柱向下看，再把分界线移到左侧八臂路灯与中间的胡斯像。屋顶轮廓、山花和人物位置仍有差异。':
    '看前景灯罩互相遮挡的次序，再向上对齐两座尖塔。左侧墙体和树冠宽度仍有偏差。'
  add(key,'tyn',16+i,title,read,'reportage/'+key+'-still.jpg',
    {author:'Elekes Andor · 2022',license,page:commons+'Old_Town_Square_('+(i+1)+').ogg'},
    [1120,630],{camera:q,fov:q.fov,clipStart:8,
      stat:'第 10 秒的 7 个标记点在 1,120 像素宽画面上的拟合均方根偏差为 '+q.rms.toFixed(2)+' 像素。'+(i?'':'另用左边墙角约束视线。')+'实拍片段已静音、取样并缩放。部分人群的走向和停留位置参考影片，人物采用另行授权的扫描模型。日照由花园边的人影推算。'})
}
{
  const view=require('./prague/oldNicholas.json')
  add('oldNikolas','tyn',19,'老城圣尼古拉的南门','从草坪看过铁栏，沿弧形台阶和中央双柱抬头，比较双塔和钟罩。这座教堂在老城广场，隔河的小城另有一座同名教堂。','reference/so23L.jpg',fabric.so23L,[1280,850],{
    camera:view,fov:view.fov,stat:'原图宽 1,920 像素，16 个标记点的拟合均方根偏差为 '+view.rms.toFixed(1)+' 像素。主照片兼作贴图，柱深与踏步高度为估计。'
  })
}
for(const [i,r] of require('./prague/palaceCameras.json').entries()){
  const desc=i?'从市政厅塔楼方向看金斯基宫的两坡屋顶，比较天窗、顶部雕像、山墙与邻楼的位置。':'把两扇门的大理石门框和石阳台对齐，再看上层的灰泥花饰与檐口。'
  add(r.key,'tyn',23+i,r.label,desc,'prague/'+r.photo.file,r.photo,[1320,880],{
    fov:r.fov,camera:r,stat:'原图宽 3,840 像素，'+r.anchors+' 个标记点的拟合均方根偏差为 '+r.rms+' 像素。'
  })
}
{
  const r=require('./prague/kinskyReturn.json')
  add(r.key,'tyn',53,r.label,'2022 年实拍。看宫殿南墙从檐口退进去多少，再沿红瓦斜脊找到石钟之家的板岩屋面。两栋建筑的窗洞深度分别估算。','prague/'+r.photo.file,r.photo,r.frame,{
    camera:r,fov:r.fov,hShift:r.hShift,shift:r.shift,returnToView:true,
    stat:'原照片宽 1,920 像素。校正竖向压缩后对照。原图上两楼共 '+r.anchors+' 个标记点的拟合均方根偏差为 '+r.rms+' 像素。'
  })
}
for(const [i,r]of require('./prague/hillViews.json').entries()){
  const title=i?'旧王宫 · 红瓦与石廊':'从佩特任山望向城堡'
  const read=i?'沿石板向前看，尽头是路德维克翼。右手边的栏杆低于大厅窗台，下方是斜坡瓦顶。':'先看近处的老虎窗。红瓦坡顶和灰色板岩在双塔前方交叠，远处林木和天际线仍有差异。'
  add(r.key,'castle',33+i,title,read,'prague/'+r.photo.file,r.photo,[r.w,r.h],{
    camera:r,fov:r.fov,hShift:r.hShift,shift:r.shift,returnToView:true,
    stat:'以原照宽 '+r.w+' 像素计，'+r.n+' 处标记拟合均方根偏差 '+r.rms+' 像素，最大 '+r.peak+' 像素。'+(i?'原图也参与了复原。':'此角度用于校准屋顶和塔楼。')
  })
}
for(const [i,key] of ['hG64','hA27'].entries()){
  const r=require('./prague/hill_checks.json').find(q=>q.key===key)
  const title=i?'沿花园望向路德维克翼':'南苑仰望新旧王宫'
  const read=i?'从矮栏上方看塔楼端墙和窗檐。照片拍于 2007 年，长椅、树篱和花盆的配置已变。':'从铜绿雨棚看向右边两层石廊，再找左边转角的三排窗。旧照中的常春藤没有移到修整后的墙面。'
  add(r.key,'castle',35+i,title,read,'prague/'+r.photo.file,r.photo,[r.w,r.h],{
    camera:r,fov:r.fov,hShift:r.hShift,shift:r.shift,returnToView:true,
    stat:'2007 年 8 月的照片按宽 '+r.w+' 像素核对。'+r.n+' 个点拟合的均方根偏差为 '+r.rms+' 像素，最大 '+r.peak+' 像素。原照也用于校准立面。'
  })
}
for(const [i,r] of require('./prague/mala_views.json').entries()){
  const title=i?'弯轨与小城旧市政厅':'小城广场电车站'
  const read=i?'从左下角弯轨看向站台末端，再往上找市政厅塔楼后方的尖顶。两次拍摄之间，站牌和停靠的车辆有变化。':'红色站牌把画面分成两半。先看脚下白色小石和深灰边框如何接到站台，再看对面的三座小塔。'
  add(r.key,'nicholas',10+i,title,read,'prague/'+r.photo.file,r.photo,[r.w,r.h],{
    camera:r,fov:r.fov,hShift:r.hShift,shift:r.shift,returnToView:true,
    stat:(i?'2023':'2014')+' 年照片宽 '+r.w+' 像素，'+r.n+' 处标记拟合的均方根偏差为 '+r.rms+' 像素，最大 '+r.peak+' 像素。站牌和轨道以测绘及不同年份照片综合定位。'
  })
}
for(const [i,r] of require('./prague/velikovsky.json').entries()){
  const title=i?'从托马什街口望凸窗':'日晷下的三道拱廊'
  const read=i?'转角凸窗的两片墙面朝向不同。沿花纹向上看小瓦顶，再向下找承住它的多边形石柱。':'太阳画在左窗和中间的双窗之间。沿着刻度往下看，三道拱口的宽度各不相同。'
  add(r.key,'nicholas',12+i,title,read,r.photo.file,r.photo,r.frame,{
    camera:r,fov:r.fov,shift:r.shift,returnToView:true,
    stat:(i?'2009':'2012')+' 年照片宽 960 像素，'+r.n+' 处标记拟合的均方根偏差为 '+r.rms+' 像素。柱脚依布拉格市测绘定位，拱廊进深及凸窗折角由照片估计。'
  })
}
for(const [i,r] of [...require('./prague/letenska_views.json'),...require('./prague/west/views.json'),...require('./prague/thomasFront/views.json'),...require('./prague/schnell_views.json'),...require('./prague/stern_portal_views.json'),...require('./prague/tomasskaNorth/views.json'),...require('./prague/tomasskaNorth/north_views.json')].entries()){
  add(r.key,'nicholas',14+i,r.title,r.read,r.photo.file,r.photo,r.frame,{
    camera:r,fov:r.fov,hShift:r.hShift,shift:r.shift,returnToView:true,nearClip:r.key==='tom43'?6.4:r.nearClip||0,
    stat:r.stat?r.stat+(r.key==='deer22'?'右侧有部分近墙遮挡。':r.key==='north44'?'对照时裁开了机位紧邻的近景遮挡。':''):r.photo.date.slice(-4)+' 年，按 '+r.frame[0]+' 像素宽计算，'+r.n+' 处标记拟合的均方根偏差为 '+r.rms+' 像素。'+(r.key==='tom43'?'对照时裁掉紧靠镜头的钟楼墙面。自由飞行从窗外开始。':'拍摄时的车辆和人群未逐一复制。')
  })
}
{
  let i=38
  function station(key,q,title,read,photo,credit,stat){
    const pragueOnly=/^ridge(38|43|156|88)$/.test(key)
    if(pragueOnly)stat+='对照时显示布拉格原街区，结束后恢复之前的城市。'
    add(key,'nicholas',i++,title,read,photo,credit,q.frame??[q.w,q.h],{
      camera:q,fov:q.fov,hShift:q.hShift,shift:q.shift,returnToView:true,sky:q.sky??0,stat,pragueOnly
    })
  }
  for(const q of require('./prague/cupola/views.json')){
    station(q.key,q,q.title,q.read,q.photo.file,q.photo,q.stat)
  }
  station('grDoor',require('./prague/college/door.json'),'白鹰之家旁的 5/28 号门',
    '比较两扇木门顶部的透花铁艺和两块门牌。中间的小拱窗也有独立的弧形木框。',
    'navona/college/s51.jpg',require('./prague/college/media.json').s51,
    '按宽 960 像素计算，门框 12 处标记的拟合均方根偏差为 6.24 像素。另取 6 处复查，偏差为 8.68 像素。')
  station('faith',require('./prague/svSouth/faith.json'),'十字架下的信德寓像',
    '立像一手举着圣爵，另一侧斜倚着金色十字架。比较两侧小天使的动作、上方卷叶和十字架的高度。',
    'navona/svSouth/v25.jpg',require('./prague/svSouth/media.json')['25'],
    '16 处标记按画幅宽 960 像素计算，单轴拟合均方根偏差约 8.45 像素。正面使用本图，衣褶厚度与侧面按明暗和轮廓估算。')
  for(const r of require('./prague/karmelitska/views.json')){
    station(r.key,r,r.title,r.read,r.photo.file,r.photo,r.stat)
  }
  for(const r of [...require('./prague/cupola/ridge.json'),...require('./prague/cupola/professed.json'),...require('./prague/cupola/trinity.json'),...require('./prague/cupola/precinct.json'),...require('./prague/cupola/inn.json')]){
    station(r.key,r,r.title,r.read,r.photo.file,r.photo,r.stat)
  }
}
for(const [i,r] of require('./prague/storchViews.json').entries()){
  const notes=['从东边塔楼起沿广场数过去。注意三角山墙、转角的凸窗和后面的红瓦。','站在露台桌边仰头看，比较椭圆窗的高度和窗框的厚度。','冬天的广场少了遮阳棚，能看见更多低层窗子。漫游保留了夏季的咖啡座。']
  add(r.key,'tyn',64+i,r.label,notes[i],'prague/'+r.photo.file,r.photo,r.frame,{
    camera:r,fov:r.fov,hShift:r.hShift,shift:r.shift,returnToView:true,
    stat:r.photo.date.slice(0,4)+' 年实拍。校正镜头后，在宽 '+r.frame[0]+' 像素的对照图中拟合 '+r.anchors+' 个点，均方根偏差为 '+r.rms+' 像素。照片也参与建模。'
  })
}
{
  const r=require('./prague/storchLookout.json')
  add(r.key,'tyn',67,r.label,'顺着红瓦看两扇低矮的老虎窗，再看近处的烟道。右后方西克斯特宫已按修缮后的 2026 年航片调整，与 2015 年照片有差异。','prague/'+r.photo.file,r.photo,r.frame,{
    camera:r,fov:r.fov,hShift:r.hShift,shift:r.shift,returnToView:true,
    stat:'2015 年实拍。原片宽 '+r.photo.originalSize[0]+' 像素，'+r.anchors+' 点拟合均方根偏差 '+r.fullRms+' 像素。裁出的西坡宽 '+r.frame[0]+' 像素，画面中 '+r.cropAnchors+' 点偏差 '+r.cropRms+' 像素。照片也参与建模。'
  })
}
for(const [i,r] of require('./prague/oldHallViews.json').entries()){
  const desc=i===2?'入夜后，从西北边看北向钟面。沿着被灯照亮的廊檐数拱洞，再找塔身上方暗下去的钟盘。灯光和行人取自不同日期。':i?'站到塔脚下，沿凸窗的石肋向上看，比较彩色盾徽、窗框和上层钟面。':'从东边看，先对齐小礼拜堂的凸窗，再看东面钟盘与观景廊。保留广场游客，实拍时临时布置有差异。'
  add(r.key,'tyn',61+i,r.label,desc,'prague/'+r.photo.file,r.photo,r.frame,{
    camera:r,fov:r.fov,hShift:r.hShift,shift:r.shift,returnToView:true,sky:r.night?2:0,
    stat:'2019 年实拍，原片宽 '+r.photo.size[0]+' 像素。'+r.anchors+' 个标记点拟合的均方根偏差为 '+r.rms+' 像素。照片也参与建模。'
  })
}
for(const [i,r]of require('./prague/frontage.json').entries()){
  const desc=['先在前排球灯旁找到左侧的转角，再横向数六扇老虎窗。陡坡铺红瓦，上方是灰绿的金属板。近处人群与临时围栏不同。',
    '注意右侧伸向前方的手臂和左侧低头的坐像。石柱中心距按两张照片修正，雕像背面为推断。店铺来自不同年份。',
    '半圆形的玻璃镶嵌画《火灾中的布拉格》宽 4 米、高 2 米。两旁的金属像用单独的实拍近照还原。'][i]
  add(r.key,'tyn',25+i,r.label,desc,'reference/'+r.key+'.jpg',fabric[r.key],r.frame,{
    fov:r.fov,camera:r,stat:'在 '+r.frame[0]+' 像素宽画面上，'+r.anchors+' 个标记点的拟合均方根偏差为 '+r.rms.toFixed(2)+' 像素。原片也参与了墙面贴图制作。'
  })
}
for(const [j,key,title,read,eye,h,fl,cy,rms] of [
 [4,'tyn','泰恩教堂中殿','沿着中央拱顶到祭坛看，两侧天使的位置比金色装饰更适合判断比例。实拍镜头带有垂直移轴。',[12.58,1.556,0],347,368.969,259.75,6.88],
 [3,'tyn-vault','拱顶、华盖与祭台','从下方石碑和祭台向上移，依次比较吊灯、拱顶圆钮和两侧高窗。立柱的纹饰和拱顶局部仍有简化。',[14.48,1.67,0],781,556.863,617.27,6.31]
]){
  const credit={author:'Uoaei1',license,page:commons+'Praha_T%C3%BDn_Church_Interior_0'+(j-2)+'.jpg'}
  add(key,'tyn/in',0,title,read,'tyn/photos/big'+j+'.jpg',credit,[1000,2*h],
    {camera:{eye,target:[55,eye[1],0]},fov:2*Math.atan2(.5*h,fl)*180/Math.PI,shift:1-2*cy/h,
      stat:'在 500 像素宽的构图上，人工标记的 '+(j===4?14:19)+' 个点的投影均方根偏差为 '+rms+' 像素。'})
}
{
  const sources=require('./prague/vitus_media.json'),fits=require('./prague/vitus_inside.json')
  for(const [tag,key,n,title,read,frame,q] of [
    ['vitHall','u5',0,'圣维特大教堂的网肋','从中殿沿左排束柱仰望网肋，再看后殿的高窗与地面花纹。实拍也用于石材和光线明暗参考。',[1100,734],
      {eye:[15.197,1.709,.512],target:[96.95,15.8,-.504],fov:42.69}],
    ['vitMucha','u12',2,'慕夏的彩色玻璃窗','比较窗格的边界与人物位置。上端的石窗花、玻璃边界和窗外亮度为估计。',[896,1344],fits[0]],
    ['vitEast','c8_65',7,'圣瓦茨拉夫礼拜堂的壁画','沿中央人物的冠冕和金边向上看。墙画与立像分开建模，顶部、两侧和门框的偏差较大。',[1200,800],fits[1]]
  ]){
    const photo=sources[key],terms=photo.license==='Unsplash License'?'https://unsplash.com/license':undefined
    add(tag,'castle/in',n,title,read,'prague/'+photo.file,{...photo,terms},frame,{
      camera:q,fov:q.fov,bearing:q.bearing,shift:q.shift,hShift:q.hShift,
      stat:q.fitWidth?'在 '+q.fitWidth+' 像素宽的照片上，用于贴图的四角拟合均方根偏差为 '+q.rms.toFixed(2)+' 像素。该照片也用于材质，无法单独验证纵深。':
        '根据中殿平面与照片手工匹配镜头。柱高与拱券相对位置可直接对照，未做独立误差测量。'
    })
  }
}
const rooms=require('./domes/views.json'),media=require('./domes/photographs.json')
for(const [key,index,title,read,n,rms] of [
 ['px_2',8,'洛雷托与圣名堂','对齐两座圆顶，检查图拉真柱的位置与钟楼露出的高度。周边街区与远景是跨城市拼合。',14,16.8],
 ['smdl37',9,'圣母子与圣屋','正门是带圣屋的三角山花。看山花、两边的大柱和上方的砖墙。',20,9.311],
 ['smdl72',10,'洛雷托的灯亭','观察外圈雕花柱头和能够看穿的拱洞。',16,16.708],
 ['smdl70',11,'背街的小钟楼','对比后巷的斜墙、窄窗和两层拱洞。',14,21.009],
 ['vetC',12,'从维托里亚诺望向双堂','照片摄于 2006 年。沿穹顶石肋向下看两座教堂的入口。对照时移去遮挡视线的布拉格楼房，裁去画面底部约 3%。前景的纪念碑雕像尚未建模。',19,6.226],
 ['d2_6',13,'图拉真广场的树与圆顶','参考照片拍摄时有施工围栏。比较两堂的相对高度和间距，地面施工状态有别。',21,9.203],
 ['d2_10',15,'从高处看圣名堂','沿剖开的拱窗和柱头往上看鼓座、穹顶与灯亭。',22,8.545],
 ['m6_1',16,'从街口看圣名堂','对齐圆弧墙面、檐口与入口上方的装饰。',26,7.885],
 ['d3_2',9,'双塔间的穹顶','沿教堂中轴向上看，比较圆鼓座与两侧钟塔的轮廓。广场上的游人与遮阳棚有差异。',15,18.54],
 ['pam_46',10,'从南侧看圣依搦斯堂','从立面的凹曲线看向南塔，近端石构件受透视变化影响最大。',11,13.28],
 ['vetD',11,'广场北端的天际线','这一张从广场北端拍摄。对比穹顶的石肋、邻楼檐口及喷泉位置。',9,18.41],
 ['flankF_110',10,'百花大教堂的南侧石肋','从南侧高处看穹顶、金球和小穹顶。沿着石肋与红瓦的交界处滑动。',14,11.14],
 ['piazzaF_46',11,'俯看主教座堂广场','沿教堂南墙往远处看，留意街边房屋的间距、屋面和石板的铺设方向。',16,16.05]
]){
  const row=rooms.find(r=>r.key===key),credit=media.find(r=>r.id===key+'-full')
  // Trim only the bottom 20 rows of the 727 px study frame. Shift
  // the principal point and rescale the vertical FOV together to retain
  // the pixel projection of both façades, including the street entrances.
  const cut=key==='vetC'?20:0
  const frame=[row.size[0],row.size[1]-cut]
  if(key==='d3_2'){
    const q=require('./domes/navona_oblique.json'),c=q.camera
    const move=p=>p.map((v,i)=>v+[667,9.46,201][i])
    add(key,row.id,index,title,read,'domes/photos/'+key+'-full.jpg',credit,frame,{
      camera:{eye:move(c.slice(0,3)),target:move(c.slice(3,6)),up:c.slice(8,11)},
      fov:q.fov,hShift:q.hShift,shift:q.shift,returnToView:true,
      stat:'按 1200 × 800 像素定标，使用 15 处标记和 24 处穹顶轮廓。标记点的均方根偏差约 18.54 像素，另 23 处未参与求解的标记约 17.95 像素。两座钟塔的顶球和钟面仍有偏差。'
    })
    continue
  }
  const origin=key==='piazzaF_46'?[412,5.6,-500]:key==='smdl37'||cut?[847,9.46,195]:null
  add(key,row.id,index,title,read,'domes/photos/'+key+'-full.jpg',credit,frame,{
    ...(origin?{camera:{eye:row.camera.slice(0,3).map((v,j)=>v+origin[j]),target:row.camera.slice(3,6).map((v,j)=>v+origin[j])}}:{}),
    fov:cut?360/Math.PI*Math.atan(Math.tan(row.camera[6]*Math.PI/360)*frame[1]/row.size[1]):row.camera[6],
    ...(cut?{nearClip:74.55,shift:-cut/frame[1],photoHeight:row.size[1]}:{}),
    stat:'在 '+frame[0]+' 像素宽的照片上，'+n+' 个标记点的相机拟合均方根偏差约为 '+rms+' 像素。'
  })
}
const domes={
  fiore:[11,'穹顶上的《最后的审判》','从中心天窗沿八条棱线向外，看画面怎样落到每一瓣。照片中的祭坛与实机的眼高有别。'],
  agnese:[10,'《圣依搦斯升天》','对准中心小穹顶，观察人物和云层延伸到圆鼓座的位置。'],
  loreto:[6,'洛雷托的八瓣穹顶画','比较八条鎏金拱肋和中央灯亭，原图是圆形裁切，周围留有白边。'],
  nome:[6,'圣母圣名堂的浮雕与金线','对齐椭圆形的窗口、明暗交替的扇区和中央天窗。']
}
for(const q of require('./domes/ceilings.json')){
  const [index,title,read]=domes[q.id],c=q.camera
  const credit=media.find(r=>r.id===q.key+'-full')
  add(q.key,q.id+'/in',index,title,read,'domes/photos/'+q.key+'-full.jpg',credit,q.size,{
    camera:{eye:c.slice(0,3),target:c.slice(3,6)},fov:c[6],
    stat:'在 960 像素宽的画面上，'+q.marks+' 个标记点的相机拟合均方根偏差为 '+q.rmsPx.toFixed(1)+' 像素。实拍也用于穹顶贴图。'
  })
}
{
  const archive=require('./prague/vitusPlates.json')
  for(const [key,t,id,index,read] of [
    ['g0','创世玫瑰窗 · 2022 年','vitWest',3,'对齐中殿、侧廊开口和西厅玫瑰窗。按原照年代展示安装新琴之前的西廊，离开对照后可看新琴。'],
    ['o7','西廊的新管风琴','vitOrgan',3,'从拱门向上看，高低不同的银色音管让出玫瑰窗的圆心。与上一幅对照，注意前后两排琴管和乐廊的距离。'],
    ['n7','北横厅的双层乐廊','vitGalleries',6,'同一地点，先看上方的琴箱和花窗，再从下半部辨认突出的弧形乐廊。窗光和柱面亮度随场景变化。'],
    ['n10','北面管风琴和三道拱','vitChoir',6,'对齐乐廊下的拱脚，再比较音管在大小拱券中的排列。部分金色雕饰只保留了轮廓。'],
    ['n12','北廊下的三道雕花木门','vitDoors',6,'从下缘向上看三扇门、石栏和乐廊。留意两侧的半柱、门板浮雕与铺石方向。']
  ]){
    const q=archive[key]
    add(id,'castle/in',index,t,read,'prague/'+q.photo.file,q.photo,[q.w,q.h],{
      camera:q,fov:q.fov,shift:q.shift,stat:'在 '+q.w+' 像素宽的照片上，'+q.n+' 个标记点拟合均方根偏差 '+q.rms.toFixed(2)+' 像素。照片用于校准，不代表独立测量。'
    })
  }
}
{
  const text={
    d2_3:[17,'图拉真广场的两重圆顶','从较远处看两堂，沿灯亭和穹肋对照不同的鼓座高度。'],
    m6_4:[18,'街角仰看圣母圣名堂','顺着檐口向上看灯亭，再向旁边找洛雷托的鼓座。'],
    nomein_2:[2,'圣名堂主祭坛的柱列','从祭台往上对齐彩石双柱和山花。高处的光源和云形细节仍有区别。'],
    nomein_1:[0,'圣名堂门口的纵深','看两侧拱弧与穹顶如何接在一起，再比较地面的轴线。'],
    nomein_0:[0,'从圣名堂后排望向祭坛','拍摄于 2006 年。地面、座椅和祭台布置会随年代变动。'],
    loretoin_5:[2,'洛雷托的主祭坛','沿祭坛前阶和成对的石柱看向半圆后殿。'],
    loretoin_0:[0,'洛雷托的地面拼花','先看中央石带，再沿两侧的石缝对齐八角形中殿。'],
    c4_3:[11,'圣依搦斯堂 · 穹顶边的四德壁画','这张照片拍摄于晚上 7 点 27 分。沿着穹顶下的四块弧面找四德壁画，再看拱券上的四盏灯和两侧的弧形窗。'],
    agmaster_36:[12,'从左侧看圣依搦斯堂的歌廊','透过柱间看向主祭坛右侧的歌廊和格栅。这里是 2025 年的侧拍。漫游里前方小祭台的布置主要按 2022 年的正面照复原。'],
    m0_1:[0,'圣依搦斯堂的主祭坛浮雕','找绿石柱之间的白色浮雕，再看前方两张分开的祭台。白布铺在后祭台上，前面的小桌由金色雕像托起。'],
    cross_10:[6,'从南廊看八角唱经席','从穹顶下俯看三折台阶、中央祭台和南北两排座席。对照外围的放射纹样，再看靠近门的留空。'],
    cross_11:[6,'沿斜轴看穹顶下的铺石','沿红白几何纹样追到栏杆转角，比较祭台的切角和两扇门。小件陈设与临时座椅有变动。'],
    c3_4_38:[2,'从西南侧廊穿过拱券看穹顶','近处拱券会挡住壁画下缘。先对齐最上方的天窗，再沿壁画层次往下看。'],
    c3_4_6:[1,'从下层回廊看二十四长老','展览视角，眼点高约 42.5 米。观察灯亭下的环形边带、二十四长老和相邻拱面。原照也用于局部纹理。'],
    c0_2:[12,'圣母百花大教堂 · 第二跨星盘','从侧廊看向中间的红色陶瓮，沿四周的圆弧找到嵌石中心。照片中的座椅布置与近年有差异。'],
    c0_4:[13,'圣母百花大教堂 · 第三跨圆花','沿着大圆盘和边上的小圆花比较放射状石缝和深浅嵌片。远处座椅的位置随年代而变。'],
    ficant_9:[14,'北侧廊与两座管风琴','沿着脚下的黑白石带往前看，两座管风琴隔着柱子分立。第四跨有十六辐的圆轮。照片拍于 2011 年，临时隔离柱和游客分布会变。'],
    fiFrame:[15,'镶石花带与但丁像','从栏杆上的交叉木条抬头，沿着画框找到同一条中轴上的彩窗。对比窗上的拉杆和拱肋交点。照片拍于 2019 年，座椅和光线与漫游有差别。'],
    c3_4_10:[1,'北横厅仰望灯亭','对齐灯亭、穹肋和横厅拱券，观察八个画面如何接缝。']
  }
  const labels=media.concat(require('./domes/fiore_sources.json'))
  for(const q of [...require('./domes/roman_stations.json'),...require('./domes/fiore_stations.json'),...require('./domes/choir_stations.json'),...require('./domes/intarsia.json'),...require('./domes/quarto.json'),...require('./domes/bernardo.json'),...require('./domes/nomein_15.json'),...require('./domes/loreto_bays.json'),...require('./domes/agnese_stations.json'),...require('./domes/agnese_altars.json')]){
    const row=q.title?[q.index,q.title,q.read]:text[q.key]
    if(!row)continue
    const [index,title,read]=row,c=q.camera
    const local=a=>q.inside?a:a.map((v,i)=>v+[847,9.46,195][i])
    const station={eye:local(c.slice(0,3)),target:local(c.slice(3,6))}
    if(c.length>=11)station.up=c.slice(8,11)
    const credit=q.credit||labels.find(row=>row.id===q.source)
    add(q.key,q.id+(q.inside?'/in':''),index,title,read,'domes/photos/'+q.source+'.jpg',credit,q.size,{
      camera:station,fov:c[6],...(q.key==='d2_3'?{nearClip:320}:q.key==='c4_3'||q.sky===2?{sky:2}:{}),
      stat:q.key==='nomein_15'?'宽 840 像素时，28 处标记的单轴拟合均方根误差为 8.81 像素，祭台下沿有约 40 像素的偏差。照片也用于复查构件和照明。':'在 '+q.size[0]+' 像素宽的照片上，'+q.marks+' 个标记点拟合均方根偏差约为 '+q.rmsPx.toFixed(2)+' 像素。'+
        (q.railSamples?'另取 '+q.railSamples+' 处栏柱、'+q.arcSamples+' 处弧线复查，均方根偏差分别约为 '+q.railRmsPx.toFixed(2)+' 和 '+q.arcRmsPx.toFixed(2)+' 像素。照片也用于复原细部。':q.bernardChecks?'另留 '+q.bernardChecks+' 个点复查，均方根偏差约 '+q.bernardRmsPx.toFixed(2)+' 像素。照片也参与了细部建模。':q.checks&&q.checkRmsPx?'另留 '+q.checks+' 个点复查，均方根偏差约 '+q.checkRmsPx.toFixed(2)+' 像素。'+(q.arcSamples?'沿地面曲线另外核对 '+q.arcSamples+' 处，均方根偏差约 '+q.arcRmsPx.toFixed(2)+' 像素。':'此图也用于测量北墙和画框。'):q.wallBeforeRmsPx?'另取右侧歌廊、格栅和下方浮雕的 '+q.wallChecks+' 个角点复核。均方根偏差从 '+q.wallBeforeRmsPx.toFixed(2)+' 降至 '+q.wallRmsPx.toFixed(2)+' 像素，照片也用于局部材质。':q.holdouts?'另留 '+q.holdouts+' 个点复查，均方根偏差约 '+q.holdoutRmsPx.toFixed(2)+' 像素。此图也用于穹隅曲面和装饰。':q.arcSamples?'另比对 '+q.arcSamples+' 处圆弧，边缘均方根偏差约 '+q.arcRmsPx.toFixed(2)+' 像素。相邻墙面 '+q.wallChecks+' 点偏差约 '+q.wallRmsPx.toFixed(2)+' 像素。':q.auxiliary?'另对照三根乌尔皮亚大殿石柱，柱顶偏差约 '+q.auxiliary.fit.columnsRmsPx.toFixed(1)+' 像素。视野按长焦成片拟合，裁去移植街区的近处遮挡。':q.edgeSamples?'另取 '+q.edgeSamples+' 个石圈边缘点，投影到同一幅图的偏差约 '+q.edgeRmsPx.toFixed(2)+' 像素。':q.holdout?'另取 '+q.holdout+' 处特征，匹配到 '+q.matched+' 处，偏差中位数 '+q.medianPx.toFixed(2)+' 像素。':'同一实景也用于材质或几何校正。')
    })
  }
}
for(const [i,q] of require('./tecla/pairs.json').entries()){
  add(q.key,'milan/in',[83,84,90,89][i],q.title.replace('圣德格拉','圣特克拉'),q.read,q.photo,q.credit,q.frame,q.options)
}
for(const [i,q] of require('./agnese/pairs.json').entries()){
  add(q.key,'milan/in',[91,92,93,95,99,98,91][i],q.title,q.read,q.photo,q.credit,q.frame,q.options)
}
{
  const file=require('./milan/facade.json').portalCat17
  add('portale22','milan',73,'从门槛看向《创造夏娃》','沿着灰绿色铜门和白色果实花带的分界向上看，找到卷叶、衔环的狮头和山花下的群像。照片有透视校正，左右石垛的内侧雕像仍有缺口。',
    'milan/'+file.file,{author:'Terragio67',license,page:file.page},[852,1332],{
      camera:{eye:[302.38,7.963,319.966],target:[331,7.963,319.966]},
      fov:38.5595548,hShift:.00720552,shift:-.62362735,
      stat:'以铜门高 10.3 米和宽 5 米定标。原片也用于门框表面，局部凸起来自扫描和照片估算。南侧门框在同一份扫描上拟合的深度绝对偏差中位数约 1.1 厘米。'
    })
}
{
  const profiles=require('./survey3d/creation-cameras.json')
  const shots=require('./milan/facade.json')
  const world=a=>a.map((p,i)=>p+[331,6.61,320][i])
  for(const [k,index,title,desc] of [
    [13,78,'弧形山花与檐下四座狮首','从上方四只狮首看向下方两只衔环的狮头。照片阳光来自斜侧，石框阴影较深。'],
    [8,79,'《创造夏娃》与带翼头像','靠近门楣，从下方看见带翼头像的面颊。浮雕里的树枝、飞鸟和人物受前景金属网影响。'],
    [7,80,'站在檐下看人物的手势','比较斜射光下的手、膝盖和前景走兽。这张照片用于复查，画面左侧的施工设施没有带入。'],
    [9,81,'从右侧斜看石雕背后的树干','先定位夏娃的头部，再看身后的飞鸟。前景检查网、个别石雕边缘和制作年代造成的遮挡仍不完全吻合。']
  ]){
    const q=profiles[k],m=shots['portalCat'+k]
    const check=require('./milan/creation-refit.json')[k]
    const camera={eye:world(q.eye),target:world(q.target),up:q.up}
    const credit=k===13?{author:'Zairon',license,page:m.page}:
      {author:"Picture by Giovanni Dall'Orto",license:'Attribution',page:m.page}
    const info=(k===7||k===9)?'相机按花边校准，人物区域只用于复查。':'本片也参与起伏拟合。'
    add('eve'+k,'milan',index,title,desc,'milan/'+m.file,credit,[1044,Math.round(1044*m.size[1]/m.size[0])],{
      camera,fov:q.fov,hShift:q.hShift,shift:q.shift,
      stat:info+'原宽 '+m.size[0].toLocaleString('en-US')+' 像素，'+q.points+' 个特征在平面与初版浮雕上的投影偏差中位数分别为 '+q.flat.toFixed(2)+' 和 '+q.relief.toFixed(2)+' 像素。缩至 '+check.width+' 像素宽，固定相机复查 '+check.points+' 个同名点，修整前后分别为 '+check.before.toFixed(3)+' 和 '+check.after.toFixed(3)+' 像素。'
    })
  }
}
{
  const proof=require('./prague/vitusExterior.json')
  for(const [key,index,title,read] of [
    ['w14',9,'从钟塔回看西面双塔','这是立体照片的左幅。看双塔之间的高窗，再看中殿屋顶上大菱形和脊线的交点。'],
    ['v19',10,'从圣维特钟塔看圣乔治圣殿','从近处的屋面瓦纹和飞扶壁看向远方红瓦与白塔。两侧铁栏、铜饰和尖顶经过简化。'],
    ['v60',11,'钟塔下的第三庭院','从排水口向外数方格。地面的灰蓝石带和浅色石块来自校正后的实景采样，也有重复使用。']
  ]) {
    const q=proof[key]
    add('vit'+key.toUpperCase(),'castle',index,title,read,'prague/'+q.photo.file,q.photo,[q.w,q.h],{
      camera:q,fov:q.fov,shift:q.shift,hShift:q.hShift||0,stat:'按 '+q.w+' 像素宽实拍校准。'+q.n+' 个标记点的投影均方根偏差约为 '+q.rms.toFixed(2)+' 像素，主要用于检查建筑轮廓和角度。'
    })
  }
}
{
  const pool=require('./prague/vitusFountain.json')
  for(const [key,index,title,read] of [
    ['y31',12,'圣乔治喷泉与方尖碑','从右边的圆形栏杆望向浅水池，留意骑士的枪尖和背后的方尖碑。'],
    ['y4',13,'圣乔治与龙','远处的立面衬出马蹄和长矛。画面下部是环形扶手。实拍中的游客未按原位摆放。']
  ]){
    const q=pool[key]
    add('vit'+key.toUpperCase(),'castle',index,title,read,'prague/'+q.photo.file,q.photo,[q.w,q.h],{
      camera:q,fov:q.fov,shift:q.shift,stat:'在宽 '+q.w+' 像素的画面上，用 '+q.n+' 个特征点校准视角，投影均方根偏差约为 '+q.rms.toFixed(2)+' 像素。人物及战马的细节做了简化。'
    })
  }
}
{
  const pool=require('./prague/vitusProvost.json')
  for(const [key,index,title,read] of [
    ['m11',16,'老教务长府 · 西门前的弧形台阶','沿门楣向下看一级级展开的门阶，以及每一级侧边与地面铺石的交线。'],
    ['m72',17,'南塔下的老教务长府红瓦','从烟囱数到屋脊，再看红瓦坡脚和屋檐。照片也用于屋面贴图。近处女儿墙与照片仍有偏差。'],
    ['m56',18,'走近十二级弧形门阶','顺着半圆形的踏步边缘对照中心轴线，一级级走到门前。门后的室内没有开放。']
  ]){
    const q=pool[key]
    add('vit'+key.toUpperCase(),'castle',index,title,read,'prague/'+q.photo.file,q.photo,[q.w,q.h],{
      camera:q,fov:q.fov,shift:q.shift,stat:'按宽 '+q.w+' 像素的照片校准。'+q.n+' 处标记的投影均方根偏差约 '+q.rms.toFixed(2)+' 像素。'
    })
  }
}
{
  const poses={bart2025:103,bartBack:107,mondragone:108,caracciolo:109}
  for(const q of require('./bart/pairs.json'))if(q.key in poses)
    add(q.key,'milan/in',poses[q.key],q.title,q.read,q.photo,q.credit,q.frame,q.options)
}
{
  const poses={catherineLow:140,catherineAngle:141,southEntrance:142,mitre:143}
  for(const q of require('./southdoor/pairs.json'))
    add(q.key,'milan/in',poses[q.key],q.title,q.read,q.photo,q.credit,q.frame,q.options)
}
{
  const proof=require('./ambulatory/vestry.json')
  const credits=require('./ambulatory/sources.json')
  for(const [key,index,title,read] of [
    [127,110,'北祭衣室的尖龛','从两侧尖塔往上找正中十字花，底部是半圆拱。上层深度只在少数机位有共视证据。'],
    [128,111,'天使环绕的基督','从下方仰看高龛和正中的宝座，比较两边小尖塔在近距离的透视变化。'],
    [129,112,'半圆拱下的基督与圣人','内圈五处四叶雕饰围绕着半圆浮雕，外圈另有一排小头像。部分残损在同一照片上取样。'],
    [130,115,'北门门楣上的先知头像','对齐三枚四叶饰和木门上沿。右边框在原片中超出画面。'],
    [195,305,'从南回廊望过去','2007 年斜拍。沿两端伸出的尖柱向上看，再比对十字架与墙面的距离。旧照片的暗斑已在修复中清理。'],
    [197,306,'修复前的南祭衣室门','把 2007 年的影像与按 2026 年近照重做的门面叠在一起。新灯光下，拱顶花叶和人像明显更亮。'],
    [196,113,'南祭衣室门的石刻','留意顶端的十字架和两侧细柱，再从底部门楣的头像向上看分层的圣母故事。'],
    [198,114,'从檐下仰望南门','一排童女托起了上部石龛。两侧托座比中央浮雕伸得更远。']
  ]){
    const c=credits['da'+key],q=proof[+(key>=150)].frames[key]
    const w=key===127?648:key===196?780:key===195?897:key===197?942:1140
    add('vestry'+key,'milan/in',index,title,read,c.file,{page:c.page,author:'Giovanni Dall’Orto',license:'Attribution'},
      [w,Math.round(w*q.height/q.width)],{
        camera:q,fov:q.fov,hShift:q.hShift,shift:q.shift,returnToView:key===195,
        stat:'在宽 '+q.width+' 像素的照片上，'+q.n+' 个点拟合的均方根偏差约 '+q.rms.toFixed(2)+' 像素。'+(key<150?'原片参与纹理制作。':'旧照参与结构测量，现状颜色另据 2026 年照片。')+'照片边缘仍可见少量镜头畸变。'
      })
  }
}
{
  const views=require('./ambulatory/restored.json').frames
  const sources=require('./ambulatory/sources.json')
  for(const [i,index,title,read] of [
    [7,307,'南祭衣室 · 修复后的石刻','从两侧顶芽沿小柱向下看。两重拱尖之间有一颗星，最下方是门楣的七个头像。上部人物侧面和花叶背面仍需测量。'],
    [6,308,'门楣 · 三枚四叶花','从三个头像向上数两道花叶饰带，再看悬在它们上方的人物衣褶。'],
    [2,309,'哀悼与六位童女','上面一层是《哀悼基督》。用边框对齐上下两排人物，留意左边托角伸出的距离。'],
    [3,310,'右角 · 悬出的石托','从捧着器皿的人物向两侧看。角托背面有遮挡，仰视时下沿曲线和侧面轮廓偏差较大。'],
    [4,311,'左角 · 两层尖龛','从送信的天使与圣母往上看，下层华盖的尖顶恰好抵着上层脚下的石座。'],
    [1,312,'慈悲圣母与拱顶的星','沿外拱左缘的叶片进入画面，低头看圣母披风下的人物。近侧小龛存在遮挡。']
  ]){
    const c=sources['cd'+i],q=views[i]
    const w=i===7?875:i===1||i===4?975:1320
    add('vestryClean'+i,'milan/in',index,title,read,c.file,c,[w,Math.round(w*q.height/q.width)],{
      camera:q,fov:q.fov,hShift:q.hShift,shift:q.shift,returnToView:true,
      stat:'2026 年 3 月 15 日实拍。宽 '+q.width+' 像素下，'+q.n+' 处标记拟合偏差中位数 '+q.median.toFixed(1)+' 像素，均方根偏差 '+q.rms.toFixed(1)+' 像素。原照用于门面色彩和起伏复原。'
    })
  }
}
{
  const q=require('./ambulatory/rosario.json').plate
  const c=require('./ambulatory/sources.json').mx0H
  add('rosario','milan/in',153,'南窗前的白色卷叶与玫瑰会旗','找画面下方的花心、两侧的白色卷叶和墙根的小花。沿拼花往右，地上还有一块嵌着圆钉的金属方盖。',c.file,
    {author:'Gerda Arendt',license:'CC0',page:c.page},[q.w,q.h],{
      camera:q,fov:q.fov,hShift:q.hShift,shift:q.shift,
      stat:'按宽 '+q.w+' 像素的照片检查地面位置。'+q.n+' 个拟合点的均方根偏差约 '+q.floorPx.toFixed(1)+' 像素，另留出的 '+q.check+' 点约 '+q.holdPx.toFixed(1)+' 像素。原片也用于地面纹理与展柜定位，远处重复部分为推算。'
    })
}
{
  const proof=require('./ambulatory/papal.json')
  const credits=require('./ambulatory/sources.json')
  for(const [key,index,title,read] of [
    [132,133,'圣母子与施洗者约翰','左侧原有一条深红色边画，两幅主画之间是绞柱。注意横向接缝一直延伸到右上方托座下。'],
    [136,123,'庇护四世 · 从侧下方看托座','对齐上伸的右臂、坐姿和托座的纵轴。不同视角会暴露阴影处与背面的简化。'],
    [137,123,'庇护四世 · 坐像与悬挑托座','从下往上，依次是花饰、承托人像、圆框题记和座椅。下部细小的翼饰和手指尚未逐件分开。'],
    [138,125,'庇护四世 · 托座上的三尊人像','注意离墙较远的中央人物和两侧的斜向人像。原像上的细小雕刻只保留了部分起伏。'],
    [139,124,'庇护四世 · 冠冕和披风','对照头部的倾角、举起的手、袍边和两膝之间的下垂衣褶。手指之间的空隙仍有差异。'],
    [140,122,'庇护四世、受难图和卡尔卡诺碑','从坐像底部往右追到《受难图》下沿。三者的高度关系也可在步行影片 38 分 56 秒核对。'],
    [141,7,'十字架与四位圣者','下框紧挨水平石缝，上面另有一方铭文。原作表面的脱落和修复痕迹保留在照片里。'],
    [142,126,'卡尔卡诺纪念碑','核对碑上的双卷叶和纹章，再看右侧折角的束柱。黑石上较浅的刻字不易辨认。'],
    [190,127,'马丁五世与双栏铭文','近南祭衣室，纪念像立于碑文上方，边框悬垂到两端的花托。两侧立柱、壁面颜色仍有差异。'],
    [191,128,'马丁五世纪念像','仰看教皇的冠冕、右手和座椅下方藤蔓。相片拍摄于闪光灯下，现场光和雕饰的背面只能估算。'],
    [193,132,'皮奇尼诺兄弟碑文','对齐两栏碑文中线和上方的花托，再看底部框线相接处。']
  ]){
    const c=credits[(key===190||key===191?'og':'da')+key]
    const q=proof[+(key>=150)].frames[key]
    const w=key===140?1220:[136,137,190,191,142].includes(key)?782:1040
    add('wall'+key,'milan/in',index,title,read,c.file,{page:c.page,author:'Giovanni Dall’Orto',license:'Attribution'},[w,Math.round(w*q.height/q.width)],{
      camera:q,fov:q.fov,hShift:q.hShift,shift:q.shift,
      stat:'照片参与定位或纹理制作。在 '+q.width+' 像素宽的照片上选取 '+q.n+' 个点，拟合均方根偏差约 '+q.rms+' 像素。仅代表这些标记点。'
    })
  }
}
{
  const {photos}=require('./ambulatory/dedication.json'),close=require('./ambulatory/carlo.json')
  const credits=require('./ambulatory/sources.json')
  for(const [key,index,title,read] of [
    [155,174,'圣嘉禄和中央献堂纪念碑','比较拉丁碑文顶角的小花饰、两侧人物的手和黑石上的圣物名录。近照开场会移走后来摆放的四座告解亭和烛台。'],
    [156,185,'献堂纪念碑 · 两座小山花','纪念碑刻于 1611 年，纪念圣嘉禄在 1577 年举行的祝圣礼。对齐铜像两边的小山花，再看脚下支座。'],
    [158,186,'献堂纪念碑 · 脚下的嵌石','对照纪念碑上弧线、山花、底下嵌石和黑色铭牌。现场镜头有桶形畸变，模型使用直线透视。'],
    [159,187,'彼得罗·达韦里奥 · 时间','从手中的沙漏顺衣褶往下看，衣摆分为两边，露出后方深红色嵌石及一只狮爪。'],
    [164,188,'彼得罗·达韦里奥 · 永恒','对比左手所握的环、头巾和身体重心。靠墙一侧的衣褶和手指间的缝隙资料不足。'],
    [168,189,'壁龛里的圣嘉禄','把铜像的主教冠顶尖与弧形龛顶对齐。可见区域用同一组近照估计深度，铜像背面和龛内的阴影仍然是近似。']
  ]){
    const c=credits['da'+key],q=photos[key]||close[key],long=1400
    const f=long/Math.max(q.w,q.h)
    add('dedication'+key,'milan/in',index,title,read,c.file,{page:c.page,author:'Giovanni Dall’Orto',license:'Attribution'},
      [Math.round(f*q.w),Math.round(f*q.h)],{camera:q,fov:q.fov,hShift:q.hShift,shift:q.shift,
        stat:photos[key]?'宽 '+q.w+' 像素的照片参与定位。用 '+q.n+' 个点拟合，均方根偏差 '+q.rms.toFixed(2)+' 像素。另留 '+q.check+' 个点复查，偏差 '+q.checkRms.toFixed(2)+' 像素。':
          '用 14 张实拍重建相机位置和局部深度。照片也参与纹理制作，未做独立尺寸验收。'})
  }
}
{
  const pool={...require('./prague/vitusCastle.json'),...require('./prague/vitusApse.json'),...require('./prague/vitusSquare.json'),
    ...require('./prague/vitusPortal.json'),...require('./prague/vitusBronze.json'),...require('./prague/vitusPalace.json')}
  for(const [key,index,title,read] of [
    ['c0',19,'从东面穿过王宫回廊','两孔拱券上面是一条封闭走廊。沿地砖走过任一拱口，都能进到第三庭院。'],
    ['c13',20,'从第三庭院回望双拱','先找庭院里的喷泉和拱脚，比较两座建筑之间的高度变化。'],
    ['w3',21,'圣乔治大殿的两座白塔','从西面看红墙和白塔相互遮挡的位置，再对比尖顶、窗洞和两侧的修道院。'],
    ['e18',22,'圣乔治大殿 · 走近半圆后殿','沿台墙的石帽向右看，后殿掩住了一部分小堂，玻璃窗外有一圈石头。步行视角向街道内侧移动了约一米。'],
    ['q83',23,'庭院西南角 · 三座塔的轮廓','斜看双塔和大南塔。石碑前方能看见整片铺地，后面是老教务长府的红墙。'],
    ['u6',24,'大南塔与金门 · 从第三庭院看','从金色时钟往下看，右侧是金门的三道尖拱，脚下的深色铺地分成宽窄不同的带状。'],
    ['d80',25,'圣维特 · 西门正面','先看三道尖拱向内收进的层次，再沿中间的顶尖往上看玫瑰窗外框。步行视角比全幅相片取景低。'],
    ['d55',26,'圣维特 · 西立面的双塔','正中圆窗两旁是带尖顶的扶壁。沿塔身向上看不同高度的通风窗和露台。'],
    ['d162',27,'布拉格入夜 · 仰看西立面','从广场侧面比较塔身的重叠和轮廓。夜间灯色和明暗按照片估计。'],
    ['w2',28,'圣维特 · 中央铜门的左扇','比较铜门五层分栏、边缘花饰与人物衣褶，模型纹理和此处对照照片来自不同角度。'],
    ['q67',29,'第三庭院 · 方尖碑与新皇宫','沿方尖碑脚下的石缝望向南墙，再看屋面上伸出的烟囱。步行从碑旁起步。'],
    ['q105',30,'大南塔俯瞰皇宫和小城','隔着黑色屋面看远处一片红瓦，比较烟囱、天窗和街巷的方向。墙色按较新的照片还原。漫游机位向塔栏外移六十多厘米。'],
    ['q37',31,'新皇宫 · 总统阳台和庭院','从阳台向下看满院的铺地。照片对照机位前移约三米半越过塔栏，自由飞行再向前约六十六厘米。墙色按较新的照片还原。'],
    ['q114',32,'新皇宫西翼 · 铜皮烟囱和铁门','六跨立面上，封窗与开窗交替。先找灰色门柱，再核对红瓦下缘和铜皮烟囱的间距。']
  ]){
    const q=pool[key]
    add('cast'+key.toUpperCase(),'castle',index,title,read,'prague/'+q.photo.file,q.photo,[q.w,q.h],{
      camera:q,fov:q.fov,shift:q.shift,sky:q.night?2:0,
      stat:'照片也用于模型校准。以宽 '+q.w+' 像素的原图为准，'+q.n+' 处标记的投影均方根偏差约 '+q.rms.toFixed(2)+' 像素。'
    })
  }
}
for(const q of require('./domes/lorenesi.json')){
  const prime=q.key==='npNic_12',w=prime?960:850
  const c=q.camera,toWorld=x=>x.map((v,i)=>v+[667,9.359,201][i])
  const frame=[w,Math.round(w*q.size[1]/q.size[0])]
  add(q.key,'agnese',prime?12:13,prime?'洛林人的圣尼各老堂 · 从街角仰望':'洛林人的圣尼各老堂 · 窗框和山花',
      '纳沃纳广场北邻 Largo Febo 17。比较上层窗框、壁龛和正门的檐口。门上的双徽按后期照片复原，早期照片没有这对徽记。街边停车未复刻。',
      q.file,q.credit,frame,{camera:{eye:toWorld(c.slice(0,3)),target:toWorld(c.slice(3,6)),up:c.slice(8,11)},fov:c[6],
        stat:'照片用于定位。原图等比缩到宽 '+q.size[0]+' 像素后标记 '+q.marks+' 点，拟合均方根偏差约 '+q.rmsPx.toFixed(2)+' 像素。'})
}
{
  const stops={filippoArchinto:173,archintoBay:164,archintoTable:165,archintoCarvings:166,archintoSlab:168,sienaLight:170}
  for(const {key,title,read,photo,credit,frame,options} of require('./nord/pairs.json')){
    if(stops[key]===undefined)continue
    add(key,'milan/in',stops[key],title,read,photo,credit,frame,options)
  }
}
for(const {key,index,title,read,photo,credit,frame,options} of require('./medici/pairs.json')){
  add(key,'milan/in',index,title,read,photo,credit,frame,options)
}
{
  const ext='Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Chorfenster_'
  const pose=require('./ambulatory/visconti.json')
  for(const [i,H,title,read,stat]of [
    [61,1720,'从南回廊看《启示录》','先看左边窗柱上方的小灯，再看两侧窗龛里的石像。八扇向里开的窗在下沿投出白色亮带。','2018 年 10 月 6 日的斜拍。有效窗格用于反算机位，另用两侧的近照估算龛座和石像的进深。'],
    [62,980,'花窗底部 · 开着的八扇窗','从左往右数，头两格和末两格没有动。留意中间八格的上沿和白光，走近后按“合上花窗”能看到两个年代的差别。','按 2018 年正面照片对齐。1280 像素宽的工作图中，留出 34 段窗框检验，投影偏差中位数 1.02 像素。'],
    [63,968,'掀起的窗扇和圣嘉禄铜像','看每一扇窗上缘与第二排的距离。窗下铜像和碑文保留在原位。铰链和开角按斜拍推算。','三秒后换焦段拍摄，校正了镜头畸变。中间八扇采用一致的估计角度，约 24.6°。这组照片也用于玻璃取色。']
  ]){
    const {hShift,shift,fov}=pose[i]
    add('visconti'+i,'milan/in',223+i-61,title,read,'milan/study-axial/camera'+i+'.jpg',
      {author:'Zairon · 2018',license,page:commons+ext+(i-60)+'.jpg'},[1280,H],{hShift,shift,fov,stat})
  }
}
for(const [i,q] of require('./domes/crossing_ag.json').entries()){
  const world=p=>p.map((v,j)=>v+[667,9.46,201][j])
  const c=q.camera
  add(q.key,'agnese',14+i,q.title,q.read,'domes/photos/'+q.source+'.jpg',q.credit,q.size,{
    camera:{eye:world(c.slice(0,3)),target:world(c.slice(3,6)),up:c.slice(8,11)},
    fov:q.fov,hShift:q.hShift,shift:q.shift,photoCrop:q.crop,returnToView:true,
    stat:q.capture.date.slice(0,4)+' 年实拍'+(i?'，使用完整画幅。':'，截取入口与石阶。')+'按 '+q.size[0]+' 像素宽计算，'+q.marks+' 点拟合的均方根偏差约 '+q.rmsPx.toFixed(2)+' 像素，另外 '+q.holdout+' 点复查约 '+q.holdoutRmsPx.toFixed(2)+' 像素。原片参与表面取样。'
  })
}
for(const [i,q] of require('./domes/navonaViews.json').entries()){
  const world=p=>p.map((v,j)=>v+[667,9.46,201][j])
  const c=q.camera, credit=require('./domes/navona_sources.json')[q.source]
  add(q.key,'agnese',17+i,q.title,q.read,'navona/'+q.source+'.jpg',credit,credit.size,{
    camera:{eye:world(c.slice(0,3)),target:world(c.slice(3,6))}, fov:c[6],stat:q.stat,returnToView:true
  })
}
for(const [i,q] of [...require('./domes/vele.json'),require('./domes/fiore_south.json')].entries()){
  const world=p=>p.map((v,j)=>v+[412,5.6,-500][j])
  const c=q.camera
  add(q.key,'fiore',14+i,q.title,q.read,'domes/photos/'+q.source+'.jpg',q.credit,q.size,{
    camera:{eye:world(c.slice(0,3)),target:world(c.slice(3,6)),up:c.slice(8,11)},
    fov:q.fov,hShift:q.hShift,shift:q.shift,photoCrop:q.crop,returnToView:true,
    stat:q.key==='m5_4'?'2011 年实拍，裁去原图底边 3 像素。在 780 像素宽的图上，拟合 19 个标记的均方根偏差约 11.22 像素，留出 14 个标记复查约 14.13 像素。':q.capture.date.slice(0,4)+' 年的实拍，取其中一部分。按 '+q.size[0]+' 像素宽计算，'+q.marks+' 处标记拟合均方根偏差 '+q.rmsPx.toFixed(2)+' 像素，另留 '+q.holdout+' 处复查约 '+q.holdoutRmsPx.toFixed(2)+' 像素。原图也用于提取表面纹理。'
  })
}
for(const {key,index,title,read,photo,credit,frame,options} of [...require('./meridian/pairs.json'),...require('./borromeo/pairs.json'),
  ...require('./fonte/pairs.json'),...require('./ambulatory/testament/pairs.json'),...require('./ambulatory/gospel/pairs.json'),...require('./ambulatory/gospel/figures/pairs.json'),
  ...require('./ambulatory/testament/figures/pairs.json'),...require('./organ/pairs.json'),...require('./northOrgan/pairs.json'),
  ...require('./retrocoro/pairs.json')]){
  const registered=options.camera?{...options,camera:registerStation(options.camera,index)}:options
  add(key,'milan/in',index,title,read,photo,credit,frame,registered)
}
{
  const lens=require('./ambulatory/axialCapitals.json')
  for(const [k,index,title,note,file,name,W,H]of [
    ['rose',260,'维斯孔蒂太阳与四位天使','先数窗心的十枚金色三角形。两边的天使在柱头上，窗在更远处。从中殿走近时，可以看到它们分开。','milan/study-axial/camera69.jpg','Chorrosette_3',1296,996],
    ['choir',261,'从中殿望向东窗和圣幕','沿着窗顶的横拉杆找两侧的柱帽。两边垂下的画幅随展期更换，照片和漫游中的布置有区别。','reference/ccs12L.jpg','Chor_2',960,1444]
  ]){
    const {fov,hShift,shift}=lens[k]
    add('choir'+k,'milan/in',index,title,note,file,{
      author:'Zairon · 2018',license,page:commons+'Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_'+name+'.jpg'
    },[W,H],{fov,hShift,shift,stat:k==='rose'?'132 毫米长焦。花窗有 7 个点留出检验，811 像素宽时投影偏差中位数 1.67 像素，最大 10.14 像素。参考照片也用于正面贴图，背部造型为估计。':'61 毫米镜头。以宽 1920 像素的照片定位，柱帽、托座等 16 个拟合点的投影均方根偏差为 2.50 像素。这张照片也参与早期的柱头贴图。'})
  }
}
{
  const fits=require('./tyn/school.json'),base=require('./tyn/plates.json')
  for(const [id,source,i,title,read]of [
    ['sn5',110,33,'穿过花箱去泰恩教堂','2012 年 9 月。沿着两座树冠之间的小路看向骑楼，再看上面两组三联窗和正中的圣母壁画。旗杆上悬挂的旗帜随日期而变。'],
    ['sn4',109,34,'从斜侧看花箱与拱门','前一张照片拍摄前约一分钟。比较遮阳篷外沿到拱肩的距离、餐厅木桌和菜单牌的高度。桌椅和来往游客按实拍估计。'],
    ['loft',75,35,'校舍的九颗石球与百叶窗','2017 年 7 月。两个高点之间有一座较低的中央小塔，窗上露出两对铁件。背后的红瓦屋脊另按市政测量保留。'],
    ['side',134,36,'从南侧看校舍山花','2011 年 10 月的旁证。用窗台、檐线与拱顶定位，单独复查上方的九颗石球。照片里的花箱和遮阳篷与 2012 年摆法不同。']
  ]){
    const c=base.find(q=>q.id==='bigschool'+source),q=fits[id]
    add('school'+source,'tyn',i,title,read,'tyn/corrected/'+id+'.jpg',c,[q.w,q.h],{
      camera:q,fov:q.fov,stat:'照片已校正镜头畸变。原图等比缩至宽 '+q.w+' 像素，'+q.n+' 个标记点的拟合均方根偏差 '+q.rms.toFixed(2)+' 像素。另留 '+q.check+' 点复查，偏差 '+q.held.toFixed(2)+' 像素。'
    })
  }
}
{
  const survey=require('./prague/southRow.json')
  for(const [key,i,title,read]of [
    ['t603',38,'白独角兽之家 · 四座山墙','先看广场上的三座山墙和弧形栏板，再看街口后方内退的山墙。人群与露台按实景估计。'],
    ['t603e',39,'从采莱特纳街看转角','沿着街角的弧形门楣看向上方的三排窗户。街牌右侧可以看出檐口的折角，露台和行人会随时间变化。']
  ]){
    const q=survey[key]
    add(key,'tyn',i,title,read,'prague/'+q.photo.file,q.photo,[q.w,q.h],{
      camera:q,fov:q.fov,shift:q.shift,hShift:q.hShift,returnToView:true,
      stat:'已校正照片'+(i===38?'的纵向缩放':'的镜头畸变')+'。在 '+q.w+' 像素宽的画面上，'+q.n+' 个点的拟合均方根偏差为 '+q.rms+' 像素。'
    })
  }
}
{
  const survey=require('./tyn/bell.json')
  const keyframes=[
    [117,"石钟之家的六扇窗","从下往上比较两排窗花和八个空龛。三角形纹饰间，较深的石块多为旧石。2012 年的临时围挡和伞没有复原。"],
    [118,"石钟下的巷口","沿着下层腰线找到右边的石钟，再看临巷一面的拱窗和石檐。画面右侧被楼挡住的小窗按市政影像补出。"],
    [95,"石钟之家与泰恩学校","看深色板岩与邻楼红瓦的交界，再比较门拱与两排花窗。对照时移去近处灯柱。临时展板、桌椅与人群随日期变化。"],
    [94,"从老城广场看两座山墙","比较高耸的板岩四坡顶和左侧凹口，再往右看泰恩学校的九个石球。实拍拍于 2017 年。对照时移去前景的灯具和后来重建的圣母柱。"],
    [115,"2005 年的南墙和石窗","前墙花窗与临巷的素面有明显区别。墙上的展览标牌、窗玻璃反光与今天不同。"]
  ]
  for(const [i,[n,title,read]]of keyframes.entries()){
    const key='house'+n,q=survey[key]
    add(key,'tyn',40+i,title,read,'zvon/corrected/'+key+'.jpg',q.photo,[q.w,q.h],{
      camera:{eye:q.eye,target:q.target,up:q.up},fov:q.fov,shift:q.shift,returnToView:true,
      ...(n===94?{nearClip:56.9}:n===95?{nearClip:5.19}:{}),
      stat:'按市政模型和五幅街拍校正透视与镜头畸变。对照宽 '+q.fitWidth+' 像素的工作图，'+q.n+' 个本楼定位点的均方根偏差约 '+q.rms.toFixed(2)+' 像素，另留五点复查约 '+q.held.toFixed(2)+' 像素。'
    })
  }
}
{
  // In the same open-air coordinate system as the Duomo. The sanctuary
  // can be entered directly off the street, without an indoor scene swap.
  const visits=require('../../web/europe/galleria/visits.json')
  const street=require('./galleria/raffaele/street.json')
  const front=require('./galleria/raffaele/poses.json')
  const hall=require('./galleria/raffaele/hall.json').source
  const notes={
    SV:'2012 年的橱窗里能看到对面的拱廊。以北墙的两扇大窗为基准，比较两侧屋顶之间五座尖塔的高度。铺地采用整修后的状态。',
    SV2:'2017 年的竖幅街景里，先找左端的一对尖塔，再比较中央尖塔和下排四叶石栏的高度。对照保留原照片的窄裁幅。',
    R14:'从三级踏步往上看，六尊石雕分成四组托起檐口。左侧楼房在照片中蒙着脚手架，漫游采用修缮后的表面。',
    R11:'沿下层三道拱券看向退后的上层。2015 年实拍里的街道正在施工，路面采用后来的铺装。',
    R8:'阳光从左边照来，突出墙面的石雕在门洞上方投出深影。门边的临时告示没有复原。',
    R16:'对比中央门楣、扶手和两道凹进去的长方形石框。向前移动时中门会打开。',
    R15:'看左边石像的帽沿和右边石像的发卷。正面和斜面来自不同角度的近照，背面和耳后仍有估计。',
    R10:'顺着侧门的弧形石檐看三张脸之间的距离，再看托座下方的石板。',
    R12:'下层檐口到窗台之间留有一段退台。比较两边的成对立柱和中间的大窗。',
    R9:'竖幅拍摄把上下两层叠在同一条轴线上。依次看门上方的浮雕、窗框和三角山花。',
    R13:'看正中头像、柱头和 S. RAPHAEL 铭文。背景天空和石材的日照会改变。',
    I0:'2008 年的木椅在闪光下发亮。可用立柱顶端、弧形窗沿和后方圣体龛核对进深。椅子位置和照明有变化。',
    I2:'先看四条拱线的交会处，再看右后方明亮的窗带。主祭台前沿和灯具参考了后来的影像。',
    I6:'从侧面看祭台前的五级台阶。照片中的花束和临时陈设没有复原，左右两幅画的资料完整度也不同。'
  }
  const world=([x,y,z])=>[331+x,6.61+y,320+z]
  for(const [key,read]of Object.entries(notes)){
    const j=visits.findIndex(v=>v.reference===key)
    const {label}=visits[j]
    const {eye,target,fov,up,shift,hShift}=require('./galleria/raffaele/cameras.json')[key]
    const indoor=key[0]==='I',via=key.startsWith('SV')
    const q=via?street[key==='SV'?1:2]:indoor?hall[key.slice(1)]:front[key.slice(1)]
    const credit={author:indoor?q.credit:q.credit[0],page:q.info,license:indoor?q.license[0]:q.credit[2][0]}
    if(indoor)credit.terms='https://commons.wikimedia.org/wiki/Template:Attribution'
    const frame=key==='SV2'?[363,810]:indoor?[770,1160]:key==='R9'?[800,1200]:
      q.size[0]<q.size[1]?[900,1200]:[1200,900]
    const stat=via?(key==='SV'?
      '在 3648 像素宽的原图上，按两扇大窗和扶壁定位后，六处塔尖拟合的均方根偏差为 5.88 像素。第 54 号尖塔独立复核，相差约 9 像素。':
      '在 363 像素宽的原图上，四个可辨认塔尖的拟合均方根偏差为 3.33 像素。两张街景共同用于校高。'):
      indoor?'按三张室内近照和两张中轴照片估计柱距和拱高。在 578 像素宽的工作图上，'+({I0:'24 个',I2:'22 个',I6:'10 个'})[key]+'建筑标记的拟合均方根偏差约为 '+({I0:'7.16',I2:'4.74',I6:'8.26'})[key]+' 像素。椅背排距估计约为 95 厘米。':
        '按九张正面和斜向照片估计门窗与檐口的进退。对照照片已校正镜头畸变，石雕局部也用到了这些照片。'
    add(key,'milan',126+j,label,read,'milan/study71/plates/'+key+'.jpg',credit,frame,{
      camera:{eye:world(eye),target:world(target),up},reference:key,shift,hShift,fov,stat,returnToView:true
    })
  }
}
{
  // The plate cache is already undistorted. Three's display component
  // accepts the shift in half-widths, while the fits retain frame fractions.
  const visits=require('../../web/europe/galleria/visits.json')
  const street=require('./milan/flank/cameras.json')
  const sculpture=require('./milan/flank/bearer-cameras.json')
  const notes={
    ZN49:'先从同一排的五个塔尖往下看，找到石栏上的铁拉杆，再找路灯右边的三叶圆窗。摄影当天的逆光和天空不同。',
    ZN48:'两组白色球灯一近一远。远处的灯也出现在正面照片中。沿着斜向退远的窗台看石龛和角柱，照片左侧的修缮围挡没有复原。',
    ZN20:'这是 2015 年从圣拉斐尔街拍下的景象。比较右侧的尖塔和下方的窗拱。广场铺地沿用后来的状态，临时设施有变化。',
    AT16:'从街面仰看转角，沿左肩的布褶看到合拢的双手，再看腿后方的石座。雕像背面和四肢厚度仍为估计。',
    AT174:'顺着浮雕上沿找到转角石像的双脚。前方两块石板和向右转折的一块来自不同角度的近照。',
    AT8:'近看卷发、举向脑后的手臂与腰上的布褶。阳光方向会改变手臂和石墙之间的暗部。',
    AT13:'转到另一边看膝盖、肘部和衣角。雕像身后露出的石墙宽度，也用来检查人物离墙有多远。'
  }
  const world=([x,y,z])=>[331+x,6.61+y,320+z]
  for(const [key,read] of Object.entries(notes)){
    const j=visits.findIndex(v=>v.reference===key)
    const {label}=visits[j]
    const q=street[key]||sculpture[key]
    const {eye,target,up,fov,hShift=0,shift=0}=q.view
    const [author,,license]=q.credit
    const text=street[key]?
      '窗与墙身的 '+q.points+' 个定位点，拟合均方根偏差 '+q.rms.toFixed(2)+' 像素。尖塔与屋檐另行核对。':
      '四张近照共同定位。这里能读出 '+q.points+' 个标记，拟合偏差中位数 '+q.median.toFixed(2)+' 像素。背光处按轮廓估算。'
    add(key,'milan',126+j,label,read,'milan/study71/north72/plates/'+key+'.jpg',
      {author,license,page:q.info},q.work,{
        camera:{eye:world(eye),target:world(target),up},reference:key,hShift:2*hShift,shift:2*shift,fov,
        stat:'对照宽 '+q.work[0]+' 像素的工作图。'+text,returnToView:true
      })
  }
}
// Keep each building's plates together in the picker and the offline book.
const order=[...new Set(scenes.map(s=>s.id))]
scenes.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id)||Number(a.indoor)-Number(b.indoor))
module.exports=scenes
