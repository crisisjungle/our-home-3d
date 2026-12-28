// Silver figures flanking the ciborium. Rows are measured in Zairon's
// 1920 px Chor 9 (ccs19L): y, left, right, centre depth, half depth.
// The last two values are estimates in cm from Hochaltar 1 and iw44.
// The image coordinates also address the existing choir.py atlas.
import {Color} from 'three'
import atlas from './choir.json'
import {uv} from './reliefs.js'
import {line} from './stone.js'

const silver=0xb3afa4,edge=0xd5d0bf,ornament=0xc59948
const glove=new Color(.81,.79,.76)
const metal=new Color(1.62,1.65,1.53)
const north={
  key:'ambrose',cx:549,crop:[506,624,94,224],top:627,foot:840,
  body:[
    [627,545,546,1,.5],[631,543,550,1,4],[638,538,559,1,8],[646,534,564,1,11],
    [651,533,565,2,12],[659,539,562,4,11],[665,541,560,6,10],[671,543,563,9,11],
    [678,548,561,10,11],[682,544,568,4,12],[688,534,578,2,18],[700,530,576,1,22],
    [712,530,577,1,23],[727,528,580,0,21],[750,526,581,0,22],[773,521,582,1,19],
    [790,518,581,1,21],[801,514,582,0,20],[807,521,579,0,19],[811,523,576,0,16],
    [827,520,577,1,15],[836,519,580,2,17],[840,518,580,3,18]
  ],
  blessing:[
    [690,534,538,3,3],[695,529,541,6,9],[700,521,537,13,11],[705,516,534,25,12],
    [709,509,534,35,12],[715,509,535,30,11],[720,513,533,23,9],[726,525,531,11,5]
  ],
  sleeve:[
    [688,572,575,4,3],[694,565,582,4,10],[704,565,588,4,12],[716,572,596,4,12],
    [722,576,592,6,10],[732,578,595,8,11],[741,579,598,9,10],[750,584,596,12,8],
    [755,585,596,14,7],[761,588,598,17,5],[765,593,598,18,3]
  ],
  shaft:[[585,840,1],[596,761,18],[606,682,35],[608,672,37]]
}
const south={
  key:'staff',cx:1356,crop:[1302,614,106,234],top:618,foot:837,
  body:[
    [618,1355,1356,2,.5],[623,1350,1361,2,5],[629,1345,1366,2,9],[640,1342,1369,2,12],
    [647,1342,1370,3,12],[658,1347,1365,5,11],[664,1348,1363,6,10],[670,1349,1360,7,9],
    [677,1345,1366,3,14],[681,1338,1374,2,18],[691,1331,1380,2,22],[706,1333,1381,2,23],
    [722,1331,1381,1,22],[739,1328,1387,1,23],[753,1328,1387,2,22],[776,1329,1386,1,21],
    [792,1329,1385,2,20],[799,1330,1380,2,19],[801,1331,1377,2,18],[806,1332,1378,1,16],
    [821,1336,1379,1,15],[834,1334,1380,2,17],[837,1331,1381,3,18]
  ],
  blessing:[
    [682,1337,1341,2,4],[688,1331,1340,4,8],[701,1325,1339,5,10],[709,1319,1337,8,11],
    [715,1315,1337,10,11],[722,1317,1333,9,10],[728,1322,1330,8,6],[730,1324,1328,8,3]
  ],
  sleeve:[
    [682,1372,1376,3,4],[691,1368,1383,6,10],[703,1369,1390,10,13],[709,1376,1395,13,12],
    [713,1377,1400,20,11],[718,1379,1404,23,11],[723,1380,1402,24,9],
    [727,1383,1398,18,7],[730,1388,1392,15,3]
  ],
  shaft:[[1374,837,6],[1403,718,36],[1414,681,46],[1417,671,49]]
}

