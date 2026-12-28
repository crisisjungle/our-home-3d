"""Write the in-package attributions, retaining links and original licences."""
from sources import OUT,RECORDS

SUMMARY='''布拉格 · 克莱门特学院圣救主教堂
Kostel Nejsvětějšího Salvátora v Klementinu · Křižovnické náměstí
西门廊、石雕、八角鼓座、双钟楼和北邻学院入口

data base © IPR Praha · Prague Institute of Planning and Development
https://geoportalpraha.cz/en/data-and-services/open-data
CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/
以市政建筑 81330 和 80023 的高度和边界定位，参照 2023 年摄影测量及夏季正射。
校正西面、檐部及屋顶构件。正射纹理沿用同一场景的 Prague 材质与图源。
详细说明和市政图层链接另见 web/europe/prague/CREDITS.txt。

Wikimedia Commons 照片与授权
标“材质”的照片经局部裁剪、轮廓追踪、投影、色调和尺度匹配，用于
carvings.webp、sculpted.webp、lime.webp 和 figures.bin。这四份组合改编资源依
CC BY-SA 4.0 分享。https://creativecommons.org/licenses/by-sa/4.0/
每张原图保留自身许可。标“参照”的照片只用于观察、形状或投影复核。
人物背侧、遮挡面与部分重复饰件为估计。照片拍摄时间不同。
各文件详细登记及校验值见 scripts/europe/salvator/photographs.json。
'''

def publish(directory=OUT):
    out=[SUMMARY]
    for key,r in RECORDS.items():
        kind={'texture':'材质','observation':'参照'}[r['role']]
        out.extend([f"{key} · {kind} · {r['detail']}",f"{r['author']} · {r['license']} · {r['terms']}",r['page'],''])
    out.extend(['历史与构件参照','https://www.farnostsalvator.cz/historie-farnosti',
        'https://www.archmap.cz/cs/objekt/1355',
        'https://prague.eu/cs/objevujte/kostel-nejsvetejsiho-salvatora/',''])
    (directory/'CREDITS.txt').write_text('\n'.join(out),encoding='utf-8')

if __name__=='__main__':publish()
