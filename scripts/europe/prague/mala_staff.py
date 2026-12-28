"""Two views of the real Malostranské náměstí stops.

Run in the external Prague workspace after mala_match. Front panes are
isolated from the photographs with no passenger, vehicle or neighbouring
wall. UVs and box edges are specific to each stop and date. Provenance
and CC BY-SA 4.0 in prague/mala/CREDITS.txt and mala_media.json.
"""
import cv2 as cv
import numpy as np
from mala_match import picture, BASE

def make():
    out=np.zeros((1024,512,3),'u1')
    def put(key,quad,rect):
        x,y,w,h=rect
        src=picture(key)
        M=cv.getPerspectiveTransform(np.float32(quad),np.float32([
            [0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
        pane=cv.warpPerspective(src,M,(w,h),flags=cv.INTER_CUBIC)
        out[y-3:y+h+3,x-3:x+w+3]=cv.copyMakeBorder(pane,3,3,3,3,cv.BORDER_REPLICATE)
    put('t35',[(843,647),(1064,677),(1064,912),(848,895)],(6,6,252,276))
    put('t35',[(853,1018),(1032,1027),(1032,1152),(856,1142)],(6,292,200,138))
    put('t35',[(865,1281),(1031,1282),(1034,1455),(866,1463)],(6,440,202,205))
    put('t35',[(855,1515),(1072,1508),(1079,1683),(857,1696)],(6,656,249,202))
    put('t35',[(875,1891),(1055,1867),(1060,1970),(879,2005)],(6,872,218,131))
    put('t9',[(703,845),(730,847),(732,887),(704,886)],(282,6,190,208))
    put('t9',[(704,896),(728,896),(731,950),(705,951)],(282,224,187,278))
    put('t9',[(705,961),(732,960),(733,984),(706,985)],(282,516,186,145))
    put('t9',[(708,998),(728,997),(727,1037),(709,1040)],(282,677,168,273))
    out[974:,304:470]=255
    assert cv.imwrite(str(BASE/'staff.webp'),out,[cv.IMWRITE_WEBP_QUALITY,92])
if __name__=='__main__':make()
