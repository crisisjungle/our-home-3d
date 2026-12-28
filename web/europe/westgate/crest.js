import * as T from 'three'
import {workshop,line,tau} from '../inside/stone.js'
import {x0,y0,z0,yaw} from './grade.js'
import info from '../prague/svSouth/crest.json'
import cast from '../prague/svSouth/crest.bin'

// Local U,H,D in metres, like westgate/grade. Heights and the projected
// outline come from the two 2017 Tilman2007 frames, not the collapsed
// IPR triangles. Back faces and the folds of the reliefs are estimates.
function at(knots,u){
  const x=Math.abs(u)
  for(let i=1;i<knots.length;i++){
    const [b,y]=knots[i]
    if(x>b)continue
    const [a,h]=knots[i-1]
    return h+(y-h)*(x-a)/(b-a)
  }
  return knots.at(-1)[1]
}
const pilaster=[[0,-.431],[1.25,-.39],[1.53,-.36],[1.66,.117],[1.91,.294],[2.65,.366],[4.52,.382],[5.44,.262],[5.98,.125],[7.53,.788],[10.651,.493],[13.82,.743],[15.39,.915]]
const depth=x=>at(pilaster,x)
// Smooth interpolation with a horizontal derivative at the two valleys
// and three crowns. Values refer to the *front* lip of the lower tiles.
function contour(knots,x){
  x=Math.abs(x)
  for(let i=1;i<knots.length;i++){
    const [b,y]=knots[i],[a,h]=knots[i-1]
    if(x>b)continue
    const [p,m]=knots[i-2]??[a,h],[q,n]=knots[i+1]??[b,y]
    const t=(x-a)/(b-a),l=(y-h)*(h-m)>0?(y-m)/(b-p):0,r=(n-y)*(y-h)>0?(n-h)/(q-a):0
    return h+(y-h)*t*t*(3-2*t)+(l*(1-t)-r*t)*(b-a)*t*(1-t)
  }
  return knots.at(-1)[1]
}
const crownProfile=[[0,35.335],[.89,35.253],[1.775,35.016],[2.746,34.586],[3.525,34.031],[4.49,33.113],[5.38,32.522],[6.319,32.235],[6.911,32.193]]
const lipProfile=[[0,23.735],[1.144,23.634],[2.597,23.123],[3.644,22.457],[4.715,21.609],[5.556,21.148],[6.093,21.062],[6.877,21.079],[7.567,21.272],[8.689,22.082],[9.386,22.395],[10.738,22.679],[12.115,22.488],[13.005,22.154],[14.381,21.376],[15.457,21.075]]
const wings=[[6.001,31.92],[6.137,30.421],[6.492,29.059],[7.073,27.905],[7.965,26.894],[9.337,26.022],[10.8,25.454],[12.315,25.049],[14.099,24.754]]
export const crown=x=>contour(crownProfile,x)
export const lip=x=>contour(lipProfile,x)
export const edgeHeight=x=>Math.abs(x)<6?31.948:contour(wings,x)
const lipDepth=x=>at([[0,1.691],[1.1,1.749],[2.71,1.986],[4.025,2.133],[6.081,2.302],[7.412,2.251],[9.577,1.869],[10.738,1.812],[12.247,1.917],[13.981,2.168],[15.46,2.231]],x)
const crownDepth=x=>at([[0,.315],[1.3,.305],[2.3,.511],[3.35,.616],[4.893,.638],[5.721,.55],[6.87,.784]],x)
const back=-2.26
export const cross=[0,39.193,-.481]
export const urns=[[4.16,34.01,36.653,.095],[5.457,33.282,35.915,-.171]]
const pale=0xc7b8a5,shadow=0x998771,stone=0xb9a994,copper=0x74948a
const brass=0xeabc56,gilt=0xffd673,bright=0xffe49b

