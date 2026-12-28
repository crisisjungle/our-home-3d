import * as T from 'three'

const {sin,cos,PI,sqrt,exp,pow,abs}=Math,tau=2*PI
// Distances in a specimen's local frame are fractions of the bell radius.
// A strand's other end starts at its bell sample. Delay varies continuously
// down its length, rather than applying a single wave to the whole animal.
class Tissue{
  constructor(){this.points=[];this.colours=[];this.tex=[];this.faces=[]}
  patch(cols,rows,part,fn){
    const offset=this.points.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows,[x,y,z,r,g,b,a=1,phase=0]=fn(u,v)
      this.points.push(x,y,z);this.colours.push(r,g,b,a);this.tex.push(u,v,part,phase)
      if(i&&j){
        const d=offset+(cols+1)*j+i,c=d-1,b=c-cols,a=b-1
        this.faces.push(a,c,b,b,c,d)
      }
    }
  }
  oval(center,radii,color,part=1,lobes=0){
    this.patch(36,20,part,(u,v)=>{
      const a=u*tau,w=sin(PI*v)*(1+.11*cos(lobes*a)*Math.min(1,lobes))
      return [center[0]+w*radii[0]*cos(a),center[1]+radii[1]*cos(v*PI),center[2]+w*radii[2]*sin(a),...color,a]
    })
  }
  // Each row is a ring around the direction of the previous and next
  // centreline points. Transport the transverse axis to avoid corkscrews.
  thread(points,r,color,part=2,phase=0,n=5){
    const list=points.map(p=>new T.Vector3(...p)),across=new T.Vector3(1,0,0)
    const rows=list.map((p,i)=>{
      const dir=list[Math.min(list.length-1,i+1)].clone().sub(list[Math.max(0,i-1)]).normalize()
      if(abs(across.dot(dir))>.995)across.set(0,0,1)
      const perp=new T.Vector3().crossVectors(across,dir).normalize()
      across.crossVectors(dir,perp).normalize()
      return [p,across.clone(),perp]
    })
    this.patch(n,list.length-1,part,(u,v)=>{
      const [p,k,l]=rows[Math.round(v*(list.length-1))]
      const f=typeof r==='function'?r(v):r
      const q=p.clone().addScaledVector(k,cos(tau*u)*f).addScaledVector(l,sin(tau*u)*f)
      return [q.x,q.y,q.z,...(typeof color==='function'?color(v):color),phase]
    })
  }
  mesh(root,name,clock,id,light){
    if(!this.faces.length)return
    const g=new T.BufferGeometry()
    for(const [k,v,n] of [['position',this.points,3],['pigment',this.colours,4],['sampleUV',this.tex,4]])g.setAttribute(k,new T.Float32BufferAttribute(v,n))
    g.setIndex(this.faces)
    g.computeVertexNormals();g.computeBoundingSphere();g.boundingSphere.radius*=1.45
    const style=new T.ShaderMaterial({
      uniforms:{clock,focusLight:light.beamGain,fill:light.fillLevel,beam:light.spotAxis},
      defines:{VARIETY:id},
      vertexShader:`
        attribute vec4 pigment,sampleUV;
        uniform float clock;
        varying vec4 dye,params;
        varying vec3 surface,vNormal,vLocal;
        void main(){
          float v=sampleUV.y,kind=sampleUV.z,angle=sampleUV.w;
          vec3 p=position;
          float t=clock;
          // A short power stroke followed by a longer elastic return.
          float delay=kind==2. ? v*3.7 : 0.;
          float beat=pow(.5+.5*sin(t*1.72-delay),3.);
          #if VARIETY==10
            p.z+=.037*sin(2.7*p.y+t)*smoothstep(-.18,1.2,-p.y);
            p.x*=1.+.042*cos(1.3*t+.4*p.y)*smoothstep(-.5,1.,-p.y);
          #elif VARIETY==18
            float phase=t*.86-2.4*v;
            if(kind==5.){
              float width=sampleUV.x*2.-1.,q=v*v;
              vec2 dir=vec2(cos(angle),sin(angle));
              float curl=sin(3.7*angle+v*7.-t*.56);
              float twist=angle+2.3*v+1.4*curl;
              float w=width*(.49+.14*sin(5.1*v+angle))*(1.-.36*q);
              p.xz+=v*dir*(2.9+1.1*curl)+v*vec2(sin(v*12.-t*.41+angle)*1.64,cos(v*9.+t*.39)*1.8);
              p.xz+=v*vec2(1.8,0.);
              p.xz+=w*vec2(-sin(twist),cos(twist));
              float ridge=.032*sin(width*11.+.8*sin(v*13.-phase))+.018*sin(width*24.+v*4.+angle);
              p.xz+=ridge*vec2(cos(twist),sin(twist));
              p.y+=v*(1.06*sin(10.*v+phase+angle)+1.83*curl)+w*.74*sin(twist*2.);
              p+=vec3(.023,.047,.052)*sin(width*7.+v*38.+angle-t*.48)*width*width;
            }else{
              float k=.5+.5*sin(clock*.7);
              p.xz*=1.-.083*k*(1.-smoothstep(-.4,.75,p.y));
              p.y+=.16*k*smoothstep(-.2,1.1,p.y);
            }
          #elif VARIETY==15
            p.y+=.084*sin(t*.44+p.x*.54+p.z*.34);
            p.x+=.073*cos(t*.61+p.y*.75+p.z*.61);
            if(kind==2.)p.z+=v*.12*sin(t+angle+3.*v);
          #else
            float strength=.139;
            #if VARIETY==17
              strength=.042;
            #elif VARIETY==14
              strength=.17;
            #endif
            float edge=1.-smoothstep(-.1,1.,p.y);
            p.xz*=1.-strength*beat*edge;
            p.y+=strength*beat*(.78-.85*edge);
            if(kind==2.){
              float ripple=t*1.24-6.*v+angle;
              p.xz+=v*vec2(sin(ripple)+1.3,cos(ripple*.7))*.113;
              p.y+=v*.053*sin(ripple*.88);
            }
          #endif
          vec4 mv=modelViewMatrix*vec4(p,1.);
          surface=mv.xyz;vNormal=normalMatrix*normal;vLocal=position;
          dye=pigment;params=sampleUV;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        uniform float clock,focusLight,fill;
        uniform vec3 beam;
        varying vec4 dye,params;
        varying vec3 surface,vNormal,vLocal;
        void main(){
          vec3 n=normalize(cross(dFdx(surface),dFdy(surface))),eye=normalize(-surface);
          if(dot(eye,n)<0.)n=-n;
          if(params.z<1.5&&dot(vNormal,vNormal)>.001){
            vec3 avg=normalize(vNormal);
            n=normalize(mix(n,faceforward(avg,-eye,avg),.82));
          }
          float edge=pow(max(0.,1.-abs(dot(n,eye))),2.25);
          vec3 l=normalize(vec3(-.47,.64,.74));
          float lam=.52+.48*dot(n,l);
          float glint=pow(max(0.,dot(n,normalize(l+eye))),51.);
          float lamp=focusLight*pow(max(0.,dot(mat3(viewMatrix)*beam,-eye)),10.);
          float part=params.z;
          vec3 col=dye.rgb*(.36+.72*lam);
          float alpha=dye.a;
          if(part<.5){
            float r=sin(25.13274*params.x+1.3*params.y);
            #if VARIETY==10
              float grain=cos(271.*params.x-42.*params.y)*sin(314.*params.y);
              col*=.95+.03*grain+.085*r;
              col+=vec3(.142,.084,.221)*edge+.115*glint;
              alpha+=edge*.145+.023*r+.07*glint;
            #else
            col+=vec3(.19,.39,.58)*(edge*.57+.047*pow(abs(r),15.))+.4*glint;
            alpha+=edge*.41+.007*r+glint*.24;
            #endif
          }else if(part>2.5&&part<3.5){
            float wave=params.y*70.-clock*3.1+params.w;
            float ridges=pow(.5+.5*cos(wave*6.283),2.);
            vec3 spectral=.51+.49*cos(vec3(0.,2.1,4.18)+wave*.66+3.2*n.x+dot(eye,n)*8.);
            float iridescence=pow(.5+.5*cos(clock*2.05+params.w*2.97-params.y*15.2+1.44*n.x),2.);
            col+=spectral*(.039+iridescence*(.54+.86*ridges))*(.32+lam);
            alpha*=.42+.43*ridges+.14*iridescence;
          }else if(part>4.5){
            float f=abs(params.x*2.-1.);
            col+=vec3(.21,.128,.089)*edge;
            col*=.74+.33*pow(f,4.)+.085*cos(params.x*21.+params.y*6.);
            alpha-=.23*f*f;
          }else {
            col+=edge*.088+glint*.18;
            #if VARIETY==17
              if(part>1.5) {
                float lightLine=sin(14.*params.y+params.w*2.+clock*.87);
                col+=vec3(.21,.28,.36)*(.54+.39*lightLine);
                alpha*=.79+.13*lightLine;
              }
            #endif
          }
          col*=.14+.85*fill+lamp*.82;
          #if VARIETY==15 || VARIETY==18
            alpha*=1.-smoothstep(26.,36.,length(surface));
          #else
            alpha*=1.-smoothstep(4.,9.,length(surface));
          #endif
          gl_FragColor=vec4(col,clamp(alpha,0.,1.));
          #include <colorspace_fragment>
        }`,
      transparent:true,depthWrite:false,side:T.DoubleSide,
    })
    style.forceSinglePass=true
    const o=new T.Mesh(g,style);o.name=name;root.add(o)
    return o
  }
}

