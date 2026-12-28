"""Check photograph inputs and attribution for the Salvator interior."""
from pathlib import Path
import sys,json
HERE=Path(__file__).resolve().parent
OUT=HERE.parents[3]/'web/europe/salvator/interior'
sys.path.insert(0,str(HERE.parent))
import sources
RECORDS=json.loads((HERE/'photographs.json').read_text())
sources.RECORDS=RECORDS
Photos=sources.Photos
pack=sources.pack

PAPER='https://staletapraha.cz/pdfs/pha/2023/01/03.pdf'
def credits(output=OUT):
    parts=['''圣救主教堂内堂 · Kostel Nejsvětějšího Salvátora v Klementinu

平面与建筑史
Filip Srovnal, Ke stavebním proměnám interiéru kostela Nejsvětějšího
Salvátora v pražském Klementinu. Staletá Praha 39, 2023, 1, pp. 76–91.
'''+PAPER+'''
图 9 为 Bedřich Wachsmann 1887 年 Plan A，NA SMP 2778/3。
参照图 7、10、11、12、14、15 复核祭台、铁栏和拱廊。未转载论文插图。
教区沿革 https://www.farnostsalvator.cz/historie-farnosti
西侧铁门与双头鹰的轮廓据 Akademická farnost Praha 2015 年大斋期展照片，
© Petr Neubert，图 popelec2015-skoda-151、17。仅测读比例，未收录原图及临时镜面作品。
https://www.farnostsalvator.cz/clanek/1909/postni-vytvarna-intervence-michala-skody-18-2----3-4--2015
管风琴下方西窗的横梃和拱券参考 Prague Classical Concerts 的教堂照片。
https://pragueclassicalconcerts.com/en/venues/st-salvator-church
从西廊核对台阶转角、红毯及弧形圣餐栏。仅作比例参考。
https://www.pragueticketoffice.com/venue/st-salvator-church-clementinum/
市政比例参照 data base © IPR Praha，CC BY 4.0。
https://geoportalpraha.cz/en/data-and-services/open-data
https://creativecommons.org/licenses/by/4.0/

Wikimedia Commons
材质经局部透视校正、裁切、调色、分层和曲面投影。
组合照片图集依 CC BY-SA 4.0 分享。
https://creativecommons.org/licenses/by-sa/4.0/
原片分别遵照下列许可。标为参照的原片仅用于观察和几何复核。
''']
    for key,r in RECORDS.items():
        kind='材质' if r['role']=='texture'else '参照'
        parts.extend([f"{key} · {kind} · {r['detail']}",
           r['author']+' · '+r['license']+' · '+r['terms'],r['page'],''])
    (output/'CREDITS.txt').write_text('\n'.join(parts),encoding='utf-8')

if __name__=='__main__':
    Photos().fetch()
    credits()
