"""Close the roof finials from traced extents in three photographs.

This is a silhouette fit, not a scan. The unseen backs, the offsets of
the hands, and the small cuts in the drapery have no depth observations.
The source contours are in pixels at the widths in kinsky_media.json.
"""
import struct
import zlib
from functools import lru_cache

import cv2
import numpy as np
from fast_simplification import simplify
from scipy import ndimage as ndi
from skimage.measure import marching_cubes

from kinsky_match import project, solve, xyz

# Position along the folded frontage, outward offset, bottom and top,
# horizontal photo scale (px/m), and approximate half depth. The last two
# finials are the vase-like pinnacles on the tips of the two pediments.
# Front elevation first, then the south-west view and upper gallery view.
TRACES = [
    ((16.28,-1.07,25.35,27.64,81,.45),
     (28,'1603 533 1615 530 1634 538 1634 558 1652 565 1656 576 1668 581 1671 598 1665 626 1653 642 1652 669 1656 695 1597 695 1594 680 1597 657 1589 640 1586 610 1597 595 1581 586 1577 574 1592 562 1606 560 1599 548'),
     '1404 963 1424 960 1428 986 1451 998 1471 1028 1457 1036 1476 1051 1476 1072 1463 1089 1450 1172 1454 1184 1370 1194 1373 1183 1397 1173 1399 1138 1391 1082 1403 1058 1397 1020 1388 1000 1406 998',
     '1024 983 1043 982 1043 992 1056 998 1064 1013 1075 1025 1069 1071 1065 1109 1009 1104 1025 1096 1028 1060 1018 1027 1022 1007'),
    ((19.14,-1.11,25.35,27.71,128,.45),
     (120,'283 824 292 766 320 749 343 750 369 757 386 778 384 796 367 814 386 819 395 844 382 867 391 913 382 961 376 1028 382 1064 281 1068 283 1048 301 1045 288 1016 285 956 270 913 270 884 261 860 271 846'),
     '1594 938 1608 918 1637 915 1655 931 1649 956 1668 977 1665 1006 1652 1023 1662 1051 1651 1077 1649 1148 1581 1151 1582 1134 1600 1124 1600 1100 1591 1049 1596 1031 1572 998 1575 990 1591 985 1601 974',
     '1137 998 1163 999 1171 1015 1167 1027 1181 1038 1175 1081 1170 1128 1135 1122 1145 1109 1137 1076 1139 1035 1125 1039 1137 1022'),
    ((21.62,-1.11,25.35,27.59,128,.46),
     (120,'655 779 690 765 703 783 696 809 714 814 739 841 744 858 738 876 750 891 751 944 743 991 751 1016 741 1064 707 1062 694 1059 672 1069 650 1063 649 1040 646 997 626 959 613 943 615 917 627 906 607 895 604 871 617 843 655 808'),
     '1784 881 1807 885 1811 902 1810 914 1839 926 1850 951 1854 977 1844 997 1845 1049 1852 1074 1843 1112 1768 1118 1766 1096 1784 1081 1770 1020 1764 995 1753 983 1763 961 1768 937 1790 917 1782 897',
     '1238 1018 1253 1020 1259 1036 1273 1048 1284 1076 1281 1121 1286 1144 1239 1140 1243 1129 1241 1103 1230 1076 1233 1047'),
    ((24.29,-1.08,25.35,27.69,132,.46),
     (120,'1027 779 1043 757 1064 764 1074 777 1068 813 1080 822 1085 794 1099 786 1119 820 1111 844 1122 890 1102 921 1113 944 1096 970 1093 1042 1102 1064 1101 1079 1005 1080 1003 1069 1018 1063 1013 1000 990 988 981 971 963 929 964 907 980 898 1003 831 1031 803'),
     '1995 845 2014 836 2031 849 2035 871 2051 884 2060 855 2071 858 2085 914 2083 946 2074 964 2080 979 2066 1018 2066 1073 2077 1090 2072 1100 1970 1107 1970 1091 2008 1080 2005 1056 1982 1007 1979 984 1959 971 1959 955 1985 946 1992 879 1999 871',
     '1364 1035 1380 1037 1389 1050 1393 1041 1402 1047 1414 1081 1409 1108 1412 1162 1353 1156 1370 1146 1367 1128 1344 1095 1344 1073 1358 1064'),
    ((8.86,-.69,24.30,26.27,79,.39),
     (28,'1016 621 1022 610 1039 607 1051 615 1052 629 1071 642 1085 656 1088 689 955 757 962 714 974 696 981 663 1001 656 1016 646 1022 634'),
     '866 1168 875 1153 894 1149 908 1158 909 1170 938 1181 953 1209 860 1298 850 1294 841 1248 853 1226 870 1224 886 1192',
     '714 1015 724 1008 734 1009 742 1018 775 1035 785 1062 697 1107 708 1079 701 1057 701 1045 721 1036'),
    ((14.48,-.69,24.30,26.30,79,.39),
     (28,'1381 679 1390 643 1403 615 1401 598 1408 584 1429 579 1442 594 1441 611 1453 646 1478 651 1489 682 1481 698 1494 730 1491 740'),
     '1168 1203 1179 1168 1198 1151 1206 1107 1195 1093 1194 1075 1205 1062 1221 1064 1229 1074 1233 1098 1257 1129 1267 1138 1285 1163 1286 1200 1307 1231 1317 1267 1270 1261',
     '896 1087 902 1050 906 1036 909 1025 921 1023 934 1037 943 1056 967 1078 970 1099 988 1127 985 1145 967 1146'),
    ((26.27,-.74,24.28,26.28,130,.41),
     (120,'1345 937 1373 918 1395 929 1390 961 1408 979 1419 1001 1444 1012 1458 1043 1454 1060 1464 1076 1222 1194 1228 1152 1258 1111 1266 1070 1256 1047 1259 1031 1295 1024 1308 995 1338 972'),
     '2175 921 2191 914 2211 921 2210 946 2233 968 2260 1003 2256 1021 2134 1123 2131 1071 2145 1047 2137 1012 2151 991 2162 1033 2178 1023 2180 980 2190 950',
     '1460 1125 1470 1117 1481 1121 1488 1141 1521 1165 1527 1183 1430 1227 1446 1199 1447 1174 1459 1164'),
    ((31.86,-.74,24.28,26.27,131,.43),
     (120,'1912 1081 1919 1057 1943 1049 1948 1011 1958 998 1967 962 1955 947 1958 933 1986 923 2004 935 2005 971 2034 987 2055 977 2052 967 2074 971 2088 988 2110 1002 2102 1037 2116 1075 2110 1103 2122 1115 2129 1142 2166 1170 2166 1210'),
     '2587 984 2591 955 2623 928 2611 876 2613 863 2637 852 2651 861 2657 878 2682 864 2700 880 2723 918 2716 955 2738 1009 2761 1028 2765 1053 2739 1055',
     '1683 1221 1691 1199 1701 1183 1698 1165 1706 1153 1722 1155 1723 1166 1748 1177 1755 1205 1760 1238 1778 1260 1780 1282'),
    ((11.71,-.96,26.36,28.09,81,.40),
     (28,'1227 539 1237 519 1252 514 1267 519 1274 534 1262 546 1275 555 1280 572 1261 589 1266 607 1259 619 1263 631 1220 629 1221 616 1219 604 1222 595 1207 577 1213 558 1235 546'),
     '1073 1014 1074 995 1089 983 1112 986 1124 1004 1114 1023 1131 1044 1124 1068 1114 1083 1120 1109 1109 1122 1114 1141 1055 1140 1069 1119 1063 1107 1068 1086 1056 1057 1061 1039 1084 1025',
     '829 950 831 940 851 939 858 948 856 956 863 971 856 999 858 1026 822 1027 825 1009 816 977 823 964 835 959'),
    ((29.05,-1.30,26.36,28.00,132,.42),
     (120,'1643 772 1669 746 1699 744 1717 760 1723 782 1711 803 1734 816 1739 849 1718 878 1715 902 1724 917 1714 939 1726 973 1650 974 1657 941 1644 928 1650 904 1653 883 1627 858 1625 839 1641 822 1646 803 1665 802'),
     '2420 746 2444 718 2462 718 2483 737 2473 760 2493 782 2493 815 2472 843 2479 866 2470 884 2482 909 2416 908 2429 884 2415 866 2422 841 2408 814 2416 785 2443 767',
     '1595 1053 1603 1042 1619 1044 1626 1056 1622 1069 1633 1085 1626 1106 1625 1131 1630 1148 1587 1148 1593 1132 1585 1118 1593 1107 1586 1088 1596 1075 1608 1069'),
]


