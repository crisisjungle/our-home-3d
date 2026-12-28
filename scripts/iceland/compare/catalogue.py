"""Generate the offline source index, checking each file and named input."""

import json
import os
from html import escape as e
from pathlib import Path
from urllib.parse import urlparse

D = Path(__file__).resolve().parent
OUT = Path(os.environ.get("CAPTURE_ROOT", "/tmp/ai-runs/home/kirk-real")) / "watch"
OUT.mkdir(parents=True, exist_ok=True)
WEB = D.parents[2] / "web/iceland"
data = json.loads((D / "sources.json").read_text())
src = {str(v["id"]): v for v in data["sources"]}
assets = data["assets"]
outputs = [n for a in assets for n in a["outputs"]]
assert len(set(outputs)) == len(outputs)
assert {p.name for p in WEB.iterdir() if p.suffix in (".json", ".webp")} <= set(outputs)
for f in outputs:
    path = (D.parents[2] if f.startswith("scripts/") else WEB) / f
    assert path.is_file(), f
for g in assets:
    assert all(str(k) in src for k in g["source_ids"] + g.get("related_ids", []))
    for name in g["scripts"]:
        path = WEB / name[1:] if name.startswith("!") else D.parent / "reconstruction" / name
        assert path.is_file(), path
groups = [(title, list(map(str, ids))) for title, ids in data["categories"].items()]
stats = data["stats"]
fields = {p.name: json.loads(p.read_text())["count"] for p in WEB.glob("*-field.json")}
assert fields == stats["live_gaussians"] and sum(fields.values()) == stats["total_gaussians"]
assert stats["sources"] == len(src)
assert sum(v["comparison_only"] for v in src.values()) == stats["comparison_only"]
assert len({i for a, b in groups for i in b}) == len(src) == sum(len(b) for a, b in groups)


def anchor(u, s, more=False):
    if not u:
        return e(s)
    assert urlparse(u).scheme in ("http", "https")
    return f'<a href="{e(u)}" target="_blank" rel="noopener noreferrer">{e(s)}{(" ↗" if more else "")}</a>'


def jumps(kind, k, s):
    return f'<button class="jump" data-kind="{e(kind)}" data-id="{e(str(k))}">{e(str(s))}</button>'


def row(group, key, text, a, b, c):
    return f'<article id="{key}" data-gr="{group}" data-q="{e(text)}"><div>{a}</div><div>{b}</div><div>{c}</div></article>'


labels = {
    "34476928": "4K · 沿山体横移",
    "34476925": "4K · 山脚近景",
    "34476920": "4K · 升高看牧场",
    "34476924": "4K · 山脊横移",
    "32153148": "上瀑 · 分水岩与水雾",
    "13295821": "下瀑 · 落水点与白沫",
    "5254508": "瀑布与山体",
    "0806": "DJI 0806 · 河口与山体",
    "0809": "DJI 0809 · 农舍与步道",
    "0822": "DJI 0822 · 旧桥与栈道",
    "0828": "DJI 0828 · 停车区",
    "U-100": "U-100 · 观景台与步道",
}


def records():
    for n, (name, ids) in enumerate(groups):
        for key in ids:
            rec = src[key]
            rel = [
                (i, v)
                for i, v in enumerate(assets)
                if key in map(str, v["source_ids"] + v.get("related_ids", []))
            ]
            label = labels.get(key, rec["title"])
            author = rec["author"].replace("individual photographer unknown", "摄影者未署名")
            a = (
                f"<small>{name} · {e(key)} · {e(rec['usage'])}</small><h3>"
                + anchor(rec["source"], label, True)
                + "</h3>"
            )
            b = (
                e(rec["role"]).replace("。", "。<wbr>")
                + '<div class="rel">'
                + "".join(
                    jumps(
                        "a",
                        i,
                        Path(v["outputs"][0]).name
                        + (f" 等 {len(v['outputs'])} 项" if len(v["outputs"]) > 1 else ""),
                    )
                    for i, v in rel
                )
                + "</div>"
            )
            c = (
                e(author)
                + '<div class="lic">'
                + anchor(rec["license_url"], rec["license"])
                + "</div>"
            )
            if rec.get("attachment"):
                c += anchor(rec["attachment"], "原始附件", True)
            if rec.get("original_url"):
                c += anchor(
                    rec["original_url"],
                    "高程条带"
                    if key.startswith("strip")
                    else "SCL 分类 TIFF"
                    if rec.get("product")
                    else "原始航片 TIFF",
                    True,
                )
            for band, url in rec.get("reflectance", {}).items():
                c += anchor(url, {"nir": "B08 近红外", "green": "B03 绿光"}[band], True)
            if rec.get("terms") or rec.get("provider_terms"):
                c += anchor(rec.get("terms") or rec.get("provider_terms"), "平台条款", True)
            q = " ".join(
                [key, rec["title"], author, label, name, rec["usage"], rec["role"], rec["license"]]
                + [s for i, v in rel for s in v["outputs"]]
            )
            yield row(n, "s" + key, q, a, b, c)


