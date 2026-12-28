"""Additional pinhole stations on fixed Roman roof and interior geometry.

Control coordinates use upright copies at the listed pixel widths. For each
subject, solve camera position, yaw, pitch and focal length, then reproject
all landmarks. Never optimize or rescale the geometry to reduce this error.
"""
from pathlib import Path
import argparse
import json
import numpy as np
from scipy.optimize import least_squares
from rome_views import residual
from marble import fit_loreto
from forum_block import telephoto

ROOT=Path(__file__).resolve().parent

def levels(x,z,rows):
    return [[x,y,z,u,v] for y,u,v in rows]

def pair(x,y,z,l,r,v):
    return [[x,y,-z,l,v],[x,y,z,r,v]]

def nome(face,marks):
    # Relative position from Loreto. Positive X points away from the
    # portal. There are eight drum openings and eight dormers above.
    a=np.pi*(1+face/4)
    return [[-7.09+r*np.cos(a),y,65.7+r*np.sin(a),u,v]for r,y,u,v in marks]

def dome(face,x,y):
    r=10.347*(1+.032*np.sin(np.pi*face/4)**2)+.206+.084
    return nome(face,[(r,30.958,x,y)])

def drum(face,x,head,sill):
    return nome(face,[(10.52,23.219,x,head),(10.52,19.09,x,sill)])

roof=nome(0,[(0,52,444,34),(0,49.996,444,66),(0,48.182,444,87),
    (3.149,44.782,439,136),(2.423,43.621,439,150),(2.423,40.251,439,205),
    (3.193,38.796,439,229),(10.661,28.481,427,374),(11.72,27.991,426,381),
    (11.895,27.207,425,396),(10.963,25.573,425,416),(10.89,24.89,425,422),
    (10.96,17.95,423,540),(13.042,15.807,419,567),(12.941,12.752,419,609)])
roof+=dome(1,332,338)+dome(0,427,335)+dome(-1,533,337)
roof+=drum(1,319,449,512)+drum(0,425,446,511)+drum(-1,538,449,510)

corner=nome(-1,[(0,52,478,6),(0,49.996,481,29),(3.149,44.782,483,35),
    (2.423,43.621,484,58),(2.423,40.251,484,86),(10.661,28.481,499,144),
    (11.895,27.207,500,162),(10.963,25.573,502,194),(10.96,17.95,506,350),
    (13.97,12.752,519,418),(13.78,10.724,520,490)])
corner+=dome(0,372,157)+dome(-1,500,117)+dome(-2,620,159)
corner+=drum(0,348,265,347)+drum(-1,503,233,309)+drum(-2,650,268,344)
corner+=levels(10,0,[(43,186,444),(41.279,186,458)])

# Santissimo Nome, in and beyond the triumphal arch.
nclose=levels(23.59,0,[(8.31,243,70),(7.708,243,117),(5.488,243,282)])
nclose+=levels(23.302,0,[(1.952,243,545)])
nclose+=pair(23.55,6.055,1.458,130,350,241)+pair(23.55,2.219,1.458,128,351,532)
nclose+=pair(23.349,4.702,.4265,210,275,342)+pair(23.349,3.431,.4265,210,275,439)
nclose+=pair(21.441,1.551,1.433,138,359,606)+pair(20.467,1.239,.706,200,303,644)
nclose+=pair(20.467,.348,.706,200,303,707)+pair(22.676,5.6,1.921,90,400,281)
nclose+=pair(22.676,2.56,1.921,90,400,502)
nwide=levels(19.73,0,[(11.675,248,123),(13.04,248,47)])
nwide+=pair(19.74,9.12,2.555,91,406,257)+pair(19.74,.843,2.703,72,430,731)
nwide+=levels(23.59,0,[(8.31,249,348),(7.708,249,379),(5.488,248,505)])
nwide+=levels(23.349,0,[(4.702,251,543),(3.431,251,605)])
nwide+=pair(23.55,6.055,1.458,173,327,478)+pair(23.55,2.219,1.458,169,331,662)
nwide+=pair(22.676,5.6,1.921,147,354,514)+pair(21.441,1.551,1.433,176,327,725)

