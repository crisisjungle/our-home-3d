"""Finish the Fiore inlays in source space, before atlas packing.

No frame from either film is embedded. The position of each inked joint
in the three central fields comes from RP-P-OB-39.191. The inserted stone
samples come from the very same floor, not an unrelated marble library.
Use one coplanar image per field. Stacking coloured discs at millimetre
intervals caused depth flicker from the choir gallery.
"""
from math import cos, sin, pi, tau
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def remap(pic, u, v):
    """Bilinear lookup in the already rectified photographic patch."""
    a = np.asarray(pic)
    x = np.clip(u*pic.width-.5,0,pic.width-1.001)
    y = np.clip(v*pic.height-.5,0,pic.height-1.001)
    i,j = x.astype(np.int32), y.astype(np.int32)
    e,f = (x-i).astype('f')[...,None], (y-j).astype('f')[...,None]
    top = a[j,i]*(1-e) + a[j,i+1]*e
    bottom = a[j+1,i]*(1-e) + a[j+1,i+1]*e
    return top*(1-f)+bottom*f


def albedo(raw, gain=1, sharpen=0):
    a = Image.fromarray(np.uint8(np.clip(raw*gain+.5,0,255)))
    if sharpen:
        a = a.filter(ImageFilter.UnsharpMask(radius=1.65,percent=sharpen,threshold=4))
    return a


def grid(width, height, extent, rise=None):
    # Coordinates refer to centres of output pixels.
    rise = rise or extent
    return np.meshgrid((np.arange(width,dtype='f')+.5)*(2*extent/width)-extent,
                       (np.arange(height,dtype='f')+.5)*(2*rise/height)-rise)


def mirror(sample, w, h):
    a = np.asarray(sample).astype('f')
    y,x = np.indices((h,w))
    return a[np.abs((y+a.shape[0]-1)%(2*a.shape[0]-2)-a.shape[0]+1),
             np.abs((x+a.shape[1]-1)%(2*a.shape[1]-2)-a.shape[1]+1)]


def vein(pic, rect, tone, scale=1.0):
    patch = pic.crop(rect)
    if min(patch.size)<3:
        raise ValueError(rect)
    # Use fragments free of neighbouring joints, preserve the photographed
    # variations, adjust only the patch mean and sampling density.
    a = np.asarray(patch).astype('f')
    a += np.asarray(tone)-np.mean(a,axis=(0,1))
    return albedo(a).resize(tuple(round(n*scale) for n in patch.size),Image.Resampling.BICUBIC)


class Inlay:
    """Plan coordinates in metres. Every cut exposes a fine mortar seam."""
    def __init__(self, size, radius, quarry):
        self.size = size
        self.radius = radius
        self.scale = size/radius
        self.palette = quarry
        self.mask = Image.new('L',(size*2,size*2),0)
        self.d = ImageDraw.Draw(self.mask)
        self.next = 0
        self.joint = max(1,round(self.scale*.005))

    def pt(self,x,y):
        return round(self.size+self.scale*x),round(self.size+self.scale*y)

    def stone(self,stone):
        self.next += 1
        return stone+8*(self.next%5)

    def box(self,x,y,w,h,s):
        self.d.rectangle([self.pt(x-w/2,y-h/2),self.pt(x+w/2,y+h/2)],
                         self.stone(s),outline=7,width=self.joint)

    def disk(self,x,y,r,s):
        self.d.ellipse([self.pt(x-r,y-r),self.pt(x+r,y+r)],
                       self.stone(s),outline=7,width=self.joint)

    def poly(self,points,s):
        self.d.polygon([self.pt(*p) for p in points],self.stone(s),
                       outline=7,width=self.joint)

    def regular(self,x,y,r,n,s,turn=0):
        self.poly([(x+r*cos(turn+tau*i/n),y+r*sin(turn+tau*i/n)) for i in range(n)],s)

    def arc(self,x,y,r,u,start,end,s):
        pts = np.linspace(start,end,round(50*(end-start))+2)
        self.poly([(x+d*cos(a),y+d*sin(a)) for d,t in [(r,pts),(u,pts[::-1])] for a in t],s)

    def render(self):
        ids = np.asarray(self.mask)
        rgb = np.empty((*ids.shape,3),np.uint8)
        for k,patch in enumerate(self.palette):
            # Offset successive slabs into the same on-site stone sample.
            i,j = np.nonzero((ids%8)==k)
            u,v = ids[i,j]//8, np.asarray(patch)
            p = (i+u*19)%(2*v.shape[0]-2)
            q = (j+u*29)%(2*v.shape[1]-2)
            rgb[i,j] = v[np.abs(p-v.shape[0]+1),np.abs(q-v.shape[1]+1)]
        rgb[ids==7] = [107,92,78]
        return Image.fromarray(rgb).resize((self.size,self.size),Image.Resampling.LANCZOS)