const coords=(a,h,r)=>[r*cos(a),h,r*sin(a)]
const chain=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

function comb(inner,skin,lines){
  // A common tapered aboral pole widens into a pair of rounded oral lobes.
  // The long and short comb rows run over the same surface as the lobes.
  const radii=[[0,1.13],[.254,1.028],[.467,.824],[.592,.59],[.646,.267],[.756,.14],
    [.885,-.126],[.937,-.405],[.893,-.657],[.758,-.87],[.495,-1.01],[.28,-1.065],[.048,-.86],[0,-.72]]
  const curve=new T.CatmullRomCurve3(radii.map(([x,y])=>new T.Vector3(x,y,0)))
  function skinPoint(a,v,bump=0){
    const {x:r,y}=curve.getPoint(v)
    const lobes=T.MathUtils.smoothstep(v,.342,.734)
    const valley=exp(-7.65*cos(a)**2)*lobes
    const q=r*(1.+.017*cos(a*8.+.64*v)+bump)
    return [cos(a)*q*(1.+.074*lobes),y+.208*valley,
      q*sin(a)*(.873-.29*valley)*(1.-.094*lobes)]
  }
  inner.oval([0,.173,0],[.452,.763,.35],[.191,.0032,.014,.9],1,4)
  inner.oval([0,-.475,0],[.144,.482,.14],[.498,.009,.025,.86])
  for(const sign of [-1,1]){
    inner.oval([sign*.367,-.41,0],[.42,.51,.497],[.061,.0032,.011,.73])
    for(const side of [-1,1])lines.thread(chain(37,v=>[sign*(.13+.287*sin(v*2.81)),
      .546-1.456*v,side*.158*cos(v*3.44)]),v=>.037-.019*v,[.41,.019,.011,.29],1)
  }
  skin.patch(148,96,0,(u,v)=>{
    const a=tau*u
    return [...skinPoint(a,v),.042+.03*cos(8*a)**2,.0037,.016,.67+.11*v,a]
  })
  for(let i=0;i<8;i++){
    const a=(i+.5)*PI/4
    const end=Math.abs(cos(a))>.5?.805:.46
    const point=(v,delta=0)=>skinPoint(a+.06*sin(v*3.44)+delta,.017+v*end,.012)
    lines.thread(chain(139,v=>point(v)),v=>.003+.0137*sin(PI*v)**.41,[.141,.057,.028,.97],3,a,7)
    for(const sign of [-1,1])lines.thread(chain(96,v=>point(v,.028*sign)),
      v=>.0031+.003*sin(PI*v),[.4,.197,.086,.44],1,a)
  }
}

