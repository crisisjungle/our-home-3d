"""Orthorectified details of the two Milan transept chapels. Coordinates
refer to 540 px wide study images. Keys are independent photographic
plates, not north/south mirror copies. Wikimedia metadata on tr0 and tr16
conflicts with the photographed mitre, crozier and EGO SVM PASTOR BONVS.
Both details are used on the SOUTH altar only.
"""
from chapel_relief import reliefs
from photoplates import warp,finish
stone=[];glass=[];carving=[]
def image(k,n,q,w,h,gain=1.0,pool=stone):
    pool.append((k,warp('tr%dL'%n,q,w,h,540),gain))
# Altar of the Madonna dell'Albero, north. Front of the bronze antependium
# and centre tabernacle come from the lower angle with no railing.
image('columnN',11,[(147,264),(170,264),(164,455),(137,455)],96,615,1.14)
image('capN',11,[128,226,177,273],156,150,1.18)
image('drumN',11,[(174,222),(344,221),(350,472),(175,472)],504,719,1.12)
image('wingN',11,[(178,235),(213,240),(211,465),(175,465)],135,707,1.19)
image('wingNR',11,[(310,225),(344,218),(344,463),(314,463)],122,720,1.14)
image('baseN',1,[(126,264),(456,261),(463,405),(119,405)],988,421,1.12)
image('podiumN',11,[(456,525),(523,525),(539,618),(469,619)],205,271,1.12)
image('letteringN',10,[242,210,318,237],251,97,1.59)
image('tabernacle',11,[228,497,283,556],191,199,1.28)
image('tableN',1,[(200,355),(389,351),(390,405),(200,405)],550,163)
image('crownN',11,[(113,87),(404,85),(411,231),(111,237)],949,455,1.2)
image('inscriptionN',11,[(216,166),(298,164),(297,194),(218,198)],281,108,1.42)
image('angelsN',11,[174,13,354,119],571,316,1.36)
image('saintNL',11,[116,77,162,162],156,287,1.41)
image('saintNR',11,[362,63,410,159],154,313,1.31)
image('desk',11,[348,632,515,790],506,486,1.36)
image('railing',14,[(120,827),(213,827),(214,868),(119,868)],322,145,1.14)
image('recessN',14,[(391,718),(446,701),(451,816),(400,820)],178,349,1.04)
image('goldCross',36,[62,67,418,651],363,651,1.36)
figures=reliefs()
finish(stone+figures['N'],'albero',2048,True)
stone.clear()
# Chapel of San Giovanni Bono. Pair separately rectified columns with
# the frontal samples of the enthroned saint, St Michael and companions.
image('columnS',57,[(334,40),(357,38),(363,254),(329,254)],106,685,1.11)
image('capS',57,[321,4,374,42],178,126,1.4)
image('drumS',54,[(180,423),(329,423),(347,669),(163,669)],516,715,1.13)
image('wingS',54,[(181,425),(216,437),(209,668),(168,668)],138,723,1.13)
image('wingSR',54,[(301,434),(333,422),(344,669),(307,669)],138,723,1.13)
image('baseS',84,[(88,571),(435,570),(444,644),(80,644)],1131,236,1.05)
image('tableS',75,[(143,180),(430,163),(440,261),(142,275)],889,279,1.17)
image('podiumS',75,[(459,149),(521,146),(530,276),(467,281)],188,367,1.03)
image('crownS',16,[(97,147),(446,147),(469,321),(75,322)],1088,505,1.16)
image('inscriptionS',16,[(220,228),(327,227),(331,263),(218,264)],369,121,1.45)
image('angelsS',16,[218,27,323,153],332,377,1.18)
image('saintSL',16,[72,37,183,179],359,464,1.1)
image('saintSR',16,[364,44,474,173],355,441,1.1)
image('recessS',75,[(6,53),(72,74),(63,257),(0,265)],232,653,1.02)
image('mosaic',75,[(436,304),(537,289),(544,347),(440,356)],373,204,1.13)
finish(stone+figures['S'],'bono',2048,True)
def window(k,n,q,w,h,gain=1.):
    image(k,n,q,w,h,gain,glass)
window('highN',17,[(227,223),(309,223),(316,325),(220,325)],307,361,.88)
window('highS',4,[(152,130),(272,130),(275,269),(151,269)],421,489,.88)
window('backN',14,[(198,109),(265,109),(268,389),(198,387)],266,994,.96)
window('rightN',14,[(377,123),(437,55),(439,662),(375,661)],280,1831,1.25)
window('leftN',13,[(153,61),(190,99),(139,461),(79,433)],224,1453,.90)
window('backS',0,[(233,218),(308,218),(315,371),(226,371)],333,656,.88)
window('leftS',80,[(146,140),(192,155),(129,552),(68,537)],242,1526,1.01)
window('rightS',80,[(346,163),(386,145),(467,532),(408,544)],242,1526,1.01)
finish(glass,'wingGlass',1536,True)
# Three webs across each tabernacle, with the outer monumental arch
# split into two arcs. The small edge sectors are deliberately separate.
def carve(k,n,q,w,h,gain=1.):
    image(k,n,q,w,h,gain,carving)
# The five triangular surfaces share the same image vertex at the boss.
# A homography per triangle would diverge at this collinear boundary.
carve('archS',56,[40,0,454,274],1447,957,1.25)
carve('archN',18,[93,0,410,223],1118,783,2.21)
carve('edgeSL',80,[(111,136),(144,151),(70,546),(13,532)],154,1290,1.14)
carve('edgeSR',80,[(394,136),(423,118),(530,508),(478,534)],156,1290,1.17)
carve('edgeNR',14,[(437,132),(503,41),(507,659),(447,667)],196,1504,1.6)
carve('spandrel',35,[48,24,164,106],371,268,1.24)
finish(carving,'wings',2048,True)
