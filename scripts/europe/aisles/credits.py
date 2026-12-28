"""Regenerate the attribution included in the local/portable viewer."""
import json
from pathlib import Path
from urllib.parse import unquote

HERE = Path(__file__).resolve().parent
DEST = HERE.parents[2]/'web/europe/inside/aisles/CREDITS.txt'
TERMS = {
    'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
    'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
    'CC BY-SA 2.5 it': 'https://creativecommons.org/licenses/by-sa/2.5/it/',
    'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
    'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/',
    'Attribution': 'https://commons.wikimedia.org/wiki/Template:Attribution',
}
INTRO = """米兰主教座堂 · 侧廊花窗、双排祭坛及环廊

实拍经透视与曝光校正、分段裁切、拼接并投影至模型。以下各项分别注明作者、来源和原许可。照片原件及衍生图不对整个模型授予许可。各单独分区按原许可共享，涉及跨版本 CC BY-SA 拼接的分区采用 CC BY-SA 4.0。保留原作者署名及所有来源链接。
https://creativecommons.org/licenses/by-sa/4.0/

研究与定位用的图版和文字
Giuseppe Vallardi，Il duomo di Milano，1871，Getty Research Institute，PDF 第 58、59 页总平面，公有领域。
https://commons.wikimedia.org/wiki/File:Il_duomo_di_Milano_rappresentato_in_sessantaquattro_tavole_illustrate_da_cenni_storici_ed_istruttivi_%28IA_gri_33125015575281%29.pdf
Veneranda Fabbrica del Duomo di Milano · Google Arts & Culture 藏品卡及尺寸
https://artsandculture.google.com/partner/duomo-di-milano
Corpus Vitrearum Italia · duomo di Milano
https://corpusvitrearum.it/bivi/schede/Lombardia/Duomo/1_apocalisse.htm
Milano in fotografia · Duomo di Milano，逐跨作品与祭台定位
https://www.milanofotografo.it/SvagoCulturaDettagliBellezzeMilano.aspx?ID=135
Corpus dei disegni di architettura del Duomo di Milano · Sant’Agata、San Giuseppe 与成对祭坛
https://disegniduomomilano.it/disegni/detail/172/
Touring Club Italiano · Duomo
https://www.touringclub.it/destinazioni/milano/vedere/308338-duomo
Ministero della Cultura · Catalogo generale dei beni culturali，洗礼盆 0303268540，尺寸与材质，元数据 CC BY 4.0。
https://catalogo.beniculturali.it/detail/ArchaeologicalProperty/0303268540
https://creativecommons.org/licenses/by/4.0/
Corpus dei disegni di architettura del Duomo di Milano · Prospetto del battistero，1567 年合同与实际施工差异。
https://www.disegniduomomilano.it/disegni/detail/190/
Osvaldo Lissoni，Pellegrino Tibaldi, battistero · Lombardia Beni Culturali，参考柱径和各部比例。
https://www.lombardiabeniculturali.it/fotografie/schede/IMM-3a010-0008384/
Lombardia Beni Culturali · 墓碑轮廓与柱位对照，未分发档案图。
https://www.lombardiabeniculturali.it/fotografie/schede/IMM-3a230-0001635/
https://www.lombardiabeniculturali.it/fotografie/schede/IMM-3a010-0007266/
Lombardia Beni Culturali · Arcimboldi 纪念碑，1555 年立嘱。参考藏品目录及历史版画，未分发馆藏图片。
https://www.lombardiabeniculturali.it/architetture/schede/LMD80-00004/
https://www.lombardiabeniculturali.it/stampe/schede/H0110-12776/
南廊前五跨 · Ariberto、Visconti、历任总主教名录、Carelli、Vimercati。
意大利文化部 0303268537 · Ariberto 石棺整体尺寸。0303268541 · 十字架原件。元数据 CC BY 4.0。
https://catalogo.beniculturali.it/detail/ArchaeologicalProperty/0303268537
https://catalogo.beniculturali.it/detail/HistoricOrArtisticProperty/0303268541
Lombardia Beni Culturali · Visconti 石棺照片与版画。Web Gallery of Art · Vimercati 纪念碑，核对轮廓及部位。
https://www.lombardiabeniculturali.it/stampe/schede/H0110-12775/
https://www.lombardiabeniculturali.it/fotografie/schede/IMM-3a060-0000143/
https://www.lombardiabeniculturali.it/fotografie/schede/IMM-3a060-0000142/
Osvaldo Lissoni 摄 Carelli 石棺，核对侧端单龛圆拱与立像，未复制照片。
https://www.lombardiabeniculturali.it/fotografie/schede/IMM-3a010-0007165/
https://www.wga.hu/html/b/bambaia/various/vimerca1.html
Darafsh · 2016-06-27，Interior of the Duomo (157)，CC BY-SA 3.0。以第 155–157 幅的石缝与檐线校对第五跨位置。图中 313 年为米兰敕令年份，1888 年为布伦塔诺胜选的立面方案年份，均不表示纪念牌安装年份。
https://commons.wikimedia.org/wiki/File:Interior_of_the_Duomo_(157).jpg
https://creativecommons.org/licenses/by-sa/3.0/
V26 室外远景、V39 和 V38 下段为分格和颜色研究，未贴入以下参考照片。按 119 个主分区的 2,944 处色样推绘碎玻璃色块。室内 V26 另按馆藏窗图、1911 年画稿与安装照复原九幕故事，参见 borromeo 的署名与限制。
Veneranda Fabbrica del Duomo di Milano · V26，Vita di San Carlo Borromeo
https://artsandculture.google.com/story/vita-di-san-carlo-borromeo/wQWxHhJrYhhtLA?hl=it
Veneranda Fabbrica del Duomo di Milano · V38，Miscellaneous windows from the 15th–19th century
https://artsandculture.google.com/asset/miscellaneous-windows-from-the-15th-19th-century-various-artists/7gFr9mVMqe98Sw
Veneranda Fabbrica del Duomo di Milano · V39，Stories of David，Aldo Carpi，1939–1947
https://artsandculture.google.com/story/3gURvX4QV6kJJg
viaggiosottocasa · Le vetrate del Duomo。以现场仰拍交叉校核 V39 下部各层分格及色彩。
https://viaggiosottocasa.wordpress.com/2014/06/23/le-vetrate-del-duomo/
1786 年子午线 · Carlo Monti 复测报告，第 45、53–58 和 72 页。坐标、标高、入宫点与图样参考。
https://arass-brera.org/documenti/meridiana-del-duomo.pdf
https://museoastronomico.brera.inaf.it/meridiana-duomo-di-milano/
https://artsandculture.google.com/story/nwWRDYf_DI6XJw
现用铜线石带和五块星座石板的实拍来源见 meridian/CREDITS.txt。冬至摩羯座标牌据 Dall’Orto 实拍。天秤、白羊、射手和水瓶按现场照片与复测图重构，天蝎和双鱼仍只依据复测示意图。六块现由 meridian/tavolette.webp 提供，north.webp 中的旧图不再用于地面。白天模拟 2024 年 5 月 21 日太阳投影。

visconti.webp、lowGlass2.webp · V02 红石棺及最下排三格彩窗
取下列 Giovanni Dall’Orto 的 2007 年 3 月 IMG 6926、IMG 6927 和 12 月 3303，作裁切、透视矫正、拼接、反光分离和局部投影。右柱头用 3303，另对照 west.webp 已收录的 IMG 6928 局部。棺盖形体参考 Antonio Paoletti 的高位照片，SIRBeC IMM-3a060-0000143，照片 SUP-3a060-0000146。逐截面描出轮廓并估计高度，未收录馆藏底片或照片。
石棺前缘左侧为鹰，右侧为天使。角部的福音书作者象征参见 Gaetano Franchetti di Ponte，Storia e descrizione del Duomo di Milano，1821，第 97 页。ETH-Bibliothek Zürich，Rar 9279。
https://www.e-rara.ch/zut/download/pdf/12841445#page=104

lower-wall.webp · V01–05 南墙及踢脚
下列七幅实拍对应本表 west.webp 各跨的同名条目，原作者、原链接和原许可见各条。仅取纪念碑周围露出的石材，作遮罩、透视校正、亮度分离与跨视角对缝。摄影视野外和柱后沿用原有石纹，踢脚顶面顺接相邻石带。单张照片的亮斑经压缩，实拍不能确定光源位置。
V01 · Giovanni Dall’Orto，IMG 5464，2007-02-17。V02 · Giovanni Dall’Orto，IMG 6926，2007-03-08。
V03 · Marco Bonavoglia，Milano Vescovi。V04 · Carlo Dell’Orto，Duomo di Milano. La tomba di Marco Carelli。
V05 · Giovanni Dall’Orto，IMG 4550，2007-01-28。Darafsh，Interior of the Duomo (155)、(156)。
原石纹 ashlar.webp 取自 Dimitris Kamaras from Athens, Greece，Duomo di Milano (Basilica Cattedrale Metropolitana di Santa Maria Nascente) (30703770552)。遮挡处按各跨已知石缝高度调整纹理。
https://commons.wikimedia.org/wiki/File:Duomo_di_Milano_(Basilica_Cattedrale_Metropolitana_di_Santa_Maria_Nascente)_(30703770552).jpg
CC BY 2.0 · https://creativecommons.org/licenses/by/2.0/
以上贴图合成衍生物按 CC BY-SA 3.0 共享 · https://creativecommons.org/licenses/by-sa/3.0/

纹理来源 · Wikimedia Commons
"""