function bench(){
  const group=new T.Group()
  group.name='sv. Mikuláš · západní štít'
  const materials={}
  for(const name of ['crest','trim','gilding'])materials[name]=new T.MeshBasicMaterial({name,side:T.DoubleSide})
  const k=workshop(materials,group.name)
  function photo(tag,n,m,point,gain=1){
    const [x,y,w,h]=info.regions[tag]
    k.grid('crest',n,m,(u,v)=>{
      const [a,b,c,s=u,t=v,q=gain]=point(u,v)
      return [a,b,c,(x+.5+(w-1)*s)/info.w,(y+.5+(h-1)*(1-t))/info.h,q]
    },0xffffff,Boolean(info.relief[tag]))
  }
  function relief(name,x,y,d,w,h,r){
    const [offset,a,b]=info.relief[name]
    for(const sign of [1,-1])photo(name,a-1,b-1,(u,v)=>{
      const index=Math.round(u*(a-1))+Math.round((1-v)*(b-1))*a
      const depth=cast[offset+index]/255
      return [x+w*(u-.5),y+h*v,d+sign*depth*r,u,v,depth?.873+.222*depth:0]
    })
  }
  function wall(tag,a,b,bottom,top,face,n=1,m=1,gain=1){
    const f=(func,x)=>typeof func==='number'?func:func(x)
    photo(tag,n,m,(u,v)=>{
      const x=a+u*(b-a),low=f(bottom,x)
      return [x,low+v*(f(top,x)-low),f(face,x)]
    },gain)
  }
  function edge(a,b,n,profile,r,col=pale,sides=6){
    k.rib('trim',line(n,t=>profile(a+(b-a)*t)),r,col,sides)
  }
  function finish(){
    k.finish(group)
    const matrix=new T.Matrix4().makeRotationY(-Math.PI/2-yaw).setPosition(x0,y0,z0)
    for(const mesh of group.children){
      mesh.geometry.applyMatrix4(matrix)
      mesh.castShadow=mesh.receiveShadow=true
    }
    return group
  }
  return {k,photo,wall,edge,finish,relief}
}

// A gilded sheet-metal cross, splayed terminals, three separate tongues
// in each angle. The standing seam cap wraps the front and back of the
// tapered stone plinth. V43 shows the hipped green cover below the foot.
function sunCross({k,photo}){
  const [x,y,d]=cross
  const tier=[[35.143,1.619,1.281],[35.928,1.617,1.281],[35.98,1.799,1.448],[36.111,1.798,1.448],[36.193,1.556,1.271],[36.326,1.289,1.147],[36.498,1.065,1.053],[36.764,.934,.927],[36.857,1.17,1.13],[36.922,1.265,1.255],[37.035,.47,.475]]
  for(let j=1;j<tier.length;j++){
    const [a,w,t]=tier[j-1],[b,W,T]=tier[j],h=b-a
    for(const sign of [1,-1]){
      const p=(u,v)=>[(w+(W-w)*v)*(u-.5),a+h*v,d+sign*(t+(T-t)*v)/2]
      const s=(u,v)=>[sign*(w+(W-w)*v)/2,a+h*v,d+(u-.5)*(t+(T-t)*v)]
      if(j<9){
        for(const f of [p,s])photo('urn',1,1,f,1.158)
      }else for(const f of [p,s])k.grid('trim',1,1,f,j===9?0x57736a:copper)

    }
  }
  k.box('trim',x,37.018,d,.489,.026,.491,copper)
  // Build each limb with a folded central highlight on both faces.
  for(const [ax,ay,length] of [[0,1,.816],[1,0,.826],[0,-1,2.176],[-1,0,.826]]){
    const stops=[[.031,.112],[length-.295,.106],[length-.133,.128],[length-.037,.172],[length,.171]]
    const at=(r,w,z)=>[x+r*ax-w*ay,y+r*ay+w*ax,d+z]
    for(let i=1;i<stops.length;i++){
      const [r,w]=stops[i-1],[R,W]=stops[i]
      for(const side of [1,-1]){
        for(const face of [1,-1])k.quad('gilding',at(r,0,.088*face),at(r,w*side,.062*face),
          at(R,W*side,.062*face),at(R,0,.088*face),side===face?bright:gilt)
        k.quad('gilding',at(r,w*side,.062),at(R,W*side,.062),at(R,W*side,-.062),at(r,w*side,-.062),brass)
        if(i===stops.length-1)k.quad('gilding',at(R,W*side,-.062),at(R,0,-.088),
          at(R,0,.088),at(R,W*side,.062),gilt)
      }
    }
  }
  k.box('gilding',x,y-.054,d,.107,.108,.179,bright)
  for(let quadrant=0;quadrant<4;quadrant++)for(let j=1;j<=3;j++){
    const a=tau*(quadrant/4+j/16)
    const point=r=>[x+r*Math.cos(a),y+r*Math.sin(a),d-.008]
    const radius=j===2?.706:.593
    k.rib('gilding',[point(.102),point(.261),point(radius-.121),point(radius-.035),point(radius)],
      [.036,.032,.064,.041,.011],gilt,6)
  }
}

