"""Small-area observations of the two ends of house 553.

The two photos are too oblique for a full public comparison. Local
homographies of the near window bays and the door leaf are preferable
to extending the fit down the length of the road. No projection of the
2024 scaffolding or the pedestrians onto the finished wall.
"""
import numpy as np
import cv2
from storch_register import source

# Three rows of glass centres, from the 2012 plate. Last two rows in
# original 960 px images and in metres from the eastern party wall.
U=[2.49,5.65,8.53,11.54,14.51,17.393,20.52]
Y=[24.13,20.132,15.573]
SX1=np.array([[[189,65],[282,156],[346,211],[393,265],[436,308],[466,356],[496,388]],
              [[174,219],[277,299],[348,351],[404,403],[444,433],[477,469],[505,496]],
              [[157,464],[280,513],[360,542],[412,577],[461,595],[493,610],[520,628]]])*1154/728.+[0,125]

def crop(k,imCorners,width,height):
    corners=np.float32([[0,0],[width-1,0],[width-1,height-1],[0,height-1]])
    mat=cv2.getPerspectiveTransform(np.float32(imCorners),corners)
    return cv2.warpPerspective(source(k),mat,(width,height),flags=cv2.INTER_LANCZOS4)

def sixt_windows(u,y):
    # Use just the 3 x 4 marks closest to the door. The principal
    # window axes are coplanar. Decorative capitals sit in front.
    marks=np.stack(np.meshgrid(U[:4],Y),axis=-1).reshape(-1,2)
    xy=SX1[:,:4].reshape(-1,2)
    mat,_=cv2.findHomography(marks,xy)
    pos=cv2.perspectiveTransform(np.float32(np.stack([u,y],axis=-1)),mat)
    return cv2.remap(source(101),pos,None,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE).astype('f4')

def leaf():
    # Top is the sill beneath the arched fanlight, bottom the stone
    # threshold. Both edges are inside the orange scaffolding frame.
    return crop(110,[(282,880),(341,887),(341,972),(282,982)],76,101)

if __name__=='__main__':
    print(leaf().shape)
