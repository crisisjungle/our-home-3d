import {frames} from './mask.js'
import {mix} from '../vitus/mesh.js'
import {sheet,iron,cream,sand,fascia} from './plate.js'
import {terminal} from './terminal.js'
import {gallery} from './gallery.js'
import {terrace} from './terrace.js'

// The surveyed eave of Ludwig's wing is a projecting cornice. The plane
// through the ashlar face was recovered from the pipe, window rows and
// southern reveal. It is three quarters of a metre behind the LoD2 edge.
function ludwig(b,s){
  const f=frames.L1,w=f.w,d=-.742
  s.area('wing',f,.957,w,64,88,d,.963,.957/25,0,w/25,1)
  s.tile('stucco',f,.934,w,57.148,64,d,2.11,3.49,[.443,.352,.268])
  for(const u of [w]){
    const edge=f.sub(u,u+1)
    b.face('work',edge(0,57.15,d),edge(0,57.15,.018),edge(0,88.15,.018),edge(0,88.15,d),sand)
  }
  b.prism('work',f,0,w,87.96,88.15,d-.02,.046,[.212,.152,.097])
  for(const [a,c,h,y]of [[.056,w,87.541,87.986],[.784,w,81.867,82.033],[1.038,w,74.518,74.704],[4.622,w,73.141,73.379],[4.639,w,66.474,66.629]]){
    const d1=y>87?-.276:-.487
    b.prism('work',f,a,c,h,y,d-.03,d1,y>87?[.239,.172,.125]:[.126,.117,.108])
    s.area('wing',f,a,c,h,y,d1+.006,.907,a/25,(88-y)/24,c/25,(88-h)/24)
  }
  for(const [row,[a,c,first,ys,yh,l,h]]of [[5.824,15.347,10.579,82.126,85.635,86.009,86.76],
    [5.824,15.347,10.579,74.694,78.211,78.582,79.198],
    [6.283,15.192,10.718,68.413,70.824,71.241,71.592]].entries()){
    const half=row===2?.924:1.202
    for(const x of [a,first,c]){
      // Vertical and horizontal bars have separate sill returns at their
      // measured locations. Reproject the wing directly onto the reveals.
      for(const [u,v,y,z,g]of [
        [x-half-.279,x-half+.032,ys-.068,l,d+.123],
        [x+half-.032,x+half+.279,ys-.068,l,d+.123],
        [x-.106,x+.106,ys,yh,d+.068],
        [x-half,x+half,yh-(row===2?.863:1.18),yh-(row===2?.694:.985),d+.081],
        [x-half-.372,x+half+.37,l,h-.131,d+.224],
        [x-half-.676,x+half+.676,h-.131,h,d+.406],
        [x-half-.39,x+half+.39,ys-.083,ys+.036,d+.272]
      ]){
        b.prism('work',f,u,v,y,z,d-.013,g,[.237,.18,.127])
        s.area('wing',f,u,v,y,z,g+.006,.94,u/25,(88-z)/24,v/25,(88-y)/24)
      }
    }
  }
  // The masonry spur projects beyond the southern corner. The dark
  // stone joints and the thin red brick side come from its own face.
  const batter=t=>1.058-1.5*(1-t)
  s.place('rubble',[f(batter(0),57.15,-.383),f(2.958,57.15,-.383),f(2.958,74.725,-.383),f(batter(1),74.725,-.383)],.846)
  for(const r of [0,1]){
    const a=r?2.958:batter(0),c=r?2.958:batter(1)
    s.place('brick',[f(a,57.15,d),f(a,57.15,-.383),f(c,74.725,-.383),f(c,74.725,d)],.79)
  }
  s.area('brick',f,2.958,4.672,57.15,74.723,d+.114,.918)
  b.prism('work',f,1.031,4.69,74.485,74.729,d-.059,-.268,sand)
  // Recessed bronze downpipe and the small projecting stone oriel.
  b.line('work',f(17.646,88.14,-.566),f(17.646,57.16,-.565),.081,8,[.051,.096,.096])
  for(const h of [87.49,81.927,79.033,74.566,73.178,69.544,66.54]){
    b.line('work',f(17.646,h,-.56),f(17.646,h+.068,-.56),.109,8,iron)
  }
  b.prism('work',f,20.761,21.731,79.024,81.081,d-.028,-.182,[.411,.306,.214])
  b.prism('work',f,20.605,21.836,81.095,81.209,d-.05,-.098,sand)
  b.prism('work',f,20.633,21.791,81.201,81.253,d-.05,-.079,[.136,.229,.236])
  for(const x of [20.924,21.488])b.prism('work',f,x-.122,x+.122,78.613,79.032,d-.065,-.216,sand)
  b.line('work',f(.02,88.139,.006),f(w,88.139,.006),.093,9,[.091,.082,.059])
}