// The front moulding is a return, not a line painted on the roof. Each
// standing seam follows the full width of the green copper sheet that
// caps the wall. The clay nave roof itself belongs to cupola/nave.js.
function covering(w){
  const {k,photo,edge}=w
  const arc=6.911
  const point=(x,t,r=0)=>[x,crown(x)+.035*t+.034*Math.sin(Math.PI*t)+r,crownDepth(x)+(back-crownDepth(x))*t]
  for(let i=0;i<20;i++){
    const a=arc*(i/10-1),b=arc*((i+1)/10-1)
    photo('cladding',8,4,(u,v)=>[...point(a+(b-a)*u,v),u,v,.745+.089*Math.sin(i*5.7)])
    if(i)k.rib('trim',line(6,v=>point(a,v,.017)),.023,copper,5)
  }
  for(const t of [.025,.923])edge(-arc,arc,150,x=>point(x,t,.009),.026,0x91ad9f,6)
  for(const sign of [-1,1]){
    const x=arc*sign
    k.grid('trim',1,5,(u,v)=>[x,31.813+(crown(x)-31.813)*u,back+(crownDepth(x)-back)*v],stone)
    k.grid('trim',1,2,(u,v)=>[sign*(6.021+.89*u),31.815+.105*u,back+(crownDepth(sign*(6.021+.89*u))-back)*v],shadow)
  }
  for(const s of [-1,1]){
    // Low connecting walls are visible between the two finials in V43.
    k.grid('trim',13,1,(u,v)=>{
      const x=4.224+1.133*u
      return [x*s,crown(x)-.016+v*.369,.142-.265*u]
    },stone)
    k.grid('trim',13,1,(u,v)=>{
      const x=4.224+1.133*u
      return [x*s,crown(x)+.353,.142-.265*u-.396*v]
    },pale)
    k.grid('trim',13,1,(u,v)=>{
      const x=4.224+1.133*u
      return [x*s,crown(x)-.016+v*.369,-.254-.265*u]
    },stone)
  }
  const profile=[[0,.007],[-.069,.081],[-.138,.068],[-.173,.011],[-.259,.011],[-.303,-.036],[-.369,-.048],[-.397,-.138]]
  for(let i=1;i<profile.length;i++){
    const [h,d]=profile[i-1],[H,D]=profile[i]
    k.grid('trim',152,1,(u,v)=>{
      const x=arc*(2*u-1)
      return [x,crown(x)+h+(H-h)*v,crownDepth(x)+d+(D-d)*v]
    },[shadow,0xbeb199,pale,0xa7937b,0xc8baa6,pale,stone,shadow][i])
  }
  for(const s of [1,-1])for(const [X,h,t,d]of urns){
    const x=X*s,r=h-.165
    k.box('trim',x,crown(x)-.414,d,.717,r-crown(x)+.434,.721,stone)
    const ring=[[0,.328],[.088,.321],[.148,.194],[.231,.158],[.297,.197],[.331,.307],[.41,.353],[.514,.356],[.628,.286],[.671,.193],[.722,.222],[.798,.308],[1.015,.285],[1.202,.202],[1.382,.177],[1.419,.223],[1.476,.185],[1.742,.169],[1.81,.254],[1.897,.299],[1.952,.311],[1.997,.185]]
    const scale=(t-r-.668)/1.997
    k.lathe('trim',x,d,ring.map(([dy,R])=>[r+scale*dy,R]),16,0xa19179)
    for(let j=0;j<12;j++){
      const a=j*tau/12
      const q=(y,radius)=>[x+radius*Math.cos(a),r+y*scale,d+radius*Math.sin(a)]
      k.rib('trim',[q(.327,.274),q(.435,.344),q(.555,.341),q(.662,.212)],[.029,.076,.074,.023],0xb19d82,5)
    }
    const base=t-.693
    for(let j=0;j<5;j++){
      const a=j*tau/5
      const p=(r,h)=>[x+r*Math.cos(a),base+h,d+r*Math.sin(a)]
      k.rib('gilding',[p(.066,.002),p(.124,.237),p(.151,.447),p(.094,.573)],[.047,.09,.064,.009],brass,6)
    }
    k.rib('gilding',[[x,base,d],[x,base+.384,d],[x-.027,t-.126,d],[x+.052,t,d]],[.134,.117,.083,.008],gilt)
  }
}

