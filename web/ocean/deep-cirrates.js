import {Tissue,group,profile,shadow,smooth,TAU,mud} from './deep-anatomy.js'
import {swimmingDumbo} from './deep-swimmer.js'
const {sin,cos,pow,PI,max}=Math

// A continuous closed surface runs from the mantle over each webbed arm,
// rolls around the edge and returns underneath. Suckers, cirri and papillae
// use the same parametric coordinates and the same motion as their skin.
function disc(large) {
  const shape=profile(large?[
    [0,.0001,.638],[.045,.056,.626],[.12,.103,.568],[.25,.142,.44],[.38,.119,.284],
    [.51,.162,.172],[.71,.298,.071],[.86,.398,.031],[.94,.435,.020],
    [.965,.436,.021],[1,.43,.016],[1.18,.289,.018],[1.5,.0001,.035]
  ]:[
    [0,.0001,.224],[.14,.118,.204],[.23,.168,.159],[.35,.214,.103],
    [.5,.294,.055],[.71,.407,.030],[.88,.462,.012],[.94,.474,.008],
    [.965,.474,.006],[1,.463,.004],[1.21,.281,.007],[1.5,.0001,.014]
  ])
  return (a,v)=>{
    const [base,h]=shape(v)
    const lobe=pow(.5+.5*cos(8*a),large?7:3)
    const tip=smooth(base,.174,.456)
    const sided=.73+.27*sin(3*a+.6)
    const r=base*(1+.018*cos(4*a-v)+.029*sin(2*a))+
      tip*tip*((large?.180:.032)*lobe*sided+.009*sin(11*a+v)+.01*cos(5*a))
    const lip=tip*(.005+.003*sin(a*6)+.003*sin(13*a+v))+
      tip*(1-lobe)*(large?.021:.005)*(.57+.43*sin(5*a))
    const y=h+lip+.004*cos(8*a)*sin(PI*v)
    const rake=(large?-.125:-.035)*smooth(h,.045,large?.64:.225)
    const tilt=(large?.097:-.006)*smooth(h,.17,.63)
    return [r*sin(a)+tilt,y,r*cos(a)+rake]
  }
}

// The second flapjack lifts its web into a rounded pouch. The eyes and
// fin roots stay on the mantle, while suckers roll in with the tissue.
const peachPeriod=15.5,freePhase=4.62
function skinMotion(large,free) {
  const tip=large?`
    float lift=.22*pow(max(0.,sin(.46*bioTime-.37)),2.);
    float pulse=.5+.5*cos(3.13*bioTime-r*6.);
    float lower=smoothstep(.15,.56,r);
    p.y+=lower*(.065*pulse-.31)*lift;
    p.xz*=1.-lower*(.32+.09*pulse)*lift;
    p.y+=web*web*(.010+.019*sin(a*4.+1.55*bioTime))*(1.-lift);
  `:`
    float run=.5+.5*cos(a-1.44+.42*bioTime);
    float tuck=pow(.5+.5*cos(.67*bioTime-2.83+sin(a*3.)*.49),2.5);
    float roll=web*web*tuck*pow(run,2.);
    p.y+=.114*roll + .009*web*(1.+cos(2.3*bioTime+3.*a));
    p.xz*=1.-.29*roll;
    ${free?`
      float lift=smoothstep(.06,.90,.5-.5*cos((bioTime-${freePhase})*${TAU/peachPeriod}));
      float q=clamp((r-.174)/.302,0.,1.1);
      float pocket=.174+.120*sin(3.14159*q)-.080*q;
      // Turning the web downward also rotates its thickness. Keep the
      // sucker rows on its oral side through the inward roll.
      float layer=p.y-.114*roll-.009*web*(1.+cos(2.3*bioTime+3.*a));
      pocket+=1.82*smoothstep(.17,.64,q)*(layer-.012-.022*(1.-q)*(1.-q));
      float rim=smoothstep(.17,.24,r)*lift;
      p.xz*=mix(1.,pocket/max(.11,length(p.xz)),rim);
      p.y+=rim*(-.143*q-.119*q*q-.113*roll+.016*q*sin(8.*a+1.25*bioTime));
    `:''}
  `
  return `
    float r=length(p.xz);
    float a=atan(p.x,p.z+.000005);
    float web=smoothstep(.178,.50,r);
    p.xz*=1.+.012*web*sin(a*7.+1.38*bioTime);
    ${tip}
  `
}

