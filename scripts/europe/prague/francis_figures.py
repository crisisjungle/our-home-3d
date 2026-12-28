"""Closed, image-constrained sculptural volumes for Křižovnické náměstí.

Contours are in a 240×320 reference grid fitted to each crop. No
generative geometry is used. Depth, backs and hidden folds are estimated
from distance to the silhouette, gradients in the photographed folds and
the available depth of the architectural recess. These are not scans.
"""
import struct
import zlib

import cv2
import numpy as np
from fast_simplification import simplify
from scipy import ndimage as ndi
from skimage.measure import marching_cubes

from francis_ipr import xyz
from francis_match import ANGELS, NICHES

# source, crop rectangle, upper elevation, local half-depth, outline
NICHES_TRACES=[
    ('s4',None,17.71,.291,
     '128 59 134 51 143 52 153 61 149 71 153 78 146 91 151 96 157 110 160 96 163 83 158 77 161 72 168 74 172 69 173 64 180 66 178 72 189 68 192 75 176 81 171 96 177 108 185 115 184 139 176 158 175 175 171 207 163 207 160 177 158 171 155 196 157 222 151 258 153 265 162 269 164 277 99 282 98 274 102 269 112 267 115 252 121 229 119 206 124 195 120 178 108 183 90 178 80 164 79 155 86 149 92 147 105 135 111 119 115 99 120 86 122 66'),
    ('s5',None,17.693,.321,
     '122 53 141 54 146 60 150 73 148 78 140 90 149 97 151 112 159 98 158 93 164 109 165 103 170 130 166 144 173 151 173 163 163 180 154 192 158 202 156 213 159 224 143 240 142 250 149 260 158 264 158 276 85 275 83 270 91 264 79 253 76 232 83 220 99 215 112 219 109 208 88 202 84 183 87 157 85 139 78 144 73 137 76 122 86 117 100 95 107 92 116 97 122 87 116 77 119 68'),
    ('s12',(367,409,650,798),17.717,.286,
     '105 39 119 33 129 36 135 46 133 60 128 69 135 74 150 79 156 88 160 105 169 102 176 92 188 89 195 94 187 104 181 108 173 112 169 126 158 130 147 119 153 145 158 179 154 213 148 250 144 271 151 274 152 292 73 292 71 285 62 286 69 273 80 261 86 238 97 206 95 177 98 138 99 129 92 135 82 150 73 152 75 168 67 168 62 151 55 150 56 141 62 136 55 109 41 111 40 104 54 101 52 92 59 91 62 100 77 99 77 105 64 108 69 126 82 118 79 101 86 83 100 76 103 69 99 58 98 45'),
    ('s6',None,18.215,.291,
     '170 41 176 37 181 20 184 32 181 44 178 47 182 53 173 68 171 81 164 94 161 112 154 118 146 136 146 150 139 156 145 163 141 180 152 193 154 206 146 209 150 219 146 232 143 256 150 266 157 271 153 275 153 280 81 280 75 273 79 261 75 241 69 226 68 205 58 192 59 182 66 162 71 148 75 129 81 122 80 113 87 106 95 108 102 99 96 84 99 74 113 72 122 79 120 92 128 99 139 95 146 81 156 70 160 62 162 50'),
    ('s8',None,17.664,.315,
     '83 65 90 59 102 54 108 60 104 66 115 75 126 89 135 92 142 102 158 99 165 95 170 90 174 91 177 85 180 90 172 107 169 128 162 138 166 158 159 162 147 154 142 169 146 186 138 192 135 204 130 220 126 230 123 251 125 258 142 263 142 269 77 269 78 263 90 258 95 243 96 231 100 222 88 221 97 210 91 199 90 192 94 184 98 168 95 156 94 151 85 155 81 166 75 170 72 164 73 149 79 139 83 126 82 109 88 102 97 96 89 81'),
]
ATTIC_TRACES=[
    ('s1',(21,563,372,1005),30.05,.359,
     '90 30 97 23 121 36 133 41 138 54 139 70 147 87 159 86 162 69 169 66 181 72 187 88 183 114 178 130 160 150 156 174 147 189 152 208 149 219 168 222 175 228 174 248 163 255 168 272 161 281 105 276 102 259 110 249 99 251 89 243 84 232 88 217 81 193 82 171 65 158 60 153 46 131 47 120 64 107 71 89 76 73 86 51 91 43'),
    ('s1',(554,180,867,621),29.84,.369,
     '110 19 123 14 141 19 142 31 139 41 146 45 146 57 156 64 162 71 179 63 182 54 191 54 197 60 202 88 199 101 194 106 195 124 188 138 178 150 161 163 149 173 135 173 137 193 143 196 147 215 154 229 143 241 137 251 145 260 76 260 81 249 77 234 58 239 50 235 54 214 47 213 45 194 53 172 53 162 41 161 37 133 31 129 28 117 26 109 32 101 40 102 46 110 48 92 55 70 68 55 77 57 84 65 104 60 106 46 101 35'),
    ('f161',(833,485,1044,718),30.97,.398,
     '97 58 108 55 119 60 119 69 125 74 136 63 151 56 153 20 160 21 159 51 183 40 190 52 164 63 166 99 161 125 162 153 160 177 161 211 154 220 149 228 153 239 115 238 105 230 108 218 99 210 97 193 103 169 101 148 91 141 87 125 85 105 84 90 88 83 99 96 102 84 94 74'),
    ('s2',(18,230,302,606),29.84,.349,
     '99 46 110 41 126 45 133 51 136 67 131 77 140 84 160 91 169 99 176 88 177 74 183 68 196 73 202 83 202 103 212 111 215 130 212 146 205 157 210 168 204 178 195 176 194 196 185 205 181 223 168 245 161 281 102 282 102 269 86 253 82 230 101 205 105 179 89 181 80 167 62 158 55 142 58 113 63 99 71 97 81 106 91 106 99 95 103 82 95 74 91 61'),
    ('s2',(573,582,915,1012),29.54,.362,
     '124 49 130 44 143 46 155 55 151 74 147 78 155 89 162 76 170 60 177 60 183 79 184 99 189 109 190 125 183 136 181 151 187 159 179 170 178 177 186 189 180 201 187 215 180 220 168 222 163 239 149 238 125 249 117 267 107 262 110 249 107 220 109 194 121 184 117 173 101 170 98 163 102 142 90 118 84 94 83 77 91 58 98 63 105 76 116 84 120 68 118 62'),
]
PILLAR_TRACE=('f95',(351,79,546,334),14.911,.214,
    '122 24 127 45 134 56 139 83 139 99 148 102 151 89 158 87 178 94 175 109 169 112 169 124 162 134 163 159 158 172 162 192 167 201 167 216 159 225 161 250 158 271 164 278 162 286 107 284 104 273 109 258 104 237 101 210 98 178 104 153 101 139 102 121 106 104 116 96 117 83 114 66 119 55 120 42')
