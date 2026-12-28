"""Write attribution per derivative file. Do not combine source licences."""
import argparse
import json
from pathlib import Path
import vitus_art as art
import details_art
from collections import defaultdict

TARGET=art.WEB/'CREDITS.txt'
HEADER='圣维特内堂、旧市政厅与入口细部'
INFO='''
圣维特内堂、旧市政厅与入口细部
下列图片按原场所分别裁切、纠正透视、调整色调和亮度，局部提取轮廓、重复该处石材或转换为浅浮雕贴图。图片上被遮挡的面没有直接测量。下列每项的文件名省略 .webp 后缀，其影像衍生物沿用该项标示的原许可，保留署名、链接和修改说明。代码和市政数据另列。
'''
HISTORY='''
圣维特内堂历史、尺度与艺术品核对
· Prague Castle Administration https://www.hrad.cz/cs/prazsky-hrad-pro-navstevniky/navstevnicke-objekty/katedrala-sv.-vita-10262
· Prague City Tourism https://prague.eu/cs/objevujte/prazsky-hrad-katedrala-sv-vita-vaclava-a-vojtecha/
· Kamil Hilbert，历史平面图，NPÚ 图 12，PDF 第 81 页 https://zamek-nebilovy.cz/publikace/metodika-stavebnehistorickeho-pruzkumu.pdf#page=81
· Archeologický ústav AV ČR，图 124，PDF 第 79 页 https://www.arup.cas.cz/wp-content/uploads/2020/05/CP_10_2009.pdf#page=79
· 圣维特主教座堂，室内艺术品 https://www.katedralasvatehovita.cz/en/for-visitors/works-of-art/
· 北侧新总主教礼拜堂与慕夏彩窗 https://www.katedralasvatehovita.cz/aktuality/prvni-putovani-po-katedrale-roku-zavita-do-nove-arcibiskupske-kaple/
· 圣灵降临与末日审判 https://www.katedralasvatehovita.cz/aktuality/slavnosti-seslani-ducha-svateho-vyvrcholi-velikonocni-doba/
· 圣瓦茨拉夫礼拜堂受难组画 https://www.katedralasvatehovita.cz/aktuality/2919/
· 皇家祈祷席 https://www.katedralasvatehovita.cz/aktuality/kralovska-orator-soukromy-prostor-pro-ty-nejmocnejsi-z-kralovstvi/
· 圣若望·内波穆克银墓 https://www.katedralasvatehovita.cz/aktuality/stribrny-nahrobek-svateho-jana-nepomuckeho-i-dil/

布拉格旧市政厅天文钟结构与比例校核
· Prague City Tourism https://prague.eu/cs/objevujte/staromestska-radnice-s-orlojem/
· Pražský orloj，天文盘 https://www.orloj.eu/cs/astro_cifernik.htm
· Pražský orloj，Mánes 日历盘 https://www.orloj.eu/cs/orloj_manes_kalendar.htm

查理桥桥门与海关楼
· 老城桥门，Prague City Tourism https://prague.eu/cs/objevujte/staromestska-mostecka-vez/
· 小城桥门，Prague City Tourism https://prague.eu/cs/objevujte/malostranske-mostecke-veze/
· 拱墙与双塔 https://karluvmost.nasepamatky.cz/veze.php
· Mostecká 56/1，Atlas české architektury https://archmap.cz/cs/objekt/1503
· 查理桥博物馆，灰色与带粉色花岗岩铺地 https://www.muzeumkarlovamostu.cz/cz/historie/karluv-most
· 两座桥门按原墙站位、文献和实拍估算拱高、槽线与内侧厚度。老城桥门拱顶彩绘未完整获得。小城门的两把遮阳棚按 2023 年市政扫描显示。桥面与海关楼前石料局部重复。
小城圣尼古拉教堂 · Kostel sv. Mikuláše na Malé Straně
· 上列影像分别校正透视、裁切、调色，按相应曲面展开，局部提取轮廓、近似浮雕与同处石材纹理。kracker 中殿拱顶取上列两张具名原图拼接，其影像衍生物依 CC BY-SA 4.0 发布。profiles.bin 分别收录 northOne、northTwo、southOne、southTwo、urn0、urn1、westBishop、basil 八件浮雕的近似厚度，每段 3,105 字节，各段沿用对应同名图像的署名和许可。下列平面、全景与影片只用于比对，未嵌入其画面。
· 教堂官网 https://www.stnicholas.cz/en/about-the-church/
· Prague City Tourism https://prague.eu/cs/objevujte/kostel-sv-mikulase-mala-strana/
· Dientzenhofer 家族建筑档案 https://www.dientzenhofers.cz/en/domy/estates/detail/19-praha-kostel-sv-mikulase-na-male-strane
· Lucie Přibylová，Iluze v barokním prostoru，查理大学，2016 年。第 49 页图 25 转引 Ivo Muchka 平面图，第 54–61 页为中殿和侧堂 https://dspace.cuni.cz/bitstream/handle/20.500.11956/73564/130174103.pdf?sequence=1#page=49
· Maria Anderegg-Tille，Die Schule Guarinis，ETH，1962 年，拱顶构造示意图 https://www.research-collection.ethz.ch/server/api/core/bitstreams/28b021f4-7121-4f31-8e4d-5d729bdff5db/content#page=72
· Godefroy Dang Nguyen，现状平面 https://www.la-vie-au-grand-art.com/medias/files/st-nicolas-prague.pdf#page=6
· PragueOut，侧堂和祭坛 https://www.pragueout.cz/muzeum/kostely-saly-sine/chram-sv-mikulase
· Přes bariéry，西侧访客入口 https://www.presbariery.cz/cz/component/content/article/13-objekty/nabozenske-stavby/12212-kostel-sv-mikulase-na-male-strane?Itemid=715
· Martin Broomfield，内堂全景 https://www.360cities.net/en/image/the-church-of-saint-nicholas-1-prague
· Eugene Orlov，堂外全景 https://www.360cities.net/en/image/prague-mala-strana-church-of-st-nicholas
· MACK TRAVELS - EXPERIENCE LIFE，实景步行片，00:52、00:58、01:18、01:59、02:14、06:42、11:13、11:43–11:53、12:02–12:14 https://www.youtube.com/watch?v=RAsr1oSROjA
'''
LICENSES={
    'Unsplash License':'https://unsplash.com/license',
    'Public domain':'https://creativecommons.org/publicdomain/mark/1.0/',
    'CC0':'https://creativecommons.org/publicdomain/zero/1.0/',
}