IVORY, SLATE, INK, RUST, PALE, CLAY = range(6)


def seal(raw,leaves,crimson):
    """Third bay. Four quatrefoils and the original, interrupted legend."""
    # Rectified, unoccluded stone fragments from c0_4. The corresponding
    # black stanchions and the visitors' shoes are never part of a finish.
    w,h = leaves.size
    def chip(box,tone,scale):
        return vein(leaves,tuple(round(n*s) for n,s in zip(box,[w/520,h/454]*2)),tone,scale)
    quarry = [chip((226,42,253,73),(215,194,162),2.02),
              chip((302,278,318,303),(64,59,53),2.1),
              chip((47,55,89,69),(30,24,23),2.3),
              chip((273,313,289,326),(143,74,44),2.17),
              chip((370,15,402,54),(225,205,174),2.09),
              vein(crimson,(58,221,124,250),(103,48,32),2.35)]
    disk = Inlay(888,2.223,quarry)
    for r,s in [(2.25,SLATE),(2.071,IVORY),(1.815,RUST)]:
        disk.disk(0,0,r,s)
    # Correct the former diagonal arrangement. The small lobes point
    # along the nave and across it. A dark pin and two tiny triangular
    # chips, rather than a blank red triangle, sit between each pair.
    for turn in range(4):
        a = turn*pi/2
        def p(x,y):
            return x*cos(a)-y*sin(a),y*cos(a)+x*sin(a)
        disk.poly([p(x,y) for x,y in [(.52,.66),(.65,.52),(1.516,.751),
                                      (1.237,1.253),(.791,1.532)]],IVORY)
        disk.disk(*p(.981,.981),.136,INK)
        for u,v in ((.777,1.255),(1.255,.777)):
            disk.regular(*p(u,v),.059,3,CLAY,a+pi/4)
        x,y = p(1.184,0)
        for radius,stone in ((.758,CLAY),(.624,PALE),(.521,INK)):
            disk.disk(x,y,radius,stone)
        for sign in [-1,1]:
            for i,j in ((.29*sign,0),(0,.29*sign)):
                disk.disk(x+i,y+j,.229,IVORY)
        for sign in [-1,1]:
            for i,j in ((.301*sign,0),(0,.301*sign)):
                disk.disk(x+i,y+j,.133,INK)
        disk.disk(x,y,.196,INK)
        disk.disk(x,y,.092,CLAY)
    for radius,stone in ((.513,IVORY),(.386,SLATE),(.321,CLAY)):
        disk.disk(0,0,radius,stone)
    # Re-cut the outer circle to clip the four roundels exactly at the
    # inscription strip. The surviving lettering is sampled only in place.
    x,z = grid(disk.size,disk.size,disk.radius)
    r = np.hypot(x,z)
    deg = np.degrees(np.arctan2(x,z))%360
    result = np.asarray(disk.render()).astype('f')
    belt = (r>=1.802)&(r<2.07)
    result[belt] = mirror(quarry[IVORY],disk.size,disk.size)[belt]
    visible = ((deg<107)|((deg>217)&(deg<291))|(deg>334))
    select = visible & (r>1.837) & (r<2.044)
    phase = deg[select]
    centre = np.interp(phase,[0,28,63,95,115,145,180,215,250,299,325,340,360],
                       [1.894,1.89,1.872,1.836,1.835,1.862,1.878,1.893,1.86,1.781,1.797,1.839,1.894])
    radius = centre+(r[select]-1.94)*.9
    photo = remap(raw,.5+(-.021+radius*np.sin(np.radians(phase)))/4.64,
                      .5+(-.105+radius*np.cos(np.radians(phase)))/4.64)
    # Preserve the intensity of the surviving marks, without inventing
    # letters in the segments hidden by stanchions and people.
    weight = np.minimum(1,np.clip((.104-abs(r[select]-1.94))/.028,0,1))
    stop = np.minimum.reduce([np.abs(phase-edge) for edge in [107,217,291,334]])
    weight *= np.clip(stop/3,0,1)
    detail = np.clip((photo.mean(axis=1)-44)/73,.34,1.04)
    result[select] *= (1+(detail-1)*weight)[:,None]
    return albedo(result)