# The independently surveyed lower edge of each individual plinth.
SOCLES=[27.756,27.766,28.142,27.749,27.742]
COLUMN=(10.174,13.346,-2.333)


def geometry(trace,i,lo,photo,*,openings=(),plaster=False):
    key,crop,hi,r,coords=trace
    src=photo(key)
    if crop:
        a,b,c,d=crop
        src=src[b:d,a:c]
    H,W=src.shape[:2]
    outline=np.fromstring(coords,dtype='f4',sep=' ').reshape(-1,2)
    fraction=outline/[240.,320.]
    y0,y1=fraction[:,1].min(),fraction[:,1].max()
    x0,x1=fraction[:,0].min(),fraction[:,0].max()
    scale=(hi-lo)/((y1-y0)*H)
    ext=np.array([(x1-x0)*W*scale,hi-lo])
    width,depth=ext[0]*[1.,1.,.817,.914,1.,.936,.934,.883,.935,1.,1.][i],r
    border=9
    g=np.round((fraction-[x0,y0])*[W,H]).astype('i4')
    a,b=int(round(x0*W)),int(round(y0*H))
    w,h=g.max(0)+1
    chip=src[b:b+h,a:a+w]
    source=np.zeros(chip.shape[:2],'u1')
    cv2.fillPoly(source,[g],255)
    for path in openings:
        line=np.fromstring(path,dtype='f4',sep=' ').reshape(-1,2)
        start=np.round((line/[240.,320.]-[x0,y0])*[W,H]).astype('i4')
        cv2.fillPoly(source,[start],0)
    use=(cv2.erode(source,np.ones((5,5),'u1'))>0)
    # Exclude the sky, white mortar and aluminium net in gaps between
    # the darker silhouettes of the angels and the floral column.
    blue,green,red=chip.astype('f4').transpose(2,0,1)
    if i>=5:
        use&=(blue-red<48)&(green<134)&(red<152)
    if i<5:
        use&=(red>31)|(green>31)
    _,ids=ndi.distance_transform_edt(~use,return_indices=True)
    plate=chip[tuple(ids)]
    light=cv2.cvtColor(plate,cv2.COLOR_BGR2GRAY).astype('f4')
    # Small residual variations represent the folds in the carving,
    # separate from the low frequency mass of the head and drapery.
    relief=(light-cv2.GaussianBlur(light,(0,0),max(h,w)*.068))/176
    if i>=5:
        v=np.clip(light*(1.105 if i!=10 else 1.04)+15,24,140)
        plate=v[...,None]*np.array([.977,1.,1.026])
    else:
        v=np.clip((light-86.)*.68+118,34,222)
        tint=np.array([.84,.949,1.03])
        plate=.788*v[...,None]*tint+.212*plate.astype('f4')
        if i==2:
            # The brass cross belongs to the statue, including the edge
            # of the hand. Colour just its original photographed pixels.
            m=(red-blue>16)&(red>171)&(green>157)
            j,k=np.indices(v.shape)
            m&=(k<v.shape[1]*.32)&(j<v.shape[0]*.53)
            plate[m]=v[m,None]*[.434,1.085,1.25]
    if plaster=='gilt':
        plate=chip[tuple(ids)].astype('f4')*[.933,.972,1.018]+3
    elif plaster:
        v=np.clip(light*.814+38.,42.,248.)
        plate=.86*v[...,None]*np.array([.938,.984,1.013])+.14*chip
    thumb=cv2.resize(np.clip(plate,0,255).astype('u1'),(300,576) if i<5 else (245,369),interpolation=cv2.INTER_AREA)

    step=.0125 if i!=10 else .009
    nx,ny=np.maximum(1,np.rint(ext/step).astype('i4'))
    mask=np.pad(cv2.resize(source,(nx,ny),interpolation=cv2.INTER_AREA)>100,border)
    surface=np.pad(cv2.resize(relief,(nx,ny),interpolation=cv2.INTER_LINEAR),border,mode='edge')
    sdf=(ndi.distance_transform_edt(mask)-ndi.distance_transform_edt(~mask))*step
    bulk=ndi.gaussian_filter(np.maximum(0,sdf),max(2.,.046/step))
    core=ndi.maximum_filter(bulk,size=13)
    # The edge approaches a rounded contour (zero thickness). Smooth
    # radius changes at the shoulders and the foot of the plinth.
    amount=np.sqrt(np.maximum(0.,sdf)/(r+.02))
    rad=depth*np.clip(.40*amount+.66*np.sqrt(np.maximum(0.,bulk)/r),0.,1.)
    near=np.clip(surface,-.54,.55)*np.minimum(.094,rad*.6)
    y,x=np.indices(sdf.shape)
    side=1.-np.clip((x-border)/nx,0.,1.)
    center=.19*core*(side-.5)+.052*np.clip(surface,-.55,.55)
    nz=int(np.ceil((r+.136)/step))
    z=np.arange(-nz,nz+1)*step
    volume=np.minimum(sdf[...,None],np.minimum(
        (rad+center+near)[...,None]-z,
        (rad*.872-center)[...,None]+z))
    volume=ndi.gaussian_filter(volume,.59)
    v,f,_,_=marching_cubes(volume,0,allow_degenerate=False)
    v,f=simplify(v,f,target_count=4620 if i<5 else 3220,agg=5.4)
    sy=np.clip((v[:,0]-border+.5)/ny,0.,1.)
    sx=np.clip((v[:,1]-border+.5)/nx,0.,1.)
    # Match the lower surface of the stone to the supporting block.
    dx=(sx-.5)*width
    h=hi-(sy-sy.min())/np.ptp(sy)*(hi-lo)
    d=(v[:,2]-nz)*step
    return np.stack([dx,h,d],-1),f,np.stack([sx,sy],-1),thumb


