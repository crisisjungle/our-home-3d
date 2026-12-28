"""Extract photographed details from the archival views, without people,
pavement, passing cars or cast tree silhouettes. Run outside the project.
The table coordinates are in the marked image width, not thumb URLs.
"""
import argparse
import json
from pathlib import Path
from hashlib import sha256
import numpy as np
import cv2
from PIL import Image

HERE=Path(__file__).resolve().parent
INDEX=json.loads((HERE/'origins.json').read_text())
S=2048
def extract(root,out):
    loaded={}
    plates={}
    def clip(key,source,reference,control,w,h,gain=1.,gamma=1.):
        info=INDEX[source]
        if source not in loaded:
            fp=root/info['file']
            assert sha256(fp.read_bytes()).hexdigest()==info['sha256'],source
            loaded[source]=cv2.imread(str(fp))
        img=loaded[source]
        if np.isscalar(control[0]):
            x,y,r,b=control
            control=[[x,y],[r,y],[r,b],[x,b]]
        sample=np.float32(control)*(img.shape[1]/reference)
        rect=np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
        M=cv2.getPerspectiveTransform(sample,rect)
        q=cv2.warpPerspective(img,M,(w,h),flags=cv2.INTER_CUBIC)
        plates[key]=np.clip((q.astype('f4')/255)**gamma*(255*gain),0,255).round().astype('u1')
    # 2015 softened daylight has visible detail in the face and clothing
    # that would otherwise be lost in the dark central recess.
    clip('group','d0',960,[163,245,673,1041],680,1060,1.16,.942)
    clip('shell','d0',960,[229,134,651,525],342,319,1.00)
    clip('console','d0',868,[221,1031,533,1143],336,122,1.094)
    clip('help','v51',499,[22,116,428,701],412,591,1.012)
    clip('doorL','d4',960,[[113,867],[348,867],[343,1250],[116,1251]],226,380,1.29,.88)
    clip('doorR','d4',960,[[653,864],[879,866],[876,1249],[663,1249]],222,380,1.21,.91)
    clip('transomL','d4',960,[109,796,347,894],196,80,1.48,.87)
    clip('transomR','d4',960,[648,802,890,891],198,78,1.41,.89)
    clip('groove','d4',960,[54,936,113,1212],55,254,1.061)
    clip('four','d4',960,[406,819,453,857],67,55,1.11)
    clip('bell','d4',960,[422,995,461,1027],52,44,1.03)
    clip('scroll','d4',960,[193,136,284,225],94,90)
    clip('foot','d4',960,[303,724,387,824],84,100)
    clip('yellow','d4',960,[465,1060,572,1108],110,51,.981)
    clip('sash','d4',960,[[147,255],[323,260],[318,546],[144,543]],186,300,.905)
    clip('blue','v36',540,[126,354,426,847],214,348,1.08,.875)
    clip('ground','d11',480,[[93,94],[396,97],[399,506],[89,507]],196,263,1.03,.926)
    clip('wedge','v36',540,[198,53,338,278],133,210,1.32,.823)
    clip('leaf','d12',960,[2,58,958,392],322,112,1.04,.85)
    clip('curl','d13',960,[7,95,954,670],198,122,.97,.86)
    clip('flat','d3',960,[[743,690],[824,663],[845,852],[756,869]],98,206,1.13,.87)
    clip('pale','d3',960,[[718,312],[787,284],[799,417],[729,443]],101,193,1.15,.856)
    clip('attic','d3',960,[[374,309],[403,283],[407,359],[375,385]],68,119,1.03,.881)
    clip('arch','d3',960,[[642,1092],[799,1080],[810,1223],[649,1220]],167,154,1.56,.888)
    clip('fan','d3',960,[[644,1028],[799,1010],[802,1084],[649,1092]],164,74,1.51,.884)
    clip('fence','d3',960,[[402,1086],[448,1083],[448,1195],[402,1195]],70,133,1.83,.864)
    clip('flue','d3',960,[697,1277,758,1297],89,28,1.31)
    clip('plate','d3',960,[[126,1090],[133,1090],[133,1109],[126,1110]],14,30,1.25)
    clip('bracket','d3',960,[[242,1047],[272,1060],[267,1086],[245,1081]],60,69,1.24)
    # Only a clear wall patch is used for the fine pebbled plaster.
    clip('pebble','d3',960,[663,368,701,514],57,156,1.144)
    for key,median in [('pebble',[200,211,218]),('yellow',[211,218,228])]:
        p=plates[key].astype('f4')
        plates[key]=np.clip(p-cv2.GaussianBlur(p,(0,0),3)+median,0,255).astype('u1')
    # The two numbers at 24/8 and 25/6 occur together above one
    # recessed arch. The grille in V22 faces the other way along the street.
    clip('door24','v33',960,[180,175,781,989],353,472,1.14,.92)
    clip('left24','v33',960,[91,49,266,194],116,92)
    clip('right25','v33',960,[685,48,861,194],116,92)
    clip('wedge24','v33',960,[413,28,549,166],89,94)
    clip('head24','v44',960,[628,911,665,971],69,111,1.18,.91)
    clip('plate24','v44',960,[688,986,722,1023],56,60)
    clip('sash24','v44',960,[[467,629],[546,630],[550,763],[465,759]],122,197,1.10,.95)
    clip('sash25','v44',960,[[466,386],[538,388],[542,490],[465,487]],117,161,1.03,.93)
    clip('top24','v44',960,[304,191,375,272],107,126)
    clip('grill24','v44',960,[[456,920],[559,922],[561,1063],[457,1064]],179,231,1.12,.90)
    clip('apron24','v44',960,[451,780,575,825],174,65)
    clip('bud24','v44',960,[447,498,566,547],159,66)
    clip('curve24','v44',960,[454,282,562,328],161,67)
    clip('low24','v44',960,[457,1109,674,1154],234,54,1.08)
    clip('menu25','v22',960,[[1,1129],[54,1130],[55,1250],[1,1252]],101,204,1.31,.88)
    clip('grill25','v22',960,[[62,1069],[125,1073],[128,1212],[60,1214]],126,203,1.27,.87)
    clip('sashFlat','v34',280,[60,128,218,353],163,231,.99)
    clip('sashWave','v29',280,[73,109,201,301],148,219,.98)
    clip('sashMiddle','v35',280,[64,171,217,352],153,181,.981)
    clip('apronWave','v29',280,[50,322,225,386],173,65,.965)
    clip('apronFlat','v30',280,[69,337,242,398],173,62,.978)
    clip('apronMiddle','v35',280,[55,377,219,433],156,56,.971)
    clip('budCentre','v31',280,[26,35,264,237],75,68,.99)
    clip('lintel','d4',960,[37,765,417,949],385,192,1.104)
    clip('bracket4','d4',960,[89,721,138,821],62,102,1.03)
    clip('stand','d4',960,[448,725,571,958],137,264,1.093)
    clip('vent24','v44',960,[384,1119,451,1162],83,61)
    clip('bell25','v33',960,[864,553,959,641],88,80)
    clip('plate25','v33',960,[894,449,959,497],66,47)
    # Shelf with gutters for minification. No resampling after the projection.
    atlas=np.full((S,S,3),[176,191,207],'u1')
    sizes={}
    x=y=r=0
    for key,p in sorted(plates.items(),key=lambda a:-a[1].shape[0]):
        h,w=p.shape[:2]
        if x+w+10>S:x,y,r=0,y+r+10,0
        assert y+h+10<=S,(key,y,h)
        atlas[y:y+h+10,x:x+w+10]=cv2.copyMakeBorder(p,5,5,5,5,cv2.BORDER_REPLICATE)
        sizes[key]=[x+5,y+5,w,h]
        x+=w+10
        r=max(r,h)
    Image.fromarray(atlas[:,:,::-1]).save(out/'details.webp',quality=92,method=6)
    (out/'details.json').write_text(json.dumps(sizes,separators=(',',':'))+'\n')
    print('details',len(sizes),'photos',sorted(loaded),'bottom',y+r)
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('out',type=Path)
    opt=p.parse_args()
    extract(opt.root,opt.out)