# Sixtus, March 2006. Test the same structure against another lens and
# lighting setup. The two temporary wooden doors of that year are omitted.
nave_n=levels(19.73,0,[(11.675,507,116)])
nave_n+=pair(19.74,9.12,2.555,267,754,304)+pair(19.572,.838,2.925,158,853,1069)
nave_n+=levels(23.59,0,[(8.31,504,411),(7.708,504,499),(5.488,502,691)])
nave_n+=pair(23.349,4.702,.4265,467,538,759)+pair(23.349,3.431,.4265,467,538,857)
nave_n+=pair(23.55,6.055,1.458,382,620,629)+pair(23.55,2.219,1.458,375,622,970)
nave_n+=pair(22.676,5.6,1.921,334,668,688)+pair(22.676,2.56,1.921,334,668,924)
nave_n+=pair(20.467,1.239,.706,441,560,1098)+pair(20.467,.348,.706,441,560,1178)
nave_n+=pair(21.441,1.551,1.433,376,620,1048)

# Santa Maria di Loreto, measured from the main door. The rail stands on
# the nave floor at the far end of the short neck in the plan. Its dark
# stripes precede the only clearly visible riser, behind the rail.
# See loreto_pavement.py for the corresponding layout constraints.
def loreto_h(v):
    return 1.139+(542-v)/60

loreto=levels(25.569,0,[(loreto_h(245),404,208),(loreto_h(282),404,242)])
loreto+=levels(25.621,0,[(loreto_h(332),404,286),(loreto_h(465),404,387)])
loreto+=pair(25.621,loreto_h(332),101/120,360,445,285)
loreto+=pair(25.621,loreto_h(465),101/120,360,445,395)
loreto+=pair(25.696,loreto_h(314),1.141,342,461,270)
loreto+=pair(25.696,loreto_h(483),1.141,341,461,407)
loreto+=pair(20.724,.911,.559,361,445,478)+pair(20.724,.0,.559,361,445,546)
loreto+=pair(16.867,1.715,2.392,132,665,406)+pair(25.228,1.788,1.807,309,497,421)
loreto+=pair(25.569,loreto_h(282),1.53,328,475,242)+pair(22.32,1.242,1.44,310,500,451)
# The central altar seen from further down the nave. Plinth and
# step positions here are independent of the close altar photograph.
loreto_far=levels(25.569,0,[(loreto_h(245),467,199),(loreto_h(282),467,220)])
loreto_far+=pair(25.621,loreto_h(332),101/120,444,491,254)
loreto_far+=pair(25.621,loreto_h(465),101/120,444,491,324)
loreto_far+=pair(25.696,loreto_h(314),1.141,426,508,244)
loreto_far+=pair(25.696,loreto_h(483),1.141,425,508,340)
loreto_far+=pair(20.724,.911,.559,442,492,388)+pair(20.724,.0,.559,442,492,426)
loreto_far+=pair(16.867,1.715,2.392,330,603,352)
loreto_far+=pair(25.569,loreto_h(282),1.53,414,521,220)
loreto_far+=pair(22.32,1.242,1.44,413,521,375)

# Sant'Agnese, the high altar, painted vault, lunette and porphyry shafts.
agnese=levels(30.85,0,[(17.85,439,160),(14.4,438,223),(13.641,437,252)])
agnese+=pair(30.85,14.4,3.59,363,513,223)
agnese+=pair(30.376,9.415,1.669,402,479,422)+pair(30.376,3.667,1.669,401,477,544)
agnese+=pair(29.848,10.051,2.483,383,498,410)+pair(29.848,2.802,2.483,383,498,563)
agnese+=pair(30.134,10.051,3.23,362,518,411)+pair(30.134,2.802,3.23,362,518,563)
agnese+=pair(24.98,1.36,4.91,248,628,622)+pair(24.98,11.78,4.91,249,628,269)
agnese+=pair(28.087,1.334,1.607,396,484,596)+pair(29.178,11.226,3.731,348,531,384)