function phantom(inner,skin,lines){
  const profile=[[0,1.01],[.32,.972],[.57,.87],[.686,.71],[.695,.45],[.745,.29],[.937,.19],[1,.037],[.94,-.135],[.74,-.193],[.5,-.09],[0,-.022]]
  const curve=new T.CatmullRomCurve3(profile.map(([r,y])=>new T.Vector3(r,y,0)))
  skin.patch(160,60,0,(u,v)=>{
    const {x:r,y}=curve.getPoint(v),a=u*tau,w=pow(Math.max(0,1.-abs(v-.738)*5.),1.3)
    return [...coords(a,y+.048*w*sin(32*a),r*(1.+.027*w*cos(32*a))),.13+.066*(1-v),.063,.064,.66,a]
  })
  inner.oval([0,.45,0],[.6,.484,.59],[.28,.044,.028,.88],1,4)
  for(let i=0;i<4;i++){
    const a=(i+.19)*PI*.5
    lines.patch(22,170,5,(u,v)=>[...coords(a,-.055-v*(8.5+1.25*cos(i*4)),.31),.132,.067,.061,.945,a])
  }
}

function medusa(inner,skin,lines,id,random){
  const helmet=id===12,flat=id===14,crown=id===16,bulb=id===17
  const lobes=flat?18:bulb?16:helmet?16:22
  const height=helmet?1.29:flat?.39:crown?.64:1.05
  const rim=helmet?1.884:flat?1.4:crown?1.7:1.72
  const color=flat?[.31,.24,.76,.085]:bulb?[.31,.32,.56,.135]:helmet?[.35,.109,.105,.40]:[.39,.021,.013,.43]
  function bell(a,v){
    const lat=v*rim,groove=crown||helmet?.155*exp(-(((v-.64)*28)**2)):0
    const fold=cos(a*lobes)*pow(v,5)
    const x=sin(lat)*(1.-groove+.044*fold)*(helmet?.87+.134*v:1.)
    return coords(a,cos(lat)*height+.056*fold,x)
  }
  skin.patch(158,60,0,(u,v)=>{
    const a=tau*u,groove=cos(a*lobes)*pow(v,4)
    return [...bell(a,v),color[0],color[1],color[2],color[3]+.075*groove+.17*pow(v,24),a]
  })
  const organs=bulb?8:flat?18:helmet?4:8
  inner.oval([0,height*.33,0],[.43,.48*height,.43],
    flat?[.35,.281,.504,.16]:[.39,.014,.012,.73],1,4)
  if(helmet)inner.oval([0,.39,0],[.71,.811,.73],[.17,.02,.038,.79],1,4)
  for(let i=0;i<organs;i++){
    const a=tau*i/organs
    const center=coords(a,height*(bulb?.536:.14),bulb?.49:.638)
    inner.oval(center,bulb?[.132,.204,.136]:flat?[.118,.042,.089]:[.15,.198,.151],
      bulb?[.93,.303,.049,.84]:flat?[.38,.329,.641,.33]:[.31,.015,.017,.92])
    lines.thread(chain(39,v=>bell(a,.08+.92*v)),bulb?.012:.008,
      flat?[.51,.75,.81,.61]:bulb?[.51,.044,.091,.8]:[.58,.037,.02,.75])
  }
  lines.thread(chain(244,v=>bell(tau*v,1)),bulb?.014:.019,flat?[.61,.79,.95,.58]:[.5,.12,.14,.57])
  const count=flat?18:bulb?100:helmet?12:22
  for(let i=0;i<count;i++){
    const a=tau*(i+.5)/count,[x,y,z]=bell(a,1)
    const len=flat?1.923+random()*.841:bulb?.88+1.4*random():helmet?1.59+random()*.69:i===0?7.:.87+random()*.47
    const dir=random(),wide=bulb?(.37+1.54*dir):.41+dir*.5
    const arch=bulb?random()*.76+dir*.24:0
    const pts=chain(bulb?60:76,v=>{
      const s=PI*v
      const dr=bulb?sin(v*1.86)*wide:flat?.715*sin(v*3.53)+v*.309:sin(s*.6)*wide
      const h=bulb?(.72+2.04*arch)*sin(s*(1.02+.21*arch))-v*len*.59:flat?len*(1.41*v-.41*sin(v*PI*.89))-.319*sin(v*PI*1.64):-(len-.13*sin(v*6+a))*v
      const tick=sin(s*10+dir)*.007*v
      return [x+dr*cos(a)+v*.088*sin(v*7+a)+tick,y+h,z+dr*sin(a)+v*.077*cos(v*9+a)]
    })
    const size=bulb?.0091:flat?.016:helmet?.035:.025
    lines.thread(pts,v=>size*(1.-.75*v)*(1.+.18*cos(124*v)),helmet?[.828,.611,.644,.69]:bulb?[.49,.51,.79,.43]:flat?[.55,.68,.91,.56]:[.37,.041,.025,.82],2,a)
  }
}