export function altarBishop(k,X,Z){
  const left=Z<0
  const {key,cx,crop:[u0,v0,w,h],top,foot,body,blessing,sleeve,shaft}=left?north:south
  const m=2.198/(849-top)
  const at=(u,v,d=0)=>[X-d*.01,3.787+(849-v)*m,Z+(u-cx)*m]
  const sample=(u,v)=>uv(atlas,key,Math.min(1,Math.max(0,(u-u0)/w)),1-(v-v0)/h)
  const tab=(a,b,t)=>a.map((p,i)=>p+(b[i]-p)*t)
  // Follow the depth of the original silhouette for raised trim.
  function surface(u,v){
    const i=body.findIndex(a=>a[0]>v)
    const a=body[i-1],b=body[i]
    const [,l,r,d,h]=tab(a,b,(v-a[0])/(b[0]-a[0]))
    const q=(2*u-l-r)/(r-l)
    return [u,v,d+h*Math.sqrt(Math.max(0,1-q*q))]
  }
  // Separate closed profiles for the robe and the two sleeves. Preserve
  // the hand overhangs at oblique angles without mirroring the face.
  function shell(rows,n){
    for(const face of [1,-1]){
      k.grid(face>0?'choir':'alloy',n,rows.length-1,(t,s)=>{
        const [v,l,r,d,b]=rows[Math.round((1-s)*(rows.length-1))]
        const a=(t-.5)*Math.PI
        const u=(l+r)/2+face*(r-l)*.5*Math.sin(a)
        const c=Math.cos(a)
        const p=at(u,v,d+face*b*c)
        // In both axial films the upper part of the southern mitre
        // catches noticeably more light, unlike the nearly clipped
        // photograph. Keep that difference local to its own surface.
        const gain=left?1:1.24+(v<top+34?.55:0)
        return face>0?[...p,...sample(u,v),(.64+.46*c)*gain]:[...p,t,s,.46+.44*c]
      },face>0?metal:silver)
    }
    for(const [v,l,r,d,b] of [rows[0],rows.at(-1)]){
      k.grid('alloy',n,1,(s,t)=>{
        const a=(s-.5)*Math.PI
        return at((l+r)/2+(r-l)*.5*Math.sin(a),v,d+b*Math.cos(a)*(2*t-1))
      },silver)
    }
  }
  shell(body,20)
  shell(blessing,12)
  shell(sleeve,12)
  k.box('alloy',X,3.787,Z,.425,m*(849-foot),m*60,silver)
  const tube=(pts,r,tint=silver)=>k.rib('alloy',pts.map(p=>at(...p)),r,tint,8)
  function oval([x,y,d],a,b,c,tint=glove){
    k.grid('alloy',9,6,(s,t)=>{
      const u=2*Math.PI*s,v=Math.PI*(t-.5)
      return at(x+a*Math.cos(u)*Math.cos(v),y+b*Math.sin(v),d+c*Math.sin(u)*Math.cos(v))
    },tint)
  }
  // The mitres differ. Two round devices flank a sloping seam on the
  // left. The right has a vertical row of dark settings in iw44.
  const seam=left?[[545.5,628],[546,632],[547,638],[548,646],[548,651],[549,656],[549,658]]:
    [[1355.5,619],[1355,623],[1355,629],[1355.5,639],[1356,649],[1356,658]]
  tube(seam.map(p=>surface(...p)),.006,edge)
  if(left){
    for(const [x,y] of [[541,648],[556,646]]){
      const rim=line(16,t=>surface(x+2.8*Math.cos(t*2*Math.PI),y+3.4*Math.sin(t*2*Math.PI)))
      tube(rim,.004,0xd8c79b)
      oval(surface(x,y),1.1,1.1,.7,edge)
    }
  }else{
    for(const y of [624,629,634,639,644,649,654])oval(surface(1355+(y-624)/30,y),1.1,1.1,.8,0x645e54)
  }
  for(const s of [-1,1]){
    const border=body.slice(1,left?6:7).map(([y,l,r])=>surface(s<0?l+1:r-1,y))
    tube(border,.007,left?0xc2ac7e:edge)
  }
  tube(shaft,[.012,.014,.015,.017],edge)
  // Nodes on the staffs. The scrolls appear almost edge-on in Chor 9.
  // The southern curl is visible against the glass in Dall'Orto 05.
  const [x,y,d]=shaft[3]
  const rad=left?7:9
  const volute=line(24,t=>{
    const a=t*5.88,r=rad*(1-.46*t),h=r*Math.cos(a)
    return [x+.57*(rad-h),y-8-r*Math.sin(a),d+.82*(rad-h)]
  })
  tube([[x,y+2,d],...volute],.013,edge)
  tube([shaft[2],[x,y,d]],[.022,.015],edge)
  for(const [q,r] of [[.19,.028],[.52,.036],[.84,.026]]){
    const a=shaft[2].map((v,j)=>v+(shaft[3][j]-v)*q)
    tube([[a[0],a[1]+2,a[2]],a,[a[0],a[1]-2,a[2]]],[.019,r,.019],left?ornament:edge)
  }
  if(left){
    // The left shaft ends just outside the plinth. A short return
    // connects it to the shoe, visible below the hem in both plates.
    tube([[577,840,1],[585,840,1],[585.5,836,1.9]],.014,edge)
    // A projecting book with its own slightly tilted cover. The four
    // corners share the original photograph's small gold rectangle.
    const book=[[573,764,28],[591,762,23],[589,734,22],[570,737,27]]
    const cover=book.map(p=>at(...p))
    const rear=book.map(([u,v,b])=>at(u,v,b-5))
    k.grid('choir',4,5,(s,t)=>{
      const p=tab(tab(book[0],book[1],s),tab(book[3],book[2],s),t)
      return [...at(...p),...sample(p[0],p[1])]
    },new Color(2.35,1.91,1.26))
    for(let j=0;j<4;j++){
      const a=(j+1)%4
      k.quad('alloy',cover[j],cover[a],rear[a],rear[j],ornament)
      k.rib('alloy',[cover[j],cover[a]],.007,ornament)
    }
    k.quad('alloy',...rear,ornament)
    oval([580.5,749,25],3.2,3.7,1.12,ornament)
    oval([580.5,749,25.9],1.5,1.9,.67,edge)
    tube([[589,756,15],[590,763,22],[596,762,19]],[.046,.038,.03],glove)
    oval([596,761,18],3.6,4.7,4.4)
    for(const y of [760,762,764])tube([[594,y,21],[597,y,22],[599,y,20]],[.011,.011,.006],edge)
    tube([[516,710,42],[515,706,48],[513,702,52]],[.054,.044,.029],glove)
    oval([513,704,52],4,5.5,5)
    tube([[514,704,53],[513,697,55],[510,693,56]],[.018,.013,.005],edge)
    tube([[513,701,52],[511,699,55],[508,699,56]],[.018,.011,.006],glove)
    tube([[513,704,53],[509,703,55],[508,704,55]],[.016,.01,.007],glove)
  }else{
    tube([[1393,719,24],[1398,718,32],[1403,718,37]],[.061,.052,.037],glove)
    oval([1403,718,36],4.6,5.9,5.4)
    for(const y of [715,718,721])tube([[1401,y,40],[1407,y,40],[1407,y+1,35]],[.016,.014,.008],edge)
    tube([[1325,715,11],[1319,710,16],[1314,704,19]],[.056,.05,.031],glove)
    oval([1315,705,19],5.7,6.4,4.5)
    for(let i=0;i<4;i++){
      tube([[1311+i*2,703,18],[1307+i*3,699,18],[1305+i*3,691+2*i,19]],[.018,.014,.007],glove)
    }
    tube([[1318,705,20],[1319,700,20],[1317,695,21]],[.018,.015,.008])
  }
}