# Fallaner, frontal elevation of Guidi's marble with its green columns.
close_a=pair(30.376,9.415,1.669,171,330,288)+pair(30.376,3.667,1.669,171,330,524)
close_a+=pair(29.848,10.051,2.483,137,362,264)+pair(29.848,2.802,2.483,133,369,559)
close_a+=pair(30.134,10.051,3.23,104,395,265)+pair(30.134,2.802,3.23,93,402,562)
close_a+=pair(29.178,11.226,3.731,72,433,194)+pair(29.178,9.856,3.731,78,424,264)
close_a+=pair(29.501,2.232,3.687,58,440,597)
# Separate the upper lace edge and the low marble slab. The white dove and
# the top of the crest were obscured in this view, so keep them as checks.
close_a+=pair(28.087,1.334,1.607,159,348,639)+pair(24.228,.982,1.151,165,340,676)
close_a+=levels(29.19,0,[(11.226,251,194),(10.288,251,246)])

# A second, oblique view of the same crest and the lunette from the nave.
side_a=levels(30.85,0,[(17.85,484,117),(14.4,484,184),(13.641,484,210)])
side_a+=pair(30.85,14.4,3.59,400,574,184)
side_a+=pair(30.376,9.415,1.669,433,535,404)+pair(30.376,3.667,1.669,431,539,565)
side_a+=pair(29.848,10.051,2.483,414,561,380)+pair(29.848,2.802,2.483,410,562,592)
side_a+=pair(30.134,10.051,3.23,386,585,381)+pair(30.134,2.802,3.23,384,594,595)
side_a+=pair(24.98,11.78,4.91,282,677,271)
side_a+=pair(29.178,11.226,3.731,376,601,341)
def agnese_profile(points):
    # The highest traced vertex was 14.5825 in the old plate coordinates.
    # It meets the lintel at 12.842. The dais, lamp and vault remain fixed.
    def height(x,y):
        if 28.9 < x < 30.5:
            return .441+(y-.441)*(12.842-.441)/(14.5825-.441)
        return y
    return [[x,height(x,y),z,u,v] for x,y,z,u,v in points]

def nome_floor(row):
    """Back-project the visible edges of the altar-side pavement.

    The lectern and two stands hide most of the left edge. Use the observed
    symmetry axis in the upright 1704 by 2272 photo, keep the right widths
    and mark the opposite side as an inference. This is local to one bay.
    """
    x,y,z,x1,y1,z1,fov=row['camera']
    a=np.arctan2(z1-z,x1-x)
    p=np.arctan2(y1-y,np.hypot(x1-x,z1-z))
    f=1136/np.tan(np.deg2rad(fov/2))
    def sample(v,*marks):
        q=(v-1136)/f
        scale=y/(q*np.cos(p)-np.sin(p))
        X=x+scale*(np.cos(p)+q*np.sin(p))*np.cos(a)
        return [round(X,4),*[round((u-852)*scale*np.cos(a)/f,4) for u in marks]]
    return dict(
        source=row['source'],frame=[1704,2272],
        edge=[sample(*r) for r in [(2225,1127,1073,1016),(2160,1190,1138,1080),
            (2125,1240,1198,1132)]],
        centre=[sample(v,u) for u,v in [(852,2151),(921,2149),(946,2136),
            (1001,2131),(1034,2125),(1030,2118),(974,2116),(922,2110),
            (885,2109),(852,2104)]],
        scroll=[sample(v,u) for u,v in [(1116,2177),(1045,2174),(979,2174),
            (947,2178),(929,2184),(925,2194),(943,2202),(1007,2211),
            (1046,2211),(1062,2203),(1034,2198),(1016,2199)]])

