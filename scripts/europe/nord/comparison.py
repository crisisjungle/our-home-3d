"""Independent plate cameras. Preserve the horizontal shift, vertical
shift and roll in the web renderer, and report the pinhole residual."""

import json
import numpy as np
from archinto import axes, here

sources = json.loads((here / "sources.json").read_text())
survey = json.loads((here / "survey.json").read_text())


survey["views"].update(json.loads((here / "memorial.json").read_text())["views"])


def pair(tag, key, title, read, detail=""):
    tag += ".jpg"
    src = sources[tag]
    frame = src["frame"]
    w, h = frame
    row = survey["views"][tag]
    c = np.array(row["pinhole"])
    target = c[:3] + axes(c[3:6])[0] * (1.83 if "reprojection" in row else 8.14)
    fov = round(np.rad2deg(2 * np.arctan(h * 0.5 / c[6])), 6)
    if "reprojection" in row:
        stat = (
            "先以 12 条横向线和 6 条纵向线校正铭牌，再从校正面反求相机。尺寸和相对祭坛的前后位置仍为推算。"
        )
    else:
        stats = []
        for k, name in [("altar", "祭坛与周围"), ("leads", "彩窗")]:
            if k in row:
                q = row[k]
                if key == "filippoArchinto":
                    name = "纪念碑"
                stats.append(f"{name} {q['count']} 点为 {q['threeRms']:.2f} 像素")
        stat = f"按 {w} × {h} 原图估计相机。透视相机重投影的均方根偏差，" + "，".join(stats) + "。"
    scale = min(1.0, 1170 / w, 1312 / h)
    return dict(
        key=key,
        title=title,
        read=read,
        photo=src["photo"],
        credit=dict(author=src["author"], license=src["license"], page=src["url"]),
        frame=[round(w * scale), round(h * scale)],
        options=dict(
            camera=dict(eye=c[:3].round(7).tolist(), target=target.round(7).tolist()),
            **({"hideExhibition": True} if key == "sienaLight" else {}),
            roll=round(c[5], 8),
            shift=round(1 - 2 * c[8] / h, 8),
            hShift=round(1 - 2 * c[7] / w, 8),
            fov=fov,
            stat=stat + detail,
        ),
    )


def make():
    return [
        pair(
            "da261-960",
            "archintoBay",
            "阿尔钦托家族礼拜堂 · 从花砖看向祭坛",
            "从大花心往前看，木门在祭坛左侧。抬头对比石窗台和四道窗格，中间的窗梃偏在祭坛中轴的左边。",
            "机位向右移了约 27 厘米以避开柱脚。地砖和铭牌边缘经过延展。",
        ),
        pair(
            "da259-1280",
            "archintoFar",
            "北横厅 · 哥特式祭坛全景",
            "两边浅色石像之间是金色龛像，右侧另有一座小壁龛。照片中的长椅和访客遮住了祭桌下半部。",
            "长椅和临时陈设尚未逐件重建。",
        ),
        pair(
            "arc6-1280",
            "archintoTable",
            "祭桌、浅色石阶和两扇木门",
            "从木门上沿看向祭桌边缘。十字图案左右各有一个圆饰，桌面前缘垂着白色织物。",
            "台阶进深由多幅照片估计。",
        ),
        pair(
            "da262-1280",
            "archintoThree",
            "圣热罗尼莫、锡耶纳的圣加大肋纳与圣奥古斯丁",
            "从左侧的石刻十字望向中间的红心，再看右侧主教披风。三座龛的深浅不同，中央还有一道玻璃。",
            "机位稍向右避开柱脚。人物以实拍正面和轮廓近似体积，侧背面未测。",
        ),
        pair(
            "da263-960",
            "archintoCarvings",
            "成排小像与下层六尊浮雕",
            "看镂空石花饰旁一层层的小像。最下方三个浅龛各有两尊浮雕，中间一对分列四叶纹两旁。",
            "为避开柱脚，机位向右移约 9 厘米。凸起深度为估计。",
        ),
        pair(
            "arc5-1280",
            "archintoGilding",
            "金色椭圆龛与两侧石龛",
            "看椭圆内圈的鎏金边和蓝色星空。两侧的圆龛向内弯，三座龛上方都有真正开孔的花格。",
            "小像细节依照片投影，背面无图。",
        ),
        pair(
            "sg63-1920",
            "sienaLight",
            "锡耶纳的圣加大肋纳 · 四联窗",
            "从下往上，先是圣母生平，穿过中间高低错落的花格，才是锡耶纳的圣加大肋纳。顶部圆花窗有五个小圆。",
            "全窗采用目录高 22.19 米、宽 3.86 米。格角误差不涵盖人物彩绘和顶部花饰。",
        ),
        pair(
            "bur3-960",
            "archintoSlab",
            "朱塞佩·阿尔钦托 · 地面墓铭",
            "看盾徽下方九行字迹。原片有一道暗影压住末三行，对照时可读最后一行 SPEM IN PRECE VESTRA。",
            "盾徽中心取自同一摄影者的近景。照片外的窄石边由相邻纹理续接。",
        ),
        pair(
            "fil9",
            "filippoArchinto",
            "菲利波·阿尔钦托 · 石龛半身像",
            "转身面向西墙。两根带红色斑纹的石柱夹着半圆龛，主教下颌的胡须压在披肩上方。两侧天使面向不同的方向。",
            "前景烛台按 2007 年 1 月实拍设置。烛台挡住的字和下方碑文仍待核对，石像及烛台进深均为估计。",
        ),
    ]


if __name__ == "__main__":
    (here / "pairs.json").write_text(json.dumps(make(), ensure_ascii=False, indent=2) + "\n")
