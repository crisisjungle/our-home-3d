// S. Maria del Fiore. Geometric intarsia set out from the Sgrilli-era plan
// in the Rijksmuseum. Keep the four consecutive carpets different. The two
// central compositions follow photographs by Txllxt TxllxT (see credits).
import { firstBay, secondBay, thirdBay, aisleBand, secondAisle } from './fiore-intarsia.js'
import { thirdAisle, fourthBay } from './fiore-quarto.js'
import { PI, TAU, tex } from './stonework.js'
import { annulus, pair, slab } from './sanctuary.js'

const black=0x363431, deep=0x372e2b, green=0x353e38, amber=0xb37d5f
const red=0x723f33, sea=0x57493c, walnut=0x895745, grey=0x918272
const cream=0xdfd1b7, white=0xf3e9d5, pale=0xe3d5bf
const mottle=[0xded3bf,0xf0e5ce,0xd7ccb7,0xd6c9b7,0xe3d3b4,0xe1d6cc]
const c8=Math.cos(PI/8)

function line(b,x,z,width,height,level,color){
  slab(b,x,z,level*.0011,width,height,color)
}
function circle(b,x,z,outer,inner,level,color,n=48){
  annulus(b,x,z,level*.0011,outer,inner,color,n,PI/n)
}
function quadrant(b,x,z,r,rows){
  for(const [outer,inner,level,color,n] of rows)circle(b,x,z,r*outer,r*inner,level,color,n)
}
function tiles(b,x,z,w,h,countX,countZ,bedding=-21) {
  // Lower the narrow joint backing beyond the far gallery's depth step.
  const overlap=bedding<-21?2.8:0
  line(b,x,z,w+overlap,h+overlap,bedding,0x7a7067)
  const dx=w/countX,dz=h/countZ
  for(let i=0;i<countX;i++)for(let j=0;j<countZ;j++){
    const c=mottle[(i*17+j*j+2*j+3)%mottle.length]
    line(b,x-w/2+(i+.5)*dx,z-h/2+(j+.5)*dz,dx-.021,dz-.021,-19,c)
  }
}
function diamond(b,x,z,w,h,level,m) {
  const y=level*.0011
  b.surface([[x-w/2,y,z],[x,y,z+h/2],[x+w/2,y,z],[x,y,z-h/2]],m)
}
function rosette(b,x,z,r,petals){
  quadrant(b,x,z,r,[[1,.936,1,black],[.934,.845,1,amber],[.847,.825,2,deep],[.309,.269,3,black],[.243,.193,3,amber],[.193,0,3,sea]])
  for(let i=0;i<petals;i++){
    const a=i*TAU/petals,offset=PI*.69/petals
    const p=(t,radius)=>[x+r*radius*Math.cos(t),.001,z+r*radius*Math.sin(t)]
    b.surface([p(a,.305),p(a-offset,.68),p(a,.839),p(a+offset,.68)],i%2?green:walnut)
  }
}
function border(b,cx,z,span,w,n,choice) {
  for(const side of pair){
    line(b,cx,z+w*.46*side,span,w*.043,-11,black)
    line(b,cx,z+w*.39*side,span,w*.031,-11,amber)
  }
  for(let i=0;i<n;i++){
    const x=cx+span*((i+.5)/n-.5)
    if((i+choice)%2===0){
      line(b,x,z,.69*w,.69*w,-10,black)
      circle(b,x,z,.342*w,0,-8,pale,8)
      circle(b,x,z,.157*w,0,-6,red,8)
    }else{
      line(b,x,z,span/n*.89,.64*w,-10,black)
      line(b,x,z,span/n*.844,.592*w,-8,white)
      line(b,x,z,span/n*.46,.234*w,-6,green)
    }
  }
}
export function naveFloor(b,start,bay) {
  tiles(b,start+2*bay,0,4*bay+.14,39,54,26)
  const carpets=[firstBay,secondBay,thirdBay,null]
  for(let i=0;i<carpets.length;i++){
    const cx=start+(i+.5)*bay
    if(i===3){fourthBay(b,cx,bay);continue}
    carpets[i](b,cx)
    for(const side of pair){
      const z=14.53*side
      if(i===1||(i===2&&side>0))aisleBand(b,cx,9.464*side,bay,i===2)
      else if(i!==2){
        border(b,cx,side*9.26,bay,1.36,15,i)
        border(b,cx,side*10.53,bay,.65,21,i)
      }
      for(const a of pair){
        b.frame(cx+a*(bay/2-.36),side*4.24,PI/2,()=>border(b,0,0,8.49,.62,9,i))
      }
      if(i===2){thirdAisle(b,cx,side,bay);continue}
      if(i===1)secondAisle(b,cx,z)
      else for(const d of [-5.98,0,5.98]){
        const x=cx+d
        line(b,x,z,5.81,6.99,-7,black)
        line(b,x,z,5.65,6.84,-6,pale)
        line(b,x,z,5.32,6.48,-5,walnut)
        line(b,x,z,5.17,6.32,-4,cream)
        if(!d)rosette(b,x,z,2.22,16)
        else {
          diamond(b,x,z,4.87,5.74,-2,green)
          diamond(b,x,z,4.61,5.39,-1,cream)
          circle(b,x,z,1.57,1.44,1,amber,8)
          circle(b,x,z,1.19,0,1,green,8)
          circle(b,x,z,.85,0,3,cream,8)
        }
        for(const t of pair)for(const u of pair)circle(b,x+t*2.06,z+u*2.61,.27,0,1,red,8)
      }
      border(b,cx,side*18.39,bay,.71,19,i)
    }
  }
}