@lru_cache(None)
def camera(k):
    return solve(k)[0]


def trace(data):
    poly=np.fromstring(data,sep=' ',dtype='i4').reshape(-1,2)
    origin=poly.min(0)-8
    size=poly.max(0)-origin+9
    image=np.zeros((size[1],size[0]),'u1')
    cv2.fillPoly(image,[poly-origin],1)
    out=ndi.distance_transform_edt(1-image,return_indices=True)
    sdf=ndi.distance_transform_edt(image)-out[0]
    bounds=poly.max(0)-poly.min(0)
    center=poly.min(0)+bounds*.5
    def sample(xy):
        return ndi.map_coordinates(sdf,(xy-origin).T[::-1],order=1,mode='nearest')
    return center,bounds,sample,(image,out[1],origin)


def build(pictures,dest,preview=None):
    # Each finial occupies a padded cell. Pull its edge stone colour into
    # the hidden padding so the sky cannot bleed through the mip levels.
    atlas=np.zeros((2*370,5*312,3),dtype='u1')
    vertices=[]
    triangles=[]
    count=0
    for i,(anchor,front,side,upper) in enumerate(TRACES):
        u,d,lo,hi,ppm,r=anchor
        key,data=front
        center,bounds,dist,pad=trace(data)
        w,h=bounds[0]/ppm,hi-lo
        cell=np.asarray([312*(i%5),370*(i//5)])
        image,index,origin=pad
        px=pictures(key)[index[0]+origin[1],index[1]+origin[0]]
        step=.036
        ext=np.ceil(np.array([w,h,2*r])/(2*step)).astype(int)+3
        q=np.mgrid[tuple(slice(-v,v+1) for v in ext)]
        p=q.reshape(3,-1).T*step
        def planar(p):
            return center+p[:,:2]*[ppm,-bounds[1]/h]
        uv=planar(p)
        front_sdf=dist(uv)/ppm
        ridge=ndi.map_coordinates(cv2.cvtColor(px,cv2.COLOR_BGR2GRAY).astype('f4'),(uv-origin).T[::-1],order=1,mode='nearest')
        ridge=np.clip((ridge-np.mean(ridge))*.00092,-.033,.033)
        spread=np.minimum(1,np.sqrt(np.maximum(0,front_sdf)/(.54*r)))
        sdf=np.minimum(front_sdf,r*(.17+.83*spread)+ridge-np.abs(p[:,2]))
        for k,contour in [(22,side),(36,upper)]:
            mid,size,field,other=trace(contour)
            # Each mask is aligned independently to the IPR anchor. The
            # local derivative keeps the parallax of each camera, without
            # treating long-lens pose error as the depth of a carving.
            sample=np.eye(3)*.01
            sample=np.vstack([np.zeros(3),sample])
            xy=project(camera(k),k,xyz(u+sample[:,0],(hi+lo)/2+sample[:,1],d+sample[:,2]))
            mat=(xy[1:]-xy[:1])*100
            footprint=p@mat
            region=footprint[sdf>0]
            lower,upper_bound=region.min(0),region.max(0)
            scale=size/(upper_bound-lower)
            point=(footprint-(lower+upper_bound)*.5)*scale+mid
            if k==22 and key==28:
                # K28 is almost a silhouette against the sky. Its
                # oblique counterpart resolves the hair and drapery.
                mapping=mat,(lower+upper_bound)*.5,scale,mid,size,other
            observed=field(point)/np.mean(np.linalg.norm(mat,axis=0))
            sdf=np.minimum(sdf,observed+(.036 if k==22 else .046))
        volume=sdf.reshape(q.shape[1:])
        labels,n=ndi.label(volume>0)
        if n>1:
            sizes=np.bincount(labels.ravel())
            volume[(labels>0)&(labels!=sizes[1:].argmax()+1)]=-.1
        # Slight smoothing removes individual pixel steps but keeps the
        # outlines of hair, hands, wings and plinths.
        volume=ndi.gaussian_filter(volume,.62)
        v,f,_,_=marching_cubes(volume,0,spacing=(step,)*3,allow_degenerate=False)
        v,f=simplify(v,f,target_count=[2900,2400,1750][i//4],agg=5.5)
        v-=ext*step
        if key==28:
            mat,center3,scale,mid,size,(image,index,origin)=mapping
            straight=v[:,:2]*np.asarray([size[0]/w,-size[1]/h])
            xy=.79*straight+.21*(v@mat-center3)*scale+mid-origin+cell
            px=pictures(22)[index[0]+origin[1],index[1]+origin[0]]
        else:
            xy=planar(v)-origin+cell
        b,g,rgb=px.astype('f4').transpose(2,0,1)
        if key==28:
            good=(np.maximum(b,rgb)<145)&(np.abs(rgb-g)<18)&(np.abs(b-g)<16)
        else:
            good=(rgb-g<38)&(b<139)&(np.abs(g-b)<39)&(rgb>=9)
        good &= image.astype(bool)
        _,ids=ndi.distance_transform_edt(~good,return_indices=True)
        px=px[tuple(ids)]
        # Equalise different afternoon exposures using the original
        # stone. Hidden areas retain the nearest projected stone.
        value=cv2.cvtColor(px,cv2.COLOR_BGR2GRAY).astype('f4')
        value=np.clip(value*(1.12 if key==28 else .748)+8.,20,122)
        x,y=cell
        atlas[y:y+len(px),x:x+px.shape[1]]=value[...,None]*[.92,.973,1.068]
        # Some bases follow a raking cornice. Keep their sloping contact
        # edge and settle the lowest points on the two caps.
        v[:,1]=lo+h*(v[:,1]-v[:,1].min())/np.ptp(v[:,1])
        v[:,0]+=u
        v[:,2]+=d
        points=xyz(v[:,0],v[:,1],v[:,2])
        pos=np.rint((points-[720,24,-160])*1000)
        uv=np.rint(xy/np.asarray(atlas.shape[1::-1])*30000)
        vertices.append(np.column_stack([pos,uv]).astype('<i2'))
        triangles.append(f+count)
        count+=len(v)
        print('figure',i,len(f),'triangles',v.min(0).round(2),v.max(0).round(2))
    assert count<65535 and np.max(np.abs(np.vstack(vertices).astype('i4')))<32767
    payload=struct.pack('<II',count,sum(f.size for f in triangles))
    payload+=np.vstack(vertices).tobytes()+np.vstack(triangles).astype('<u2').tobytes()
    (dest/'figures.bin').write_bytes(zlib.compress(payload,9))
    cv2.imwrite(str(dest/'figures.webp'),atlas,[cv2.IMWRITE_WEBP_QUALITY,93])
    if preview:
        cv2.imwrite(str(preview/'figures.png'),atlas)