// Fit the central cloud, IHS, cross and three nails in a single rectified
// photograph. Trace the gold faces in its 100 px per metre coordinates.
// The four oblique clusters of rays belong to the monogram, whereas
// the separate twelve tongues above are fixed to the summit cross.
function lettering({k,photo}){
  const face=(x,y)=>.133+.146*Math.max(0,1-((x-262)/218)**2-((y-209)/149)**2)
  const plate=(x,y,r=0)=>[(x-262)*.01,35.5-y*.01,face(x,y)+r]
  const ext=[[0,63,334],[37,66,327],[61,77,335],[83,79,318],[104,87,328],[123,101,304],
    [148,107,312],[158,135,279],[181,129,262],[188,157,224],[199,177,216]]
  const top=ext.map(([x,a])=>[x,a]),bottom=ext.map(([x,,b])=>[x,b])
  photo('lettering',76,36,(u,v)=>{
    const t=198*(2*u-1),x=t+262,y=at(bottom,t)*(1-v)+at(top,t)*v
    return [...plate(x,y),(x-43)/437,1-(y-56)/287,1.025]
  })
  const pen=(pts,width=.022,col=gilt)=>k.rib('gilding',pts.map(([x,y])=>plate(x,y,.015)),width,col,6)
  for(const x of [189,222,296]){
    pen([[x,155],[x,166],[x,238],[x,247]],[.073,.047,.046,.073])
    for(const y of [154,247])pen([[x-8,y],[x+8,y]],.016,brass)
  }
  pen([[222,202],[245,202],[252,194],[259,191],[270,201],[296,201]],.041)
  pen([[259,193],[259,127],[259,95]],.042)
  pen([[228,128],[237,128],[285,128],[294,128]],[.073,.035,.035,.071])
  pen([[339,174],[345,180],[351,176],[352,168],[348,161],[338,158],[327,161],[318,171],[317,183],[323,193],[337,201],[351,208],[357,218],[355,234],[346,243],[331,245],[320,240],[317,230],[321,223],[329,221],[333,224]],[.023,.036,.03,.026,.023,.022,.035,.051,.054,.057,.057,.048,.031,.022,.028,.037,.043,.032,.021,.032,.027])
  for(const [x,y]of [[210,254],[259,217],[302,256]]){
    const q=x===259?0:x>259?1:-1
    pen([[257,306],[x-12*q,y+16],[x,y]],[.013,.047,.029])
    pen([[x-12*q-6,y+17-4*q],[x,y],[x-12*q+6,y+17+4*q]],.022,bright)
  }
  for(const [x,y,X,Y] of [[158,131,119,112],[150,151,88,126],[139,169,96,161],
    [363,132,401,111],[372,151,426,125],[383,168,422,157],[159,267,106,288],
    [171,283,115,327],[185,298,149,330],[205,317,201,332],[366,270,400,292],
    [353,284,408,327],[339,297,368,331],[322,311,329,330]]){
    pen([[x,y],[.3*x+.7*X,.3*y+.7*Y],[X,Y]],[.014,.037,.012],brass)
  }
}