// Three full-length fluted pilasters in each of the four visible bay
// groups. A24 records the two middle capitals 12.31 metres apart.
function windowGroup(b,s,f,c,partial=false){
  const track=partial?[c-2.978,c]:[c-2.978,c,c+2.978]
  const lo=73.416,hi=79.666,d=.549
  for(const x of partial?[c-1.489]:[c-1.489,c+1.489]){
    const l=x-1.234,r=x+1.234
    b.prism('work',f,l,r,lo,hi+.141,.493,d,[.056,.047,.032])
    for(const side of [-1,1]){
      const p=x+.617*side
      s.area('pane',f,p-.509,p+.509,lo+.089,hi-.092,d+.014,side<0?.81:1)
      const m=x+side*1.131
      fascia(b,s,'moulding',f,m-.137,m+.137,lo,hi,.529,.652,1.01)
    }
    fascia(b,s,'moulding',f,x-.125,x+.125,lo,hi,.522,.677,.919)
    fascia(b,s,'cross',f,l,r,78.264,78.521,.524,.731,.964)
    fascia(b,s,'stone',f,l,r,79.546,79.889,.521,.676,.887)
    b.prism('work',f,l-.098,r+.098,73.396,73.599,.428,.767,sand)
  }
  for(const x of track){
    // Five flutes with shallow scalloped faces share the photographed
    // bands across the separate blocks of the dressed stone shaft.
    for(let k=0;k<15;k++){
      const q=k/15,t=(k+1)/15
      const point=(u,y)=>f(x-.242+.484*u,y,.712+.023*Math.cos(10*Math.PI*u))
      s.place('flute',[point(q,lo),point(t,lo),point(t,79.584),point(q,79.584)],.979,[[q,1],[t,1],[t,0],[q,0]])
    }
    b.prism('work',f,x-.238,x+.238,lo,79.669,d-.054,.673,sand)
    fascia(b,s,'capital',f,x-.359,x+.359,79.532,80.157,d-.071,.801,.979)
    b.prism('work',f,x-.405,x+.405,80.133,80.205,.46,.841,[.345,.257,.183])
    for(const y of [74.63,76.255,77.882])b.prism('work',f,x-.247,x+.247,y,y+.016,.643,.733,[.141,.107,.083])
  }
  const start=c-3.341,end=Math.min(c+3.341,42.663)
  const bands=[[80.162,.789],[80.221,.845],[80.51,.804],[80.624,.891],[81.078,.732],[81.166,.983],[81.29,1.134],[81.467,1.262],[81.517,1.31]]
  for(let j=1;j<bands.length;j++){
    const l=bands[j-1][0],h=bands[j][0],d=bands[j][1]
    const ov=Math.max(0,d-.808)
    b.prism('work',f,start-ov,end+ov,l,h,.508,d,[.286,.238,.172])
    s.area('cornice',f,start-ov,end+ov,l,h,d+.006,1,0,(81.517-h)/1.355,1,(81.517-l)/1.355)
  }
}

function clerestory(b,s,f){
  const a=1.748,c=42.307
  b.prism('work',f,a,c,82.437,82.802,.486,1.112,[.207,.174,.132])
  b.prism('work',f,a,c,82.802,83.918,.491,1.239,cream)
  s.tile('stucco',f,a,c,82.802,83.92,1.245,3.851,1.225,.966)
  b.prism('work',f,a,c,83.917,84.096,.473,1.331,iron)
  b.panel('work',f,a,c,84.093,86.403,.914,[.026,.018,.013])
  for(let i=0;i<=25;i++){
    const t=i/25,x=mix(a+.12,c-.12,t),y=mix(86.683,86.09,t)
    b.prism('work',f,x-.113,x+.113,84.02,y+.19,.857,1.279,cream)
    b.prism('work',f,x-.153,x+.153,y-.367,y+.166,.868,1.288,[.311,.279,.219])
  }
  // The roof lid inclines eastwards in the IPR eave, so none of the
  // fillers use a constant top height.
  const wall=(u,y,d)=>f(mix(a,c,u),mix(86.8,86.2,u)+y,d)
  b.face('work',wall(0,-.07,2.141),wall(1,-.07,2.195),wall(1,.16,.501),wall(0,.16,.501),[.065,.04,.027])
  b.line('work',wall(0,-.008,2.122),wall(1,-.008,2.194),.091,8,[.047,.114,.125])
  b.prism('work',f,10.448,11.241,73.373,85.993,.516,.894,cream)
  s.tile('sgraffito',f,10.443,11.245,73.373,85.975,.899,1.57,1.568,.978)
  b.rail('work',[f(10.736,86.625,2.135),f(10.736,85.697,2.135),f(10.736,85.413,1.403),
    f(10.736,83.221,1.403),f(10.736,83.085,.981),f(10.736,73.342,.981)],.099,8,[.047,.092,.092])
}
export function palace(b){
  const s=sheet(b),f=frames.H0
  ludwig(b,s)
  terminal(b,s)
  s.tile('sgraffito',f,.016,42.291,72.595,86.067,.513,1.569,1.576,1.003)
  // Cap the returns at their original survey coordinates. The wall
  // supporting the open south gallery sits behind its projecting lip.
  b.panel('work',f,-.91,42.401,55.022,86.072,.468,[.514,.45,.357])
  for(const [x,z]of [[.042,.782],[42.247,2.214]]){
    b.face('work',f(x,55.023,.465),f(x,55.023,z),f(x,x>10?86.18:87.632,z),f(x,x>10?86.07:87.625,.466),cream)
  }
  // Tile apron and the sloping strip of upper masonry taken from the
  // same I3S plane. Meet the lid at its descending rear edge so the
  // hall's vertical backing cannot cut through the east half of it.
  s.place('eave',[f(0,89.35,0),f(f.w,89.35,0),f(f.w,87.42,0),f(0,88.15,0)],.642)
  b.line('work',f(0,89.345,.026),f(f.w,89.345,.026),.088,8,[.094,.078,.069])
  b.face('work',f(0,87.558,0),f(f.w,87.191,0),f(42.274,86.058,.472),f(.026,86.068,.471),iron)
  b.panel('work',f,.013,1.793,85.927,87.483,.555,cream)
  for(const u of [5.324,17.567,29.875])windowGroup(b,s,f,u)
  windowGroup(b,s,f,42.033,true)
  clerestory(b,s,f)
  gallery(b,s,f)
  terrace(b,s,f)
}
