// The chart room sits over the western bay. Dimensions are shared by its
// turned copper roof and the moving pennant. Both stay below the bridle.
export const mast=[-3.44,8.184,-3.68]
const cream=0xffefd1,porcelain=0xf6dac0,walnut=0x683734,sea=0x12666c,
  copper=0xc67143,brass=0xeaa74c,plum=0x632f45
export function lookout({wall,face,rod,bead},siding){
  const [x,,z]=mast,a=Math.PI/8,R=1.367,w=2*R*Math.sin(a)
  const axis=y=>[x,y,z]
  const point=(i,r,y)=>[x-r*Math.cos(i*a),y,z+r*Math.sin(i*a)]
  // One continuous ring with mitred corners, no seams between wall frames.
  function skirt(y,r,Y,t,color,tag=0){
    for(let i=-7;i<8;i+=2){
      face([point(i,r,y),point(i+2,r,y),point(i+2,t,Y),point(i,t,Y)],color,tag)
    }
  }
  face(Array.from({length:8},(_,j)=>point(2*j+1,1.25,-.56)),walnut,6)
  skirt(-.56,1.25,-.27,1.451,walnut,6)
  skirt(-.27,1.451,-.09,1.451,plum)
  skirt(-.09,1.451,0,1.508,brass,5)
  skirt(0,1.508,.122,1.508,cream)
  skirt(.122,1.508,.18,R,porcelain)
  skirt(2.678,R,2.908,1.493,sea)
  skirt(2.908,1.493,3.021,1.493,cream)
  skirt(3.021,1.493,3.185,1.54,copper,9)
  skirt(3.185,1.54,3.233,1.54,brass,5)
  skirt(3.233,1.54,3.323,R,sea)
  for(let i=-2;i<=5;i++){
    const nx=-Math.cos(2*a*i),nz=Math.sin(2*a*i),r=R*Math.cos(a)
    const F=wall(x+r*nx,z+r*nz,nx,nz),{box,at,line}=F
    // The three inner facets close the roof penetration. Solid cheeks
    // at the two hips let the sloping slate meet painted timber.
    if(i>2){
      box(0,5.019,0,w+.053,1.424,.097,sea)
      continue
    }
    siding(F,0,.174,0,w+.012,2.565,0xf2974a)
    if(Math.abs(i)===2){
      siding(F,0,3.31,0,w+.012,2.434,0xe56453)
      for(const h of [.488,2.342,3.684,5.548])box(0,h,.059,w+.041,.082,.159,cream)
      box(i*.241,1.414,.051,.1,2.569,.155,cream)
      box(i*.241,4.573,.051,.1,2.277,.155,sea)
      continue
    }
    box(0,1.406,.04,w-.072,1.904,.096,plum)
    box(0,1.402,.098,w-.132,1.81,.047,cream)
    box(0,1.414,.138,w-.23,1.668,.061,sea)
    F.pane(0,1.421,.172,w-.316,1.57)
    box(0,1.796,.179,w-.221,.054,.048,cream)
    for(const s of [-1,1]){
      line([s*.347,2.18,.188],[0,1.81,.188],.035,.024,brass,5)
      box(s*(w/2-.023),1.431,.064,.082,2.594,.113,cream)
    }
    box(0,.504,.083,w-.048,.103,.269,cream)
    box(0,2.298,.085,w-.048,.103,.246,cream)
    bead(at(0,2.533,.067),.083,brass,5,6)
    // Small cantilevered corbels tie the octagonal bay to the keel.
    rod(at(0,-.354,.04),at(0,-.726,-1.249),.078,.118,walnut,7,6)
    bead(at(0,-.203,.098),.058,brass,5,6)
    siding(F,0,3.31,0,w+.012,2.434,0xe56453)
    box(0,4.622,.063,w-.087,1.815,.101,cream)
    box(0,4.622,.126,w-.161,1.69,.062,sea)
    F.pane(0,4.637,.162,w-.21,1.557)
    box(0,4.912,.172,w-.147,.059,.062,brass,5)
    box(0,4.599,.17,.048,1.626,.059,porcelain)
    for(const s of [-1,1]){
      line([0,4.937,.17],[s*.421,5.354,.17],.044,.027,cream)
      box(s*w*.487,4.581,.101,.106,2.409,.173,sea)
      box(s*w*.487,4.567,.189,.044,2.228,.053,brass,5)
    }
    box(0,3.685,.072,w+.054,.095,.231,cream)
    box(0,5.541,.077,w+.054,.119,.247,cream)
    box(0,3.472,.086,.448,.115,.086,sea)
    for(const s of [-1,1])box(.313*s,3.472,.086,.066,.115,.086,brass,5)
  }
  skirt(5.656,R,5.721,1.615,walnut,6)
  skirt(5.721,1.615,5.85,1.615,sea)
  skirt(5.85,1.615,5.886,1.666,brass,5)
  const cap=[[5.886,1.666],[5.979,1.592],[6.066,1.307],[6.241,1.091],[6.559,.871],[7.361,.29],[7.473,.246]]
  for(let j=1;j<cap.length;j++){
    const [y,r]=cap[j-1],[Y,t]=cap[j]
    skirt(y,r,Y,t,j===1?0x245060:j===4?0x247374:0x318487,9)
    for(let i=-7;i<8;i+=2)
      rod(point(i,r,y),point(i,t,Y),.028,.028,0xb5794a,5,5)
  }
  for(let i=-7;i<8;i+=2)bead(point(i,1.607,5.836),.066,brass,5,6)
  rod(axis(7.403),axis(7.554),.297,.236,sea,12)
  rod(axis(7.505),axis(7.59),.264,.268,brass,12,5)
  rod(axis(7.59),axis(7.76),.245,.094,plum,12)
  rod(axis(7.74),axis(8.637),.056,.041,walnut,10,6)
  for(const y of [7.788,8.511])rod(axis(y-.044),axis(y+.044),.091,.091,brass,10,5)
  bead(axis(8.653),.118,brass,5,10)
}
