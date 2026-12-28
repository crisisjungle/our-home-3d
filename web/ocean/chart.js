import {playback} from './evidence.js'
// Named references on a continuous, fictional survey transect. Positions live in shelf.js.
export const zones=[
  {name:'日照层',range:'0 – 200 m',note:'沙地、珊瑚、巨藻和开阔水域'},
  {name:'微光层',range:'200 – 1,000 m',note:'幽蓝水层与大陆坡'},
  {name:'午夜层',range:'1,000 – 4,000 m',note:'深海漂游生物与海底热泉'},
  {name:'深渊层',range:'4,000 – 6,000 m',note:'软泥与海绵群落'},
  {name:'海沟带',range:'6,000 m 以下',note:'海沟斜坡、谷底与着陆器观测点'}
]
function stop(depth,title,site,subject,detail,films,options={}){
  const zone=[200,1000,4000,6000].filter(d=>d<=depth).length
  return {depth,title,site,subject,detail,zone,...options,
    films:films.map(([video,title,cue=0],index)=>{
      const [start=cue,checked,compare]=playback[video]||[]
      return {video,title,start,checked,compare,index}
    })}
}
export const stations=[
  stop(3,'浪下礁坪','红海 · 浅滩','五带豆娘鱼','跟着一尾鱼数五道深色条带。右边黄褐色圆丘上还有成对的螺旋鳃冠。',[
    ['ctgS_IvQ2P8','Red Sea Bit · 五带豆娘鱼'],['xdc7YwfdWcU','马卡迪湾 · 礁坪广角'],['zCcsRscy984','双螺旋鳃冠 · 圣诞树管虫'],['bc559XDO1JM','印尼 · 圣诞树管虫的附着']
  ],{reef:'浅滩珊瑚'}),
  stop(6,'海葵的家','红海 · 海葵园','双带海葵鱼','第一条白带靠近眼睛，第二条在背鳍下。看它如何钻进触手，又探出身来。',[
    ['spJQFUONJZk','Red Sea Bit · 双带海葵鱼与奶嘴海葵',4],['qhpMvwedW84','白点与圆吻 · 纹腹叉鼻鲀'],['5LTHX2QDwJA','Rénat Snorkeling · 纹腹叉鼻鲀侧面']
  ],{reef:'奶嘴海葵'}),
  stop(11,'蝴蝶鱼花园','红海 · 礁坡','细纹蝴蝶鱼','看尾柄前的黑色弯带和尖吻。转到正面，扁宽的鱼身会变得很窄。',[
    ['TaPWUK9dUUg','Red Sea Bit · 细纹蝴蝶鱼',6],['st6EV9Q2LVg','Red Sea Bit · 红海刺尾鱼'],['BsqShOMuFYI','贴礁游动 · 黑鹦嘴鱼'],['zGZaMJzXspk','红海 · 珊瑚花园',6]
  ],{reef:'礁坡枝丛'}),
  stop(14,'鹿角珊瑚林','印太 · 礁缘','青绿鱼群','先看层层伸向海面的桌形轮廓，再找分枝和枝间的小鱼。不同礁体在这里作形态对照。',[
    ['Ig9cTBsg2CI','青绿鱼群与枝状珊瑚'],['ANuSafFJAT4','海金鱼群'],['o6Pn-BZl_GU','澳大利亚海洋科学研究所 · 大堡礁监测'],['Vu07mxf-i1Y','James Cook University · 珊瑚生长型']
  ],{reef:'鹿角珊瑚'}),
  stop(16,'流动的银墙','菲律宾 · 墨宝','沙丁鱼群','留意队伍边缘先转向的鱼。银色从一侧传到另一侧，队形会散开再合拢。',[
    ['vkzlGTB3AmQ','Talk to the Fish · 墨宝沙丁鱼群'],['3L-1PIQ8TiI','Axperience · 菲律宾潜水实拍']
  ],{reef:'礁缘'}),
  stop(12,'海扇与迷宫','加勒比海 · 礁台','女王神仙鱼','看海扇在同一股水流中弯曲。选择脑珊瑚可打开产卵演示，行为参考来自墨西哥湾。',[
    ['dEs4moRkPqg','多巴哥 · 女王神仙鱼'],['Vqo9i0Je15k','博奈尔 · 海扇随水流摆动'],['Pcx27vQjA2A','Coral Morphologic · 脑珊瑚'],['fp4KhFJzliI','NOAA · 墨西哥湾珊瑚产卵'],['ZDC5-rq20v0','博奈尔盐码头 · 人工礁附着群落',144],['sXQ2aYn9u7o','紫海扇近景'],['e1HunZ_Iqac','加勒比海 · 黄管海绵近景'],['uoWp7k2n8NE','Sasuke Tsujita · 蓝光鳃鱼（水族馆）']
  ],{reef:'海扇'}),
  stop(6,'巨藻天窗','加州 · 蒙特雷湾','巨藻林里的鱼','从气囊沿着藻叶朝上看。海獭靠近水面，岩上有巨棘海星和紫海胆。',[
    ['oVPOpidLBRg','Monterey Bay Aquarium · 林间鱼群'],['Zi_F-sgCvw0','Monterey Bay Aquarium · 野外巨藻林'],['x2LP1d9SBVA','Monterey Bay Aquarium · 海獭仰浮'],['7eyp6kITuBM','NOAA · 紫海胆'],['1j_9rrUvQ-Q','Monterey Bay Aquarium · 巨藻林与岩面海星'],['VMCQIsteftU','Monterey Bay Aquarium · 海獭与藻丛'],['THvMiyvuIzA','南加州 · 巨棘海星特写']
  ],{reef:'巨藻'}),
  stop(18,'蓝色航道','夏威夷 · 外海','绿海龟','海龟用前肢划水，远处的幼鲸跟在母鲸身边，尾叶上下拍动。两段不同的观察合在这扇窗里。',[
    ['CQmGlCJVZ9E','夏威夷 · 绿海龟'],['xQA1t8AVBE4','夏威夷群岛座头鲸保护区'],['ab7DYLzK_ng','阿布达巴布 · 海龟头颈与盾片']
  ],{big:true}),
  stop(78,'暮色海山','西马里亚纳 · 海岭','金鳞鱼与鳐','看薄片珊瑚怎样沿坡面向外铺开。站位取中光层的示意深度，航次镜头跨越多个深度。',[
    ['tKa3-OajxZM','EVNautilus · NA171 西马里亚纳海山'],['Kv01viq5ZL4','金鳞鱼 · 同类形态'],['3DbS1s3_nQQ','斑纹鳐 · 俯视体盘'],['6A0k1cwXjjc','博奈尔 · 鹰鳐胸鳍动作对照'],['_IbMjO22ayc','GFOE · 墨西哥湾的薄片状礁体']
  ],{reef:'薄片珊瑚'}),
  stop(300,'八道流彩','太平洋 · 中层水域','血腹栉水母','八列纤毛栉板折出流动的彩虹，中央的胃是暗红色。试着转动观察角度。',[
    ['6luG9mDaGgw','MBARI · 血腹栉水母'],['_SV6sGV1Pbw','MBARI · 年度观测合辑',188]
  ]),
  stop(600,'透明头罩','蒙特雷湾 · 水层','管眼鱼','罩里一对绿色的管状眼朝向上方，嘴上方的小黑点并非眼睛。看胸鳍如何保持悬停。',[
    ['nyldZ7BB_cE','MBARI · 管眼鱼 4K'],['RM9o4VnfHJU','MBARI · 透明头罩与管状眼'],['Akv36y8WLYA','管状眼特写']
  ]),
  stop(700,'红色小盔','中层水域 · 盔水母','盔水母','浓红内层藏在透明的盔形外伞里。看伞缘的分瓣和拖在身后的触手。侧面参考来自挪威，俯视录像来自太平洋。',[
    ['9W7TpikX8Lw','挪威 · 盔水母侧面'],['u1k8JiFdOIw','EVNautilus · NA153 盔水母']
  ]),
  stop(814,'软泥上的小伞','美国西岸 · 泥坡','扁平章鱼','先看腕膜贴地摊开，再找缓缓离底的另一只。两条录像并非同一个体。',[
    ['5ihBYwxEZLk','MBARI · 扁平章鱼'],['wIV_6F8mESw','Scuba Stories · NOAA 第 09 潜片段']
  ],{record:'美国西岸的观测水深',bottom:true}),
  stop(900,'迎水的触手','中层水域 · 开阔水域','盘形水母','透明伞像一只浅盘。触手在前方展开，伞缘收缩时依然指向迎水的一侧。',[
    ['0HOLuxkHArQ','MBARI · Solmissus 盘形水母']
  ]),
  stop(1000,'绵长的螺旋','西澳 · 宁格鲁海底峡谷','管水母群体','远处的螺旋由许多个体组成。切近看沿主茎排列的单元，圈数与长度作缩略展示。',[
    ['rm8oit09pGs','施密特海洋研究所 · 巨型管水母原片节选'],['jnJE37twrzk','Schmidt Ocean Institute · 宁格鲁峡谷航次']
  ]),
  stop(1200,'暗红花冠','深海 · 开阔水域','冠水母','看伞体环沟、花瓣状的边缘和一根特别长的触手。本航线不模拟闪光警报。',[
    ['xjaNzZt2olk','NOAA Ocean Exploration · Atolla 水下片段']
  ]),
  stop(1800,'彩色小灯笼','深海 · 微距窗','彩色水母','这种水母的伞径最大约 2.8 厘米。伞内有橙红色结构，细触手先向上绕，再弯下来。',[
    ['ryRcPeOM1sY','MBARI · 机载镜头里的彩色水母',16],['Qy3oh-H1Tp4','MBARI · Crossota millsae']
  ]),
  stop(2200,'四条丝带','深海 · 远观窗','巨型幻影水母','只从远处观察四条宽阔的口腕怎样在水里起伏。参照片摄于蒙特雷湾约 990 米深处。',[
    ['9bzQYKm3xTA','MBARI · 2021 年幻影水母观测'],['SxrCohUPjGQ','MBARI · 帷幕状口腕']
  ],{big:true}),
  stop(2947,'热泉花园','大西洋中脊 · Moytirra','热泉虾','矿物烟囱顶端升起深色羽流。灯照向根部，岩面上有小虾和帽贝。虾的细节按类群表现。',[
    ['B_3aw6N3uhg','NOAA · Moytirra 烟囱'],['_dZvrkiHcL4','NOAA · 大西洋中脊热泉调查'],['UsykbGyIa_c','TAG 热泉区 · 热泉虾形态参考']
  ],{record:'Moytirra 潜次观测水深',bottom:true}),
  stop(4000,'软泥足迹','深海平原 · 软泥底','海猪','贴近底面看半透明身体下面的管足。并排的管足落下、撑起、再抬起。',[
    ['r9no6XFOG08','MBARI · 海猪'],['UEBqUrYJlsA','MBARI · 借住海猪的幼蟹']
  ],{bottom:true}),
  stop(5000,'玻璃花园','南太平洋 · 库克群岛','玻璃海绵','找一找平口、细横纹和贴地向左弯折的基部。结核海床上的长管参照片头的个体。',[
    ['2OEW_mNTeg8','EVNautilus · 库克群岛的海绵']
  ],{bottom:true}),
  stop(6957,'海沟上的翅膀','爪哇海沟 · 遥控镜头','大耳章鱼','看两枚鳍和八条腕如何配合转向。贴底和收腕参考约 5,800 米的录像，单侧卷腕参考金曼海岭 1,675 米的同类。',[
    ['EtwX43N98Js','EVNautilus · 约 5,800 米的三只大耳章鱼'],['tV5J-Sr9WSg','EVNautilus · 金曼海岭 1,675 米的卷腕动作']
  ],{bottom:true,remote:true}),
  stop(8336,'最深的来客','伊豆小笠原海沟 · 着陆器','狮子鱼科幼鱼','看透明鱼身和细长的尾段。原片还拍到 8,022 米的鱼群，只对照标有 8,336 米的单鱼镜头。',[
    ['TktdNurphxA','西澳大学 · 海沟着陆器实拍']
  ],{record:'着陆器观测水深',bottom:true,remote:true})
].map((stop,i)=>({...stop,id:i+1,number:String(i+1).padStart(2,'0')}))
export function seeded(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
