"""Mask the narrow wax-taper occlusions that have 3D replacements.

The chapel paintings are never completed from a different work. Where the
original is hidden, interpolate horizontally only between adjacent pixels
on the same source. Areas concealed by visitors and pews are not used.
"""
from bernardo_layers import unmask

# Each group is measured on the individual crop at the following width;
# the exact height honours the crop aspect ratio.
layers={
 'marzettiWall':(500,[
    (337,425,146,144,3,3),(348,424,173,167,2.8,2.9),(346,424,197,192,2.7,3.1),
    (346,425,313,307,2.8,3),(346,425,347,351,3.1,3.2),(343,426,367,369,3.2,3.4),
    (388,424,243,243,34,34)]),
 'croceWall':(440,[(331,403,44,40,3.8,3.7),(331,403,75,70,3.5,3),
                   (339,406,98,95,4.5,3.4),(342,407,187,187,3.9,3.4),
                   (338,403,217,218,4.1,3.4),(343,407,252,249,4,3.7)]),
 'croceReliquie':(350,[(451,614,51,51,3.4,3.4),(447,614,298,301,4.2,3.6)]),
 'rossetti':(336,[(446,589,56,54,4.6,4.1),(437,593,303,322,5.5,6.3)]),
 'carlo':(350,[(470,575,64,65,4.2,4),(466,575,164,166,4.2,4)]),
 'carloRays':(300,[(0,164,55,55,6.7,6.1),(164,201,55,55,25,27)])
}


def separate_loreto(images):
    stats={}
    for name,(width,strips) in layers.items():
        im=images[name]
        images[name],portion=unmask(im,[0,0,width,width*im.height/im.width],strips)
        stats[name]=round(portion*100,3)
    if 'laneL' in images:
        from loreto_stones import inlay
        images['laneL']=inlay(images['laneL'],images['stone'])
    return stats