def packages():
    for n, v in enumerate(assets):
        outputs = " ".join(v["outputs"])
        input_keys = list(map(str, v["source_ids"] + v.get("related_ids", [])))
        a = (
            f"<small>资源组 · {n + 1:02}</small><h3>"
            + "".join(f"<code>{e(k)}</code>" for k in v["outputs"])
            + "</h3>"
        )
        b = (
            e(v["method"])
            + '<div class="rel">'
            + "".join(
                jumps("s", k, k + " · " + src[k]["author"].split(",")[0].split(" (")[0])
                for k in input_keys
            )
            + "</div>"
        )
        if v.get("roles"):
            b = e(v["method"])
            for name, ids in v["roles"].items():
                b += (
                    '<div class="rel"><small>'
                    + e(name)
                    + "</small>"
                    + "".join(
                        jumps(
                            "s",
                            k,
                            str(k) + " · " + src[str(k)]["author"].split(",")[0].split(" (")[0],
                        )
                        for k in ids
                    )
                    + "</div>"
                )
        c = "<small>制作入口</small>" + "".join(
            f"<code>{e(s.lstrip('!'))}</code>" for s in v["scripts"]
        )
        if v["outputs"] == ["grass.webp"]:
            c += '<div class="lic">当前未导入</div>'
        if v.get("derivative_license"):
            c += (
                '<div class="lic">派生数据 · '
                + anchor("https://creativecommons.org/licenses/by-sa/4.0/", v["derivative_license"])
                + "</div>"
            )
        q = " ".join(
            [outputs, v["method"], *v["scripts"], *input_keys, *v.get("roles", {})]
            + [src[k]["author"] + " " + src[k]["license"] for k in input_keys]
        )
        yield row(-1, "a" + str(n), q, a, b, c)


earlier = []
for v in data["earlier"] + data["candidates"]:
    earlier.append(
        "<p>"
        + anchor(v["source"], v["title"], True)
        + " · "
        + e(v["author"])
        + " · "
        + anchor(v["license_url"], v["license"])
        + "<br>"
        + e(v["role"])
        + "。</p>"
    )
