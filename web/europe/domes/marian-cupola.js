// Santissimo Nome di Maria al Foro Traiano. The close Vittoriano view
// (d2_10) and a street elevation (m6_1) constrain different sides. The
// fitted levels are in metres above the piazza, not survey elevations.
import { PI, TAU, tex, cream } from './stonework.js'
import { nomeLantern } from './nome-lantern.js'
import { dormers } from './nome-dormers.js'
import { nomeX as cx, leadRoof, uv } from './nome-lead.js'
const pair=[-1,1]
const plaster=tex('nomePlaster',0xfffefd,null,1.217),light=0xf7f4e9,stone=0xd6cdbe,grey=0xb1aa9f
const windowY=19.09,windowTop=23.219
// Three parallel mouldings follow the shallow segmental head, each with its
// own soffit. A half-ellipse here would erase the shoulders of the lintel.
function hood(b,x,y,w,rise,t,depth,m=plaster,n=16) {
  const r=(w*w*.25+rise*rise)/(2*rise),a=2*Math.atan(2*rise/w)
  b.ring(x,y+rise-r,0,r+t,r+t,t,depth,m,n,PI/2-a,PI/2+a)
}
function bayOpening(b){
  const w=2.102,v=windowTop-.277
  const glass=tex('nomeCircle',0xffffff,([,y,z])=>[.5+z/w,(y-windowY)/(windowTop-windowY)],1.237)
  b.wall(-.071,windowY,0,w,v-windowY,glass)
  b.disc(-.071,v,0,w/2,.277,glass,16,0,PI)
  // Two recessed marble steps and the eyebrow-shaped drip above.
  for(const [edge,top,t,depth,m] of [[1.043,v,.083,.167,light],[1.117,v+.063,.169,.123,cream],
    [1.282,v+.211,.048,.171,light],[1.321,v+.237,.244,.124,stone],[1.548,v+.453,.085,.151,light]]){
    const bottom=windowY-.023-(edge-1.043)*.732
    hood(b,-.038,top-.061,edge*2,.285,t,depth,m)
    for(const sign of pair)b.box(-.038-depth*.5,(top+bottom)/2,sign*(edge+t*.5),depth,top-bottom,t,m)
    b.box(-.038-depth*.5,bottom-t*.5,0,depth,t,edge*2+t*2,m)
  }
  b.box(-.189,18.581,0,.366,.108,3.421,plaster)
  hood(b,-.061,24.231,3.382,.344,.143,.205,grey)
  hood(b,-.143,24.376,3.599,.386,.116,.33,cream)
  hood(b,-.234,24.506,3.799,.386,.082,.293,light)
  b.close(()=>{
    const metal=0x63584a,y=21.199
    for(const z of [-.66,0,.66])for(const sign of pair){
      const from=Math.abs(z)<.01?.61:0
      const low=sign<0?windowY:y+from,high=sign<0?y-from:23.18-.29*Math.abs(z)
      b.box(-.092,(low+high)*.5,z,.028,high-low,.035,metal)
    }
    b.ring(-.106,y,0,.665,.665,.042,.031,0x91856b,26)
    for(const t of [-1.892,-1.263,-.634,0,.634,1.263]){
      if(t===0){
        for(const sign of pair)b.box(-.097,y,sign*.863,.024,.03,.39,metal)
      }else b.box(-.097,y+t,0,.024,.03,w,metal)
    }
  },2)
}
// The ledge first turns beneath the double ribs. It changes projection
// twice again below the stained fascia. In the 1850 px Vittoriano view
// the seams meet the central axis at y 1375, 1396, 1421 and 1463.
const eave=[[26.154,11.504],[26.236,11.548],[26.32,11.528],[26.352,11.569],
  [26.641,11.586,0x77685d],[26.706,11.829,0x6f6860],[26.738,11.834],
  [26.759,11.747],[27.568,11.625],[27.619,11.688,0x645f57],[27.66,11.679],
  [27.778,11.411],[27.861,11.364],[28.079,11.084],[28.091,10.948],
  [28.243,10.937,0x786f65],[28.331,10.876],[28.387,10.951],[28.448,10.954],[28.481,10.661]]