// Curvature and pitch vary along the colony. Sample by length so that
// adjacent feeding units don't pile up on the short inner turn.
function colonyPoint(v){
  const a=15.3*v,r=1.04+6.73*v+.42*sin(a*1.38)+.188*sin(a*3.11)+.074*cos(7.32*a)+.028*sin(17.2*a)
  return [cos(a)*r+.51*cos(a*.64),sin(a)*r*.8+.25*sin(2.1*a)+.073*cos(8.7*a),
    sin(a)*r*.6+.25*sin(2.61*a)+.036*cos(a*6.7)]
}
function colony(inner,skin,lines,random){
  const n=1480,stem=chain(n,colonyPoint)
  lines.thread(stem,v=>.015+.004*cos(194*v),[.68,.79,.83,.97],1,0,7)
  let gap=0
  for(let i=1;i<=n;i++){
    const u=i/n,[x,y,z]=stem[i],p=stem[i-1]
    gap-=Math.hypot(x-p[0],y-p[1],z-p[2])
    if(gap>0)continue
    gap+=.057+.049*random()
    const phase=tau*random(),size=.018+.013*random(),h=.024+.061*random()
    const count=random()<.29?3:2
    for(let j=0;j<count;j++){
      const a=phase+j*2.45,s=j===0?size:size*.74,r=j===0?h:h*.54
      const dx=.023*cos(a),dz=.024*sin(a),pull=.42+.14*sin(a)
      inner.patch(6,5,1,(f,v)=>{
        const w=sin(PI*v)*s,t=.5-.5*cos(PI*v)
        return [x+cos(tau*f)*w+dx*t,y-.011-r*(1.-2*t)-r*pull,z+sin(tau*f)*w+dz*t,
          .57+.17*t,.74+.1*t,.83,.66+.25*t,a]
      })
    }
    if(random()>.36)continue
    const len=.16+random()**2*1.32,sway=.031+random()*.06
    lines.thread(chain(16,t=>[x+sin(phase+t*7)*sway*t+.14*t,
      y-t*len,z+.052*sin(t*6+phase)*t]),v=>.0045*(1.-.73*v),[.65,.85,.94,.53],2,phase,3)
  }
}