source_rows = "".join(records())
package_rows = "".join(packages())
filters = "".join(
    f'<button data-g="{n}">{title} <i>{len(g)}</i></button>' for n, (title, g) in enumerate(groups)
)
template = r"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>教会山与两级瀑布 · 素材索引</title>
<style>
:root{--paper:#f5f6f1;--ink:#18342f;--sub:#526862;--line:#d4ddd4;--spot:#045e56;--dot:#b64d26}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.68 ui-sans-serif,system-ui,"PingFang SC",sans-serif}
main{max-width:1210px;margin:auto;padding:0 5vw 70px}header{padding:44px 0 25px}small,.kicker{display:block;color:var(--sub);font:12px/1.5 ui-monospace,Menlo,monospace;letter-spacing:.02em}
.kicker{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.kicker span{display:flex;align-items:center;gap:10px}.kicker span:before{content:"";width:9px;height:9px;background:var(--dot);border-radius:50%}
h1{font:600 clamp(31px,4vw,50px)/1.3 "Songti SC",serif;letter-spacing:.01em;margin:26px 0 12px}p{max-width:810px;margin:.4em 0}p,details{color:var(--sub)}:focus-visible{outline:3px solid #c56842;outline-offset:3px}
button,input{font:inherit;color:inherit;cursor:pointer}button{padding:0;border:none;background:none}button:hover,a:hover{color:var(--dot)}
a{color:var(--spot);text-decoration-thickness:1px;text-underline-offset:3px;text-decoration-color:#7da29c}
nav{position:sticky;top:0;background:var(--paper);border-top:1px solid var(--ink);border-bottom:1px solid var(--line);display:flex;gap:15px;align-items:center;justify-content:space-between;padding:12px 0;z-index:1}
.views{display:flex;gap:20px;flex-shrink:0}.views button{font-size:16px;color:var(--sub)}.views .active{font-weight:600;color:var(--spot);text-decoration:underline;text-underline-offset:6px}
input{width:340px;max-width:100%;padding:8px 12px;line-height:1.4;border:1px solid #a9bcb4;background:#fff;border-radius:4px;cursor:text}
.filters{padding:16px 0;display:flex;flex-wrap:wrap;gap:5px}.filters button{font-size:14px;padding:3px 9px;border-radius:4px;border:1px solid transparent}.filters button:hover{border-color:#a9bcb4}.filters .active{background:var(--spot);color:white}
i{font:12px ui-monospace,monospace;opacity:.8}#summary{display:flex;justify-content:space-between;color:var(--sub);font-size:13px;padding:0 0 10px}#clear{text-decoration:underline;text-underline-offset:3px}
article,.head{display:grid;grid-template-columns:1fr 1.34fr .72fr;gap:28px;padding:19px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere;scroll-margin-top:90px}article>div{min-width:0}.head{border-top:1px solid var(--line);padding:8px 0;color:var(--sub);font-size:13px}
h3{font-size:16px;line-height:1.5;margin:6px 0 0;font-weight:550}h3 a{text-decoration:none}h3 a:hover{text-decoration:underline}
code{font:13px/1.65 ui-monospace,Menlo,monospace;display:block}h3 code{font-size:14px;font-weight:550}
article>div:last-child{font-size:14px}.lic{margin-top:4px}.rel{display:flex;gap:4px;flex-wrap:wrap;margin-top:7px}.jump{max-width:100%;font:12px/1.5 ui-monospace,monospace;text-align:left;overflow-wrap:anywhere;padding:4px 6px;background:#e6ebe4;border-radius:3px;color:#21554b}.jump:hover{background:#d7e5d9}
.rel small{width:100%;margin:4px 0 1px}details{margin:15px 0 0;font-size:14px}summary{cursor:pointer;font-weight:550;color:var(--spot)}#none{padding:40px 0}footer{margin-top:25px;font-size:13px;color:var(--sub)}
[hidden]{display:none!important}article.active{background:#ebefdf;box-shadow:0 0 0 7px #ebefdf}
@media(max-width:700px){header{padding:25px 0 15px}nav{flex-direction:column;align-items:stretch;gap:12px}input{width:100%}.filters{gap:2px}.filters button{font-size:13px;padding:4px}.head{display:none}article{grid-template-columns:1fr;gap:12px;scroll-margin-top:125px}.views{justify-content:space-between}article>div:last-child{color:var(--sub)}.lic{display:inline-block;margin:0 12px}article>div:last-child a{display:inline-block}}
</style></head><body><main>
<header><div class="kicker"><span>KIRKJUFELL · KIRKJUFELLSFOSS</span><time>2026.12.26 · 资料核对</time></div>
<h1>教会山与两级瀑布</h1>
<p>沿着山坡、农舍和河道，查找飞行场景所用的实拍、地形和材质。点击作品名打开出处，点击浅绿色标签在来源与游戏资源之间切换。</p>
<details><summary>这片山谷怎样建成？</summary>
<p>四段 Caio Cezar 的 4K 航拍用于地形、木屋、登山口、秋季低云的配准、测量或检查。另三段实拍用于瀑布形态和运动观察。模型同时用了高程格网、历年航片、2021 年正射测绘成果和多个地面机位。全景与同站照片不能都视为独立视角。</p>
<p>游戏在山体、上潭南岸、桥下分水岩、上瀑北壁、下瀑岩柱、南岸草檐下的岩体和南谷加载 [[gs]] 组共 [[gcount]] 个高斯。西坡的 123,140 个高斯只在离线优化时使用，游戏读取烘焙出的纹理。水流和水雾由程序计算，房屋和旧告示牌按观测制作。</p>
<p>南谷按 1975、1991、1993 年三对航片做立体匹配。四张用于优化坡面相对明暗，另两张参与机位和几何配准，只留出亮度对照。积雪山顶没有通过对照。搜索 survey-field 可查入选的四处坡面，搜索 gate-ground 可查出门后草地的实拍依据。步行线仅供游戏内使用。</p>
<p>上瀑共用的 nose.webp 下半部分成分水岩与苔墙，宽度分别占 7/9 和 2/9。上半部为北壁。搜“北壁取色”可查具体机位。前滩尖石用了 4 张照片测形，只有 84 号用来提取东面明暗。</p>
<p>下瀑南岸由 83、84、35、68 号测形。35 号黑白照不提供颜色，137 号用于这组高斯的评分和实景复查。岸边草丘另用 114 号雾天照片测形，83、84 号和无人机正射图补色。北脊岩头按历年航片和海面机位修正。2021 年无人机正射照片还用于坡顶颜色、草土边界和台阶位置。九道阶沿和地图记录相符，高差与背面由模型估计。</p>
<p>Hóp 选用 58 天卫星观测。丰水区域每格至少三天见水，泥地与草甸另做区分。另有 113 项候选未入选。山脚沟槽参考 1978、1983 和 1993 年八张航片。西侧山口积雪使用 2018 与 2026 年的两期卫星观测。2021、2022、2023 年告示牌外观不同，场景中的历史告示不代表当下通行条件。</p>
<p>水位、草色和季节覆盖跨越不同年份，遮挡面和未见立面含估计。[[total]] 条里有 [[checks]] 条只用于对照或校核。编号可代表一张图、一段视频、一个地理对象或一项数据。同一来源可在一处参与建模，在另一处仅作核对。制作脚本位于 scripts/iceland/reconstruction/ 及其父目录，渲染模块位于 web/iceland/。</p>
</details>
<details><summary>另列早期预览、极光和未采用资料</summary>
<p>以下资料仅保留取景或筛选记录，未计入主体条目。航片与高程条带的链接可能指向大文件。</p>[[earlier]]</details>
</header>
<nav><div class="views"><button data-v="s" class="active">按来源查 · [[total]]</button><button data-v="a">按资源查 · [[count]] 组</button></div>
<input type="search" aria-label="搜索索引" placeholder="搜作者、农舍、上瀑或文件名" id="q"></nav>
<div class="filters" id="filters"><button data-g="-1" class="active">全部</button>[[filters]]</div>
<div id="summary"><span aria-live="polite" id="n"></span><button id="clear" hidden>查看全部</button></div>
<section id="source"><div class="head"><span>作品与原始出处</span><span>实景用途与相关资源</span><span>作者与许可记录</span></div>[[source]]</section>
<section id="asset" hidden><div class="head"><span>资源与文件</span><span>如何处理与原始资料</span><span>脚本与说明</span></div>[[asset]]</section>
<div id="none" hidden>这个范围内没有匹配项。请换个词，或点「查看全部」。</div>
<footer>检索在本机完成。打开外部链接时才会访问来源网站。数字编号可对应一张照片或一段录像。旧航片为航测档案，原片分辨率较高。<br>原作许可见各来源页面。单独标明的派生数据许可对应项目的 THIRD-PARTY.txt。此页核对来源及用途，未独立测量场景的几何误差。</footer>
</main>
<script>
const el=id=>document.getElementById(id), q=el('q'), all=(s)=>Array.from(document.querySelectorAll(s))
let view='s', group=-1, selected=''
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const list={s:all('#source article'),a:all('#asset article')}
for(const a of all('article'))a.terms=clean(a.dataset.q)
function render(top=true){
  el('source').hidden=view!=='s';el('asset').hidden=view!=='a';el('filters').hidden=view!=='s'
  for(const b of all('[data-v],[data-g]')){const on=b.dataset.v?view===b.dataset.v:group===Number(b.dataset.g);b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
  let count=0
  const words=clean(q.value.trim()).split(/\s+/)
  for(const a of list[view]){
    a.hidden=selected?a.id!==selected:(group!==-1&&Number(a.dataset.gr)!==group)||words.some(w=>!a.terms.includes(w))
    a.classList.toggle('active',a.id===selected)
    if(!a.hidden)count++
  }
  el('clear').hidden=!(selected||group!==-1||q.value);el('none').hidden=count!==0
  el('n').textContent=(selected?'查看关联项 · ':'')+count+(view==='s'?' 条来源':' 组资源')
  if(top){const nav=document.querySelector('nav'); if(nav.getBoundingClientRect().top<1)window.scrollTo(0,document.querySelector('header').getBoundingClientRect().bottom+window.scrollY)}
}
function reset(){selected='';q.value='';group=-1}
for(const b of all('[data-v]'))b.onclick=()=>{reset();view=b.dataset.v;render()}
for(const b of all('[data-g]'))b.onclick=()=>{selected='';group=Number(b.dataset.g);render()}
for(const b of all('.jump'))b.onclick=()=>{reset();view=b.dataset.kind;selected=view+b.dataset.id;render(false);el(selected).scrollIntoView({block:'start'})}
el('clear').onclick=()=>{reset();render()}
q.oninput=()=>{selected='';render()}
render(false)
</script></body></html>"""
(OUT / "教会山·素材索引.html").write_text(
    template.replace("[[gs]]", str(len(stats["live_gaussians"])))
    .replace("[[gcount]]", format(stats["total_gaussians"], ","))
    .replace("[[count]]", str(len(assets)))
    .replace("[[total]]", str(len(src)))
    .replace("[[checks]]", str(stats["comparison_only"]))
    .replace("[[filters]]", filters)
    .replace("[[source]]", source_rows)
    .replace("[[asset]]", package_rows)
    .replace("[[earlier]]", "".join(earlier))
)
print(len(src), len(assets), len(outputs))