def wheel(pic):
    # The four receding rows on the east wheel have twelve sectors. Their
    # orientation alternates by half a sector. The negative-X, positive-Z
    # quadrant is unobscured all the way to the outer triangular spandrel.
    x,z = grid(980,980,3.48)
    fade = np.clip(1-np.hypot(x,z)/3.48,0,1)
    u,v = .5-(np.abs(x)+.09*fade)/6.96, .5+(np.abs(z)-.088*fade)/6.96
    raw = remap(pic,u,v)
    if np.min(raw.mean(axis=2))<3:
        raise ValueError('Unobserved part of wheel exposed')
    # Suppress the sheen on the near half of the ring before folding it.
    ridge = np.exp(-((np.abs(x)-2.39+.09*np.abs(z))/.62)**2)
    return albedo(raw*(1-.075*ridge[...,None]),1.397,49)


def axle(pic):
    # The two alternating teardrop terminals and dark oval frames match
    # the moving view at 00:42-54. Retain both photographed oval panels.
    x,z = grid(764,986,2.42,3.47)
    r = np.hypot(x,z)
    # The cross is symmetric about the corner joints, not about the
    # diagonal silhouette of the edge of this photograph. Use the entire
    # measured triangular sector, then keep the outside bands separate.
    a,b = np.abs(x),np.abs(z)
    inside = (a<1.907)&(b<1.934)
    a[inside],b[inside] = np.minimum(a[inside],b[inside]),np.maximum(a[inside],b[inside])
    a[b>=1.934] = x[b>=1.934]
    edge = (np.abs(x)>=1.907)&(np.abs(z)<1.934)
    b[edge] = np.hypot(.014,b[edge])
    m = -.042*np.clip(1-(a-1.6)*1.45,0,1)
    m[b>=1.934] = 0
    raw = remap(pic,.5+(a+m)/4.84,b/3.47)
    # Lay the centre of the small octagon from the print. Its apex is out
    # of frame. The measured dark terminals are continued only to the boss.
    theta = np.arctan2(x,z)
    select = r<.829
    turns = np.abs((theta[select]+pi/4)%(pi/2)-pi/4)
    rr = r[select]
    pale = remap(pic,.161+np.sin(theta[select]*3)*.06,.618+np.sin(rr*18)*.01)
    slate = remap(pic,.289+np.sin(theta[select]*2)*.041,.535+.011*np.cos(16*rr))
    petals = np.abs((turns+pi/8)%(pi/4)-pi/8)<(.222+.083*rr)
    shade = np.where((petals&(rr>.211))[:,None],slate*.68,pale)
    shade[(rr>.167)&(rr<=.211)] = slate[(rr>.167)&(rr<=.211)]
    blend = np.clip((rr-.735)/.094,0,1)[:,None]
    raw[select] = shade*(1-blend)+raw[select]*blend
    if np.min(raw.mean(axis=2))<3:
        raise ValueError('Unobserved part of axle exposed')
    return albedo(raw,1.425,32)


