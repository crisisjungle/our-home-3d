"""Package inspectable southern splats and their measurements outside Git."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import zipfile

import numpy as np
from validate_gs import unpack, verify
from splat import write_ply

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def check_ply(buf, expected):
    header, binary = buf.split(b'end_header\n', 1)
    assert header.startswith(b'ply\nformat binary_little_endian 1.0\n')
    assert ('element vertex %d\n' % expected).encode() in header
    a = np.frombuffer(binary, '<f4').reshape(expected, 17)
    assert np.isfinite(a).all()
    assert np.max(abs(np.linalg.norm(a[:,13:], axis=1)-1)) < 1e-5


def archive(folder, out):
    scores = read(folder/'display-validation.json')
    field = read(ROOT/'web/iceland/survey-field.json')
    verify(scores, field)
    total = sum(read(folder/(k+'-gs.json'))['centres'] for k in scores)
    text = f"""教会山 · 南谷三维高斯与测量记录

fitted 文件夹有四块原始拟合结果，共 {total:,} 个高斯。
display 文件夹有 {field['count']:,} 个基元，取自游戏解码后并贴合地形的绘制数据。
两组均为黑白底片估算的相对亮度。选一组使用，不要把两组叠在一起。
未通过复查的山顶 crown 没有加入。这里只含四片坡面，不含天空、瀑布、房屋或地面网格。
游戏按天气将这些细节混入三角网表面。单独在通用 3DGS 阅读器查看，外观与游戏有差异。

二进制小端 PLY，SH 0 阶。坐标 X 向东、Y 向北、Z 向上，单位米。
局部原点 WGS84 64.926214°N、23.312376°W，水平面为方位等距投影。
Z 采用局地对齐后的游戏高程。三轴为自然对数尺度，不透明度为 logit，四元数顺序 wxyz。
导入仅支持 Y 向上场景的工具时，请转换坐标系。不要用作测绘、导航或通行依据。

checks/display-validation.json 的每组双数值是相对亮度的平均绝对误差、相关系数。
ortho 是单期正射参考，full 是原始高斯，subset 是裁剪量化后用原高程，display 还贴合游戏地表。
7725 和 3391 仅从亮度训练中留出，参与了定位、检查和方案选择。
dz 是拟合中心和游戏中实际绘制中心的差，不能解释为实地误差。
film-check.json 用不同空间块检查立体点与高程栅格的对应。
heights-final.json 比较游戏地形和已用作输入的 DEM，两者不是独立测量。
陡壁、遮挡和不同年份的积雪都会造成偏差。三个年代的底片分别成对，没有跨年当成立体对。

资料来自冰岛 Náttúrufræðistofnun 与 PGC ArcticDEM。配准、重建、拟合与转换均为本项目处理。
底片索引及 SHA-256 见 sources/negatives.json，数据说明与许可见 sources/THIRD-PARTY.txt。
https://www.natt.is/en/resources/open-data/aerial-photos
https://creativecommons.org/licenses/by/4.0/
https://www.pgc.umn.edu/data/arcticdem/
"""
    out.parent.mkdir(parents=True, exist_ok=True)
    manifest = {}
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        dest = Path(tmp)/'south.zip'
        with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED, compresslevel=4) as z:
            def add(name, buf):
                manifest[name] = hashlib.sha256(buf).hexdigest()
                z.writestr(name, buf)

            add('先读我.txt', text.encode())
            add('sources/negatives.json', (HERE/'negatives.json').read_bytes())
            add('sources/THIRD-PARTY.txt', (ROOT/'THIRD-PARTY.txt').read_bytes())
            for k, v in scores.items():
                fit = read(folder/(k+'-gs.json'))
                samples = unpack(folder/(k+'.f32'))
                assert len(samples)==v['count'] and 0<samples[:,6].min()<=samples[:,6].max()<1
                path = Path(tmp)/(k+'.ply')
                write_ply(path, samples)
                for kind,src,n in [('fitted',folder/(k+'-gs.ply'),fit['centres']),('display',path,len(samples))]:
                    buf = src.read_bytes()
                    check_ply(buf,n)
                    add(f'{kind}/{k}.ply',buf)
            for k in ['display-validation','film-check','cover-stats','registration','parallax','m16','d26',
                      '3391','3392','7724','7725','crown-gs',*[n+'-gs' for n in scores]]:
                add('checks/'+k+'.json',(folder/(k+'.json')).read_bytes())
            add('checks/heights-final.json',(folder.parent/'heights-final.json').read_bytes())
            z.writestr('SHA256SUMS',''.join(f'{d}  {n}\n' for n,d in manifest.items()))
        with zipfile.ZipFile(dest) as z:
            for n,d in manifest.items():
                assert hashlib.sha256(z.read(n)).hexdigest()==d
        dest.replace(out)
    print(out, total, field['count'], len(manifest), 'verified')


if __name__=='__main__':
    archive(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve())