function eyes(focus,large) {
  const eye=new Tissue()
  for(const s of [-1,1]) {
    if(large){
      const x=.043+s*.089
      eye.oval([x,.372,.014],[.062,.065,.059],0xb9cbd4,26,0,s*.45)
      eye.oval([x+s*.007,.372,.034],[.046,.048,.041],0x60808f,24,0,s*.45)
      eye.oval([x+s*.013,.374,.049],[.040,.041,.033],0x101628,24,0,s*.45)
      eye.oval([x+s*.010,.388,.080],[.005,.004,.003],0xc0e1ed,12)
      eye.oval([x+s*.018,.382,.081],[.003,.002,.003],0x739dbc,10)
      eye.strand([[x-s*.028,.343,.052],[x+s*.014,.324,.043],[x+s*.043,.361,.033],
        [x+s*.040,.398,.037],[x+s*.023,.413,.049]],[.004,.009,.007,.005,.001],0xc2d5df)
      continue
    }
    const x=.128,y=.145,z=.067,size=.66
    eye.oval([s*x,y,z],[.043,.04*size,.040],0x994b36,26,0,s*.40)
    eye.oval([s*(x+.017),y+.002,z+.024],[.022,.021*size,.019],0xe1b59b,24,0,s*.46)
    eye.oval([s*(x+.025),y+.005,z+.034],[.012,.014*size,.011],0x231c26,24,0,s*.44)
    eye.oval([s*(x+.028),y+.010,z+.043],[.0028,.0028,.0022],0xc3d2dc,12)
    const upper=.009
    eye.strand([[s*(x+.031),y-.015,z+.022],[s*(x+.036),y+upper*.74,z+.035],
      [s*(x+.023),y+upper,z+.042],[s*(x+.004),y+.003,z+.034]],
      [.005,.005,.004,.002],0xce9577)
  }
  eye.mesh(focus,'外套膜、眼睑与角膜',{shine:65,specular:0x3c3640,soft:.16})
}

function fins(focus,large,time,free) {
  const paddles=[]
  for(const s of [-1,1]) {
    const fin=new Tissue(),side=group(focus,'侧鳍关节',s*(large?.095:.149)+(large?.071:0),large?.497:.176,large?-.092:-.048)
    const profile=large?[.041,.175,.43]:[.037,.066,.61]
    fin.grid(42,46,(u,v)=>{
      const a=TAU*u,x=(large?.333:.132)*v
      const taper=sin(PI*v)**.57
      const w=(profile[0]*(1-v)+profile[1]*v)*taper
      const c=large?0xb2d5e7:free?0xbd8666:0xae5940
      return [x,.012*v+(.52-v)*w*.84+sin(a)*w*profile[2]*(1-.62*v),
        cos(a)*w-.032*v,c,.54+.51*v+.13*cos(a)]
    })
    fin.mesh(side,'耳状肌肉鳍',{time,shine:26,soft:.23,opacity:large?.69:.96,order:2,
      pattern:'diffuseColor.rgb*=.70+.32*pigment(p*52.)+.11*pigment(p*293.);',
      flex:`float span=p.x/${large?'.333':'.132'};
        p.y+=${large?'.064':'.009'}*span*span*sin(3.13*bioTime-7.*p.x);`})
    paddles.push([s,side])
  }
  return t=>{
    for(const [s,side] of paddles) {
      const beat=3.13*t+s*.39
      const amplitude=large?(.08+.28*max(0,sin(.46*t-.37+.22))):.14
      const roll=large?(.53+amplitude*sin(beat)):(-.41+.075*sin(beat*.47)+amplitude*sin(beat))
      const sweep=large?-.53:-.58
      side.rotation.set((large?.79:.34)*s+.13*cos(beat),s===1?sweep:PI-sweep,roll,'YZX')
    }
  }
}