def section(manifest, group, filename):
    data = json.loads((HERE/manifest).read_text())
    out = [filename]
    supplied = set()
    for n, rec in data[group].items():
        keys = [i[0] for i in rec.get('plates', [])]
        if 'source' in rec:
            keys.append(rec['source'])
        keys += rec.get('detail', [])
        if not keys:
            continue
        out.append('V'+n.zfill(2)+' · '+rec['name'])
        for key in keys:
            item = data['sources'][key]
            supplied.add(key)
            name = unquote(item['url'].split('File:')[-1]).replace('_', ' ')
            author = item.get('attribution', item['author'])
            if key in ('sg12', 'sg30', 'ln12'):
                author = "Picture by Giovanni Dall'Orto, January 28 2007."
            if key in ('me0', 'me3'):
                author = "Picture by Giovanni Dall'Orto, January 13 2007."
            if key in ('ln5', 'ln6', 'ln7', 'ln8'):
                author = "Picture by Giovanni Dall'Orto, December 6 2007."
            if key == 'fo3':
                author = "Picture by Giovanni Dall'Orto, July 9 2007."
            if key in ('da302', 're2'):
                author = "Picture by Giovanni Dall'Orto, March 8 2007."
            out.extend((author+' · '+name, item['url'],
                        item['license']+' · '+TERMS[item['license']]))
        out.append('')
    assert supplied == set(data['sources']), supplied ^ set(data['sources'])
    return '\n'.join(out)


if __name__ == '__main__':
    sections = [INTRO, section('plates.json', 'windows', 'windows.webp · 室内正面、室外背面。下列为实拍区域，色样推绘区域见上文。'),
                section('altars.json', 'altars', 'altars.webp · 逐座祭台及环廊织物'),
                section('north.json', 'fittings', 'north.webp · 洗礼亭、墙面雕刻与子午线'),
                section('west.json', 'fittings', 'west.webp · 南廊前五跨纪念碑及名录')]
    DEST.write_text('\n'.join(sections))
