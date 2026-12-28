"""Piazza del Duomo photographic atlas. Requires Python 3, OpenCV and numpy.

Dimensions in the control tables refer to the respective Commons previews.
The atlas contains no video frames. See CREDITS.txt for the original photos.
"""
import json
import hashlib
import subprocess
from pathlib import Path
import argparse
import cv2 as cv
import numpy as np

OUT = Path(__file__).resolve().parents[3] / 'web/europe/galleria'
HOST = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/'
PHOTOS = {
    'n9': (3840,'f/fd/Milano_-_portici_settentrionali_di_piazza_Duomo_-_202109022244.jpeg'),
    'north1': (2592,'b/bd/Galleria-Vittorio-Emanuele_entrance.jpg'),
    'north4': (500,'a/a0/Entrance_Galleria_Vittorio_Emanuele_-_panoramio.jpg'),
    'south1': (3840,'0/07/Immeuble_Sud_Ouest_Piazza_Duomo_-_Milan_%28IT25%29_-_2022-09-03_-_2.jpg'),
    'south5': (960,'6/63/Palazzo_dei_Portici_Meridionali_-_Milano.jpg'),
    'north5': (960,'a/a9/Galleria_di_Milano%2C_ingresso_da_piazza_della_Scala.jpg'),
    'coat0': (500,'c/c8/Il_mosaico_dell%27ottagono_della_Galleria_Vittorio_Emanuele_II_di_Milano.jpg'),
    'coat9': (960,'f/f2/IMG_4338_-_Milano_-_Galleria_Vittorio_Emanuele_-_Le_4_capitali_d%27Italia_-_1_-_Milano_-_Foto_Giovanni_Dall%27Orto_20-jan_2007.jpg'),
    'coat10': (960,'0/03/3494_-_Milano_-_Galleria_Vittorio_Emanuele_-_Stemma_di_Torino_-_Foto_Giovanni_Dall%27Orto%2C_22-June-2007.jpg'),
    'turin4': (960,'d/df/IMG_4340-_Milano_-_Galleria_Vittorio_Emanuele_-_Le_4_capitali_d%27Italia_-_3_-_Firenze_-_Foto_Giovanni_Dall%27Orto_20-jan_2007.jpg'),
    'turin9': (960,'3/3a/IMG_4341_-_Milano_-_Galleria_Vittorio_Emanuele_-_Le_4_capitali_Roma_-_Foto_Giovanni_Dall%27Orto_20-jan_2007.jpg'),
    's10': (960,'1/17/Portici_settentrionali_di_piazza_Duomo_-_Milano_01.jpg'),
    'gall6': (3840,'b/b9/Milano_-_Galleria_Vittorio_Emanuele_-_Vista_dall_alto_dell_Ottagono_e_lunette.jpg'),
    'r4': (3840,'d/d3/Palazzo_Reale_Milano_2022-09-28_01.jpg'),
    'a1': (500,'2/2a/Museo_del_Novecento_Arengario_%28Milano%29.jpg'),
    'arengario8': (960,'0/08/Milano_Piazza_del_Duomo_Museo_del_Novecento_2.jpg'),
    'inside1': (960,'4/4f/Galleria_Vittorio_Emanuele_II%2C_Milan%2C_interior.jpg'),
    'san5': (500,'3/36/6033MilanoSGottardoCorte.jpg'),
    'tile25': (3840,'9/97/Milano_Cattedrale_di_Santa_Maria_Nascente_Blick_vom_Dach_auf_die_Piazza_del_Duomo_2.jpg'),
    'carminati15': (3840,'9/94/Palais_Carminati_-_Milan_%28IT25%29_-_2022-09-03_-_1.jpg'),
    'vener3': (3840,'c/c5/Palazzo_della_Veneranda_Fabbrica_del_Duomo_Milano_2022-09-28_01.jpg'),
    'vener6': (960,'9/9d/Palazzo_della_Veneranda_Fabbrica_del_Duomo_%28Milan%29-Clock.jpg'),
    'veneranda18': (960,'d/d2/Palais_Veneranda_Fabbrica_Duomo_-_Milan_%28IT25%29_-_2022-09-02_-_1.jpg'),
    'veneranda22': (500,'0/06/Palais_Veneranda_Fabbrica_Duomo_-_Milan_%28IT25%29_-_2022-09-02_-_5.jpg'),
    'corso22': (960,'3/3f/Corso_Vittorio_Emanuele_II_Milano_2022-09-28_01.jpg'),
    'archb38': (960,'7/70/Palais_Arcivescovado_-_Milan_%28IT25%29_-_2022-09-02_-_3.jpg'),
    'archb40': (960,'0/0e/Palais_Arcivescovado_-_Milan_%28IT25%29_-_2022-09-02_-_5.jpg'),
    'moon2': (960,'7/7b/Lunetta_Europa_-_Galleria_Vittorio_Emauele_II_-_Milano.jpg'),
    'moon3': (960,'f/ff/3490_-_Milano_-_Galleria_Vittorio_Emanuele_-_L%27Asia_-_Foto_Giovanni_Dall%27Orto_22-Jun-2007.jpg'),
    'moon6': (960,'a/a1/IMG_6941_-_Milano_-_Galleria_Vittorio_Emanuele_II_-_L%27Africa_-_Mosaico_-_Foto_Giovanni_Dall%27Orto_-_8-Mar-2007.jpg'),
    'lunette0': (960,'c/c8/Lunetta_America_-_Galleria_Vittorio_Emanuele_II_-_Milano.jpg'),
    'arengario5': (960,'a/a7/Milano_Piazza_del_Duomo_Museo_del_Novecento_3.jpg'),
}


