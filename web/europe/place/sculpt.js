// Modelling units are metres. The bronze starts at Y=8 in the 1896 section, 8.9 above the current square.
// Local X points towards the Duomo. +Z is the king's right / the south side.
// The profiles follow marked photographs, see scripts/europe/galleria/rosa.py.
// No physical scans of Ercole Rosa's horse or the two lions were available.
import * as T from 'three'
const {sin,cos,PI}=Math,turn=2*PI
const V=T.Vector3
const Z=[0,0,1],X=[1,0,0],Y=[0,1,0]
const lerp=(a,b,t)=>a.map((p,j)=>p+(b[j]-p)*t)
function spline(knots,t){
  const last=knots.length-1,q=last*Math.max(0,Math.min(1,t))
  const i=Math.min(last-1,Math.floor(q))
  const a=knots[Math.max(0,i-1)],b=knots[i],c=knots[i+1],d=knots[Math.min(last,i+2)]
  const x=q-i,x2=x*x,x3=x2*x
  return b.map((p,k)=>p+(c[k]-p)*(3*x2-2*x3)+.5*((c[k]-a[k])*(x3-2*x2+x)+(d[k]-p)*(x3-x2)))
}
const contour=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
function clay(merged){
  const castSections=[]
  let volume=false
  function solid(on){volume=on}
  const pos=[],indices=[],rgb=[],uv=[]
  const hue=new T.Color()
  function surface(rows,cols,point,color,loop=true){
    if(volume&&merged)return
    const offset=pos.length/3,n=cols+(loop?0:1),start=indices.length
    hue.set(color)
    for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
      const [x,y,z,m=1]=point(i/cols,j/rows,j)
      pos.push(x,y,z)
      // Small, non-repeating changes of colour for tool marks and patina.
      const v=m*(1+.047*cos(x*18+y*6+z*23)*sin(x*11-z*19)+.027*sin(50*x+17*y-10*z))
      rgb.push(hue.r*v,hue.g*v,hue.b*v)
      uv.push(x*1.54+z*.78,y*1.51-z*.73)
      if(j&&i<cols){
        const a=offset+(j-1)*n+i,b=a+(i+1===n?1-n:1)
        if(b!==a)indices.push(a,b,b+n,b+n,a+n,a)
      }
    }
    if(volume){
      // End caps for the temporary solids sent to Blender's volume remesh.
      for(let i=1;i+1<n;i++){
        const q=offset+rows*n
        indices.push(offset,offset+i+1,offset+i,q,q+i,q+i+1)
      }
      castSections.push([offset,pos.length/3,start,indices.length])
    }
  }
  // Each knot is [x,y,z,depth in the plane, transverse half-width].
  // Transporting an orthonormal frame through the turns also handles a bent
  // cannon bone, the flowing mane, a curved bit and the folds of the coat.
  function form(knots,c,n=10,steps=2,axis=Z,relief=null){
    const a=knots.map(([x,y,z,r,w=r])=>[x,y,z,r,w])
    const count=(a.length-1)*steps
    const centers=contour(count,t=>spline(a,t))
    const sides=[]
    let along=new V(...axis)
    for(let i=0;i<=count;i++){
      const p=centers[Math.min(count,i+1)],q=centers[Math.max(0,i-1)]
      const direction=new V(p[0]-q[0],p[1]-q[1],p[2]-q[2]).normalize()
      if(Math.abs(direction.dot(along))>.996)along=new V(...(Math.abs(direction.x)<.88?X:Y))
      const up=new V().crossVectors(along,direction).normalize()
      along=new V().crossVectors(direction,up).normalize()
      sides.push([up,along])
    }
    surface(count,n,(u,v,j)=>{
      const [x,y,z,h,w]=centers[j],a=turn*u
      const [e,f]=sides[j]
      const r=relief?relief(a,v):1
      const l=Math.max(.0002,h)*cos(a)*r,b=Math.max(.0002,w)*sin(a)*r
      return [x+e.x*l+f.x*b,y+e.y*l+f.y*b,z+e.z*l+f.z*b,.86+r*.14]
    },c)
  }
  function oval(x,y,z,h,w,d,c,n=10,m=7,az=0,el=0){
    const ca=cos(az),sa=sin(az),ce=cos(el),se=sin(el)
    surface(m,n,(u,v)=>{
      const a=u*turn,b=(v-.5)*PI
      const p=h*cos(a)*cos(b),q=w*sin(b),r=-d*sin(a)*cos(b)
      const xx=p*ce-q*se,yy=q*ce+p*se
      return [x+ca*xx-sa*r,y+yy,z+ca*r+sa*xx]
    },c)
  }
  function thread(points,r,c,n=6,steps=2,axis=Z){
    form(points.map((p,i)=>[...p.slice(0,3),typeof r==='number'?r:r[i]]),c,n,steps,axis)
  }
  function ring(p,r,s,c,axis='z',facets=14,w=r){
    const a=contour(facets,v=>{
      const u=v*turn,x=r*cos(u),y=w*sin(u)
      return [p[0]+(axis==='x'?0:x),p[1]+(axis==='y'?0:y),p[2]+(axis==='x'?x:axis==='y'?y:0)]
    })
    thread(a,s,c,6,1,axis==='x'?X:axis==='y'?Y:Z)
  }
  function geometry(){
    if(merged){
      const data=new Uint16Array(merged.buffer,merged.byteOffset,merged.byteLength/2)
      const count=data[0],start=pos.length/3
      const coords=new Int16Array(data.buffer,data.byteOffset+2,count*3)
      const c=merged.subarray(2+count*6)
      for(let i=0;i<count;i++){
        const x=coords[i*3]/4600,y=coords[i*3+1]/4600,z=coords[i*3+2]/4600
        pos.push(x,y,z)
        rgb.push(c[i*3]/255,c[3*i+1]/255,c[3*i+2]/255)
        uv.push(x*1.54+z*.78,y*1.51-z*.73)
      }
      const idx=data.subarray(1+Math.ceil(count*4.5))
      for(let i=0;i<idx.length;i++)indices.push(start+idx[i])
    }
    const g=new T.BufferGeometry()
    g.userData.cast=castSections
    for(const [k,a,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
    g.setIndex(indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  return {form,thread,ring,surface,oval,geometry,solid}
}
const bronze=0x63766a,green=0x718879,deep=0x40554d,dark=0x253630,bright=0x93a38e,
  coat=0x4d6055,trim=0x7a8973,boot=0x55675b,polish=0x998869,shade=0x38463e
function horseBody({form,oval,thread,surface,ring,solid}){
  solid(true)
  // The tail root, brisket and poll do not lie in one sagittal plane.
  form([[-2.35,2.19,.08,.04],[-2.29,2.16,.09,.43,.43],[-2.08,2.15,.06,.72,.72],
    [-1.72,2.15,.02,.93,.87],[-1.29,2.18,0,.92,.88],[-.85,2.13,0,.82,.81],
    [-.28,2.06,.02,.86,.84],[.19,2.07,.04,.82,.79],[.59,2.17,.05,.75,.76],
    [1.08,2.32,.05,.82,.79],[1.41,2.34,.05,.64,.64],[1.66,2.37,.04,.43,.37],
    [1.76,2.42,.04,.035]],bronze,32,3,Z,(a,t)=>1+.024*cos(3*a+t*5)+.013*cos(6*a-t*3))
  // Shoulder into arched neck. The neck is narrower at the crest, but the
  // masseter and poll flare on either side just beneath the head stall.
  form([[.76,2.18,.06,.43,.49],[.93,2.51,.07,.71,.69],[.99,2.99,.08,.75,.6],
    [.93,3.47,.1,.669,.485],[.84,3.95,.11,.575,.402],[.77,4.34,.13,.465,.355],
    [.79,4.69,.12,.35,.303],[.835,4.86,.11,.178,.174],[.885,4.934,.1,.04]],
    green,28,4,Z,(a,t)=>1+.038*cos(4*a-.6*t)+.017*sin(10*a+t*6.1))
  for(const s of [-1,1]){
    // Scapular ridge, breast and triceps blend into the forearm.
    form([[.56,3.05,.052+.38*s,.14],[.81,2.78,.05+.48*s,.365,.212],
      [1.03,2.51,.04+.47*s,.491,.322],[1.19,2.23,.05+.43*s,.414,.339],
      [1.14,1.87,.05+.417*s,.295,.241],[1.18,1.61,.05+.431*s,.08,.11]],
      bronze,16,3,Z,(a,t)=>1+.065*cos(a*3+t*2))
    form([[1.47,2.01,.035+.18*s,.085],[1.53,2.25,.041+.225*s,.237,.211],
      [1.57,2.49,.048+.219*s,.221,.222],[1.56,2.7,.05+.197*s,.078]],green,13)
    form([[.4,2.93,.061+.517*s,.02],[.635,3.24,.097+.493*s,.147,.055],
      [.817,3.538,.11+.442*s,.122,.046],[.963,3.924,.109+.371*s,.016]],green,12)
    const front=s===1
    const z=front?.472:-.427,q=front?1.523:2.004
    const bias=front?0:.092
    form([[1.104,2.31,z,.21],[1.133+bias,1.948,z,.317,.248],[1.188+bias,1.63,z,.229,.193],
      [1.266+2.2*bias,1.235,z-.025,.153,.138],[1.308+2.5*bias,1.084,z-.03,.169,.145],
      [q-.195,.882,z-.03,.139,.113],[q-.117,.619,z-.037,.095,.088],
      [q-.074,.466,z-.047,.125,.118],[q-.01,.351,z-.036,.135,.113]],
      green,14,2,Z,(a,t)=>1+.073*sin(3*a-3*t)+.029*cos(6*a))
    // Actual hocks and pasterns: horse braces against the reins. The left
    // hind foot is below the rump, the right one reaches under the barrel.
    const hind=front?
      [[-1.8,2.48,.42,.29,.415],[-1.586,2.193,.465,.618,.433],[-1.344,1.81,.45,.53,.398],
        [-1.125,1.536,.465,.335,.289],[-1.215,1.3,.473,.24,.185],[-1.32,1.072,.474,.18,.163],
        [-1.312,.931,.465,.197,.185],[-1.108,.84,.433,.112,.111],[-.66,.71,.426,.096,.092],
        [-.49,.65,.416,.131,.109],[-.396,.48,.413,.092,.101],[-.298,.337,.417,.14,.119]]:
      [[-1.77,2.493,-.446,.296,.278],[-1.834,2.167,-.454,.542,.407],[-1.693,1.777,-.466,.536,.361],
        [-1.466,1.47,-.465,.32,.291],[-1.508,1.279,-.464,.238,.203],[-1.732,.987,-.463,.18,.16],
        [-1.93,.785,-.479,.167,.169],[-1.885,.651,-.451,.144,.139],
        [-1.735,.484,-.423,.122,.109],[-1.677,.353,-.421,.13,.122]]
    form(hind,bronze,18,3,Z,(a,t)=>1+.072*cos(3*a-3*t)+.038*sin(6*a-t))
    // Gluteus medius and stifle. A crease follows the long tendon to the hock.
    form([[-2.089,2.517,.08+.443*s,.153],[-1.82,2.25,.046+.525*s,.485,.334],
      [-1.567,1.983,.024+.548*s,.411,.34],[-1.266,1.778,.022+.533*s,.262,.269],
      [-1.1,1.617,.011+.489*s,.139]],green,16,3)
    thread(hind.slice(2,8).map(([x,y,z,r,w])=>[x-.12*r,y,z+w*s*.89]),[.01,.042,.031,.023,.011,.001],green,7)
    const foreZ=z-.031
    for(const [x,z] of [[q,foreZ],[front?-.298:-1.672,front?.417:-.421]]){
      form([[x,.396,z,.092,.083],[x+.027,.339,z,.131,.122],[x+.067,.29,z,.166,.153],
        [x+.115,.192,z,.183,.163],[x+.13,.136,z,.196,.18],[x+.13,.135,z,0]],
        deep,14,2)
      thread([[x-.105,.289,z],[x,.274,z+s*.142],[x+.156,.263,z+s*.136],[x+.225,.25,z]],[.017,.027,.024,.009],trim,6)
    }
  }
  solid(false)
  // The bronze cast incorporates a small support beneath the belly.
  thread([[-.61,.108,-.08],[-.47,1.218,-.067],[-.446,1.342,-.052]],[.046,.036,.084],deep,10)
  // Shallow plinth modelled independently of the marble coping.
  form([[-.025,.008,.0,0],[-.025,.012,0,2.486,1.161],[-.025,.065,0,2.465,1.161],
    [-.025,.142,0,2.456,1.157],[-.025,.179,0,2.412,1.128],[-.025,.187,0,0]],
    deep,40,1,Z,(a,t)=>(1+.009*sin(7*a+t))/(Math.abs(cos(a))**5+Math.abs(sin(a))**5)**.2)
}
function horseHead({form,oval,thread,surface,ring,solid}){
  solid(true)
  form([[.619,4.629,.085,.09],[.802,4.632,.071,.335,.345],
    [1.012,4.572,.027,.456,.386],[1.227,4.496,-.012,.399,.304],
    [1.416,4.421,-.032,.307,.239],[1.617,4.331,-.067,.251,.226],
    [1.808,4.285,-.109,.214,.265],[1.941,4.254,-.132,.126,.193],[1.977,4.209,-.14,.026,.077]],
    green,24,4,Z,(a,t)=>1+.059*cos(3*a+.6*t)+.019*cos(7*a))
  form([[.827,4.343,.08,.09],[1.03,4.268,.038,.216,.293],
    [1.307,4.102,-.009,.139,.2],[1.565,3.96,-.05,.106,.171],
    [1.74,3.935,-.104,.116,.159],[1.792,3.961,-.106,.064,.116],[1.807,3.986,-.106,.02]],bronze,16,3)
  solid(false)
  oval(1.543,4.045,-.057,.202,.06,.187,dark,14,8,-.16,-.19)
  for(const s of [-1,1]){
    // Ears slant back, with recessed concha. Eyes, lids, cheek, nostril and
    // two lips remain separate even looking straight into the horse's face.
    const z=.119+s*.182
    form([[.837,4.773,z,.097,.053],[.728,4.91,z+.052*s,.099,.09],
      [.576,5.0,z+.132*s,.073,.06],[.465,5.086,z+.195*s,.004]],green,12,3)
    form([[.767,4.91,z+.049*s,.018],[.689,4.978,z+.1*s,.047,.046],
      [.483,5.078,z+.188*s,.003]],deep,8)
    solid(true)
    oval(1.008,4.435,.035+.287*s,.245,.279,.119,bronze,16,10,0,.26)
    solid(false)
    const u=.012+.305*s
    oval(1.246,4.664,u,.105,.066,.029,shade,12,7,-.18,-.21)
    oval(1.257,4.664,u+.027*s,.052,.042,.025,green,10,7,-.18,-.21)
    oval(1.263,4.662,u+.049*s,.026,.019,.01,dark,8,5,-.18,-.21)
    thread([[1.113,4.663,u+.024*s],[1.205,4.735,u+.021*s],[1.296,4.716,u+.002*s],
      [1.363,4.642,u-.039*s]],[.004,.045,.028,.008],bright)
    thread([[1.142,4.665,u+.028*s],[1.227,4.609,u+.047*s],[1.305,4.614,u+.01*s],[1.356,4.631,u-.029*s]],
      [.002,.019,.021,.005],bronze)
    const noz=-.105+.202*s
    oval(1.831,4.318,noz,.143,.117,.076,bright,14,9,.137*s,-.315)
    oval(1.876,4.348,noz+.035*s,.093,.06,.055,dark,12,7,.326*s,-.227)
    thread([[1.939,4.32,noz+.024*s],[1.899,4.397,noz+.069*s],[1.807,4.407,noz+.063*s],
      [1.738,4.372,noz+.037*s]],[.015,.026,.024,.005],bright)
    thread([[1.417,4.169,.01+.203*s],[1.606,4.088,-.064+.204*s],
      [1.797,4.083,-.111+.17*s],[1.967,4.177,-.13+.074*s]],[.032,.058,.065,.026],bronze)
    // Raised cheek pieces, browband and jaw chain.
    const b=.202*s
    const cheek=[[.744,4.845,z+.059*s],[.978,4.738,.083+.325*s],[1.127,4.527,.032+.398*s],
      [1.282,4.302,.013+.298*s],[1.473,4.136,-.019+.247*s],[1.55,4.087,-.043+.244*s]]
    thread(cheek,.047,deep,8)
    thread(cheek.map(([x,y,z])=>[x+.024,y+.036,z+.022*s]),.019,trim,6)
    for(let i=0;i<10;i++){
      const [x,y,z]=spline(cheek,(i+1)/12)
      oval(x,y,z+s*.047,.016,.021,.012,i%2?bright:polish,6,4)
    }
    thread([[.731,4.878,z+.063*s],[.782,4.779,z+.123*s],[.884,4.542,.074+.375*s],
      [1.019,4.247,.027+.308*s],[1.417,4.006,b]],[.029,.045,.032,.028,.042],coat,8)
    ring([1.503,4.028,-.007+.271*s],.099,.025,trim,'z',12,.129)
    ring([1.559,4.133,-.039+.263*s],.042,.018,polish,'z',10)
    thread([[1.404,4.103,-.021+.226*s],[1.562,4.371,-.064+.241*s],
      [1.658,4.547,-.066+.169*s],[1.688,4.583,-.072]],[.036,.048,.036,.025],deep,8)
    thread([[1.453,3.97,-.015+.273*s],[1.516,3.842,-.04+.245*s],
      [1.634,3.702,-.063+.18*s],[1.668,3.71,-.069]],[.041,.03,.027,.032],trim,7)
    // Cheek tassels and forelock.
    for(let i=0;i<5;i++){
      const t=i/4
      form([[.838,4.939,.104+.222*s,.026],[.951,4.973,.097+(.162+.089*t)*s,.063],
        [1.006+.125*t,4.752+.054*t,.046+(.254+.078*t)*s,.058],
        [1.069+.121*t,4.597+.146*t,.031+(.377-.061*t)*s,0]],i%2?deep:bronze,7)
    }
  }
  thread([[.691,4.858,.444],[.774,4.953,.238],[.883,5.023,.062],
    [.824,4.947,-.148],[.8,4.855,-.246]],.048,trim,8,2,Y)
  // Wind-swept mane: overlapping broad locks and narrow raised ridges.
  for(let i=0;i<17;i++){
    const t=i/16,y=4.869-1.536*t,x=.591-.542*Math.sqrt(t),z=.129+.09*sin(t*18)
    const side=i%2===0?1:-1
    const l=.093+.251*sin(PI*t)
    const p=[[x+.115,y,z,.106,.112],[x-.04,y+.044,z+.052*side,.121,.13],
      [x-l*.56,y-.057,z+.138*side,.099,.11],
      [x-l,y-.215,z+.166*side,.066,.081],[x-l-.113,y-.238+.06*cos(t*32),z+.201*side,.003]]
    form(p,[coat,deep,bronze][i%3],8,2)
    thread(p.map(([a,b,c,r])=>[a-.48*r,b+.67*r,c+.45*r*side]),[.009,.028,.032,.016,.001],green,5,2)
  }
}
function tailAndHarness({form,oval,thread,ring,surface}){
  // Measured tail end is swept towards the southern lion by just over a
  // metre. The horse is pulling back; the reins run taut down to both hands.
  const tail=[[-2.041,2.535,.081,.037],[-2.222,2.706,.193,.17],[-2.455,2.789,.279,.132],
    [-2.82,2.85,.538,.311],[-3.106,2.741,.746,.358],[-3.408,2.518,.976,.272],
    [-3.732,2.201,1.197,.208],[-4.019,1.969,1.32,.085],[-4.091,1.822,1.362,.005]]
  form(tail,deep,22,3,Z,(a,t)=>1+.101*cos(9*a-9*t))
  for(let i=0;i<22;i++){
    const a=i*turn/22
    const curl=.08*sin(17*a)
    const p=contour(11,u=>{
      const t=.23+(.71+.056*cos(5*a)+.012*sin(27*a))*u
      const [x,y,z,w]=spline(tail,t)
      const r=w*.903+.137*u**4
      const h=a+t*2.03
      return [x+.72*r*cos(h)+.31*r*sin(h),y-.716*r*cos(h)+u**4*curl,
        z+r*sin(h)+u**3*curl,.002+(.032+.23*w)*sin(u*PI)**.54]
    })
    form(p,[green,bronze,deep,deep,coat][i%5],6,1)
  }
  ring([-2.279,2.722,.223],.153,.025,trim,'x')
  for(const s of [-1,1]){
    // A tapering embroidered shabrack, hanging lower over the croup.
    function cloth(u,v){
      const x=-1.205+u*2.029
      const top=3.056-.094*sin(PI*u)
      const y=top-(.986-.321*u+.061*sin(4.92*u))*v
      const width=.351+.536*sin((v+.037)*1.66)**.62-.042*u
      const z=.041+s*(width-.031*sin(u*PI*21)*v-.045*cos(v*PI*6)*v)
      return [x+.107*(1-v),y,z]
    }
    surface(12,28,(u,v)=>[...cloth(u,v),1+.1*sin(23*u)],coat,false)
    for(const t of [.79,.899,.986])thread(contour(24,u=>cloth(u,t)),t>.9?.033:.018,trim,6,1)
    for(const t of [.01,.055,.11,.91,.97])thread(contour(12,v=>cloth(t,v)),t<.03?.032:.018,trim,6,1)
    for(let i=0;i<18;i++){
      const [x,y,z]=cloth((i+.5)/18,.838)
      oval(x,y,z,.025,.045,.024,polish,6,4)
    }
    thread([[.188,2.796,.392*s],[.237,2.341,.826*s],[.29,1.848,.837*s],
      [.296,1.475,.57*s],[.295,1.287,.07*s]],[.056,.096,.094,.082,.081],deep,8)
    // Rolled blanket, saddle horns and stirrup leathers.
    form([[.263,3.028,.155*s,.131],[.328,3.144,.509*s,.245],
      [.444,3.052,.765*s,.229],[.562,2.924,.93*s,.191],[.643,2.889,1.054*s,.081],
      [.692,2.851,1.08*s,.021]],coat,14,3,Y,(a,t)=>1+.071*cos(6*a+t))
    for(let i=0;i<3;i++)ring([.452+.064*i,3.046-.069*i,(.757+i*.094)*s],
      .235-i*.012,.035,i===1?deep:trim,'z')
    const p=[[.43,2.884,.847*s],[.178,2.38,.906*s],[.114,2.068,1.104*s],
      [.096,1.92,1.192*s],[.022,1.89,1.023*s],[.167,2.279,.856*s],[.195,2.82,.781*s]]
    thread(p,.024,trim,7)
    // Gilt collar clasp and curb strap.
    const breast=[[.436,3.036,.451*s],[.98,2.978,.648*s],[1.408,2.831,.57*s],
      [1.683,2.69,.36*s],[1.791,2.587,.036]]
    thread(breast,.048,deep,8,2,Y)
    for(let i=0;i<15;i++){
      const [x,y,z]=spline(breast,i/15)
      oval(x+.019,y+.028,z+.021*s,.027,.032,.034,trim,6,4)
    }
  }
  thread([[1.813,2.584,.036],[1.813,2.228,.046],[1.624,1.92,.049],[1.303,1.712,.047],
    [.871,1.599,.038],[.32,1.291,.019]],[.047,.052,.039,.038,.035,.045],deep,8)
  ring([1.822,2.598,.053],.138,.027,trim,'x',14)
  oval(1.835,2.593,.053,.067,.109,.104,polish,12,7)
  for(let j=0;j<5;j++)oval(1.845-j*j*.008,2.401-.106*j,.053,.023,.027,.019,trim,6,4)
  const reins=[
    [[1.471,4.014,.271],[.85,3.765,.494],[.389,3.646,.598],[-.156,3.634,.826],[-.811,3.611,1.17],[-1.269,3.448,1.289]],
    [[1.463,4.037,.251],[.872,3.584,.457],[.322,3.482,.481],[.071,3.516,.337]],
    [[1.438,4.032,-.28],[1.109,3.869,-.419],[.626,3.654,-.502],[.021,3.599,-.466]],
    [[1.466,4.043,-.258],[1.12,3.779,-.361],[.572,3.432,-.427],[.071,3.482,-.358]]
  ]
  for(const [j,p] of reins.entries()){
    thread(p,j===0?.021:.029,deep,7,3)
    if(j!==1)thread(p.map(([x,y,z])=>[x,y+.017,z+(j<2?.01:-.01)]),.007,trim,5)
  }
}
function king({form,oval,thread,ring,surface}){
  // The rider leans backwards. His left arm is close to the saddle while
  // the right is extended sideways holding the reins and the crop.
  form([[-.482,2.801,.035,.3,.36],[-.534,3.126,.083,.421,.417],[-.611,3.38,.146,.382,.403],
    [-.673,3.695,.193,.323,.398],[-.743,4.08,.236,.392,.478],
    [-.822,4.371,.253,.339,.537],[-.848,4.528,.274,.227,.433],
    [-.837,4.682,.29,.136,.154]],coat,24,3,Z,(a,t)=>1+.067*cos(6*a+6*t))
  for(const s of [-1,1]){
    const right=s===1
    const hip=[-.511,3.139,.238*s+.052,.237,.218]
    const knee=right?[.064,2.823,.939]:[.248,2.913,-.793]
    const ankle=right?[-.213,1.857,1.091]:[.118,2.053,-1.162]
    const [x,y,z]=knee,[a,b,c]=ankle
    form([hip,[-.364,3.077,.52*s,.295,.283],[-.213,2.978,.761*s,.246,.219],
      [x-.039,y+.044,z,.196,.169],[x,y-.064,z,.143,.154],[x-.049,y-.137,z,.114]],
      green,14,3,Z,(a,t)=>1+.077*cos(6*a+t*3))
    form([[x,y-.022,z,.125],[x,y-.121,z,.196,.19],[x-.032,y-.251,z,.181,.175],
      [a+.06,b+.344,c-.065*s,.162,.133],[a+.014,b+.111,c,.117,.098],
      [a,b,c,.123,.115]],boot,12,3,Z,(a,t)=>1+.048*cos(5*a+t*2))
    thread([[x+.109,y-.092,z+.093*s],[x+.027,y-.076,z+.181*s],
      [x-.159,y-.079,z+.117*s],[x-.19,y-.097,z-.024*s]],.025,trim,7)
    thread([[x+.085,y-.098,z+.169*s],[x-.004,y-.328,z+.165*s],
      [a+.049,b+.222,c+.091*s],[a+.036,b+.075,c+.099*s]],.014,trim)
    const foot=[[a-.153,b-.075,c,.086,.077],[a-.049,b-.057,c,.155,.11],
      [a+.097,b-.039,c+.041*s,.142,.134],[a+.297,b+.047,c+.102*s,.098,.106],
      [a+.421,b+.118,c+.134*s,.079,.092],[a+.484,b+.148,c+.157*s,.029,.019]]
    form(foot,boot,12)
    form(foot.map(([x,y,z,r,w])=>[x,y-.102,z,.035,.92*w]),dark,9)
    thread([[a-.25,b-.127,c],[a-.18,b-.089,c+.018*s],[a-.071,b-.022,c+.115*s],
      [a+.067,b+.002,c+.14*s],[a+.121,b-.081,c+.094*s]],.022,trim)
    ring([a-.021,b+.005,c+.128*s],.057,.016,polish,'z',10)
    // Coat skirts over both thighs.
    const skirt=(u,v)=>{
      const x=-1.028+1.073*u+.184*v*u
      const y=3.64-.208*u-.543*v+.133*v*sin(7.93*u)
      const z=s*(.343+.518*v+.039*sin(21*u+2*v)+.071*sin(11*u-4*v))
      return [x,y,z]
    }
    surface(11,24,skirt,coat,false)
    thread(contour(19,u=>skirt(u,1)),.026,trim,6,1)
    const arm=right?
      [[-.944,4.279,.603,.124],[-.939,4.213,.79,.207],[-1.018,3.946,.973,.172],
        [-1.054,3.717,1.137,.174],[-1.123,3.562,1.225,.131],[-1.203,3.497,1.292,.12]]:
      [[-.889,4.352,-.196,.171],[-.796,4.201,-.298,.229],[-.673,3.862,-.472,.179],
        [-.555,3.682,-.558,.161],[-.358,3.629,-.528,.13],[-.124,3.614,-.486,.114]]
    form(arm,coat,13,3,X,(a,t)=>1+.066*cos(5*a+t*4)+.038*cos(t*33))
    for(const i of [.69,.78,.833,.892]){
      const q=contour(3,u=>spline(arm,i+.05*u)).map(([x,y,z,r])=>[x,y,z,1.086*r])
      form(q,i>.78?trim:bronze,10,1,X)
    }
    const f=right?[-1.29,3.448,1.319]:[.003,3.572,-.469]
    const [px,py,pz]=f
    oval(px,py,pz,.131,.102,.105,bronze,13,8,0,.5)
    for(let i=0;i<4;i++)oval(px+.093-.056*i,py-.042+.008*i,pz+s*.051,.034,.068,.054,green,8,5,0,.175)
    oval(px+.072,py+.054,pz+s*.063,.067,.034,.058,trim,7,5,0,.239)
  }
  thread([[-1.384,3.384,1.393],[-1.291,3.458,1.326],[-.962,3.918,.843]],[.031,.026,.024],trim,8)
  // The slim royal sabre hangs outside his left leg. The blade/crop visible
  // projecting on the opposite side in the frontal view is independent.
  const blade=[[-.524,3.387,-.573],[-.793,2.698,-.887],[-1.148,1.756,-.94],
    [-1.482,1.099,-.92],[-1.596,.922,-.914]]
  thread(blade,[.049,.042,.035,.031,.012],polish,8)
  for(const v of [.091,.129,.344,.368,.887])thread([spline(blade,v-.012),spline(blade,v+.012)],.058,trim,7,1)
  thread([[-.693,3.194,-.566],[-.46,3.31,-.676],[-.274,3.321,-.678],[-.274,3.444,-.601],
    [-.376,3.603,-.589],[-.505,3.591,-.551]],.024,polish,8)
  thread([[-1.084,3.359,.701],[-1.226,3.411,1.261],[-1.375,3.335,1.692],
    [-1.471,3.236,1.934],[-1.547,3.121,2.126]],[.049,.04,.025,.021,.009],bright,8)
  // Military mantle: raised rolls and scalloped folds, open over the chest,
  // broad and wind-blown behind the shoulders.
  const cape=(u,v)=>{
    const a=-1.508+3.392*u+.105*v
    const r=.348+.951*v+.078*sin(a*7+v*2)+.068*sin(17*a+4*v)
    return [-.829-r*.571*cos(a)-.071*v,4.516-1.527*v+.181*v*cos(8*a+v*2)-.163*sin(PI*v),
      .211+.656*r*sin(a)+.077*v]
  }
  surface(22,44,cape,coat,false)
  thread(contour(44,u=>cape(u,1)),.059,deep,7,1)
  for(let k=0;k<8;k++){
    const u=k/7
    form(contour(9,v=>{
      const [x,y,z]=cape(u+.017*sin(4*v+k),v)
      return [x,y,z,.032+.079*v,.03+.052*v]
    }),[deep,bronze,coat][k%3],7,1)
  }
  for(let i=0;i<4;i++){
    const y=4.539-i*.119
    const fold=[[-1.099,y+.011,.264,.112],[-1.086,y+.019,.61,.125],[-.896,y-.014,.755,.088],
      [-.587,y-.124-.052*i,.646,.086],[-.397,y-.184-.06*i,.402,.073],[-.418,y-.096-.048*i,.11,.082],
      [-.521,y-.048-.013*i,-.165,.083],[-.847,y-.046,-.372,.084],[-1.227,y-.014,-.283,.083],[-1.351,y,.064,.07]]
    const gathered=fold.map(([x,y,z,r],j)=>[x-.025*i+.011*sin(j),y+.016*cos(j*3+i),z+.019*i*sin(j*.9),r*.696,r*1.21])
    form(gathered,i===1?green:bronze,8,3,Y,(a,t)=>1+.107*cos(5*a+17*t))
    if(i===0||i===3)thread(gathered.map(([x,y,z])=>[x,y+.019,z]),.019,trim,5,2,Y)
    surface(3,25,(u,v)=>{
      const [x,y,z]=spline(gathered,u)
      return [x+(x+.813)*(.066-.25*v),y-.203*v,z+(z-.24)*(.047-.215*v)]
    },coat,false)
  }
  for(let i=0;i<10;i++)oval(-.336+i*.009,4.397-.091*i,.223+.035*sin(i*.5),.031,.035,.033,trim,7,5)
  for(const s of [-1,1]){
    oval(-.839,4.436,.223+.529*s,.212,.124,.153,trim,11,7)
    for(let i=0;i<6;i++)thread([[-.947+.04*i,4.403,.22+.624*s],[-.935+.043*i,4.273,.218+.643*s],
      [-.967+.053*i,4.213,.227+.655*s]],[.024,.025,.004],i%2?trim:bronze,6)
  }
}
function portrait({form,oval,thread,surface}){
  const skin=0x748276
  // Model in a local plane: the king looks a little towards his left.
  const p=(x,y,z)=>[-.823+.914*x+.407*z,4.898+y,.307-.407*x+.914*z]
  const head=(x,y,z,r,w,d,c,n=11,m=6,a=0)=>oval(...p(x,y,z),r,w,d,c,n,m,-.419,a)
  const cord=(q,r,c,n=6)=>thread(q.map(v=>p(...v)),r,c,n)
  head(-.041,-.267,0,.189,.291,.18,skin)
  head(-.047,-.402,0,.301,.248,.31,coat)
  form([[-.229,.083,.085],[-.193,.161,.154],[-.095,.217,.186],[.052,.226,.216],
    [.168,.206,.193],[.246,.172,.155],[.289,.107,.091],[.31,.008,.003]].map(([y,r,w])=>[...p(0,y,0),r,w]),
    skin,18,2,[.407,0,.914])
  head(.181,-.041,0,.102,.048,.045,green,10,7,-.542)
  head(.19,-.181,0,.091,.065,.109,skin)
  for(const s of [-1,1]){
    head(.182,-.04,.122*s,.048,.079,.068,green)
    head(.201,.028,.084*s,.037,.021,.052,dark)
    head(.232,.032,.092*s,.015,.012,.018,bright,7,5)
    cord([[.223,.043,.021*s],[.224,.075,.093*s],[.143,.076,.171*s]],[.011,.034,.009],deep)
    cord([[.037,-.114,.162*s],[.056,.036,.185*s],[-.017,.12,.184*s],
      [-.083,.09,.194*s],[-.103,-.071,.151*s]],[.01,.043,.041,.036,.015],coat)
    head(-.016,-.021,.191*s,.037,.081,.034,skin,8,6)
    // Long, turned-up moustache and pointed beard.
    for(let i=0;i<3;i++)cord([[.251,-.095+.012*i,.015*s],[.266,-.114+.013*i,.093*s],
      [.254,-.109+.008*i,.189*s],[.227,-.063+.011*i,.267*s],[.194,.016*i,.29*s]],
      [.018,.029,.024,.014,.003],i===2?trim:deep)
    for(let i=0;i<4;i++)cord([[.139,-.169,(i*.023+.015)*s],[.203,-.246,(i*.021+.013)*s],
      [.227,-.312,(i*.019+.011)*s],[.241,-.372+i*.026,.015*s]],
      [.02,.041,.033,.004],i%2?deep:bronze)
    for(let i=0;i<4;i++)head(-.101-i*.031,-.011-.034*i,(.176-i*.01)*s,.069,.078,.055,deep)
  }
  // Raised bicorne brim and embroidered cockade.
  form([[-.592,.184,.021,.061],[-.516,.188,.044,.121],[-.355,.163,.069,.183],
    [-.098,.171,.091,.241],[.12,.165,.076,.246],[.366,.159,.063,.15],
    [.464,.195,.035,.092],[.515,.199,.012,.009]].map(([x,y,r,w])=>[...p(x,y,0),r,w]),
    shade,16,3,[.407,0,.914])
  for(const s of [-1,1]){
    const edge=(u,v)=>{
      const a=(u-.5)*2,h=.044+.353*(1-a*a)**2.38+.022*sin(a*9)
      return p(-.039+.535*a,.164+v*h+.042*a*a-.094*a,.035*s+.189*s*Math.sqrt(1-a*a)*(1-.53*v))
    }
    surface(8,23,edge,coat,false)
    thread(contour(25,u=>edge(u,1)),.023,trim,6,1)
    thread(contour(25,u=>edge(u,.088)),.018,trim,6,1)
    for(let i=0;i<5;i++)cord([[-.062+.012*i,.217,s*.221],[-.059+.016*i,.317,s*.179],
      [-.097+.022*i,.551,s*.127]],[.012,.018,.012],polish,5)
    head(-.041,.396,.165*s,.082,.086,.039,green)
    for(let i=0;i<6;i++)head(-.041+.066*cos(i*PI/3),.396+.066*sin(i*PI/3),.186*s,.029,.027,.022,bright,6,4)
  }
  for(let i=0;i<11;i++){
    const a=turn*i/11
    cord([[-.032,.373,0],[-.068+.101*sin(a),.488,.076*cos(a)],
      [-.119+.16*sin(a),.58+.039*cos(3*a),.084*cos(a)],[-.249+.152*sin(a),.562,.122*cos(a)]],
      [.047,.071,.033,.004],i%3?green:trim)
  }
  // Edge of the cocked hat and raised folds on the cockade.
  for(const s of [-1,1])for(let i=0;i<5;i++)cord([
    [-.321+i*.043,.221,.181*s],[-.302+i*.05,.299+i*.027,.179*s],
    [-.124+i*.041,.457+i*.021,.116*s],[-.021+i*.023,.547,.067*s]
  ],[.007,.019,.024,.011],i%2?green:trim)
  cord([[-.111,.497,.021],[-.14,.588,.03],[-.163,.649,.034]],[.031,.024,.003],polish)
}
export function bronzeFigure(merged){
  const mold=clay(merged)
  horseBody(mold)
  horseHead(mold)
  tailAndHarness(mold)
  king(mold)
  portrait(mold)
  const g=mold.geometry()
  if(!merged)return g
  // Adjust the fitted cross-sections on the final solid. A single spatial
  // field moves both the underlying bronze and the attached reins, straps
  // and spurs. These are local metre corrections measured against the
  // outlines of IMG 3196, IT25-3 and 3541. All cameras see the same mesh.
  const pos=g.attributes.position.array
  const unit=t=>Math.min(1,Math.max(0,t))
  for(let j=0;j<pos.length;j+=3){
    const x=pos[j],y=pos[j+1],z=pos[j+2]
    const region=(a,b,w,h)=>Math.exp(-(((x-a)/w)**2+((y-b)/h)**2))
    const brisket=.125*region(1.691,2.636,.643,1.1)
    const throat=.192*region(1.55,3.643,.546,.645)+.067*region(1.87,4.294,.357,.377)
    const mantle=.348*region(-1.422,3.827,.53,.903)*unit((y-2.91)/.414)
    const hat=.072*region(-.66,5.151,.345,.349)
    const mane=.081*region(.324,4.052,.689,.806)
    const hock=.112*region(-1.89,.65,.44,.774)*unit(-z*2)
    const fore=.063*region(1.483,1.317,.611,.695)
    pos[j]=.965*x-.015-brisket-throat-mantle-hat+mane-hock+fore
    const belly=.326*region(-.17,1.137,.94,.532)*Math.max(.21,unit(1.22*(1-.676*Math.abs(z))))
    const tail=.129*region(-3.813,2.02,.507,.391)-.194*region(-3.381,2.673,1.057,.883)
    const ear=.091*region(1.068,4.775,.841,.738)
    const sole=.073*Math.exp(-(((y-.171)/.119)**2))*unit(y/.088)
    pos[j+1]=y<.011?0:y+belly+tail-ear-sole+.062*region(-1.776,1.359,.66,.478)
    pos[j+2]=z-.225*region(-1.337,3.513,.557,.724)*unit(2.743-z)
  }
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

const stone=0xded8cc,lint=0xe6e0d8,lustre=0xf4f2e9,fur=0xcfcac0,shadow=0x958f83
// Lions. The north lion looks over its shoulder towards the west. The
// other lifts its chin and looks almost straight out into the south piazza.
export function marbleLion(side,merged){
  const mold=clay(merged)
  const {form,oval,thread,surface,solid}=mold
  solid(true)
  const north=side<0
  const dz=z=>side*z
  // Origin Y is the spot on the stair where the reclining hindquarters rest.
  form([[-2.117,.201,0,.011],[-1.945,.267,0,.288,.368],[-1.591,.319,.008,.389,.475],
    [-1.111,.366,.013,.386,.441],[-.508,.443,dz(.063),.456,.518],
    [.081,.501,dz(.12),.542,.586],[.609,.605,dz(.151),.578,.598],
    [.973,.786,dz(.107),.538,.461],[1.247,.859,dz(.091),.243,.298],[1.294,.853,dz(.084),.024]],
    stone,28,3,Z,(a,t)=>1+.057*cos(4*a+5*t)+.021*sin(t*25+2*a))
  if(north){
    // The rear leg on the Milan lion continues down to the next tread.
    form([[-.885,.525,dz(.239),.17],[-1.286,.512,dz(.41),.284,.25],
      [-1.509,.395,dz(.537),.329,.267],[-1.671,.247,dz(.588),.254,.235],
      [-1.866,.173,dz(.532),.166,.13],[-2.062,.011,dz(.48),.127,.145],
      [-2.207,-.183,dz(.494),.099,.125],[-2.224,-.305,dz(.514),.08,.12],
      [-2.184,-.355,dz(.532),.026,.067]],stone,14,3,Z)
    for(let i=0;i<3;i++)oval(-2.204+.011*i,-.316,dz(.445+.083*i),.075,.054,.063,lint,9,6,-side*.22)
  }else{
    form([[-1.006,.487,dz(.281),.102],[-1.225,.57,dz(.437),.255,.261],[-1.511,.368,dz(.493),.21,.207],
      [-1.726,.172,dz(.489),.118,.165],[-1.625,.081,dz(.555),.115,.14],
      [-1.43,.074,dz(.61),.124,.15],[-1.289,.092,dz(.669),.119,.134],
      [-1.155,.071,dz(.712),.041]],lint,16,3)
    for(let i=0;i<4;i++)oval(-1.361+.081*i,.068,dz(.709+.043*sin(i)),.063,.112,.119,stone,8,6,-side*.077)
  }
  const paw=north?.937:.368
  const elbow=north?.62:.266
  form([[.811,1.076,dz(.35),.219],[.651,.869,dz(.51),.334,.296],
    [elbow,.59,dz(.779),.255,.213],[elbow+.037,.363,dz(.99),.191,.175],
    [paw-.071,.217,dz(1.173),.177,.178],[paw,.118,dz(1.372),.173,.183],
    [paw+.004,.019,dz(1.574),.19,.162],[paw+.029,-.1,dz(1.655),.19,.149],
    [paw+.049,-.141,dz(1.712),.066,.087]],stone,16,3,X)
  for(let i=0;i<4;i++){
    const a=(i-1.5)*.098
    oval(paw+.004+a,-.131+.016*i,dz(1.741+.025*sin(i)),.07,.104,.123,lint,12,7,-side*.077)
  }
  form([[1.098,1.11,dz(.04),.256],[1.287,.817,dz(.011),.267,.241],
    [1.43,.589,dz(.009),.207,.188],[1.65,.308,dz(-.008),.152,.168],
    [1.785,.092,dz(.039),.139,.158],[1.919,.041,dz(.085),.137,.185],
    [2.041,.023,dz(.095),.046]],stone,12,3)
  for(let i=0;i<4;i++)oval(1.938+.04*sin(i),.07,dz(.213-.096*i),.126,.092,.072,lint,7,5)
  // Non-spherical mane. Layered stone locks rise over the cheeks and
  // continue down the chest and foreleg.
  const mx=north?.951:.696
  form([[mx-.233,.196,dz(.16),.253],[mx-.12,.626,dz(.267),.612,.418],
    [mx-.034,1.149,dz(.403),.714,.511],[mx,1.523,dz(.461),.703,.56],
    [mx+.034,1.848,dz(.47),.519,.477],[mx+.046,1.981,dz(.562),.23,.147],
    [mx+.065,2.007,dz(.571),.014]],fur,27,3,Z,(a,t)=>1+.073*sin(7*a-3*t))
  const locks=(point,scale,tilt,h,c)=>{
    const [x,y,z]=point
    const q=[[x-.057*tilt,y+.191*h,z-.076*side,scale*.419,scale*.423],
      [x+.004*tilt,y+.047*h,z+.018*side,scale*.974,scale*.779],
      [x+.093*tilt,y-.127*h,z+.036*side,scale*.84,scale*.71],
      [x+.121*tilt,y-.259*h,z+.067*side,scale*.573,scale*.492],
      [x+.031*tilt,y-.387*h,z+.068*side,scale*.444,scale*.337],
      [x-.025*tilt,y-.466*h,z+.044*side,scale*.114,scale*.116]]
    form(q,c,10,3,Z,(a,t)=>1+.15*cos(a*4+t*4)+.068*sin(a*7-t*6))
  }
  for(let j=0;j<3;j++)for(let i=0;i<17;i++){
    const a=turn*(i+.43*j)/17
    const x=mx+(.57-.041*j)*cos(a)
    const y=1.763-.339*j+.109*cos(a*3.261+j*.72)
    const z=.427+(.436+.019*j)*sin(a)
    locks([x,y,dz(z)],.166-.015*j,1.522*cos(a)+.521*sin(3*a),1.441-.153*j+.35*sin(i*.77),[stone,fur,lint][(i+2*j)%3])
  }
  const hx=north?.844:.742,hz=north?.666:.685,hy=north?1.639:1.609
  const az=north?-.312:.194
  const dx=sin(az),dzf=cos(az)
  function face(x,y,z){
    const xx=dzf*x+dx*z,zz=dzf*z-dx*x
    const rise=north?.043:.238
    return [hx+xx,hy+y+.924*rise*z,dz(hz+zz-rise*y)]
  }
  function feature(x,y,z,w,h,d,c,n=12,m=7){
    oval(...face(x,y,z),w,h,d,c,n,m,-side*az)
  }
  function crease(points,r,c,n=6){
    thread(points.map(p=>face(...p)),r,c,n)
  }
  feature(0,-.073,-.016,.463,.435,.418,lint,16,11)
  feature(0,.071,.143,.376,.209,.37,stone,14,9)
  feature(0,-.132,.387,.266,.123,.213,lint,14,9)
  feature(0,-.011,.415,.146,.239,.17,lint,15,9)
  for(const s of [-1,1]){
    feature(.128*s,-.091,.499,.13,.119,.149,lint,14,9)
    feature(.345*s,.227,-.129,.14,.144,.109,stone)
  }
  solid(false)
  feature(0,-.245,.455,.192,north?.145:.051,.102,north?0x534637:0x837569,14,8)
  if(north){
    crease([[-.162,-.201,.547],[-.081,-.21,.563],[0,-.193,.58],[.091,-.21,.551],[.162,-.207,.537]],
      [.011,.015,.013,.013,.011],stone)
    for(const s of [-1,1])form([[...face(.123*s,-.197,.554),.029],[...face(.118*s,-.249,.547),.021],[...face(.118*s,-.302,.543),.003]],lint,10)
  }
  feature(0,north?-.393:-.282,.42,.181,.099,.163,lint,14,8)
  // Nose leather has a ridged bridge and a downward triangular tip.
  form([[...face(0,.038,.545),.074,.055],[...face(0,.009,.57),.113,.061],
    [...face(0,-.031,.591),.092,.05],[...face(0,-.076,.598),.038,.028],
    [...face(0,-.09,.583),.013,.017]],0xac9e87,14,2,Z)
  for(const s of [-1,1]){
    solid(false)
    feature(.369*s,.241,-.051,.094,.093,.048,0xb1a999)
    feature(.077*s,-.011,.63,.039,.019,.019,0x76644e,8,6)
    feature(.17*s,.126,.427,.112,.056,.057,0x766658)
    feature(.173*s,.108,.449,.071,.027,.036,stone)
    feature(.176*s,.115,.481,.024,.021,.017,0x685e52,8,6)
    crease([[.063*s,.116,.449],[.117*s,.182,.457],[.221*s,.214,.41],
      [.341*s,.164,.314],[.401*s,.102,.254]],[.017,.052,.055,.053,.012],lint,8)
    crease([[.124*s,.096,.468],[.212*s,.067,.437],[.269*s,.096,.39]],[.009,.024,.012],stone)
    crease([[.021*s,-.106,.633],[.117*s,-.194,.57],[.245*s,-.213,.428],
      [.294*s,-.174,.37]],[.006,.014,.021,.007],north?shadow:fur)
    if(north)feature(.153*s,-.24,.462,.021,.074,.025,lustre,6,5)
    solid(true)
    for(let i=0;i<4;i++){
      const b=.237+i*.067
      form([[...face(b*s,.236-i*.079,.069),.107],
        [...face((b+.068)*s,.044,.206),.152,.126],
        [...face((b+.14)*s,-.186-i*.059,.238),.131,.081],
        [...face((b+.134)*s,-.427-i*.079,.267),.089,.056],
        [...face((b+.119)*s,-.601-i*.072,.312),.039,.038],
        [...face((b+.173)*s,-.691-i*.069,.277),.008]],i%2?stone:lint,9,3,Z,(a,t)=>1+.13*sin(6*a+2*t))
    }
  }
  for(let i=0;i<8;i++){
    const u=i/7-.5
    form([[...face(.427*u,.171,.135),.053],[...face(.526*u,.319,.227),.094],
      [...face(.614*u,.424,.171),.108],[...face(.696*u,.497-.171*Math.abs(u),.215),.045],
      [...face(.714*u,.462-.171*Math.abs(u),.268),.031]],i%2?stone:lint,9,3)
    const [cx,cy,cz]=face(.644*u,-.561-.071*sin(8*u),.171-.101*Math.abs(u))
    locks([cx,cy,cz],.116,u,.709+.127*cos(u*10),i%2?fur:stone)
  }
  solid(false)
  // The tips lie just above the lowest white course. Screen corners were
  // back-projected from José Luiz 2014 (north) and Zairon (south).
  const contourA=north?[
    [1.638,-.161,1.384],[1.312,-.603,1.729],[.791,-.903,1.995],[.134,-1.157,2.166]
  ]:[
    [1.637,-.171,1.314],[1.441,-.612,1.662],[1.145,-.889,1.894],[.644,-1.087,2.075]
  ]
  const contourB=north?[
    [.664,.323,.894],[.208,.074,1.265],[-.096,-.478,1.726],[.021,-.906,2.017],[.134,-1.157,2.166]
  ]:[
    [.913,.362,.836],[.416,.079,1.106],[.069,-.351,1.559],[.203,-.794,1.85],[.644,-1.087,2.075]
  ]
  function shield(u,v,extra=0){
    const t=spline(contourA,v),q=spline(contourB,v)
    const bulge=.09*sin(PI*u)*(1-v)
    const p=lerp(t,q,u)
    return [p[0],p[1]+(extra+bulge)*.71,dz(p[2]+(extra+bulge)*.703)]
  }
  for(const o of [0,-.105])surface(16,14,(u,v)=>shield((o===0)===(side===1)?u:1-u,v,o),o<0?fur:stone,false)
  for(const path of [t=>[t,0],t=>[0,t],t=>[1,t]]){
    surface(1,18,(u,v)=>shield(...path(u),-.105*v),fur,false)
    thread(contour(16,u=>shield(...path(u))),.019,lint,6,1)
  }
  const bars=north?[[(u,v)=>[.468+.071*u,v]],[(u,v)=>[u,.254+.069*v]]]:
    [[(u,v)=>[u,.083+.592*u+.071*v]]]
  for(const [band] of bars){
    surface(16,16,(u,v)=>shield(...band(side===1?u:1-u,v),.019),lint,false)
    for(const path of north&&band===bars[0][0]?[t=>[0,t],t=>[1,t]]:[t=>[t,0],t=>[t,1]]){
      surface(1,14,(u,v)=>shield(...band(...path(u)),.019*v),fur,false)
    }
  }
  // Carved oak fronds follow the step edges alongside each heraldic shield.
  const bough=north?[
    [-1.72,-.519,1.361],[-1.314,-.538,1.412],[-.857,-.523,1.552],
    [-.581,-.471,1.744],[-.208,-.58,1.891],[.107,-.741,2.042]
  ]:[
    [-1.66,-.146,.887],[-1.216,-.201,1.246],[-.927,-.274,1.342],
    [-.5,-.413,1.712],[-.039,-.554,1.821],[.351,-.74,1.952]
  ]
  const stem=bough.map(([x,y,z])=>[x,y,dz(z)])
  thread(stem,.047,fur,9)
  for(let i=0;i<21;i++){
    const p=spline(stem,(i+.19)/21)
    const a=(i%2?1:-1)*1.74+1.04*sin(i*2.487)+.47*cos(i*5.469)
    const length=.34+.097*cos(i*3.711),tilt=.078*sin(i*7.781)
    // Lobed oak leaves. Oval lobes are broadest in the middle, with
    // smaller opposing lobes and a curled terminal tip.
    const offset=(u,v)=>{
      const arc=Math.max(.001,sin(v*PI))
      const span=arc**.63*(.133+.031*cos(6.3*PI*v+.58*i)+.016*sin(12.64*PI*v))
      const t=(2*u-1)*span
      return [p[0]+length*cos(a)*v+t*sin(a)-.113*v*v,
        p[1]+.785*length*sin(a)*v-t*cos(a)+.067*v*sin(i*4.161),
        p[2]+dz(.114*v+.127*arc+tilt*arc-.074*Math.abs(t)/.144+.054*arc*cos(v*18.93)) ]
    }
    surface(18,6,offset,i%2?lint:stone,false)
    thread(contour(9,v=>offset(.5,v)),.013,lint,5,1)
    for(const u of [.043,.957])for(const v of [.219,.632]){
      thread([offset(.5,v),offset(u,v+.165)],[.013,.004],lint,5,1)
    }
  }
  return mold.geometry()
}