// Measured from the south and southwest choir photographs. A band of
// intact pale slabs separates the rectangular dark borders. Only the
// central inlays use the rectified breccia and porphyry photographs.
function cartouche(b,x,z,depth,width,stone,oval){
  // Single elevation. At 50 m camera range, stacked millimetre-thin
  // panels can quantize to the same depth. Cut the opening explicitly.
  const band=.157,h=depth-2*band,w=width-2*band
  const l=depth*.375,d=width*.502,black=0x322f30
  for(const q of pair){
    line(b,x+q*(h+band)/2,z,band,width,0,black)
    line(b,x,z+q*(w+band)/2,h,band,0,black)
    const t=(h-l)*.5
    for(let j=-1;j<=1;j++){
      const shift=(w+d)/4
      line(b,x+q*(l+t)/2,z+j*shift,t-.006,(j?(w-d)/2:d)-.007,0,mottle[2+q+j])
    }
    line(b,x,z+q*(w+d)/4,l-.007,(w-d)*.5-.007,0,mottle[2-q])
  }
  const mat=tex('choir'+stone+(oval?'Oval':'Diamond'),0xc6dcfa,null,stone==='Breccia'?1.34:1.82)
  line(b,x,z,l,d,0,mat)
}

export function crossingFloor(b,cx) {
  // Stop at each tribune threshold. The earlier backing extended well
  // under its neighbour, causing two sets of inlays at the same height.
  tiles(b,cx-2.896,0,47.907,42.034,36,32,-58)
  for(let k=0;k<8;k++){
    b.frame(cx,0,k*PI/4,()=>{
      const courses=[
        [12.064,13.784,2.772,3.062,3.34],
        [14.301,16.59,3.345,3.874,4.025],
        [17.32,20.407,4.104,4.698,4.932],
      ]
      for(const [a,c,mid,outer,offset] of courses){
        for(const j of [-1,0,1]){
          const oval=(Math.abs(j)+k)%2===0
          const stone=k===2?'Red':k%2?'Breccia':'Pale'
          cartouche(b,(a+c)/2,j*offset,c-a,j?outer:mid,stone,oval)
        }
      }
    })
  }
  circle(b,cx,0,11.636/c8,11.471/c8,2,deep,8)
  const rust=tex('choirRust',0xf5ebe5,([x,,z])=>[.5+z/23.142,.5+(x-cx)/23.142])
  circle(b,cx,0,11.479/c8,0,1,rust,8)
}

export function tribuneFloor(b) {
  tiles(b,5.07,0,23.61,33.68,20,28,-58)
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
    const x=1.415+j*2.31,z=i*2.31
    line(b,x,z,2.29,2.29,-11,black)
    line(b,x,z,2.17,2.17,-9,cream)
    diamond(b,x,z,1.97,1.97,-7,walnut)
    diamond(b,x,z,1.71,1.71,-5,pale)
    circle(b,x,z,.376,0,-2,green,8)
  }
}