def link(license):
    if license in LICENSES:return LICENSES[license]
    mark,code,version=license.split()
    if mark!='CC' or code not in ('BY','BY-SA'):raise ValueError(license)
    return f'https://creativecommons.org/licenses/{code.lower()}/{version}/'


def inventory():
    result={}
    def record(name,key,a,kind='image',scale=1.,quality=93):
        if name in result:raise ValueError(name)
        result[name]=key
    # Exercise every measured crop and check that all named derivatives
    # still have a matching photographic source and license.
    art.add=record
    art.finish=lambda:None
    rooms=[]
    art.stone()
    art.paving()
    art.glass()
    art.decor()
    rooms.append(('圣维特主教座堂内堂 · vitus/data/',result,art.SOURCE,'vitus_media.json',art.WEB/'vitus/data'))
    result={}
    details_art.build(art.WEB/'details')
    rooms.append(('旧市政厅、老城广场、桥门、海关楼与圣维特西门 · details/',result,art.SOURCE,'details_media.json',art.WEB/'details'))
    book=json.loads((art.HERE/'nicholas_media.json').read_text())
    images={k:r['sources'] for k,r in book['textures'].items()}
    rooms.append(('小城圣尼古拉教堂 · nicholas/data/',images,book['photographs'],None,art.WEB/'nicholas/data'))
    return rooms


def main():
    flags=argparse.ArgumentParser()
    flags.add_argument('--prune-manifest',action='store_true')
    opt=flags.parse_args()
    result=TARGET.read_text().split(HEADER)[0].rstrip()+'\n'+INFO
    licenses=set()
    body=''
    for label,crops,assets,filename,folder in inventory():
        body+='\n'+label+'\n'
        grouped=defaultdict(list)
        for name,k in crops.items():
            if not (folder/(name+'.webp')).is_file():raise FileNotFoundError(name)
            for key in k if isinstance(k,list) else [k]:
                grouped[key].append(name)
        for key,names in grouped.items():
            row=assets[key]
            if not row['author'] or not row['source'].startswith('https://'):raise ValueError(row)
            licenses.add(row['license'])
            body+=f"· {row['author']} · {row['license']} · {', '.join(names)}\n{row['source']}\n"
        if opt.prune_manifest and filename:
            selected={k:v for k,v in assets.items() if k in grouped}
            (art.HERE/filename).write_text(json.dumps(selected,ensure_ascii=False,indent=1)+'\n')
        print(label,len(crops),'textures from',len(grouped),'photographs')
    for license in sorted(licenses):
        result+=f'{license} · {link(license)}\n'
    TARGET.write_text(result+body+HISTORY)


if __name__=='__main__':
    main()