function cornice(b){
  const west=tex('nomeForumEave',0xfff4ef,null,1.124),skin=tex('nomeFlashing',0xf8f9ff,null,1.223)
  const fascia=tex('nomeMetallo',0xfffefa),tile=[1616,1024,432,120]
  const at=(j,y,r)=>[cx+r*Math.cos(j*TAU/96),y,r*Math.sin(j*TAU/96)]
  function strip(j,low,high,m,coords){
    b.surface([at(j+1,...low),at(j,...low),at(j,...high),at(j+1,...high)],m,coords)
  }
  for(let j=0;j<96;j++){
    const u=1-((j+3)%6)/6,v=u-1/6
    strip(j,[26.751,11.769],[27.578,11.646],fascia,
      [uv(tile,v,0),uv(tile,u,0),uv(tile,u,1),uv(tile,v,1)])
    const front=j>=30&&j<66
    const a=front?.434:.631,c=front?.965:.863
    strip(j,[27.861,11.385],[28.079,11.111],front?west:skin,[[v,a],[u,a],[u,c],[v,c]])
  }
  // Both edges of the wider lead fields turn out over the drip moulding.
  // Carry the returns all the way down through the dentil bed. The side
  // view (m6_4) resolves their depth, but not the hidden back joint.
  for(const sign of pair)b.around(cx,0,0,8,()=>{
    const width=.213
    const p=([y,r],s,d)=>[-r-d,y,s*width]
    for(let j=1;j<eave.length;j++){
      const prev=eave[j-1],row=eave[j],d=.113
      b.surface([p(prev,-1,d),p(prev,1,d),p(row,1,d),p(row,-1,d)],row[2]||plaster)
      for(const s of pair){
        b.surface([p(prev,s,d),p(row,s,d),p(row,s,-.027),p(prev,s,-.027)],stone)
      }
    }
    const [y,r]=eave.at(-1)
    b.box(-r,y,0,.226,.029,width*2,stone)
  },sign*.245)
  b.close(()=>b.around(cx,0,11.621,248,()=>{
    b.box(0,26.503,0,.247,.313,.165,0xb8a896)
  }),2)
}

function drum(b,far){
  b.lathe(cx,0,[[12.723,11.056],[15.918,11.056],[16.183,11.111],[16.266,11.184],
    [16.367,11.184],[16.391,10.674],[17.808,10.674],[17.849,10.971],[18.013,10.972],
    [18.126,10.656],[18.201,10.354],[25.495,10.354],[25.573,10.963],[25.789,10.963],
    [25.878,10.982],[26.111,11.425],...(far?[eave[0],eave[3],eave[6],eave[9],eave[14],eave.at(-1)]:eave)],plaster,far?24:96,0)
  b.around(cx,0,10.449,8,i=>{
    if(far){
      b.wall(-.057,18.368,0,4.124,7.074,i%2?tex('nomePillar'):tex('marian'))
      for(const sign of pair)b.box(.21,21.964,sign*3.561,.373,7.2,1.427,light)
      return
    }
    b.wall(-.019,18.13,0,5.306,7.331,plaster)
    bayOpening(b)
    // Each corner wraps into the next pair. Ribs rise from these axes,
    // not from the eight window openings.
    for(const s of pair){
      const z=3.391*s
      b.box(.174,21.714,z,.702,7.319,1.761,plaster)
      b.wall(-.185,18.143,z,1.741,6.368,tex('nomeMarble',0xf6f5ef,null,1.228))
      b.box(-.088,21.296,z,.237,6.376,.066,grey)
      b.box(-.111,24.46,z,.326,.169,1.757,light)
      b.wall(-.292,24.45,z,1.914,.849,tex('nomeDrumCaps',0xf9f8f2,null,1.189))
      for(const [y,h,d,width]of [[15.156,2.867,.18,1.97],[16.463,.129,.306,2.03],
        [17.301,1.548,.187,1.914],[18.087,.183,.273,2.019],[25.31,.17,.321,2.003],[25.466,.089,.419,2.112]]){
        b.box(.095-d*.5,y,z,.621+d,h,width,plaster)
      }
      // Fluted capitals seen against the shadow of the upper cornice.
      b.close(()=>{
        for(const c of [-.854,-.03,.846]){
          b.bead(-.269,25.103,z+c,.094,cream,6,.163)
          b.bead(-.312,25.138,z+c,.066,grey,5)
        }
      },2)
    }
    for(const [y,h,d]of [[16.46,.145,.336],[17.95,.134,.257],[18.086,.141,.242],[25.41,.143,.516]]){
      b.box(-.018,y,0,.589+d,h,8.667,plaster)
    }
  })
  if(!far)cornice(b)
}

export function marianCupola(b,far=false){
  drum(b,far)
  leadRoof(b,far)
  dormers(b,far)
  nomeLantern(b,far)
}
