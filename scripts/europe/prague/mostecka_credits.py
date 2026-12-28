"""Create an independent notice so it is always available in the offline view."""
from collections import defaultdict
import json
from pathlib import Path

HEADER="""布拉格小城 · Mostecká 街，查理桥小城桥塔至小城广场方向

测绘与史料
· 城市模型、地形三角网、2023 三维实景网格与正射图均沿用布拉格主模块的测绘来源和投影，data base © IPR Praha，CC BY 4.0。墙线和相邻屋面取原位数据。装饰、窗洞和路缘厚度按现场照片估算。
https://geoportalpraha.cz/en/data-and-services/open-data
https://creativecommons.org/licenses/by/4.0/
· 地址与门牌交叉核对，ČÚZK RÚIAN
https://ags.cuzk.gov.cz/arcgis/rest/services/RUIAN/MapServer/1
· 路灯登记坐标，Hlavní město Praha，Veřejné osvětlení MHMP，2026-06-30 exportVO.csv，180305–180317、180320–180327、101210–101211、106281–106286。公开目录标示该表不含受版权保护的作品、数据库特别权或个人资料。灯型与支架依照片近似，夜间亮度为模拟值。
https://lkod.cz/catalog/praha/datasets/https%3A%2F%2Fapi.lkod.cz%2Flod%2F03bdf7d6-a255-4e22-83f9-4b17b6822602%2Fcatalog%2Fb9bcb692-cb3a-4fa8-b5fe-506fc8dbc6af
https://opendata-storage.praha.eu/EVM_verejne_osvetleni/Verejne_osvetleni_MHMP_dokumentace.html
https://opendata-storage.praha.eu/enoproxio/Verejne_osvetleni_MHMP.zip
· 供灯承包商 ELTODO 对历史街区灯型的记录
https://www.eltodo-osvetleni.cz/reference/zvysovani-atraktivity-mest-a-obci/plynove-osvetleni-historickeho-jadra-prahy/
· Atlas české architektury，现 53/4 由原 53 与 54 两幢街屋合并，保留两幅独立门面
https://archmap.cz/cs/objekt/588
https://pamatkovykatalog.cz/dum-u-cerneho-medveda-15674343
· Praha 1，街道沿革
https://www.praha1.cz/mestska-cast/o-mestske-casti/ulicnik/
· Stará Praha，历史街景图版
https://www.starapraha.cz/pohlednice-praha-mostecka.php
· Česká televize，Z metropole，Mostecká ulice 分栋记录
https://www.ceskatelevize.cz/porady/10116288835-z-metropole/13103-mostecka-ulice/
· Česká televize，Z metropole，Saský dům，220411058230047 第 803179 段。分别重放片头 0–11 秒、入口 35–52 秒、回望街道 289–299 秒。取 6.321 秒和 289.279 秒校准相机。未采用电视画面作纹理。
https://www.ceskatelevize.cz/porady/10116288835-z-metropole/220411058230047/cast/803179/
· Kino 64 U Hradeb 影院沿革及 Praha 1 资料
https://www.kino64uhradeb.cz/
https://www.praha1.cz/app/uploads/2019/01/KATALOG2004.pdf#page=25
· Malostranská záložna 转角楼
https://www.akantart.cz/dnld/katalog_AKANTART.pdf#page=20
· 同广场另一面拱廊的照明实拍，供 106281–106286 垂灯外形类比，未使用该图像像素
https://commons.wikimedia.org/wiki/File:Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD,_podloub%C3%AD.jpg
· Wanderlust Travel Videos，Prague, Castle to Charles Bridge。东行步行影像，取 15:20、15:53、16:08、16:10、16:23、16:29、16:36–16:39、16:54–16:56、17:13–17:17 校验街廓、店门、照明、巷口与桥塔，游戏路线反向。影片和史料仅供比对，没有嵌入。
https://www.youtube.com/watch?v=u-koFF7Zps0&t=920s

Mostecká · 现场照片和材质衍生物
每项为原照片作者、原许可、衍生文件名（省略 .webp）和原图详情页面。图片分别经裁切、透视校正、调色，部分按现场立面拼接或取同处铺地样本重复使用。车辆和行人遮挡的部分沿原门框、墙脚延展，个别招牌、标杆与铺面为照片拍摄时期的外观。house2east、house3、house7、house15、lane3、house21、house26、house28 和 cafe 的多图拼接以 CC BY-SA 4.0 发布，其中 lane3、house21、house26、house28 还取用了本页所列 IPR 2023 三维实景网格，其余影像衍生物各自沿用所列原许可。U0 为 271/2 东端的实景贴图提供三层窗框、拱肩和勒脚，合成表面按 CC BY-SA 4.0 发布。所列影像许可不涵盖代码。
"""
HERE=Path(__file__).resolve().parent
FOLDER=HERE.parents[2]/'web/europe/prague/mostecka'


def write(book,folder=FOLDER):
    by_image=defaultdict(list)
    links=set()
    for name,row in book['textures'].items():
        if not (folder/(name+'.webp')).is_file():raise FileNotFoundError(name)
        keys=row['sources']
        for key in keys if isinstance(keys,list) else [keys]:
            by_image[key].append(name)
    # These are derived directly from the dated source by roofline/stones16.py.
    for name in ('gelato','signBack','road16','quarter16'):
        if not (folder/(name+'.webp')).is_file():raise FileNotFoundError(name)
        by_image['e2'].append(name)
    by_image['u0'].append('272/1 屋顶瓦垄与 271/2 东端三扇窗')
    for k in book.get('comparisons',[]):by_image[k].append('校准与对照 '+k.upper())
    body=''
    for key,names in by_image.items():
        r=book['photographs'][key]
        lic=r['license']
        if lic=='Public domain':
            url='https://commons.wikimedia.org/wiki/Template:PD-self'
        elif lic=='CC0':
            url='https://creativecommons.org/publicdomain/zero/1.0/'
        else:
            prefix,code,version=lic.split()
            if prefix!='CC' or code not in ('BY','BY-SA'):raise ValueError(lic)
            url=f'https://creativecommons.org/licenses/{code.lower()}/{version}/'
        links.add(lic+' · '+url)
        body+=f"· {r['author']} · {lic} · {', '.join(names)}\n{r['source']}\n"
    (folder/'CREDITS.txt').write_text(HEADER+'\n'.join(sorted(links))+'\n\n'+body)


if __name__=='__main__':
    write(json.loads((HERE/'mostecka_media.json').read_text()))