// The niche is recessed between two pairs of scrolled capitals.
function upperWall(w){
  const {k,photo,wall,edge,relief}=w
  const side=x=>depth(x)-.068
  const shoulder=x=>Math.max(31.916,crown(x)-.36)
  const face=x=>Math.min(.036+.062*Math.max(0,Math.abs(x)-1),crownDepth(x)-.171)
  for(const s of [1,-1])for(const [a,b]of [[0,2.197],[2.197,4.962],[4.962,6.885]])wall('column',s*a,s*b,31.782,shoulder,face,28,5)
  for(const sign of [1,-1]){
    // The horizontal returns stop on either side of the projecting shell.
    for(const [a,h,l,tint]of [[31.717,.101,.212,shadow],[31.806,.112,.28,stone],[31.901,.079,.346,pale],[31.992,.05,.303,stone]]){
      k.grid('trim',68,1,(u,v)=>{
        const x=sign*(1.087+u*5.735)
        return [x,a+v*h,crownDepth(x)+l-.297]
      },tint)
      for(const y of [a,a+h])k.grid('trim',68,1,(u,v)=>{
        const x=sign*(1.087+u*5.735)
        return [x,y,-.033+v*(crownDepth(x)+l-.264)]
      },y===a?shadow:stone)
    }
    for(const [rise,d,r,col]of [[.0,.117,.086,stone],[.092,.154,.058,pale],[-.049,.079,.052,shadow]]){
      edge(1.049,2.666,29,u=>[u*sign,31.986+rise+1.137*Math.cos(1.525*(u-1.049)/1.617),d],r,col)
    }
    edge(0,1,27,t=>{
      const a=t*1.123*tau,r=.374*(1-.782*t)
      return [sign*(2.119+r*Math.cos(a)),33.299+r*Math.sin(a),.147]
    },.032,stone)
    // The stepped annuli and the tall stop of the main shaft are geometry.
    wall('column',1.486*sign,6.004*sign,25.913,31.915,side,66,4)
    wall('panel',1.481*sign,6.005*sign,22.402,25.934,side,58,2)
    wall('wall',1.477*sign,6.006*sign,20.688,22.413,side,58,2)
    for(const [h,t] of [[25.814,.077],[26.099,.044],[30.566,.058],[30.96,.035],[31.747,.061]]){
      edge(1.631,6,36,u=>[u*sign,h,depth(u)+.025],t,stone)
    }
    for(const [U,W] of [[2.034,.562],[4.057,.594],[5.469,.545],[5.915,.389]]){
      const x=sign*U,z=depth(U)+.189
      const block=(y,w,h,d,c)=>k.box('trim',x,y,z-.285,w,h,d,c)
      block(25.944,W,5.803,.556,stone)
      wall('pilaster',x-W/2,x+W/2,25.951,29.093,z,2,5,1.051)
      wall('cap',x-W/2,x+W/2,29.079,30.549,z,2,3,1.087)
      wall('column',x-W/2,x+W/2,30.542,31.829,z,2,2,1.052)
      for(const [y,t,h]of [[25.892,.117,.111],[26.026,.057,.179],[26.211,.079,.057],[30.161,.119,.122],[30.491,.151,.105],[30.981,.093,.068],[31.672,.143,.204]]){
        block(y,W+t,h,.623,0xc4b59f)
      }
      for(let j=0;j<4;j++){
        const u=x+W*(j-1.5)/3.51
        k.rib('trim',[[u,30.264,z-.038],[u,30.324,z+.067],[u,30.44,z+.07],[u,30.52,z+.045]],
          [.071,.091,.081,.063],stone,7)
      }
      if(U>5.89){
        const c=x+sign*.063
        for(const [dx,dd]of [[0,1],[.258,.733]]){
          const u=c+dx*sign
          k.rib('trim',[[c,30.396,z+.085],[u,30.396,z+dd*.263]],.166,stone,10)
          const capZ=z+dd*.263
          k.rib('trim',line(19,t=>{
            const r=.131-.1*t
            return [u+r*Math.cos(t*1.6*tau),30.405+r*Math.sin(t*1.6*tau),capZ+.024]
          }),.033,pale,6)
        }
      }
    }
  }
  wall('stone',-1.492,1.492,23.364,25.981,-.414,6,3,.982)
  wall('shaded',-1.51,1.51,25.952,31.976,-.465,8,5,.794)
  for(const s of [1,-1])k.grid('trim',2,4,(u,v)=>[s*(1.473+u*.138),25.916+v*6.001,-.462+.673*u],stone)
  photo('concha',32,10,(u,v)=>{
    const x=2*u-1
    return [1.348*x,31.018+v*(1.181-.331*x**4),-.115+.094*Math.cos(Math.PI*x/2)+.194*v]
  })
  edge(-1.412,1.412,20,x=>[x,31.047,-.063+.088*Math.cos(x)],.039,stone)
  k.box('trim',0,25.774,-.114,3.653,.183,.971,pale)
  // The stem flares twice, above the lower ledge and below the mitre.
  const base=[[25.944,.749],[26.223,.748],[26.302,.626],[26.568,.592],[26.785,.677],[27.065,.716],[27.247,.624],[27.432,.619],[27.515,.679],[27.615,.663],[27.713,.788],[27.798,.784],[27.878,.604],[28.039,.566]]
  for(let j=1;j<base.length;j++){
    const [h,a]=base[j-1],[H,b]=base[j]
    photo('base',8,1,(u,v)=>{
      const z=h+v*(H-h),width=a+v*(b-a),theta=tau*u+tau/16
      return [Math.sin(theta)*width,z,-.149+.893*width*Math.cos(theta),
        Math.abs(2*(4*u%1)-1),(z-25.944)/2.095]
    })
  }
  k.box('trim',0,27.935,-.151,.995,.095,.819,stone)
  relief('statue',-.028,27.987,-.119,1.198,2.983,.438)
  k.rib('gilding',[[.292,28.049,-.019],[.494,29.864,.211],[.656,30.436,.207]],.022,brass)
  k.rib('gilding',line(17,t=>[.665+.127*Math.cos(t*tau),30.432+.123*Math.sin(t*tau),.227]),.027,gilt,6)
  k.rib('gilding',[[.552,30.318,.227],[.663,30.48,.227],[.692,30.408,.227]],.021,gilt)
  for(const [x,y]of [[-.226,29.593],[-.124,29.59],[-.169,29.642]]){
    k.lathe('gilding',x,.291,[[y-.056,.008],[y,.058],[y+.055,.009]],7,gilt)
  }
  lettering(w)
}