def load(work, key):
    width, src = PHOTOS[key]
    path = work / (key + ('-3840' if width==3840 else '-orig' if key=='north1' else '') + '.jpg')
    if not path.is_file():
        url = HOST + src + '/' + str(width) + 'px-' + src.split('/')[-1]
        if key=='north1':
            url='https://upload.wikimedia.org/wikipedia/commons/'+src
        subprocess.run(['curl','--fail','-L','--max-time','420',url,'-o',str(path)],check=True)
    photo = cv.imread(str(path))
    assert photo is not None and photo.shape[1]==width, path
    print(key,photo.shape[1],hashlib.sha256(path.read_bytes()).hexdigest()[:16])
    return photo


def pavilion(work):
    """Align the sharper oblique view to Lauraderiu's frontal elevation.

    Control rows are the parapet, three cornices, capitals, balcony,
    window springs and pedestal caps. Each row follows the different
    perspective of the projecting towers and the recessed central barrel.
    """
    source=load(work,'north1')
    assert hashlib.sha256((work/'north1-orig.jpg').read_bytes()).hexdigest()=='11b0f603927cf544fd932386f17fe5580d49c50e5bbdaaa6ae037924423e3179'
    h,w=1356,1136
    v,u=np.indices((h,w),dtype=np.float32)
    u,v=u*676/w,v*808/h
    keys=[0,19,55,103,151,179,207,337,466,496,529,571,616,655,676]
    a=[42,49,83,121,160,182,201,310,421,439,468,502,538,568,578]
    b=[19,42,72,118,161,181,204,311,416,442,463,506,550,582,596]
    t=v/808
    x=np.interp(u,keys,a)*(1-t)+np.interp(u,keys,b)*t
    y=np.interp(v,[0,71,127,181,248,278,402,437,510,575,626,759,808],
                [4,58,102,140,197,222,315,342,399,451,503,602,624])
    x=390+x*1730/608
    y=y*1810/641
    shot=cv.remap(source,x.astype(np.float32),y.astype(np.float32),cv.INTER_LANCZOS4)
    # Reduce the direct sun on the capitals and retain the carved relief.
    shot=shot.astype(np.float32)
    broad=cv.GaussianBlur(cv.resize(shot,(w//6,h//6)),(0,0),6.)
    soft=cv.resize(broad,(w,h),interpolation=cv.INTER_CUBIC)
    return np.uint8(np.clip(shot*.951+12.-.215*(soft-137.),14,248))


def build(work):
    sheets = {}
    loaded = {'key':None}
    def patch(name, key, w, h, points, gain=1, gamma=1, raw=0):
        if loaded['key']!=key:
            loaded['im'] = load(work,key)
            loaded['key'] = key
        src = loaded['im']
        scale = src.shape[1]/(raw or (500 if key in ('san5','a1') else 960))
        if len(points)==4:
            x0,y0,x1,y1 = points
            points = [x0,y0,x1,y0,x1,y1,x0,y1]
        pts = (np.float32(points).reshape(4,2)+.5)*scale-.5
        warp = cv.getPerspectiveTransform(pts,np.float32([[0,0],[w,0],[w,h],[0,h]]))
        im = cv.warpPerspective(src,warp,(w,h),flags=cv.INTER_LANCZOS4)
        im = 255*gain*(im.astype(np.float32)/255)**gamma
        sheets[name] = np.uint8(np.clip(im,0,255))

    # Front elevation of the arch. Only the pixels on the solid spandrels,
    # archivolts and frieze are applied. Each of the three passages is open.
    sheets['triumph']=pavilion(work)
    # First and second octagonal coffers visible under the entrance arch.
    patch('vaultRose','north4',108,108,[292,107,319,101,309,132,281,138],1.7,.672,raw=500)
    patch('vaultRose2','north4',108,108,[268,139,296,126,290,168,261,176],1.64,.671,raw=500)
    patch('northEnd','n9',224,476,[324,266,370,266,369,376,324,376],1.26)
    patch('north1','n9',108,452,[97,268,118.3,268,118.2,373,97.3,373],1.28)
    patch('north2','n9',108,452,[118.7,268,139.1,268,139.1,373,118.7,373],1.28)
    patch('north3','n9',108,452,[232.3,267,254.8,267,254.7,375,232.3,375],1.23)
    patch('loggia','n9',128,420,[620.5,290,646.2,290,646.2,382,620.5,382],1.27)
    patch('northArch','n9',92,98,[149,372,170,395],1.39)
    patch('awning','n9',96,78,[88,376,108,396],1.4)
    patch('east1','n9',136,452,[754,253,783.4,253,783.7,384,754.5,384],1.22)
    patch('east2','n9',136,452,[783.9,253,812.1,253,812.4,384,784.3,384],1.22)
    patch('southEnd','south1',340,668,[166,25,275,45,272,350,160,335],.91)
    patch('south1','south1',152,660,[276,46,334,57,329,355,273,351],.91)
    patch('south2','south1',152,660,[335,57,391,67,386,360,330,355],.91)
    patch('south3','south1',152,660,[391,67,445,78,442,365,386,360],.91)
    patch('southArch','south1',162,154,[332,352,389,357,387,407,333,403],1.03)
    patch('capital','south1',104,100,[324,388,342,408],1.22)
    patch('shop','south1',120,142,[341,374,381,378,380,414,341,413],1.06)
    patch('towerRelief1','a1',120,120,[16,513,124,513,117,617,0,617])
    patch('towerRelief2','a1',120,120,[370,513,476,513,499,617,383,617])
    patch('towerGate','a1',184,224,[160,513,333,513,345,748,145,748])
    patch('towerWindow','a1',96,156,[210,93,290,93,293,222,207,222],.84)
    patch('towerPier','arengario5',83,222,[280,140,295,138,293,234,277,238],1.12)
    patch('stairWall','arengario5',137,128,[280,383,403,376,403,435,279,438],1.03)
    patch('stairDoor','arengario5',104,226,[449,379,531,377,531,547,449,546],1.03)
    patch('lowerLights','arengario5',100,218,[361,247,405,243,405,352,361,356],.88)
    patch('glassPane','arengario5',69,82,[451,146,470,145,470,171,451,172],.92)
    patch('towerBay','arengario8',88,204,[623,150,673,143,674,270,624,276],1.3)
    patch('towerBase','arengario8',96,172,[559,451,602,446,602,559,559,561],1.13)
    patch('towerDoor','arengario8',116,186,[614,448,690,441,690,568,614,568],1.13)
    # Dressed Santa Margherita stone and inlaid paving under the arcades.
    patch('shaft','s10',72,186,[568,305,623,304,627,475,567,477],1.18)
    patch('terracotta','s10',114,112,[314,543,392,541,413,597,304,602],.95)
    patch('ivory','s10',102,92,[216,562,283,561,273,619,168,619],1.04)
    patch('coffer','s10',192,156,[149,67,341,72,323,128,202,120],1.92,.78)
    # The paired palace window hoods alternate in the real elevation.
    patch('palaceA','r4',144,576,[556.8,148,604,147,604,336,556.8,337],.98)
    patch('palaceB','r4',144,576,[605,147,651,147,651,335,605,336],.99)
    patch('palaceC','r4',144,576,[699,145,746,144,746,331,700,332],.99)
    patch('palacePort','r4',184,576,[413,131,461.5,131,461.5,339,413,340],1.03)
    patch('palaceDoor','r4',168,168,[62,289,119,288,119,351,62,352],1.12)
    patch('pebbles','r4',256,240,[560,419,669,418,855,632,720,632],1.06)
    patch('border','r4',136,236,[434,442,474,442,459,603,379,603],1.0)
    patch('inside1','gall6',160,641,[51,154,157,156,157,606,50,626],1)
    patch('inside2','gall6',160,641,[158,157,261,163,261,594,158,607],1)
    patch('inside3','gall6',160,641,[659,222,727,215,727,494,659,480],.99)
    patch('galleryPrada','gall6',145,202,[361,428,403,416,402,493,361,510],1.08)
    patch('galleryLV','gall6',141,203,[680,402,715,401,715,499,680,494],1.06)
    patch('rosette','gall6',92,92,[441,553,475,546,485,573,449,583],1.12)
    patch('mosaic','inside1',420,220,[360,635,580,641,671,690,233,682],1.08)
    patch('brick','san5',62,190,[168,255,201,255,201,352,168,352],1.06)
    patch('belfry','san5',62,142,[167,165,200,165,200,250,167,250],1.04)
    patch('apse','san5',90,244,[292,383,348,383,365,530,306,530],.91)
    patch('ember','tile25',108,100,[936.5,271.5,954.5,275.5,948.8,280.2,926.25,277.5],.98)
    # West edge. The upper Carminati elevation was surveyed from two
    # different days. In Chabe01's photo the adjoining bay is scaffolded.
    patch('westGold','tile25',372,500,[2471,1050,2818,1047,2820,1543,2470,1546],.98,.94,raw=3840)
    patch('orefici','tile25',262,486,[799,943,993,969,997,1413,793,1368],1.04,.92,raw=3840)
    patch('oreficiGate','tile25',148,488,[1016,955,1108,953,1113,1403,1010,1403],1.13,.78,raw=3840)
    patch('oreficiSide','tile25',186,486,[1139,953,1312,940,1307,1392,1138,1406],1.24,.781,raw=3840)
    patch('carminati','carminati15',1176,562,[158,194,853,191,849,523,155,529],1.08,.98)
    patch('carminatiEnd','carminati15',179,556,[76,202,158,194,155,529,79,523],1.14,.98)
    patch('carminatiClock','carminati15',40,40,[496,435,513,451],1.24)
    # East façade opposite the apse. Make the upper and lower parts
    # separately, as the angle up from the street is acute.
    patch('fabbrica1','vener3',162,482,[363,103,437,104,433,321,348,321],1.04)
    patch('fabbrica2','vener3',162,482,[509,104,581,105,599,320,516,321],1.06)
    patch('fabbrica3','vener3',162,482,[437,104,509,104,516,320,433,320],1.06)
    patch('fabbricaGate','vener3',150,275,[433,320,516,320,523,491,425,491],1.055)
    patch('fabbricaBar','vener3',150,275,[348,320,433,320,425,491,326,491],1.055)
    patch('fabbricaShop','vener3',150,275,[263,320,348,320,326,491,230,491],1.11)
    patch('fabbricaPane','veneranda18',102,244,[466,446,561,425,566,640,461,642],1.12)
    patch('fabbricaClock','vener6',192,192,[391,241,543,307,543,515,391,454],1.05)
    patch('fabbricaCarving','veneranda22',106,70,[170,155,206,155,206,178,170,178],1.04,raw=500)
    patch('fabbricaRight','veneranda22',86,74,[285,35,363,33,363,77,285,81],1.1,raw=500)
    patch('fabbricaLeft','veneranda22',86,74,[132,49,194,48,194,86,132,91],1.12,raw=500)
    patch('fabbricaWing','veneranda18',147,490,[625,134,713,95,761,428,634,444],1)
    patch('corsoShop','corso22',149,208,[777,272,894,250,898,419,777,375],1.14)
    patch('corsoGrey','corso22',128,133,[196,89,234,121,234,163,196,137],1.08)
    patch('corsoPavers','corso22',149,149,[417,422,515,422,531,563,382,563],1.14)
    patch('corsoLintel','corso22',88,216,[322,38,350,69,350,181,322,159],1.1)
    patch('corsoLamp','corso22',149,194,[30,202,136,221,135,311,29,282],1.1)
    patch('archbishop','archb38',1024,256,[34,128,910,26,913,317,46,320],1.105,.96)
    # Keep the shops' doors clear of foreground parked cars and cut the
    # long lamp standard out of the brickwork to the right of the gate.
    palace=sheets['archbishop']
    palace[0:43,783:878]=palace[0:43,566:661]
    palace[41:122,825:852]=palace[41:122,907:934]
    palace[122:254,830:851]=palace[122:254,905:926]
    palace[230:256,0:750]=palace[230:256,118:119]
    palace[223:256,860:1024]=palace[223:256,903:904]
    patch('archbishopA','archb40',106,366,[125,26,209,26,209,293,125,293],1.04)
    patch('archbishopB','archb40',106,366,[210,26,279,26,279,293,210,293],1.04)
    patch('archbishopDoor','archb40',132,366,[383,26,472,26,472,293,382,293],1.14)
    patch('display','south5',172,448,[824,254,895,234,949,585,860,585],1.28)
    patch('display2','south5',140,358,[503,390,564,361,576,598,505,618],1.07)
    patch('acanthus','south5',142,152,[594,241,686,218,697,298,625,303],1.29)
    patch('scala','north5',536,248,[225,25,735,25,770,270,193,270],.96)
    patch('scalaWin','north5',172,266,[764,56,891,55,951,243,820,243],1.08)
    patch('savoy','coat0',384,384,[88,457,403,457,598,630,-125,630],1.1,raw=500)
    patch('milano','coat9',224,224,[228,43,722,42,823,619,108,619])
    patch('torino','coat10',224,224,[258,29,606,192,822,617,206,449])
    patch('firenze','turin4',224,224,[204,28,755,28,883,527,84,527])
    patch('roma','turin9',224,224,[207,35,749,31,869,551,65,548])
    patch('europa','moon2',338,148,[8,64,958,207,958,542,8,383],1.065)
    patch('asia','moon3',338,148,[10,109,940,42,946,335,21,405],1.18)
    patch('africa','moon6',338,148,[33,74,799,64,790,279,33,266],1.225)
    patch('america','lunette0',338,148,[2,170,943,88,934,316,1,425],1.125)
    return sheets


def pack(sheets):
    # Leave a replicated gutter for the two closest mipmap levels.
    gutter=6
    width=2368
    used=np.zeros(width,dtype=int)
    out=np.full((4096,width,3),149,dtype='uint8')
    uv={}
    for key,img in sorted(sheets.items(),key=lambda kv:-kv[1].shape[0]):
        h,w=img.shape[:2]
        y,x=min((used[x:x+w+gutter*2].max(),x) for x in range(0,width-w-gutter*2+1,4))
        assert y+h+gutter*2<=out.shape[0],key
        used[x:x+w+gutter*2]=y+h+gutter*2
        tile=cv.copyMakeBorder(img,gutter,gutter,gutter,gutter,cv.BORDER_REPLICATE)
        out[y:y+h+gutter*2,x:x+w+gutter*2]=tile
        uv[key]=[x+gutter,int(y)+gutter,w,h]
    height=int(np.ceil(used.max()/64)*64)
    print('atlas',width,height)
    assert cv.imwrite(str(OUT/'atlas.webp'),out[:height],[cv.IMWRITE_WEBP_QUALITY,92])
    (OUT/'atlas.json').write_text(json.dumps({'size':[width,height],'patch':uv},indent=None,separators=(',',':'))+'\n')


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work',type=Path)
    folder = parser.parse_args().work
    folder.mkdir(parents=True,exist_ok=True)
    pack(build(folder))