// [radius m, viewing distance m, radius of the focus sphere in bell radii]
const sizes={10:[.047,.228,1.5],12:[.073,.555,2.01],14:[.065,.48,2.08],15:[1,19.6,8.1],16:[.052,.347,1.63],17:[.014,.127,2.72],18:[.69,12.6,6.4]}
export function drifter(root,id,random,light){
  const [r,d,extent]=sizes[id],clock={value:0}
  const body=new T.Group(),focus=new T.Object3D()
  root.add(body);body.scale.setScalar(r);body.add(focus)
  const inner=new Tissue(),skin=new Tissue(),lines=new Tissue()
  if(id===10)comb(inner,skin,lines)
  else if(id===18)phantom(inner,skin,lines)
  else if(id===15)colony(inner,skin,lines,random)
  else medusa(inner,skin,lines,id,random)
  const groups=[inner,skin,lines]
  groups.forEach((layer,i)=>{
    const m=layer.mesh(body,['内层组织','伞体与外膜','附肢与栉板'][i],clock,id,light)
    if(m)m.renderOrder=2+i
  })
  focus.position.y=id===18?-4.26:id===12?-.486:id===14?1.23:id===16?-.38:0
  const extras=[]
  if(id===15){
    const unit=new T.Object3D();body.add(unit)
    unit.position.set(...colonyPoint(.5));unit.position.y-=.06
    extras.push({focus:unit,radius:.34,label:'管水母 · 群体单元'})
  }
  if(id===17){
    const heart=new T.Object3D();body.add(heart)
    extras.push({focus:heart,radius:r*1.14,label:'伞内辐管'})
  }
  function tick(t){
    clock.value=t
    body.rotation.set(id===15?.43:id===16?1.12:id===14?-.11+.194*cos(t*.49):.135+.19*sin(t*.17),
      id===15?.18*sin(t*.16):t*.124,
      id===18?-.52+.073*cos(t*.33):.075*sin(t*.43)+(id===14?.653:id===10?-.52:id===12?-1.478-.46*sin(t*.33):0),'ZXY')
    body.position.set(.058*d*sin(t*.21),.032*d*sin(t*.39),-d+.025*d*cos(t*.3))
    body.position.sub(temp.copy(focus.position).multiplyScalar(r).applyQuaternion(body.quaternion))
  }
  const temp=new T.Vector3()
  tick(0)
  return {focus,radius:r*extent,tick,extras}
}