// V38 contains six complete spindles on each side of each centre pier.
// The two half spindles belong to the terminal stones. W79 confirms this
// count from below. The balustrade bows back above both lateral pediments.
export const rails=[-13.48,-10.68,-7.917,7.917,10.68,13.48]
export const railD=x=>.638+.632*((Math.abs(x)-10.68)/2.803)**2
export function spindles(a,b,side){
  const low=a+(side?.294:.058),high=b-(side?.058:.294)
  return Array.from({length:6},(_,i)=>low+(high-low)*(i+.5)/6)
}
// Stop on the *western* termination of the nave tile roof. Its actual
// edge lies on x=-624.328; two centimetres of lap close the separation.
const returnD=x=>(-625.27+624.307-Math.sin(yaw)*x)/Math.cos(yaw)
function wing(w,s){
  const {k,wall,photo,edge}=w
  const outer=14.126
  const face=x=>-.214+.274*Math.max(0,(8.12-Math.abs(x))/2.11)
  const bottom=x=>Math.abs(x)<8.057?20.58:22.381
  wall('side',s*6.001,s*outer,bottom,edgeHeight,face,91,7)
  wall('stone',s*6,s*14.024,20.566,23.613,x=>railD(Math.max(7.9,Math.abs(x)))*.407-.079,80,6)
  // Copper-clad coping with the small service door on the return.
  for(const [h,t,r] of [[-.093,.021,.094],[.014,.006,.043]]){
    edge(6.011,outer,58,u=>[s*u,edgeHeight(u)+h,face(u)+t],r,h<0?pale:copper)
  }
  const lid=(u,v)=>[s*u,edgeHeight(u)+v*.078,face(u)+(returnD(u*s)-face(u))*v]
  k.grid('trim',68,3,(u,v)=>lid(6.002+u*(outer-6.002),v),copper)
  for(let i=0;i<10;i++){
    const x=6.302+i*.791
    k.rib('trim',[lid(x,0),lid(x,1)],.022,0x8aa397,5)
  }
  const gate=8.654*s,z=face(gate)+.042
  wall('gate',gate-.509,gate+.509,23.686,25.692,z,2,3)
  for(let j=-2;j<=2;j++)k.box('trim',gate+j*.204,23.691,z+.008,.026,1.973,.031,0x53483e)
  for(const dx of [-1,1])k.box('trim',gate+.619*dx,23.574,z,.201,2.338,.36,pale)
  k.box('trim',gate,25.675,z,1.443,.226,.356,pale)
  const curl=[[6.003,29.02],[6.236,28.427],[6.642,27.944],[7.114,27.609],[7.642,27.328],[8.021,27.239]]
  wall('scroll',6.019*s,7.217*s,26.104,x=>at(curl,x),.174,9,4)
  k.grid('trim',18,2,(u,v)=>{
    const x=6.011+2.011*u
    return [s*x,at(curl,x),-.227+v*.579]
  },0x84a397)
  edge(6.016,8.008,20,x=>[s*x,at(curl,x),.237],.058,copper)
  k.box('trim',s*7.772,25.908,-.212,.578,1.365,.793,stone)
  const A=7.917,B=10.68,C=13.48
  const vertical=[[23.68,.132],[23.816,.139],[23.877,.095],[23.954,.066],[24.052,.099],[24.141,.149],[24.292,.149],[24.351,.092],[24.432,.071],[24.524,.087],[24.581,.125],[24.684,.135]]
  for(const [a,b,side]of [[A,B,false],[B,C,true]]){
    for(const q of spindles(a,b,side)){
      k.lathe('trim',s*q,railD(q),vertical,9,stone)
    }
  }
  for(const q of [A,C])k.lathe('trim',s*q,railD(q),vertical,9,stone)
  for(const [h,t,W,col]of [[23.426,.248,.28,shadow],[24.62,.091,.235,stone],[24.698,.139,.266,pale],[24.832,.046,.303,0xb6a38d]]){
    const at=(u,v)=>{const x=A+(C-A)*u;return [x*s,h+v*t,railD(x)]}
    for(const dir of [-1,1])k.grid('trim',40,1,(u,v)=>{
      const [x,y,z]=at(u,v)
      return [x,y,z+W*dir]
    },col)
    for(const y of [h,h+t])k.grid('trim',40,1,(u,v)=>{
      const [x,,z]=at(u,v)
      return [x,y,z+W*(v*2-1)]
    },col)
    wall('rail',s*A,s*C,h,h+t,x=>railD(x)+W+.006,40,1,h<24?.702:1.032)
  }
  k.box('trim',s*B,23.659,railD(B),.591,1.046,.473,stone)
  wall('post',s*B-.283,s*B+.283,23.675,24.66,railD(B)+.241)
  // Stone plinths follow the existing four individual W53 silhouettes.
  for(const u of [7.456,13.978]){
    const x=s*u,d=railD(u)*.71+.088
    k.box('trim',x,20.615,d-.422,.934,4.245,1.743,stone)
    wall('corner',x-.46,x+.46,21.074,24.838,d+.457,2,4)
    for(const [h,t,g]of [[23.372,.141,1.031],[23.501,.105,1.053],[24.619,.101,1.061],[24.713,.162,1.103]]){
      k.box('trim',x,h,d+.022,g,t,1.271,h<24?0x9e8e7d:pale)
    }
  }
}

