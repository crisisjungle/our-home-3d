import {icon} from './icons.js'
import {named} from './journeys.js'
const stock='https://www.storyblocks.com/video/stock/'
const altar=stock+'milan-italy-the-interior-details-and-stained-glass-windows-inside-the-duomo-di-milano-or-milan-cathedral-or-metropolitan-cathedral-basilica-of-the-nativity-of-saint-mary-church-'
const archive='https://www.duomomilano.it/en/'
const prague=[
  ['布拉格实景三维数据 · IPR Praha','https://www.arcgis.com/home/item.html?id=92d2d376599c4fd2b6600ed46db7402e'],
  ['布拉格路面测绘 · ZPS 图斑','https://geoportalpraha.cz/data-a-sluzby/225f0faf-c041-439d-a3b5-b2bada225683'],
  ['华伦斯坦街 · 2017 年铺石近照','https://commons.wikimedia.org/wiki/File:Praha_Cobblestone_Pattern_Vald%C5%A1tejnsk%C3%A1.jpg'],
  ['测绘建筑 · 模型目录','https://www.arcgis.com/home/item.html?id=7e6316e95cfe4f36ae06bbfb687bf34b'],
  ['莫斯特街 · 捷克电视台建筑史','https://www.ceskatelevize.cz/porady/10116288835-z-metropole/13103-mostecka-ulice/'],
  ['黑熊之家 · 53/4 相连的两张立面','https://archmap.cz/cs/objekt/588'],
  ['沿莫斯特街走向桥门 · 15:20','https://www.youtube.com/watch?v=u-koFF7Zps0&t=920s'],
  ['红瓦街区横移 · 00:02.88–00:06.56','https://mixkit.co/free-stock-video/timelapse-aerial-view-of-the-old-architecture-in-prague-on-44880/'],
  ['布拉格城堡亮灯 · 00:01–00:05','https://mixkit.co/free-stock-video/castle-lights-in-prague-27452/'],
  ['查理大桥与拱影 · 00:00–00:05','https://mixkit.co/free-stock-video/charles-bridge-in-prague-27963/'],
  ['城堡第三庭院 · 00:03.68','https://mixkit.co/free-stock-video/time-lapse-of-the-prague-castle-11167/'],
  ['帕尔菲宫 · 花园一侧的老虎窗与弧瓦','https://commons.wikimedia.org/wiki/File:Praha_Mala_Strana_Valdstejnska_14_Palffyovsky_palac_c.jpg'],
  ['布拉格铺装手册 · 第 151 页','https://iprpraha.cz/assets/files/files/5ac9a8696af29f7ef04813454f19fcae.pdf?v=1740486565#page=153'],
  ['老城广场子午线 · 铺石近景','https://commons.wikimedia.org/wiki/File:Pra%C5%BEsk%C3%BD_poledn%C3%ADk_na_Starom%C4%9Bstsk%C3%A9m_n%C3%A1m%C4%9Bst%C3%AD_v_Praze_%28Q61992574%29.jpg'],
  ['老城广场 · 雕塑与建筑历史','https://prague.eu/en/objevujte/old-town-square-staromestske-namesti/'],
  ['查理大桥 · 逐组雕像图录','https://commons.wikimedia.org/wiki/Statues_on_Charles_Bridge']
]
const references={
  francis:[
    ['圣方济各堂与十字星骑士团','https://prague.eu/cs/objevujte/kostel-sv-frantiska-serafinskeho-z-assisi/'],
    ['堂内的大理石、管风琴与穹顶画','https://organconcerts.cz/en/church'],
    ['穹顶研究与教堂平面图 · Petr Sýkora','https://dspace.cuni.cz/handle/20.500.11956/66284'],
    ['地面菱格与讲坛实拍 · Radosław Botev','https://commons.wikimedia.org/wiki/File:Church_of_Saint_Francis_of_Assisi_(Prague)_-_interior_(1).jpg'],
    ...prague
  ],
  salvator:[
    ['圣救主堂教区沿革','https://www.farnostsalvator.cz/historie-farnosti'],
    ['内堂变迁与 1887 年平面图 · 图 9','https://staletapraha.cz/pdfs/pha/2023/01/03.pdf'],
    ...prague
  ],
  nicholas:[
    ['西门宽度、台阶数与广场坡度 · Přes bariéry','https://www.presbariery.cz/cz/component/content/article/13-objekty/nabozenske-stavby/12212-kostel-sv-mikulase-na-male-strane?Itemid=715'],
    ['三门、石像与山花 · Chabe01 2016 年正面实拍','https://commons.wikimedia.org/wiki/File:%C3%89glise_St_Nicolas_Mala_Strana_Prague_10.jpg'],
    ['中门铭牌与家族纹章 · VitVit','https://commons.wikimedia.org/wiki/File:Kostel_sv._Mikul%C3%A1%C5%A1e_MS_Kolovrat_erb.JPG'],
    ['教堂档案 · 建造史与室内艺术','https://www.stnicholas.cz/en/about-the-church/'],
    ['市政钟楼 · 布拉格市旅游局','https://praguecitytourism.cz/co-delame/provoz-pamatkovych-objektu/svatomikulasska-mestska-zvonice/'],
    ['市政历史图册 · 钟楼与教堂','https://virtualni.praha.eu/veze/kostel-sv-mikulase-na-malostranskem-nam'],
    ['铜顶与钟楼 · 广场东南侧仰视','https://commons.wikimedia.org/wiki/File:Church_of_St_Nicholas_of_Mala_Strana_in_Prague_2011.jpg'],
    ['东墙的三尊石像、星冠与栏杆','https://commons.wikimedia.org/wiki/File:Praha_1,_Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_2-25,_556-29,_Kl%C3%A1%C5%A1ter_jezuitsk%C3%BD,_s_kostelem_sv._Mikul%C3%A1%C5%A1e_a_zvonic%C3%AD_20170810_008.jpg'],
    ['北坡的瓦沟与老虎窗','https://commons.wikimedia.org/wiki/File:Praha_Mala_Strana_Chram_sv_Mikulase_kopule.jpg'],
    ["25 号门楣的徽记与铁栅","https://commons.wikimedia.org/wiki/File:Praha_Mala_Strana_Malostranske_nam_25_portal.jpg"],
    ["耶稣会会院临街东面 · 2007 年","https://commons.wikimedia.org/wiki/File:Jezuitsk%C3%BD_profesn%C3%AD_d%C5%AFm.jpg"],
    ["原会院餐厅 · 从座席看整座大厅","https://commons.wikimedia.org/wiki/File:Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD,_Profesn%C3%AD_d%C5%AFm,_2023_(01).jpg"],
    ["原会院餐厅 · 西侧窗拱与壁画","https://commons.wikimedia.org/wiki/File:Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD,_Profesn%C3%AD_d%C5%AFm,_2023_(02).jpg"],
    ["原会院餐厅 · 拱顶画和吊灯","https://commons.wikimedia.org/wiki/File:Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD,_Profesn%C3%AD_d%C5%AFm,_2023_(03).jpg"],
    ["圣三柱、校舍和远处的城堡 · 2021 年","https://commons.wikimedia.org/wiki/File:Mal%C3%A1_Strana,_Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_horn%C3%AD.jpg"],
    ["圣三柱的建造与石像","https://www.drobnepamatky.cz/node/9725"],
    ["2023 年雷暴后的圣三柱 · iDNES.cz","https://www.idnes.cz/praha/zpravy/praha-mala-strana-morovy-sloup-poskozeni-boure.A230818_082511_praha-zpravy_vich"],
    ["列支敦士登宫 · 258/13 号的沿革","https://cs.wikipedia.org/wiki/Lichten%C5%A1tejnsk%C3%BD_pal%C3%A1c_%28Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD%29"],
    ["哈蒂格宫与通往集市街的旧巷","https://cs.wikipedia.org/wiki/Hartigovsk%C3%BD_pal%C3%A1c"],
    ["南街的双山花与三座老虎窗 · 2019 年","https://commons.wikimedia.org/wiki/File:Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_10_(IMG_0265).jpg"],
    ["冬景之一 · 从路灯旁望哈蒂格宫","https://commons.wikimedia.org/wiki/File:Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD,_horn%C3%AD_%C4%8D%C3%A1st,_ji%C5%BEn%C3%AD_strana.jpg"],
    ["冬景之二 · 圣三柱下的路口","https://commons.wikimedia.org/wiki/File:Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD,_horn%C3%AD_%C4%8D%C3%A1st.jpg"],
    ["冬景之三 · 圣尼古拉钟楼下的街道","https://commons.wikimedia.org/wiki/File:Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD,_ji%C5%BEn%C3%AD_vozovka.jpg"],
    ['格勒姆林宫 · 两座山墙相交的屋角','https://commons.wikimedia.org/wiki/File:Kleinseitner_Ring_52_Prag_1.jpg'],
    ['修道院与圣多马堂 · 布拉格一区','https://www.praha1.cz/klaster-a-kostel-sv-tomase-na-male-strane/'],
    ['圣多马钟塔 · 市政历史图册','https://virtualni.praha.eu/veze/kostel-sv-tomase'],
    ['施滕贝格宫 · 捷克议会','https://www.psp.cz/sqw/hp.sqw?k=1561'],
    ['施滕贝格宫 · 木门上的铜环','https://commons.wikimedia.org/wiki/File:Praha,_Mala_Strana_-_Malostranske_namesti_19,_Sternbersky_palac_(klepadlo).jpg'],
    ['施内尔旅馆 · 街角的历史','https://www.uschnellu.cz/o-nas'],
    ['2007 年卡尔梅利特街 · 电车与斑马线','https://commons.wikimedia.org/wiki/File:Karmelitska_-_pohled_z_Malostranskeho_namesti_1.jpg'],
    ['从同一条街回看小城广场','https://commons.wikimedia.org/wiki/File:Karmelitska_-_pohled_smerem_k_Malostranskemu_namesti.jpg'],
    ['布拉格市旅游局 · 穹顶与拱门尺寸','https://prague.eu/cs/objevujte/kostel-sv-mikulase-mala-strana/'],
    ['查理大学 · 教堂平面与礼拜堂编号，第 49 页图 25','https://dspace.cuni.cz/bitstream/handle/20.500.11956/73564/130174103.pdf?sequence=1#page=49'],
    ['查理大学 · 穹顶、柱间雕塑与壁画，第 54–59 页','https://dspace.cuni.cz/bitstream/handle/20.500.11956/73564/130174103.pdf?sequence=1#page=54'],
    ['苏黎世联邦理工学院 · 中殿拱顶构造图，第 72 页','https://www.research-collection.ethz.ch/server/api/core/bitstreams/28b021f4-7121-4f31-8e4d-5d729bdff5db/content#page=72'],
    ['Via Dientzenhofer · 建筑师与各期工程','https://www.dientzenhofers.cz/en/domy/estates/detail/19-praha-kostel-sv-mikulase-na-male-strane'],
    ['360° 实景 · 广场仰望钟楼与铜顶','https://www.360cities.net/en/image/prague-mala-strana-church-of-st-nicholas'],
    ['360° 实景 · 从中殿转身看西门和侧廊','https://www.360cities.net/en/image/the-church-of-saint-nicholas-1-prague?pano_detail=true&portfolio_view=false'],
    ['KinoK · 教堂虚拟导览试玩，完整版需购票','https://www.kinok.eu/en/produkt/church-of-st-nicholas-prague/'],
    ['室内实拍 · 北侧讲坛与十字架 00:52','https://www.youtube.com/watch?v=RAsr1oSROjA&t=52s'],
    ['室内实拍 · 中殿向上看拱顶 01:18','https://www.youtube.com/watch?v=RAsr1oSROjA&t=78s'],
    ['室内实拍 · 侧堂半穹顶 06:42','https://www.youtube.com/watch?v=RAsr1oSROjA&t=402s'],
    ['室内实拍 · 西廊管风琴 11:13','https://www.youtube.com/watch?v=RAsr1oSROjA&t=673s'],
    ['室内实拍 · 楼廊俯看石地和长椅 11:43','https://www.youtube.com/watch?v=RAsr1oSROjA&t=703s'],
    ['室内实拍 · 克拉克尔天顶画 12:02','https://www.youtube.com/watch?v=RAsr1oSROjA&t=722s'],
    ['对照照片 · 西门望向主祭坛','https://commons.wikimedia.org/wiki/File:St._Nikolaus_auf_der_Kleinseite_Innenraum_1.jpg'],
    ['对照照片 · 西廊与楼座拱顶','https://commons.wikimedia.org/wiki/File:St._Nikolaus_auf_der_Kleinseite_Innenraum_2.jpg'],
    ['对照照片 · 帕尔科穹顶与八扇高窗','https://commons.wikimedia.org/wiki/File:St._Nikolaus_auf_der_Kleinseite_Kuppel.jpg'],
    ['对照照片 · 2024 年教堂之夜仰看穹顶与横臂','https://commons.wikimedia.org/wiki/File:Kostel_sv._Mikul%C3%A1%C5%A1e_na_Mal%C3%A9_stran%C4%9B_%E2%80%93_Noc_kostel%C5%AF_2024_02.jpg'],
    ['对照照片 · 石地拼接与长椅排列','https://commons.wikimedia.org/wiki/File:Prag-6490-Kleinseitner_Niklaskirche-Baenke_von_oben-2008-gje.jpg'],
    ['对照照片 · 西廊斜看双拱和南侧长椅','https://commons.wikimedia.org/wiki/File:Lascar_St._Nicolas_Cathedral_(4504593312).jpg'],
    ['对照照片 · 烛台近景','https://commons.wikimedia.org/wiki/File:Lascar_St_Nicholas_Cathedral_(4501479027).jpg'],
    ...prague
  ],
  tyn:[
    ['Elekes Andor · 灯球与泰恩双塔，00:08–00:16','https://commons.wikimedia.org/wiki/File:Old_Town_Square_(1).ogg'],
    ['Elekes Andor · 圣母柱与北侧街屋，00:08–00:16','https://commons.wikimedia.org/wiki/File:Old_Town_Square_(2).ogg'],
    ['布拉格市 · 老城广场的老照片与历史','https://virtualni.praha.eu/squares/old-town-square'],
    ['希尔楼两座砂岩坐像 · 1896 年','https://publicart.gavu.cz/stara-a-nova-doba/'],
    ['广场北侧的金斯基宫和市保险宫','https://prague.eu/cs/objevujte/staromestske-namesti/'],
    ['捷克镶嵌画资料库 · 火灾中的布拉格','https://ceskemozaiky.cz/zaznam/392'],
    ['老城圣尼古拉教堂 · 布拉格旅游局','https://prague.eu/cs/objevujte/chram-sv-mikulase-stare-mesto/'],
    ['南门石阶和柱像 · Jorge Láscar 实拍','https://commons.wikimedia.org/wiki/File:Lascar_Kostel_sv._Mikul%C3%A1se_(St._Nicholas_Church)_at_the_Old_Town_Square_(4501638535).jpg'],
    ['堂区 · 泰恩教堂平面与艺术品','http://tyn.cz/cz/index.php?modul=virtualni-prohlidka'],
    ['查理大学 · Peroutková 论文图 2、3，平面与四座门','https://dspace.cuni.cz/bitstream/handle/20.500.11956/40268/BPTX_2010_2__0_286546_0_109689.pdf?isAllowed=y&sequence=1#page=84'],
    ['捷克电视台 · 03:53 洗礼池，04:08 受难祭坛，04:43 路加祭坛','https://www.ceskatelevize.cz/porady/1126666764-toulava-kamera/221562221500010/'],
    ['同集实拍 · 05:03–05:33 第谷纪念碑，05:38–05:43 管风琴','https://www.ceskatelevize.cz/porady/1126666764-toulava-kamera/221562221500010/'],
    ['中殿拱顶与东侧高窗 · 实拍','https://commons.wikimedia.org/wiki/File:Praha_T%C3%BDn_Church_Interior_01.jpg'],
    ['东西轴线上的主祭坛与座席 · 实拍','https://commons.wikimedia.org/wiki/File:Praha_T%C3%BDn_Church_Interior_02.jpg'],
    ['泰恩学校骑楼及入口台阶','https://presbariery.cz/cz/kultura/kostely/item/9370-kostel-matky-bozi-pred-tynem'],
    ['14 号骑楼地面和中殿净高 · 步行图册第 3 页','https://hotel-pav.cz/files/PDF/prague-castle-walk.pdf#page=3'],
    ['西立面、高窗与屋脊 · 00:00.64–00:07.20',stock+'prague-czech-republic-czechia-12-mar-2023-close-up-shot-of-the-iconic-church-of-our-lady-before-tyn-located-in-the-old-town-square-of-prague-352561498'],
    ['老城广场与门前骑楼 · 00:09.70',stock+'prague-czech-republic-czechia-10-mar-2023-prague-old-town-square-staromestske-namesti-in-prague-featuring-a-traditional-market-and-the-imposing-church-of-our-lady-before-tyn-352561350'],
    ...prague
  ],
  bridge:[
    ['查理四世纪念碑 · 布拉格旅游局','https://prague.eu/cs/objevujte/socha-karla-iv/'],
    ['八角石座与四大学院 · 建造史和尺寸','https://egeon.cz/cile/899/pomnik-karla-iv-na-krizovnickem-namesti-v-praze?c=2781'],
    ['圣方济各堂与十字星骑士团','https://prague.eu/cs/objevujte/kostel-sv-frantiska-serafinskeho-z-assisi/'],
    ['布拉格点灯人的路线与灯数','https://prague.eu/cs/akce/lampar-na-karlove-moste/'],
    ['十字军广场 · 点灯实拍 00:05–00:07','https://commons.wikimedia.org/wiki/File:Lampar_Zazeh_Plynove_Lampy_Praha_2023.webm'],
    ['雪夜里的石栏和灯柱 · Juandev','https://commons.wikimedia.org/wiki/File:K%C5%99i%C5%BEovnick%C3%A9_n%C3%A1m%C4%9Bst%C3%AD,_2021,_%C3%BAnor_(003).jpg'],
    ['市政照明登记 · 坐标及设备类别','https://opendata-storage.praha.eu/EVM_verejne_osvetleni/Verejne_osvetleni_MHMP_dokumentace.html'],
    ['圣若望 · 2018 年修复档案第 9 至 14 页','https://www.ghmp.cz/wp-content/uploads/2022/07/priloha-c-1-podstavec-sochy-svateho-jana-nepomuckeho.pdf#page=9'],
    ['铜像、浮雕与五颗星 · 布拉格旅游局','https://prague.eu/en/objevujte/charles-bridge-karluv-most/'],
    ['中央铭板 · 实拍正面','https://commons.wikimedia.org/wiki/File:23.socha_sv._Jana_Nepomuck%C3%A9ho.jpg'],
    ...prague
  ],
  castle:[
    ['大教堂复活节鸣钟 · Gampe，2012 年','https://commons.wikimedia.org/wiki/File:Prague_st_Vitus_Easter_ringing_2012.ogg'],
    ['城堡广场八臂灯 · Aw58','https://commons.wikimedia.org/wiki/File:Praha%2C_Hrad%C4%8Dany%2C_kandel%C3%A1br%28Aw58%29.JPG'],
    ['圣乔治喷泉 · 方尖碑和偏心基座 00:11','https://www.youtube.com/watch?v=vaXyIuUi2E8&t=11s'],
    ['圣乔治喷泉 · 骑士与龙首 00:18','https://www.youtube.com/watch?v=vaXyIuUi2E8&t=18s'],
    ['布拉格喷泉档案 · 原址记录','https://prazskekasny.cz/kasna/fontana-se-sochou-sv-jiri'],
    ['布拉格城堡管理处 · 圣维特大教堂','https://www.hrad.cz/cs/prazsky-hrad-pro-navstevniky/navstevnicke-objekty/katedrala-sv.-vita-10262'],
    ['希尔伯特历史平面图 · 图 12','https://zamek-nebilovy.cz/publikace/metodika-stavebnehistorickeho-pruzkumu.pdf#page=81'],
    ['捷克科学院考古所 · 平面编号图 124','https://www.arup.cas.cz/wp-content/uploads/2020/05/CP_10_2009.pdf#page=79'],
    ['慕夏彩窗 · 圣维特大教堂实拍','https://commons.wikimedia.org/wiki/File:St._Vitus_Cathedral,_Mucha%27s_window.jpg'],
    ...prague
  ],
  milan:[
    ['走到铜门前 · 观察铭文和门槛 00:23','https://www.youtube.com/shorts/0eu-bo3uXxw'],
    ['大教堂官方播客 · 波利亚吉的铜门','https://www.youtube.com/watch?v=gdlv39LadRg'],
    ['1905 年立体照 · 美国国会图书馆','https://www.loc.gov/item/2020682947/'],
    ['2012 年 · 门垛浮雕与广场人群','https://commons.wikimedia.org/wiki/File:Primavera_a_Milano_(6929816000).jpg'],
    ['2016 年 · 主门南侧三维扫描','https://sketchfab.com/3d-models/fragment-of-milan-cathedral-dd95733ddb0e46039c211ec94d6eef5e'],
    ['2020 年 · 米兰市地形测量及标高','https://dati.comune.milano.it/dataset/ds2889_database-topografico-dbt-2020-shp'],
    ['官方平面图 · 西门外的八角刻线','https://www.duomomilano.it/wp-content/uploads/2024/01/Planimetria-Visitatori.pdf'],
    ['前庭花岗岩和洗礼堂 · 考古剖面','https://www.icomos.org/public/publications/seconda12.pdf#page=3'],
    ['圣若望洗礼堂 · 帕多瓦大学资料','https://tess.beniculturali.unipd.it/web/scheda/?recid=12326'],
    ['南北横厅祭坛 · 《米兰大教堂新年鉴》','https://re.public.polimi.it/retrieve/e0c31c08-fbb1-4599-e053-1705fe0aef77/2011_annaliduomo_completo.pdf#page=192'],
    ['《创造夏娃》 · 切拉诺的画稿与年代','https://www.duomomilano.it/cultura-e-arte/catalogo-opere/creazione-di-eva-cerano/'],
    ['大教堂营造处 · 维斯马拉与正门浮雕','https://artsandculture.google.com/story/le-porte-del-duomo-di-milano-veneranda-fabbrica-del-duomo-di-milano/pgVB_orJKWWQJg?hl=it'],
    ['米兰西立面 · 正面校准照片','https://commons.wikimedia.org/wiki/File:Milan-duomo-front-facade.jpg'],
    ['北侧廊 · 塔尔凯塔壁龛近照','https://commons.wikimedia.org/wiki/File:3346_-_Milano_-_Duomo_-_Edicola_Tarchetta_-_Foto_di_Giovanni_Dall%27Orto_-_6-Dec-2007.jpg'],
    ['意大利文化遗产目录 · 望向圣婴的圣母','https://catalogo.beniculturali.it/detail/Lombardia/HistoricOrArtisticProperty/4y010-06827_R03'],
    ['树下圣母与北侧三扇彩窗','https://commons.wikimedia.org/wiki/File:Mailand_Dom_Seitenaltar-20101024-RM-140119.jpg'],
    ['北横厅九联高窗 · 远景','https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Nord-Querschiff.jpg'],
    ['南横厅 · 圣若望与三面花窗','https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_S%C3%BCd-Querschiff_Altar_San_Giovanni_Bono_1.jpg'],
    ['圣若望礼拜堂尖拱 · 石雕与拱肋','https://commons.wikimedia.org/wiki/File:Duomo_transepto_derecho_03.JPG'],
    ['米兰大教堂官方影片 · 屋顶和西梯 00:19','https://www.youtube.com/watch?v=RF5JGgTAccY&t=19s'],
    ['西北石梯与阁窗 · 00:26','https://www.youtube.com/watch?v=RF5JGgTAccY&t=26s'],
    ['北面屋顶与尖塔 · 01:35','https://www.youtube.com/watch?v=RF5JGgTAccY&t=95s'],
    ['官方影片 · 西门、管风琴与穹顶 00:28','https://www.youtube.com/watch?v=RF5JGgTAccY&t=28s'],
    ['官方影片 · 七枝烛台和祭坛 01:05','https://www.youtube.com/watch?v=RF5JGgTAccY&t=65s'],
    ['意大利旅行俱乐部 · 教堂平面图 30、31','https://commons.wikimedia.org/wiki/File:Plan_of_the_Duomo_of_Milan_2005_-_Touring_Club_Italiano_GR_Milano%400155.tif'],
    ['管风琴官方短片 · 琴管、后廊石屏和圣坛','https://www.youtube.com/watch?v=s6kD0k0b6h4&t=18s'],
    ['南祭衣室门 · 官方修复记录与头部特写','https://www.duomomilano.it/nuovi-restauri-il-portale-della-sacrestia-meridionale/'],
    ['南祭衣室修复纪录片 · 大教堂营造处','https://www.youtube.com/watch?v=Z_IOFQ4d32I'],
    ['南祭衣室 · 清理前后影像集','https://commons.wikimedia.org/wiki/Category:Duomo_(Milan)_-_Southern_Vestry_portal'],
    ['从南回廊看唱诗席石屏 · 36:14','https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2174s'],
    ['北回廊石屏的转角 · 39:13','https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2353s'],
    ['南回廊实拍 · 木琴柜与天使 34:44','https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2084s'],
    ['北回廊实拍 · 两座琴柜 39:03','https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2343s'],
    ['两座古琴与两座现代琴柜 · 官网','https://www.duomomilano.it/cultura-e-arte/lorgano-del-duomo/'],
    ['唱诗席南侧浮雕 · 1871 年图册 XL','https://upload.wikimedia.org/wikipedia/commons/5/54/Il_duomo_di_Milano_rappresentato_in_sessantaquattro_tavole_illustrate_da_cenni_storici_ed_istruttivi_%28IA_gri_33125015575281%29.pdf#page=159'],
    ['特里武尔齐奥七枝烛台 · 历史线图','https://commons.wikimedia.org/wiki/File:Georg_Humann_-_leuchter_02.jpg'],
    ['北横厅烛台 · 底座兽足和浮雕','https://commons.wikimedia.org/wiki/File:IMG_6852_-_Duomo_-_Menorah_Trivulzio_-_Figure_base_-_Foto_Giovanni_Dall%27Orto_3-Mar-2007.jpg'],
    ['主祭坛与后殿花窗 · 00:01–00:22',altar+'349049517'],
    ['唱诗席与前方台阶 · 00:04',altar+'349049514'],
    ['回望正门与拱顶 · 00:01',altar+'349049523'],
    ['西门两层窗与石像 · 内侧实拍','https://commons.wikimedia.org/wiki/File:Duomo_di_Milano_-_Stained-glass_windows.jpg'],
    ['《圣母升天》 · 图样和尺寸','https://artsandculture.google.com/asset/maria-assunta-in-cielo-giovanni-battista-bertini/OwHPf5gpb4Zw5g?hl=it'],
    ['《圣嘉禄》 · 玻璃与铅条','https://artsandculture.google.com/asset/san-carlo-borromeo-vende-il-principato-d-oria-giuseppe-bertini/7gHvbhb7HvvN5g?hl=it'],
    ['海纳尔与上层三扇窗 · 教堂艺术档案','https://artsandculture.google.com/story/giovanni-hajnal-veneranda-fabbrica-del-duomo-di-milano/DwWRO34lHZa5LA?hl=it'],
    ['彩窗局部 · 抬头镜头',altar+'349049512'],
    ['彩窗与人物 · 00:01–00:20',altar+'349049507'],
    ['祭坛细部',altar+'349049520'],
    ['主祭台 · 构造与尺寸','https://artsandculture.google.com/story/GAUR_IwjxcrtKA?hl=it'],
    ['蒂巴尔迪的八柱圣幕与讲坛','https://artsandculture.google.com/story/pellegrino-pellegrini-detto-il-tibaldi-veneranda-fabbrica-del-duomo-di-milano/GAUR1JvjYtSXJw?hl=it'],
    ['管风琴 · 大教堂档案',archive+'art-and-culture/duomo-milano-organ/'],
    ['中央彩窗 · 图像与原始尺寸','https://corpusvitrearum.it/bivi/schede/Lombardia/Duomo/1_apocalisse.htm'],
    ['历史图册 · 平面、剖面与门户','https://commons.wikimedia.org/wiki/File:Il_duomo_di_Milano_rappresentato_in_sessantaquattro_tavole_illustrate_da_cenni_storici_ed_istruttivi_(IA_gri_33125015575281).pdf'],
    ['主青铜门 · 大教堂档案','https://artsandculture.google.com/asset/main-door-of-milan-duomo-0164/ygEykBSIi6dA6Q'],
    ['屋顶平台 · 大教堂档案',archive+'art-and-culture/the-terraces/'],
    ['广场街区 · 米兰市政测绘库','https://dati.comune.milano.it/dataset/ds2889_database-topografico-dbt-2020-shp'],
    ['广场嵌线与灯柱 · 00:01、00:22、00:34',stock+'aerial-drone-view-of-piazza-del-duomo-in-milan-italy-358300405'],
    ['屋顶近景与飞扶壁',stock+'milan-italy-16-july-2024-aerial-panorama-revealing-the-intricate-spires-ornate-rooftop-sculptures-and-flying-buttresses-crowning-the-duomo-di-milano-duomo-di-milano-milan-lombardy-italy-352690805'],
    ['南立面航拍 · Kmeel','https://www.pexels.com/video/drone-video-of-duomo-di-milano-cathedral-12498404/'],
    ['米兰理工 · 平面图、纵横剖面与结构史','https://re.public.polimi.it/retrieve/e0c31c0e-510a-4599-e053-1705fe0aef77/Cathedral%20of%20Milan-Structural%20History%20of%20the%20Load-Bearing%20System_11311-739413_Coronelli.pdf#page=3'],
    ['三色大理石与扇贝纹 · 大教堂营造处','https://artsandculture.google.com/story/il-pavimento-del-duomo-di-milano-veneranda-fabbrica-del-duomo-di-milano/igVxPbUw5ulZIg?hl=it'],
    ['侧廊花带与柱脚 · 实拍一','https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Langhaus_Fu%C3%9Fboden_1.jpg'],
    ['花带前的黑色花心 · 实拍二','https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Langhaus_Fu%C3%9Fboden_2.jpg'],
    ['彩色大理石铺地测绘图 · 伦巴第大区','https://www.lombardiabeniculturali.it/opere-arte/schede/4y010-23709/'],
    ['米兰理工 · 金圣母摄影测量图','https://www.sitech-3dsurvey.polimi.it/?page_id=2022'],
    ['官方建筑与艺术档案',archive+'art-and-culture/the-cathedral/'],
    ['教堂官方三维导览','https://3d.duomomilano.it/index-en.html'],
    ['圣嘉禄节画展 · 大教堂公告','https://www.duomomilano.it/liturgical/solennita-san-carlo-borromeo-2025/']
  ],
  fiore:[
    ['乔托钟楼现场录音 · Francesco Bini，2025 年','https://commons.wikimedia.org/wiki/File:Campane_della_cattedrale_di_firenze.ogg'],
    ['从街面仰看教堂正立面 · 实拍','https://commons.wikimedia.org/wiki/File:Santa_Maria_del_Fiore_facade.ogv'],
    ['圆顶与大理石外墙 · 00:03、00:16、00:29',stock+'aerial-drone-view-of-cathedral-of-santa-maria-del-fiore-in-florence-italy-showcasing-brunelleschis-iconic-dome-gothic-architecture-marble-facade-and-historic-cityscape-359136820'],
    ['《最后的审判》穹顶壁画 · 00:01、00:09、00:16',stock+'florence-italy-10-march-2024-the-last-judgement-frescoes-of-the-brunelleschis-dome-covering-3600-square-meters-at-the-florence-cathedral-cattedrale-di-santa-maria-del-fiore-tuscany-italy-352653632'],
    ['主教座堂博物馆 · 建筑与藏品','https://duomo.firenze.it/en/']
  ],
  agnese:[
    ['中央穹顶的壁画与鎏金 · 00:02、00:09、00:17',stock+'rome-italy-july-29th-2025-interior-dome-of-santagnese-in-agone-with-baroque-frescoes-golden-architectural-details-and-sacred-religious-artwork-in-historic-cathedral-352583458'],
    ['纳沃纳广场日景与石面',stock+'an-aerial-view-showcasing-the-beautiful-piazza-navona-located-in-the-heart-of-rome-italy-353255205'],
    ['纳沃纳夜色',stock+'aerial-view-of-piazza-navona-at-night-with-backlight-in-rome-italy-353086924']
  ],
  loreto:[
    ['从广场看两座圆顶与石面 · 00:06',stock+'street-scape-of-the-ancient-centre-of-rome-italy-santa-maria-di-loreto-and-trajan-column-walking-people-old-buildings-352443172'],
    ['两堂轮廓和图拉真柱',stock+'view-on-trajans-column-and-the-church-of-the-holy-of-mary-at-the-trajan-forum-rome-italy-352109183']
  ]
}
references.nome=[...references.loreto,['遗址与圣母圣名堂',stock+'basilica-ulpia-ruins-and-the-trajans-column-on-a-sunny-day-rome-italy-352001682']]
const notes={
  francis:'从查理大桥东端向左看，圆鼓座上是铜绿穹顶。走上门阶，沿黑白菱格进入十字交会处，仰头可以看见赖纳绘制的《最后的审判》。',
  salvator:'从查理大桥往东直走，门廊上的两列石像衬着双塔。跨过门廊的黑白石砖，进入克莱门特学院西端的圣救主堂。沿中殿望向祭坛，左手是讲道台，转身可见西廊管风琴。',
  milan:'从五扇西门进入，沿五条纵向空间走向八角交叉穹顶。留意四根更粗的中央柱、花形石材铺地与三面后殿高窗。北横厅的七枝烛台正对树下圣母像，南横厅主教像手持牧杖。圣嘉禄节的大幅油画可单独开关。屋顶可走中央屋脊、两侧上层与下层，共五条。两侧高廊向西可登折返石梯。回望西门能看到三联窗和门廊石像，最北窗的过曝区域还缺室内近照。',
  fiore:'乔托钟楼在正立面一侧。沿中殿仰望八角穹顶，切换到高处可近看瓦萨里和祖卡里绘制的《最后的审判》。',
  agnese:'弧形立面向内退让，钟塔分居左右。进入中央大厅，往下看铜鹰地栅，往上看《圣依搦斯升天》。',
  loreto:'方形砖砌底座向上过渡到鼓座和灯亭。入内可近看由八瓣穹顶画围合的中央空间。',
  nome:'和相邻的洛雷托圣母堂并列，两座圆顶分别建模。室内可见白色浮雕、金色线脚和椭圆形的中央空间。',
  bridge:'查理大桥横跨伏尔塔瓦河。沿东西向的石桥穿过两排雕像，西端经小城桥塔通向小城广场。可走到圣若望脚下，看中央的题铭和两侧的青铜浮雕。各组雕像使用实拍轮廓，侧面和背面按近似深度表现。',
  mala:'屋脊随小城的坡地升高，圣尼古拉教堂的铜绿圆顶在红瓦之间。切到帕尔菲宫，能看到朝花园开的老虎窗、红瓦与烟囱。最远的长焦镜头在精细城区之外，开始移动会回到河岸。',
  castle:'从第三庭院仰看南塔，再绕到双塔之间的西门入内。沿中殿往东走，抬头能看见交织的网肋，左侧的礼拜堂有慕夏的彩窗。',
  nicholas:'从电车弯轨抬头看，铜绿穹顶和方钟楼并排立在广场西侧。飞到东墙石栏前，能看清中央石像头上的星环和身后的两座小山墙。走到另一侧，可在圣三柱下仰望石像，再沿宫门的三道拱廊回到教堂西门。冬季三张照片保留了当时的雪线。',
  tyn:'泰恩教堂的双尖塔从广场东侧的街屋后面露出。广场另一侧可找老市政厅。进入广场东面的泰恩学校骑楼，沿通廊穿过院子，再上三级台阶就到西门。入内后，沿中殿走到右手的第谷纪念碑。'
}
export const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const external=(name,url)=>'<a class="link" rel="noopener noreferrer" target="_blank" href="'+escapeHTML(url)+'">'+escapeHTML(name)+icon('out')+'</a>'
export function bibliography(city,pilot){
  const {id}=pilot.state,links=references[id]||prague
  const p=city.indoor?null:pilot.centerHit(),{objects,removed}=city.prague.stats
  let spot=''
  if(p){
    const result=city.prague.lookup(p.x,p.z)
    const b=!city.original&&city.sites.find(s=>p.x>s.x+s.bounds[0]&&p.x<s.x+s.bounds[2]&&p.z>s.z+s.bounds[1]&&p.z<s.z+s.bounds[3])
    const parcel=city.original?-1:city.prague.sites.findIndex(([x,z,X,Z])=>p.x>=x&&p.x<=X&&p.z>=z&&p.z<=Z)
    const court=parcel===1?'佛罗伦萨主教座堂广场':parcel===2?'图拉真广场':parcel===3?'纳沃纳广场':'米兰主教座堂街区'
    if(b||parcel>=0)spot='<p>准星落在'+(b?.name||court)+'的移植区域。</p>'
    else if(Math.hypot(p.x-703.3,p.z+96.55)<5.1)spot=external('准星下方 · 圣母柱','https://prague.eu/en/objevujte/the-marian-column-mariansky-sloup/')
    else if(Math.hypot(p.x-689.3,p.z+135.2)<12.6)spot=external('准星下方 · 扬·胡斯纪念碑','https://prague.eu/en/objevujte/jan-hus-monument-pomnik-mistra-jana-husa/')
    else spot='<p>准星下方 · '+(result.layer==='bridge'?'桥梁':result.id?'建筑':'地表')+' '+escapeHTML(result.id||'')+'<br>'+result.lat.toFixed(6)+'° N &nbsp; '+result.lon.toFixed(6)+'° E'+(result.date?'<br>数据日期 '+escapeHTML(result.date):'')+'</p>'+external('查看此处的市政数据',result.url)
    if(!b&&parcel<0&&result.layer==='land'){
      const road=city.prague.roadEvidence?.(p.x,p.z)
      if(road){
        const line=road.id?'布拉格 '+road.district+' 区 · '+road.id+'<br>市政记录的主要材质为'+road.surface+'<br>':''
        spot+='<p><strong>'+road.name+'</strong><br>'+line+road.note+'</p>'
      }
    }
  }
  return '<h3>'+named[id].name+'</h3><p>'+notes[id]+'</p>'+spot+
    '<h3>实拍、图纸与馆藏</h3><small>在新标签页查看原始资料。部分影片提供带水印的预览。</small>'+links.map(([name,url])=>external(name,url)).join('')+
    '<h3>这座城市如何复原</h3><p>一单位按一米建立。布拉格城市数据收录 '+objects+' 个对象。为容纳五座意大利教堂，四片街区临时隐藏 '+removed+' 个对象，原貌模式可恢复。</p>'+
    '<p>布拉格沿用实景屋面与街道影像。近看时，弧瓦和石缝按当地照片补细节。屋面凸起按测绘高差拟合。路缘沿用市政测绘，在缺图的地方按街道类别估算。准星对准路面时，可查基础图层的边界和材质来源。</p><p>几何与贴图经过简化。局部屋面、墙背、石板拼缝、绘画位置和雕塑有估算或重复取样，未逐一实测。行人是带骨骼动画的三维旅客。傍晚与入夜是模拟灯光。</p>'+
    '<button class="pill" data-do="credit">照片、测绘数据与许可</button>'
}