# Eye, orientation and focal-length priors are deliberately loose. The
# reference cameras include a raised telephoto and an oblique street view.
ASSETS={
    'd2_3':('loreto',[960,640],None,None,roof),
    'm6_4':('loreto',[960,640],[-29.2,1.71,87.2,-.721,.721,574],[7,.41,8,.21,.12,142],corner),
    'nomein_2':('nome',[500,750],[8.61,1.51,.11,0,.23,1182],[2,.27,.43,.067,.111,67],nclose),
    'nomein_1':('nome',[500,750],[7.09,1.51,.025,0,.427,955],[3,.28,.41,.048,.176,189],nwide),
    'nomein_0':('nome',[1000,1333],[7.8,1.65,0,0,.372,1243],[3.56,.28,.56,.069,.177,283],nave_n),
    'loretoin_5':('loreto',[818,684],[6.56,1.621,0,0,.102,963],[3,.26,.21,.047,.076,265],loreto),
    'loretoin_0':('loreto',[960,720],[4.47,1.59,0,0,.148,648],[2,.23,.28,.043,.078,164],loreto_far),
    # EOS 600D, 24 mm. Nominal focal length from EXIF focal-plane densities
    # 5728.18 and 5808.40 per inch, 5184 x 3456 sensor samples, rotated CW.
    'm0_1':('agnese',[500,750],[13.5,1.88,-.04,.001,.25,790],[1.91,.18,.19,.036,.148,21],close_a),
    'agmaster_7':('agnese',[960,720],[12.6,1.637,0,0,.33,663],[3.5,.26,.22,.05,.16,231],side_a),
    'agmaster_44':('agnese',[870,760],[11.66,1.509,0,0,.271,511],[4,.287,.331,.065,.184,211],agnese)
}
def fit(key,debug=False):
    church,size,start,sigma,raw=ASSETS[key]
    pts=np.array(agnese_profile(raw) if church=="agnese" else raw)
    def loss(q):
        return np.r_[residual(pts,size,q).ravel()/3.5, (q-start)/sigma]
    inside=key not in ('d2_3','m6_4')
    if inside:
        lo=[3.28 if church=='agnese' else 1.84,1.33,-.82,-.55,-.181,137]
        hi=[19,2.06 if key=="m0_1" else 1.85,.82,.55,1.128,5207]
    else:
        lo=[-124,1.45,-52,-1.4,-.181,137]
        hi=[-21,2.19,121,1.4,1.128,5207]
    extra={}
    if key=='loretoin_0':
        q,extra=fit_loreto(start,sigma,pts,size,lo,hi,residual,debug)
    elif key=='d2_3':
        q,extra=telephoto(pts,size,debug)
    else:
        q=least_squares(loss,start,bounds=(lo,hi),loss='soft_l1',f_scale=1.717,x_scale='jac').x
    x,y,z,a,b,f=q
    delta=residual(pts,size,q)
    rms=np.linalg.norm(delta)/np.sqrt(len(pts))
    pose=[x,y,z,x+40*np.cos(a),y+40*np.tan(b),z+40*np.sin(a),np.degrees(2*np.arctan2(size[1]/2,f))]
    print(key,len(pts),round(rms,3),'px',q.round(3))
    if debug:print(np.c_[pts,delta].round(2))
    return dict(key=key,id=church,source=key if key=='loretoin_0' else key+'-full',inside=inside,size=size,camera=np.round(pose,7).tolist(),marks=len(pts),rmsPx=round(rms,4),**extra)

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('keys',nargs='*')
    cli.add_argument('--debug',action='store_true')
    cli.add_argument('--write',action='store_true')
    cli.add_argument('--floor',type=Path,help='Save the ground observations in a separate JSON')
    cli.add_argument('--out',type=Path)
    cli.add_argument('--inside',action='store_true')
    cli.add_argument('--outside',action='store_true')
    args=cli.parse_args()
    if args.write and (args.out or args.floor or args.inside or args.outside or args.keys):
        cli.error('Use --write only for the complete set. Use --out for subsets.')
    if args.inside and args.outside:
        cli.error('Use --inside or --outside, or neither for all views')
    rows=[fit(k,args.debug) for k in (args.keys or ASSETS)]
    if args.inside or args.outside:
        rows=[r for r in rows if r['inside']==args.inside]
    output=ROOT/'roman_stations.json' if args.write else args.out
    if args.write or args.floor:
        frame=next((r for r in rows if r['key']=='nomein_0'),None)
        if not frame:
            cli.error('--floor requires nomein_0')
        floor=ROOT/'roman_floor.json' if args.write else args.floor
        floor.write_text(json.dumps(nome_floor(frame),indent=2)+'\n')
    if output:
        output.write_text('[\n  '+',\n  '.join(json.dumps(x,separators=(',',':')) for x in rows)+'\n]\n')