function backing({k,wall}){
  // The back steps up over the centre. Fill to the copper coping, rather
  // than folding old scan vertices into a vertical fin behind the cross.
  const gable=x=>crown(x)+.038
  wall('column',-6.892,6.892,31.836,gable,back,124,5,.937)
  wall('column',-6.01,6.01,20.518,31.845,back,60,3,.937)
  for(const s of [-1,1]){
    wall('column',6.012*s,14.123*s,20.518,x=>edgeHeight(x)+.079,returnD,72,4,.916)
    k.grid('trim',3,6,(u,v)=>[14.12*s,20.56+4.27*v,-.211+u*(returnD(14.12*s)+.211)],stone)
    // End return of the pilaster line stops where it meets the volute,
    // instead of carrying a straight parapet down over the roof slope.
    k.grid('trim',3,4,(u,v)=>[s*6.005,20.588+v*11.26,back+u*(.13-back)],stone)
  }
  k.box('trim',0,20.51,-1.149,28.231,3.122,.455,stone)
}

function tiles(w){
  const {k,photo,wall,edge,relief}=w
  // The W79 window ends almost a metre above the horizontal cornice.
  // Keep that opening and its intrados clear of the central red tile run.
  const aperture=x=>20.711+1.166*Math.max(0,1-(x/1.747)**2)**.697
  const underside=x=>lip(x)-Math.min(.533,.497*Math.max(0,(lip(x)-20.754)/.619))
  const lower=x=>Math.min(aperture(x),underside(x)-.033)
  wall('arch',-15.449,15.449,lower,underside,x=>lipDepth(x)-.276,186,7,1.054)
  for(const s of [-1,1]){
    k.grid('trim',1,3,(u,v)=>[15.447*s,20.601+.529*v,back+u*(lipDepth(15.447)-back)],stone)
    k.grid('trim',62,1,(u,v)=>{
      const x=s*(1.741+u*13.706)
      return [x,20.713,back+(lipDepth(x)+.051-back)*v]
    },stone)
  }
  k.grid('trim',40,2,(u,v)=>{
    const x=3.49*(u-.5)
    return [x,aperture(x),-.371+v*(lipDepth(x)+.061)]
  },stone)
  edge(-1.821,1.821,44,x=>[x,aperture(x)+.124,lipDepth(x)-.216],.103,pale)
  // Close the return above the window without covering its curved head.
  k.grid('trim',46,1,(u,v)=>{
    const x=3.527*(u-.5)
    const start=19.701+1.979*Math.sqrt(Math.max(0,1-(x/1.74)**2))
    return [x,start+(aperture(x)-start)*v,-.042]
  },0xb59d82)
  // Layered travelling moulding under the rolls.
  const bands=[[-.032,.004],[-.069,.044],[-.131,.044],[-.172,-.033],[-.204,-.081],[-.351,-.118],[-.389,-.176],[-.434,-.177],[-.502,-.272],[-.527,-.374]]
  for(let i=1;i<bands.length;i++){
    const [a,d]=bands[i-1],[b,D]=bands[i]
    k.grid('trim',199,1,(u,v)=>{
      const x=15.46*(2*u-1)
      return [x,lip(x)+(a+(b-a)*v)*Math.min(1,(lip(x)-20.743)/.562),lipDepth(x)+d+(D-d)*v]
    },[0,pale,stone,shadow,stone,pale,stone,0xc1b197,0xaf9e89,shadow][i])
  }
  const rear=x=>Math.max(-.328,depth(x)-.098)
  const pose=(x,v,offset=0)=>[x,lip(x)+(.485+.106*Math.min(1,Math.abs(x)/5))*v+offset,
    lipDepth(x)+.104+(rear(x)-lipDepth(x)-.104)*v]
  // Sloping clay tiles. Individual raised rolls and staggered lengths follow
  // the red band in V38. Their depth beyond the visible edge is inferred.
  const splits=[-15.46,-12.86,-10.739,-8.762,-7.259,-6.072,-4.742,-2.557,0,2.557,4.742,6.072,7.259,8.762,10.739,12.86,15.46]
  for(let j=1;j<splits.length;j++){
    const a=splits[j-1],b=splits[j],span=b-a
    const count=Math.round(Math.hypot(span,lip(b)-lip(a))/.199)
    const pt=(u,v)=>pose(a+span*u,v)
    photo('tile',count,4,(u,v)=>[...pt(u,v),u,v,.997])
    for(let l=0;l<count;l++){
      const x=a+span*l/count
      for(const h of [0,.475]){
        const p=(v,r)=>pose(x,v,r)
        k.rib('trim',[p(h-.013,.015),p(h+.045,.025),p(h+.527,.039)],[.062,.069,.053],
          [0xa8583c,0xb45939,0xa65038,0x99482e,0xb26949][(j+2*l)%5],6)
      }
    }
  }
  k.grid('trim',185,1,(u,v)=>{
    const x=15.457*(2*u-1)
    return [x,lip(x)-.067+.072*v,lipDepth(x)+.103]
  },0x823d28)
  k.grid('trim',185,1,(u,v)=>{
    const x=15.457*(2*u-1),p=pose(x,1)
    return [x,p[1]-(1-v)*.884,p[2]-.01]
  },stone)
  k.grid('trim',185,1,(u,v)=>{
    const x=15.457*(2*u-1),p=pose(x,1)
    return [x,p[1]-.009,back+v*(p[2]-back)]
  },0x897763)
  // Coat of arms immediately under the upper red arc. Its silhouette
  // follows V38; the small inner shield is too soft for identification.
  relief('eagle',0,22.376,1.844,1.361,1.648,.231)
  k.lathe('gilding',.028,1.938,[[23.89,.023],[23.957,.069],[24.029,.016]],8,gilt)
  for(const s of [-1,1]){
    const dx=s*.05
    k.rib('gilding',[[s*.459,22.732,1.94],[s*.581+dx,23.367,1.967],[s*.829,23.729,1.933]],
      [.023,.032,.017],brass,5)
    if(s>0)k.rib('gilding',[[.472,22.944,1.97],[.69,23.007,1.987]],.032,gilt,6)
  }
}