def build(dest,photo,write):
    atlas=np.zeros((1024,1632,3),'u1')
    points=[];triangles=[];nv=0
    traces=NICHES_TRACES+ATTIC_TRACES+[PILLAR_TRACE]
    for i,t in enumerate(traces):
        if i<5:
            x,d=NICHES[i]
            y=15.43
            angle=[-43.,0.,0.,0.,45.][i]
            d=(-1.198 if i in (1,2,3) else d)-.095
        elif i<10:
            x,_,d=ANGELS[i-5];y=SOCLES[i-5]
            angle=[-35.,-6.,0.,5.,36.][i-5]
        else:
            x,y,d=COLUMN;angle=42.
        v,f,uv,image=geometry(t,i,y,photo)
        a=np.deg2rad(angle)
        u,h,e=v.T
        p=xyz(x+u*np.cos(a)+e*np.sin(a),h,d+e*np.cos(a)-u*np.sin(a))
        ox,oy=(i*326+12,12) if i<5 else ((i-5)*272+12,634)
        H,W=image.shape[:2]
        atlas[oy-10:oy+H+10,ox-10:ox+W+10]=cv2.copyMakeBorder(image,10,10,10,10,cv2.BORDER_REPLICATE)
        xy=(uv*[W-1,H-1]+[ox+.5,oy+.5])/np.array(atlas.shape[1::-1])
        point=np.column_stack([np.rint((p-[196.5,20.,21.425])*1000),np.rint(xy*30000)])
        assert np.max(np.abs(point))<32767 and np.isfinite(point).all()
        points.append(point.astype('<i2'))
        triangles.append(f+nv)
        nv+=len(v)
        print(t[0],len(f),'triangles, extents',np.ptp(v,axis=0).round(3))
    assert nv<65536
    data=struct.pack('<II',nv,sum(t.size for t in triangles))
    data+=np.vstack(points).tobytes()+np.vstack(triangles).astype('<u2').tobytes()
    (dest/'figures.bin').write_bytes(zlib.compress(data,9))
    write('figures',atlas,94)