function body(focus,large,time,random,free) {
  const mantle=new Tissue(),spots=new Tissue(),arms=new Tissue()
  const surface=disc(large),flex=skinMotion(large,free)
  const tint=large?0xaabfcf:free?0xc99070:0xa96446,under=large?0xc9d7d7:0xcb8f70
  mantle.grid(168,88,(u,v)=>{
    const a=u*TAU,k=v*1.5
    const ridge=.9+(large?.17:.07)*cos(8*a)*smooth(k,.18,.65)+.045*sin(11*a+18*k)
    return [...surface(a,k),k<.96?tint:under,ridge*(k>1?.71:1.)]
  })
  const ripples=`
    float r=length(p.xz);
    float m=pigment(p*25.);
    float skinFolds=716.*r-311.*p.y+5.*m+2.1*sin(p.z*55.)+.62*sin(p.x*175.);
  `
  const relief=large?'':ripples+`
    height=.0011*sin(skinFolds);
    visibility=1.-smoothstep(.92,3.1,fwidth(skinFolds));
  `
  const texture=ripples+`
    float micro=.5+.5*sin(skinFolds);
    float fade=1.-smoothstep(1.,4.,fwidth(skinFolds));
    float textureDensity=.79+.22*m+.13*pigment(p*108.);
    diffuseColor.rgb*=textureDensity*(1.-${large?'.084':'.36'}*micro*micro*fade);
    diffuseColor.rgb+=vec3(.028,.025,.013)*smoothstep(.68,.78,pigment(p*172.));
    float rim=smoothstep(.235,.49,r);
    diffuseColor.rgb+=rim*${large?'vec3(.052,.072,.085)':'vec3(.057,.030,.013)'};
    diffuseColor.rgb+=${large?'vec3(.17,.11,.09)':'vec3(.12,.066,.083)'}*smoothstep(.31,.58,p.y);
  `
  mantle.mesh(focus,'八腕、腕间膜与外套膜',{shine:29,soft:.30,specular:0x251a1d,time,flex,
    pattern:texture,relief,finish:'outgoingLight+=vec3(.041,.018,.012)*fresnel*fresnel;'})
  for(let i=0;i<8;i++) {
    const a=TAU*i/8
    for(let k=0;k<10;k++) {
      const v=1.395-.039*k
      const [x,y,z]=surface(a,v)
      const r=(free?.0175:.0135)-.00064*k
      arms.oval([x,y-.004,z],[r,.006,r],0xf2eadd,10)
      arms.oval([x,y-.009,z],[r*.57,.0024,r*.57],large?0x809cad:0xb48974,8)
      if(large)for(const s of [-1,1]) {
        const fx=.017*s*cos(a),fz=-.017*s*sin(a)
        arms.strand([[x+fx,y,z+fz],[x+fx*1.34,y-.013,z+fz*1.34],
          [x+fx*1.56,y-.017,z+fz*1.56]],[.0025,.002,.0003],under,5,4)
      }
    }
    for(let j=0;j<11;j++) {
      if(random()<.21)continue
      const k=.08+.060*j
      const pt=surface(a+.017*(random()-.5),k)
      const r=(large?.0024:.0036)*(.72+.56*random()+.43*sin(j*1.27))
      spots.oval(pt,[r,r*.84,r],0xffddc7,8,0,0,.67+.4*random())
    }
    if(large)for(let j=0;j<12;j++) {
      const a0=a+TAU*j/128
      spots.oval(surface(a0,.345+.047*(random()-.5)),[.002,.005,.002],0xcfe0e9,7)
    }
  }
  // Thin coloured seam follows the web, including its local folding.
  spots.grid(240,6,(u,v)=>{
    const a=TAU*u,b=TAU*v
    const [x,y,z]=surface(a,.955),r=large?.0035:.002
    return [x+r*cos(b)*sin(a),y+r*sin(b),z+r*cos(b)*cos(a),large?0xe2ebee:0xffd7b6]
  })
  arms.mesh(focus,'口面吸盘与须',{shine:15,time,flex})
  spots.mesh(focus,'浅色皮突和腕缘',{shine:19,soft:.18,time,flex})
  eyes(focus,large)
  return fins(focus,large,time,free)
}

function octopus(root,large,random,x,z,L,phase,turn,free=false) {
  const label=large?'大耳章鱼':'扁平小章鱼'
  const height=large?.345:.105
  const focus=group(root,label,x,mud+height*L,z,L)
  const animal=group(focus,'可动腕盘',0,-height,0)
  const time={value:phase},swim=body(animal,large,time,random,free)
  const patch=shadow(root,x,mud+.00048,z,.76*L,.71*L,.72)
  function tick(t) {
    const now=t+phase
    time.value=now
    const lift=large?.22*max(0,sin(.46*now-.37))**2:
      free?smooth(.5-.5*cos(TAU*t/peachPeriod),.06,.90):0
    const reach=large?.008:free?.002+.033*lift:.004
    const sway=large?.12*sin(.46*now):free?.32*lift*sin(.77*now):.011*sin(.52*now)
    swim(now)
    const clearance=free?.36*sin(PI*lift)*pow(1-lift,.7):0
    focus.position.set(x+reach*sin(.23*now),mud+L*(height+.41*lift+clearance),z+reach*cos(.23*now))
    const pitch=free?-.17*lift-.76*sin(PI*lift):.14*lift*cos(.46*now)
    focus.rotation.set(pitch,turn+sway,.18*lift*sin(.37*now),'YXZ')
    animal.scale.y=1+.022*sin(1.48*now)
    animal.position.y=-height+(large?-.025:-.007)+(free?.12:.097)*lift
    patch.position.x=focus.position.x-.012*lift
    patch.position.z=focus.position.z-.014*lift
    patch.material.uniforms.shade.value=.72-.47*lift
  }
  return {tick,focus,radius:L*(large?.67:.53),label,elevation:large?.21:.43}
}
export function cirrates(root,id,random) {
  const a=id===22?octopus(root,true,random,-.041,-.884,.222,0,.31):
    octopus(root,false,random,-.038,-.848,.224,0,-.43)
  const b=id===22?swimmingDumbo(root):
    octopus(root,false,random,.182,-1.043,.172,freePhase,-.61,true)
  return {
    tick(t){a.tick(t);b.tick(t)},
    focus:a.focus,radius:a.radius,label:a.label,elevation:a.elevation,
    extras:[id===22?b:{focus:b.focus,radius:b.radius,label:'离底的扁平小章鱼',elevation:.19,azimuth:-.59}]
  }
}