// W57 is the frontal photograph of the central glazed opening above the
// main portal. Distinct outlines, jambs, three vertical stiles and seven
// transverse bars are visible. The glass below the last pane disappears
// behind the stone gallery in all three useful views.
export const transoms=[13.85,14.93,16.013,17.09,18.167,19.244,20.321]
export const windowEnd=x=>19.997+1.139*Math.sqrt(Math.max(0,1-(x/1.56)**2))
function leading({k,photo}){
  const iron=0x302e30
  photo('diamond',56,32,(u,v)=>{
    const x=3.12*(u-.5),y=11.178+(windowEnd(x)-11.178)*v
    return [x,y,-.166,u,(y-11.178)/9.958,.936]
  })
  for(const h of transoms)k.box('trim',0,h,-.114,h>20?2.99:3.119,.044,.052,iron)
  for(let i=-1;i<=1;i++){
    const x=.796*i
    k.box('trim',x,13.814,-.108,.043,windowEnd(x)-13.814,.055,iron)
    k.box('trim',x,11.17,-.087,.064,2.724,.089,0x4e4947)
  }
  for(let s=-1;s<=1;s+=2){
    k.box('trim',s*.396,13.834,-.079,.733,.086,.095,0x534d4a)
    k.box('trim',s*1.566,11.184,-.115,.051,8.842,.086,iron)
  }
  k.rib('trim',line(42,t=>{
    const x=1.56*Math.sin(Math.PI*(t-.5))
    return [x,windowEnd(x),-.124]
  }),.038,iron,5)
  // Horizontal and vertical diagonal periods measured separately in the
  // undistorted glass. Clip the two families of lines to the round head.
  for(const [s,pitch,width,phase] of [[1,.2671,.2698,.098],[-1,.2693,.2642,.443]]){
    for(let i=44;i<=86;i++){
      const h=x=>(i+phase)*pitch+s*x*pitch/width
      const points=[]
      for(let j=0;j<=150;j++){
        const x=-1.553+3.106*j/150,y=h(x)
        if(y>13.84&&y<windowEnd(x))points.push([x,y,s<0?-.142:-.126])
      }
      if(points.length>2)k.rib('trim',[points[0],points.at(-1)],.0083,0x3d393a,4)
    }
  }
}

export function buildCrest(){
  const w=bench()
  leading(w)
  backing(w)
  for(const s of [-1,1])wing(w,s)
  upperWall(w)
  covering(w)
  sunCross(w)
  tiles(w)
  return w.finish()
}
