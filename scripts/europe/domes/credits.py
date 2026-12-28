"""Write an offline attribution list keyed to the deployed WebP files."""
from pathlib import Path
import json


HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2]/'web/europe/domes'


def license_link(label):
    if label == 'CC0':
        return 'https://creativecommons.org/publicdomain/zero/1.0/'
    if label == 'Public domain':
        return '来源页标注公有领域'
    if not label.startswith('CC BY'):
        raise ValueError(f'Add a license link for {label}')
    path = label.removeprefix('CC ').lower().replace(' ', '/')
    return f'https://creativecommons.org/licenses/{path}/'


def write_credits(out):
    photos = json.loads((HERE/'photographs.json').read_text())
    sheets = json.loads((HERE/'atlases.json').read_text())
    owners = {key: page for page, keys in sheets.items() for key in keys}
    if len(owners) != sum(map(len, sheets.values())):
        raise ValueError('A texture was assigned to multiple sheets')
    # Several source photos have two differently sized downloads.
    # Group details by the canonical source page and preserve the license
    # even when images sharing a sheet come from different photographers.
    sources, keys, files, labels = {}, set(), set(), set()
    for p in photos:
        info = (p['title'], p['author'], p['license'], p['page'])
        maps = sources.setdefault(info, {})
        if not all(info) or not p['page'].startswith('https://'):
            raise ValueError(f'Incomplete attribution for {p["id"]}')
        labels.add(p['license'])
        for key, _, _ in p['details']:
            if key in keys:
                raise ValueError(f'Duplicate texture {key}')
            keys.add(key)
            name = owners.get(key, key)
            filename = f'{name}.webp'
            if not (out/filename).is_file():
                raise FileNotFoundError(out/filename)
            files.add(filename)
            maps.setdefault(filename, []).append(key)
    if set(owners)-keys:
        raise ValueError(f'Missing credits for {sorted(set(owners)-keys)}')

    lines = [f'''意大利四座教堂与相邻街区
圣母百花大教堂 · 纳沃纳圣依搦斯堂 · 洛雷托圣母堂 · 圣母圣名堂

建模说明
本场景依据历史图纸、公开尺寸、地图、照片和影像重新绘制几何体，尺度以米为单位。未能实测的尺寸、不可见的立面及部分装饰采用估测或简化处理。

随场景提供的照片纹理
下列 {len(sources)} 项原作来自 Wikimedia Commons 和 Poly Haven，分为 {len(keys)} 个局部，存放于 {len(files)} 个 WebP 文件。方括号标出合并图集中对应的局部名称。
原作经过裁切、透视校正、缩放、调色、转码和三维表面投影。各局部改编件单独沿用所列原作的许可。美术原件与摄影作品权利归属见原始页面。
''']
    lines.extend(f'{label}  {license_link(label)}' for label in sorted(labels))
    for (title, author, license_id, url), regions in sources.items():
        names = [f'{name} [{", ".join(group)}]' if name[:-5] in sheets else name
                 for name, group in regions.items()]
        lines.extend(['', f'{title}  —  {author}  ·  {license_id}', ' / '.join(names), url])
    lines.extend(['', (HERE/'references.txt').read_text().rstrip(), ''])
    (out/'CREDITS.txt').write_text('\n'.join(lines))


if __name__ == '__main__':
    write_credits(OUT)