def chain(links,ledger):
    # The column masks the bottom left of the transverse stripe. Use the
    # same stripe on its adjacent panel, never the dark face of the pier.
    cap = np.asarray(ledger.resize(links.size,Image.Resampling.BICUBIC))
    chain = np.array(links)
    start = round(links.height*.802)
    chain[start:] = cap[start:]
    return albedo(chain,1.388,33),albedo(np.asarray(ledger),1.404,35)


def fourth_quarry(samples):
    # Joanbanjo's paired black inserts yield the three clearly different
    # stones and the pale ground. The red tones follow the other exposed
    # course on this same aisle. The distant view constrains their relative
    # brightness but does not distinguish every individual slab.
    return [vein(samples,(264,24,432,52),(211,201,185),2.91),
              vein(samples,(61,66,199,84),(87,89,87),3.11),
              vein(samples,(187,143,297,185),(43,39,36),2.64),
              vein(samples,(175,145,267,177),(128,78,54),2.52),
              vein(samples,(518,27,661,52),(223,210,189),3.9),
              vein(samples,(186,152,262,189),(95,58,46),3.45)]


def fourth(samples):
    quarry = fourth_quarry(samples)
    # Three square panels, plus a divided sill joining the nave and the
    # octagonal crossing. Keep a separate eight-pixel gutter on every cut.
    size = 752
    canvas = Image.new('RGB',(1536,1536))

    def paste(i,pic):
        a = np.pad(np.asarray(pic),((8,8),(8,8),(0,0)),mode='edge')
        canvas.paste(Image.fromarray(a),(i%2*768,i//2*768))

    def page():
        p = Inlay(size,2.746,quarry)
        for r,s in [(2.748,SLATE),(2.659,IVORY),(2.612,INK),(2.576,PALE)]:
            p.box(0,0,r*2,r*2,s)
        return p

    # Four corner fields. Twelve rectangular frames and four interrupted
    # inside corners are distinct in the Opera drawing at 00:09.
    grid = page()
    for j in range(4):
        for k in range(4):
            x,z = (j-1.5)*1.285,(k-1.5)*1.285
            for d,s in [(1.022,SLATE),(.905,IVORY if (j+k)%2 else PALE),(.759,IVORY)]:
                grid.box(x,z,d,d,s)
    grid.disk(0,0,1.023,PALE)
    for j in range(4):
        grid.arc(0,0,1.094,.967,j*pi/2+.125,(j+1)*pi/2-.125,SLATE)
    for r,s in [(.636,SLATE),(.564,PALE),(.458,CLAY)]:
        grid.disk(0,0,r,s)
    paste(0,grid.render())

    # Four quincunxes. In the portrait the small stones are centred about
    # 1.71 m either side of each axis. There are eight broken arches in
    # the larger annulus, with narrow exterior bowed panels on four sides.
    cross = page()
    for j in range(4):
        a = j*pi/2
        def turn(x,z):
            return x*cos(a)-z*sin(a),x*sin(a)+z*cos(a)
        for w,t,b,s in [(1.134,2.412,1.824,SLATE),(.973,2.29,1.943,IVORY)]:
            curve = [(u,np.sqrt(b*b-u*u)) for u in np.linspace(-w,w,47)]
            cross.poly([turn(x,z) for x,z in [(-w,t),(w,t)]+curve[::-1]],s)
    for r,s in [(1.757,SLATE),(1.639,IVORY),(1.414,PALE)]:
        cross.disk(0,0,r,s)
    for j in range(8):
        cross.arc(0,0,1.385,1.231,j*pi/4+.066,(j+1)*pi/4-.066,SLATE)
    for r,s in [(.981,SLATE),(.894,IVORY),(.614,PALE),(.538,CLAY)]:
        cross.disk(0,0,r,s)
    for i in (-1,1):
        for j in (-1,1):
            for r,s in [(.823,SLATE),(.732,PALE),(.463,RUST),(.371,CLAY)]:
                cross.disk(i*1.711,j*1.711,r,s)
    paste(1,cross.render())

    # Central six-leaf ornament. Direct vertex readings on the print
    # cropped to [915,1424]..[1008,1514], displayed at 4.8x. The centre
    # is about (231,222). Its small inner cuts differ from its larger six.
    centre = page()
    for i in (-1,1):
        for j in (-1,1):
            for lim,near,s in [(2.431,1.794,SLATE),(2.325,2.012,IVORY)]:
                centre.poly([(i*lim,j*near),(i*near,j*lim),(i*lim,j*lim)],s)
    for r,s in [(2.574,SLATE),(2.494,IVORY),(1.989,SLATE),(1.887,PALE)]:
        centre.disk(0,0,r,s)
    for j in range(8):
        centre.arc(0,0,2.364,2.171,j*pi/4+.103,(j+1)*pi/4-.103,SLATE)
        centre.arc(0,0,2.526,1.956,j*pi/4-.018,j*pi/4+.018,INK)
    def pos(x,z):
        return (x-231)*.01248,(z-222)*.01248
    # The six lobes share a continuous white edge.
    angles = np.linspace(0,tau,420,endpoint=False)
    edge = 1.602+.227*np.abs(np.cos(3*(angles+.178)))
    centre.disk(0,0,1.866,SLATE)
    centre.poly([(r*cos(a),r*sin(a)) for r,a in zip(edge,angles)],IVORY)
    for j,polygon in enumerate([
        [(145,150),(179,144),(179,168),(152,179)],
        [(244,133),(273,118),(292,150),(257,157)],
        [(322,183),(349,206),(334,240),(310,214)],
        [(284,283),(307,283),(303,312),(275,310)],
        [(194,317),(218,305),(235,333),(211,341)],
        [(133,233),(158,252),(151,283),(119,261)],
        [(209,151),(225,165),(200,165)],[(265,172),(291,174),(298,195)],
        [(294,237),(306,257),(283,265)],[(252,283),(265,289),(245,300)],
        [(181,268),(205,279),(210,296),(184,288)],[(160,213),(178,198),(174,224)]
    ]):
        centre.poly([pos(*v) for v in polygon],SLATE if j<6 else CLAY)
    for r,s in [(.655,INK),(.588,PALE),(.459,RUST)]:
        centre.disk(0,0,r,s)
    paste(2,centre.render())

    # Crossing. One bay-wide course with three discs alternating with two
    # framed stones. One paired repeat is sufficient for the five centres.
    # The U axis crosses the nave. V runs west to east.
    step = Inlay(size,2.746,quarry)
    for z in [-2.091,2.091]:
        for x in (-1.373,1.373):
            step.box(x,z,2.746,1.246,SLATE)
            step.box(x,z,2.534,1.079,IVORY)
            for d,f,s in [(1.028,.486,INK),(.817,.393,PALE)]:
                step.poly([(x-d,z),(x,z+f),(x+d,z),(x,z-f)],s)
            for sign in (-1,1):
                step.box(x+sign*.997,z,.083,.985,SLATE)
    for x in (-1.373,1.373):
        step.box(x,0,2.746,2.894,IVORY)
    for z in [-1.381,1.381]:
        step.box(0,z,5.492,.138,SLATE)
    for s in (-1,1):
        step.box(s*1.373,0,.124,2.646,SLATE)
    step.box(0,0,5.492,.137,SLATE)
    step.disk(-1.373,0,.842,SLATE)
    step.disk(-1.373,0,.713,PALE)
    for w,h,s in [(2.691,1.76,SLATE),(2.539,1.488,IVORY),(1.608,.387,SLATE),(1.409,.213,CLAY)]:
        step.box(1.373,0,w,h,s)
    paste(3,step.render())
    return canvas


def spokes(samples):
    """The two end disks and the middle octagon are *different* designs.

    See RP-P-OB-39.191 at width 1920: u=648..769, v=1334..1609.
    Cut in physical metres to keep both outer rings circular on the floor.
    Their colours, unlike the outlines, cannot be read from this engraving.
    """
    material = fourth_quarry(samples)
    page = Image.new('RGB',(1536,1152))
    pale,stone,lead,rust = IVORY,SLATE,INK,CLAY
    def attach(pic,x,y):
        patch = np.pad(np.asarray(pic),((8,8),(8,8),(0,0)),mode='edge')
        page.paste(Image.fromarray(patch),(x,y))

    def radial(p,x,y,r,sides=0,half=0):
        # Sixteen spokes, except the two flanking halves. Each outer
        # trapezoid leads into a finer field bounded by the inner circle.
        def pos(angle,radius):
            if sides:
                radius /= cos((angle+pi/sides)%(tau/sides)-pi/sides)
            return x+radius*cos(angle),y+radius*sin(angle)
        for k in range(16):
            start = k*pi/8
            if half and half*cos(start+pi/16)<0:
                continue
            near = .248 if sides else .167
            for ra,rb in [(near,.503),(.503,1.)]:
                d = .044 if ra==near else .021
                p.poly([pos(start+d,ra*r),pos(start+.014,rb*r),
                        pos(start+pi/8-.014,rb*r),pos(start+pi/8-d,ra*r)],
                       PALE if (k+int(rb==1.))%2 else pale)
        for t,s in ([ (.272,stone),(.234,PALE),(.188,pale),(.027,rust)] if sides
                    else [(.169,stone),(.145,PALE),(.027,rust)]):
            if sides:
                p.regular(x,y,t*r,8,s,pi/8)
            elif half:
                a = pi/2 if half<0 else -pi/2
                p.arc(x,y,r*t,0,a,a+pi,s)
            else:
                p.disk(x,y,r*t,s)

    def edge(p,h):
        for d,s in [(0,stone),(.068,pale),(.125,lead),(.158,PALE)]:
            p.box(0,0,6.94-2*d,2*(h-d),s)

    # End panels. Two pointed lozenges sit between the concentric
    # circles and four asymmetrical returns into the corners.
    p = Inlay(752,3.47,material)
    edge(p,2.564)
    for i in (-1,1):
        for d,s in [(0,stone),(.069,pale)]:
            p.poly([(i*x,y) for x,y in [(2.395+d,0),(2.825,1.094-2*d),
                                         (3.255-d,0),(2.825,-1.094+2*d)]],s)
        for j in (-1,1):
            for d,s in [(0,stone),(.068,pale)]:
                pts=[(3.04-d,2.14-d),(1.78+2.4*d,2.14-d),
                     (2.321+d,1.474+d),(3.04-d,1.474+d)]
                p.poly([(i*x,j*y) for x,y in pts],s)
    for r,s in [(2.375,stone),(2.314,pale),(2.023,stone),
                (1.958,pale),(1.915,stone)]:
        p.disk(0,0,r,s)
    radial(p,0,0,1.885)
    attach(p.render(),0,0)

    # The centre is an octagon flanked by two semicircles, two
    # elliptical stones, four triangles and four curved spandrels.
    p = Inlay(752,3.47,material)
    edge(p,3.11)
    for i in (-1,1):
        cx = 3.296*i
        begin = pi/2 if i>0 else -pi/2
        for r,s in [(1.35,stone),(1.278,pale),(1.167,stone)]:
            p.arc(cx,0,r,0,begin,begin+pi,s)
        radial(p,cx,0,1.134,half=-i)
        for j in (-1,1):
            for d,s in [(0,stone),(.085,pale)]:
                p.poly([(i*x,j*z) for x,z in [(2.466+d,1.426+d),(3.107-d,1.664+d),
                                                (3.107-d,2.669-d),(2.466+d,2.669-d)]],s)
            for d,s in [(0,stone),(.097,PALE),(.289,stone),(.373,pale)]:
                coords=[(1.898-d,.976+d*2.209),(1.898-d,2.615-d*2.209),
                        (1.037+d*1.397,1.795)]
                p.poly([(i*x,j*z) for x,z in coords],s)
        p.box(i*2.003,0,.053,5.866,stone)
        for a,b,s in [(.662,.319,stone),(.568,.251,PALE)]:
            p.poly([(a*cos(t),2.47*i+b*sin(t)) for t in np.linspace(0,tau,68)],s)
        for j in (-1,1):
            p.poly([(j*x,i*y) for x,y in [(.536,2.614),(.934,2.845),(1.371,2.845),
                              (.978,2.703),(.758,2.443),(.583,2.312),(.527,2.379)]],stone)
    for r,s in [(1.995,stone),(1.866,pale),(1.804,stone)]:
        p.regular(0,0,r/cos(pi/8),8,s,pi/8)
    radial(p,0,0,1.769,sides=8)
    attach(p.render(),768,0)

    # The three longitudinal bands: corner diamonds, central oblong
    # tablets and paired small tablets or a diamond on either side.
    p = Inlay(620,2.694,material)
    for col in (-1,1):
        cx = col*1.347
        for row in (-1,0,1):
            x = cx+row*.864
            for w,h,s in [(.875,3.154,stone),(.807,3.074,PALE)]:
                p.box(x,0,w,h,s)
            for sign in (-1,1):
                y = 1.092*sign
                for s,r in [(stone,.389),(pale,.324)]:
                    if row and col<0:
                        p.box(x,y,r*1.688,.716-(s==pale)*.166,s)
                    else:
                        p.poly([(x-r,y),(x,y-r*1.06),(x+r,y),(x,y+r*1.06)],s)
            if row:
                for sign in (-1,1):
                    for w,h,s in [(.158,.537,stone),(.079,.438,pale)]:
                        p.box(x,.294*sign,w,h,s)
            else:
                for w,h,s in [(.724,1.242,stone),(.615,1.122,PALE),(.135,.641,stone)]:
                    p.box(x,0,w,h,s)
    attach(p.render().crop((0,126,620,494)),0,768)

    # The processional band between the choir and the fourth aisle.
    # The near five disks on the north and south approaches form a cross.
    p = Inlay(752,3.47,material)
    center = (0,0)
    for sign in (-1,1):
        for d,s in [(0,stone),(.117,pale),(.294,stone),(.361,pale)]:
            p.poly([(sign*x,y) for x,y in [(3.312-d,-1.597+2.43*d),(3.312-d,1.597-2.43*d),
                                              (1.665+1.431*d,0)]],s)
    for s,r in [(stone,.769),(pale,.671),(stone,.597),(PALE,.548)]:
        p.disk(*center,r,s)
    for i in range(4):
        x,y = 1.101*cos(i*pi/2),1.101*sin(i*pi/2)
        for s,r in [(stone,.429),(pale,.334),(stone,.298),(PALE,.258)]:
            p.disk(x,y,r,s)
    for s in (-1,1):
        for t in (-1,1):
            for d,k in [(0,stone),(.114,pale)]:
                p.poly([(s*x,t*y) for x,y in [(1.492+d,.194+d),(2.809-d,1.504-d),(.266+d,1.504-d)]],k)
    for y in (-1.595,1.595):
        p.box(0,y,6.94,.073,stone)
    attach(p.render().crop((0,192,752,560)),768,768)
    return page


def north_wall(images):
    # The nearby stone is in deep shade. Suppress the camera's chroma
    # noise before lifting the luminance of the two horizontal courses.
    for k,base,contrast,detail in [('fiPlinth',[104,96,87],2.38,3.38),
                                    ('fiDado',[142,130,116],.634,1.88),
                                    ('fiWoodGrain',[71,40,27],.922,1.48)]:
        shot = images[k].filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(detail))
        a = np.array(shot).astype('f')
        light = a.mean(2,keepdims=True)
        dev = a-light
        shade = np.clip((light-np.median(light))*contrast,-41,38)
        rgb = np.asarray(base)+shade+.32*(dev-dev.mean((0,1)))
        images[k] = albedo(rgb,1.,23)
    for k,gain in [('fiCrest',1.29),('fiBooth',1.37),('fiPew',1.18)]:
        images[k] = albedo(np.asarray(images[k]),gain,33)


def south_quarry(samples):
    # Restrict all six stone swatches in the southern strip to the same
    # photograph as the red diamond. The camera looks past the rail foot.
    return [vein(samples,(146,71,286,132),(203,199,191),2.66),
            vein(samples,(42,15,201,51),(78,79,78),2.41),
            vein(samples,(12,146,78,155),(37,35,33),2.57),
            vein(samples,(222,72,311,128),(136,76,55),2.91),
            vein(samples,(41,74,155,128),(218,207,191),2.52),
            vein(samples,(22,17,141,51),(98,53,39),2.73)]


def south_rose(samples,red):
    # Yair Haklai's low view of the southern band gives the diamond at
    # X=74.86 and the adjoining insert at 76.46 m. The west/east points
    # and its northern tip are visible; the south tip lies below the crop.
    material = south_quarry(samples)
    material[RUST] = vein(red,(0,0,211,117),(148,81,59),1.29)
    p = Inlay(704,1.605,material)
    height = 2.822
    def box(x,z,w,h,s):
        p.box(x-1.605,z-height*.5,w,h,s)
    box(1.605,.2,3.21,.4,IVORY)
    box(1.605,.243,3.21,.141,SLATE)
    for i in range(3):
        box(.535+1.07*i,.422,1.07,.202,PALE)
    # The photograph shows a dark two-step border interrupted by red
    # bars. Keep the outermost edge pale for the join to the spoke field.
    for x,w in [(1.028,2.056),(2.633,1.154)]:
        for d,s in [(0,SLATE),(.058,PALE),(.172,SLATE),(.233,IVORY)]:
            box(x,1.123,w-2*d,1.316-2*d,s)
    p.poly([(1.028-1.605+dx,1.16-height*.5+dz) for dx,dz in
            [(-.525,0),(.014,-.284),(.529,-.021),(.021,.282)]],RUST)
    box(2.633,1.123,.279,.709,SLATE)
    box(2.633,1.123,.186,.633,CLAY)
    for y,s in [(1.853,PALE),(1.932,SLATE)]:
        box(1.605,y,3.21,.079,s)
    return p.render().crop((0,43,704,476))


def fretted_band(samples,red):
    # Between the rail feet in fiFrame, two dark right angles face a
    # separate square plug. A pale circle joins successive pairs.
    material = south_quarry(samples)
    material[CLAY] = vein(red,(0,0,211,117),(97,56,44),1.32)
    p = Inlay(372,.646,material)
    p.box(0,0,1.292,.818,IVORY)
    p.box(0,0,.201,.199,CLAY)
    for s in (-1,1):
        for k in (-1,1):
            p.poly([(s*x,k*y) for x,y in [(.179,.311),(.65,.311),(.65,.055),(.339,.055),
                                             (.339,.178),(.179,.178)]],CLAY)
        p.disk(s*.646,0,.272,IVORY)
        p.disk(s*.646,0,.149,CLAY)
    return p.render().crop((0,65,372,307))


def lay_panels(images):
    """Called after all the calibrated crops in photographs.json exist."""
    images['fiSeal'] = seal(images['fiSeal'],images['fiLeaves'],images['fiCrimson'])
    images['fiSill'] = albedo(np.asarray(images['fiSill']),1.315,18)
    images['fiWheel'] = wheel(images['fiWheel'])
    images['fiAxle'] = axle(images['fiAxle'])
    images['fiChain'],images['fiLedger'] = chain(images['fiChain'],images['fiLedger'])
    strip,red = images['fiLace'],images['fiRosa']
    images['fiRosa'] = south_rose(strip,red)
    images['fiLace'] = fretted_band(strip,red)
    images['fiQuarto'] = fourth(images['fiQuarto'])
    images['fiSpokes'] = spokes(images['fiSpokes'])
    north_wall(images)
