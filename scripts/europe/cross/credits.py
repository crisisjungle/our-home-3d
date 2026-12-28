"""Generate the archive-readable attribution accompanying the monument."""
from materials import OUT, RECORDS

INTRO='''布拉格 · 十字军广场（Křižovnické náměstí）· 查理四世纪念碑
Pomník Karla IV. · Ernst Julius Hähnel

data base © IPR Praha
Prague Institute of Planning and Development
https://geoportalpraha.cz/en/data-and-services/open-data
CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/
市政正射影像和高程用于底座平面位置、转角与地面配准，未将正射图直接作为雕像纹理。

图像来源为 Wikimedia Commons。下列各项标明作者、原图页面和许可。
“材质”所列照片经裁剪、去除背景、透视校正、调色、混合和缩放，
投射至重建雕塑、铭文、雕花与石铺地。人物隐蔽侧面和背面为近似。
组合改编图集 figures.webp、reliefs.webp 及相应雕塑表面 figures.bin
按 CC BY-SA 4.0 分享。 https://creativecommons.org/licenses/by-sa/4.0/
原作与各张照片保留各自的授权。标“参照”的照片只用于观察与匹配。
原始文件地址、SHA-256 与详细用途见 scripts/europe/cross/photographs.json。
'''

def publish(output=OUT):
    lines=[INTRO]
    for key,row in RECORDS.items():
        role={'texture':'材质','observation':'参照'}[row['role']]
        lines.extend([f"{key} · {role} · {row['detail']}",
            f"{row['author']} · {row['license']} · {row['terms']}",row['page'],''])
    lines.extend(['历史及尺度参照',
        'https://prague.eu/cs/objevujte/socha-karla-iv/',
        'https://umenipromesto.eu/katalog/detail/1307/64?v=list',
        'https://www.archmap.cz/cs/objekt/1882',
        'https://www.turistika.cz/mista/pomnik-karla-iv-na-500letou-pamet-zalozeni-univerzity-v-praze/detail',
        'https://www.cokolivokoli.cz/79917-pomnik-karla-iv-na-krizovnickem-namesti-u-karlova-mostu-v-praze/',''])
    (output/'CREDITS.txt').write_text('\n'.join(lines),encoding='utf-8')

if __name__=='__main__':publish()
