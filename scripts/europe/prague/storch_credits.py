"""Attribution for the façade atlas and the independent comparison plates."""
import json
from storch_register import HERE,WEB,MEDIA

HISTORY="""布拉格老城广场南排 · Staroměstské náměstí 552/16–548/20 · Celetná 553/2
房号、山墙、檐口、窗轴与街道路面参照。IPR Praha 80848、80866、80892、80938、80997、80847。
市政建筑模型、2023 年实景表面与 2026 年航空影像 © IPR Praha，CC BY 4.0。
https://geoportalpraha.cz/en/data-and-services/open-data
https://creativecommons.org/licenses/by/4.0/

房屋、文保和修缮资料
552/16 Štorchův dům · Sudek Project
https://sudekproject.cz/storchuv-dum
551/17 U Kamenného beránka · Archmap
https://archmap.cz/cs/objekt/684
550/18 U Kamenného stolu · Trade Centre Praha
https://www.tcp-as.cz/nemovitosti/dum-u-kamenneho-stolu/
549/19 U Lazara · Prázdné domy
https://prazdnedomy.cz/domy/objekty/detail/3904-md-u-lazara
548/20 U Zlatého jednorožce · Archmap 与 NPÚ
https://www.archmap.cz/cs/objekt/1023
https://pamatkovykatalog.cz/dum-u-zlateho-jednorozce-15686762
553/2 Sixtův dům · NPÚ 与 MS Group
https://www.npu.cz/cs/novinky/60940-staromestsky-palac-u-sixtu-skryval-dosud-neobjevene-stredoveke-nastenne-malby
https://www.msgroup.cz/cs/novinky/nove-fotografie-hotelu-u-sixtu

Wikimedia Commons 实拍。原照经镜头纠正、透视配准或局部裁切、调色和拼接。
各完整对照照片保留原署名和许可。fronts.webp、courses.webp、pavement.webp 的改编材质按 CC BY-SA 4.0 提供。
沿街两段马赛克的中心、外沿和位置以 2023 年市政实景表面为准。砖缝使用布拉格铺地取样，外沿遮挡处为推算。
门前四座压重、店铺篷布和伞面按 2017 年夏季实拍。桌椅间距、遮挡的玻璃与墙面采用同一处邻近可见构件估计。
pitches.webp 的瓦坡、烟囱及翻修状态以 IPR Praha 2023、2026 年影像为准，登记的测绘数据及其改编依 CC BY 4.0 提供。
https://creativecommons.org/licenses/by-sa/4.0/
"""
USES={10:'A10 · 广场全景与临街山墙、窗饰、凸窗',19:'A19 · 咖啡座上方的窗与白色篷布',
      33:'A33 · 冬季无篷时的商铺、拱门和西侧视角',90:'V90 · 塔上俯拍，西向红瓦、老虎窗和烟囱',
      101:'SX1 · Celetná 东侧窗列与门楣',110:'SX10 · Celetná 东侧双扇门和铺地参照'}
def write():
    text=HISTORY
    for k,use in USES.items():
        p=MEDIA[k]
        text+='\n'+use+'\n'+p['date']+' · '+p['author']+' · '+p['license']+'\n'+p['source']+'\n'
        text+='https://creativecommons.org/licenses/by-sa/'+p['license'].split()[-1]+'/\n'
    data=json.loads((HERE.parent/'fabric.json').read_text())
    for key,what in [('sett0','广场子午线旁条石的局部纹理'),('stone0','小方石表面与石缝的局部纹理')]:
        p=data[key]
        text+='\n'+what+' · '+p['author']+' · '+p['license']+'\n'+p['page']+'\n'+p['terms']+'\n'
    text+="""
车道局部石块取自东面 605 号门前的实拍 · Tilman2007 · 2017-08-09 · CC BY-SA 4.0
https://commons.wikimedia.org/wiki/File:Praha_1,_Starom%C4%9Bstsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_605-13_20170809_002.jpg
https://creativecommons.org/licenses/by-sa/4.0/

2023-03-10 · L3 视频第 5 秒至第 7.5 秒，灯位 103979 的二次核验，仅保存取点坐标。
https://www.storyblocks.com/video/stock/prague-czech-republic-czechia-10-mar-2023-prague-old-town-square-staromestske-namesti-in-prague-featuring-a-traditional-market-and-the-imposing-church-of-our-lady-before-tyn-352561350
"""
    (WEB/'CREDITS.txt').write_text(text)

if __name__=='__main__':write()
