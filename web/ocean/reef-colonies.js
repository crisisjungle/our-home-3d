import * as T from 'three'
import {turn,point,tint} from './reef-geometry.js'

const {sin,cos,PI,sqrt,max,min}=Math
const {smoothstep}=T.MathUtils

// Carry a branch around a rounded shoulder before closing its axial tip.
// The endpoint lies on the branch tangent, including on lateral shoots.
function crown(rows,tip,width,colour,edge){
  const along=tip.clone().sub(rows.at(-1)[0]).setLength(width)
  rows.push([tip,width,colour],
    [tip.clone().addScaledVector(along,.66),.73*width,edge],
    [tip.clone().addScaledVector(along,.93),0,edge])
  return rows
}

// Substrate, arms and each generation of new growth have a common axis
// but not a common rhythm or fork angle. The pale axial tip ends in a cup.
export function thicket(mesh,random,base,r,hex,lod=1,bushy=false,newGrowth=0){
  const n=lod===2?14:lod?8:7
  const colour=tint(hex)
  const cup=tint(0xffedcf)
  const golden=2.3999632297
  const spin=random()*turn
  // A common encrusting foot binds the old branches to the limestone.
  // The low silhouette is also visible between the first forks.
  const heel=base.clone().add(point(0,-r*.089,0))
  mesh.oval(heel,r*.39,r*.137,r*.39,colour.clone().multiplyScalar(.41),
    lod?15:7,lod?6:3,.125)
  if(!lod){
    // A complete forked colony for the repeated offshore instances. Short
    // secondaries grow out of the elbow rather than the end of a twig.
    const pale=colour.clone().lerp(cup,.45)
    const dark=colour.clone().multiplyScalar(.52)
    for(let i=0;i<n;i++){
      const a=spin+golden*i,s=sqrt((i+.3)/n),d=s*r
      const foot=base.clone().add(point(.24*d*cos(a),-.081*r,.24*d*sin(a)))
      const joint=base.clone().add(point(.44*d*cos(a+.14),.26*r,.44*d*sin(a+.14)))
      const top=base.clone().add(point(.69*d*cos(a),r*(.59+.23*random()-.18*s),.69*d*sin(a)))
      const elbow=joint.clone().lerp(top,.58)
      elbow.x+=.069*r*sin(2*a);elbow.z+=.064*r*cos(3*a)
      mesh.stem(crown([[foot,.106*r,dark],[joint,.081*r,colour],[elbow,.058*r,colour]],
        top,.045*r,pale,cup),7)
      for(const sign of [-1,1]){
        const q=a+sign*(.94+.29*random())
        const side=point(cos(q),0,sin(q))
        const tip=joint.clone().addScaledVector(side,.25*r)
        tip.y+=(.16+.19*random())*r
        const bend=joint.clone().lerp(tip,.53).addScaledVector(side,.049*r)
        mesh.stem(crown([[joint,.061*r,colour],[bend,.043*r,colour]],tip,.032*r,pale,cup),6)
        const bud=elbow.clone().addScaledVector(side,.14*r)
        bud.y+=(.076+.047*sin(2*q))*r
        mesh.stem(crown([[elbow,.041*r,colour]],bud,.027*r,pale,cup),5)
      }
    }
    return
  }
  function branch(p,d,b,depth,hue){
    const end=p.clone().add(d)
    const mid=p.clone().addScaledVector(d,.56)
    mid.x+=d.z*(random()-.5)*.41
    mid.z-=d.x*(random()-.5)*.41
    const c=colour.clone().multiplyScalar(hue)
    const c2=c.clone().lerp(cup,depth?0:newGrowth+(1-newGrowth)*(.26+random()*.41))
    const rows=[[p,b,c],[mid,b*(bushy?.91:.76),c],[end,b*(depth?.61:.54),c2]]
    if(!depth){
      const N=d.clone().normalize()
      const top=end.clone().addScaledVector(N,.47*b)
      rows.push([top,.33*b,c2],[top.clone().addScaledVector(N,-.035*b),.14*b,c2])
      rows.push([end.clone().addScaledVector(N,.21*b),0,c])
      if(newGrowth){
        const side=point(-N.z,.3,N.x).normalize()
        for(const sign of [-1,1]){
          const start=mid.clone().lerp(end,.26+.12*sign)
          const tip=start.clone().addScaledVector(N,1.81*b).addScaledVector(side,sign*1.35*b)
          mesh.stem([[start,.49*b,c],[tip,.34*b,c2],[tip.clone().addScaledVector(N,.34*b),0,cup]],3)
        }
      }
    }
    mesh.stem(rows,depth?lod===2?8:6:lod===2?6:4)
    if(lod===2){
      // Small, oblique radial buds attach to each primary and secondary
      // branch. They follow the local branch tangent, never a world axis.
      const steps=depth?5:bushy?3:2
      for(let j=0;j<steps;j++){
        const t=.14+.76*(j+random()*.45)/steps
        const root=t>.56?mid.clone().lerp(end,(t-.56)/.44):p.clone().lerp(mid,t/.56)
        const a=j*golden+d.x*21+d.z*32
        const growth=point(cos(a),.23,sin(a)).addScaledVector(d,1.5/d.length()).normalize()
        const len=b*(bushy?1.31:1.89)*(.86+.48*random())
        root.addScaledVector(growth,.39*b)
        const top=root.clone().addScaledVector(growth,len)
        const tip=top.clone().addScaledVector(growth,.34*b)
        mesh.stem([[root,.42*b,c],[top,.28*b,c2],[tip,0,c2]],4)
      }
    }
    if(!depth)return
    const count=depth>1?3+(random()<.65?1:0):2+(random()<.78?1:0)
    const angle=random()*turn
    for(let j=0;j<count;j++){
      const t=j===0?1:.44+(.53*(j-1)+.18*random())/(count-1)
      const root=t>.56?mid.clone().lerp(end,(t-.56)/.44):p.clone().lerp(mid,t/.56)
      const len=d.length()*(.47+.36*random())*(bushy?.83:1)
      const a=angle+j*golden+random()*.52
      const V=point(cos(a),.8+random(),sin(a))
      V.addScaledVector(d,(j===0?2.9:.68)/d.length())
      V.normalize().multiplyScalar(len)
      branch(root,V,b*(.54+.18*random()),depth-1,min(1.23,hue*1.32+.04))
    }
  }
  for(let i=0;i<n;i++){
    const a=i*golden+spin,rad=sqrt((i+.5)/n)
    const d=point(cos(a)*rad,.53+.2*random()+.3*(1-rad),sin(a)*rad)
    const p=base.clone().addScaledVector(point(cos(a),-.22,sin(a)),rad*r*.34)
    d.multiplyScalar(r*(.39+.22*random())*.94)
    branch(p,d,r*(bushy?.099:.066)*(.83+.41*random()),2,.49+.27*random())
  }
}

// Ig9cTBsg2CI at 0:08–0:12. The rounded outline comes from smaller
// heads on shared arms. Each head opens out on its own tangent plane,
// leaving channels between heads for the chromis to shelter in.
export function corymb(mesh,random,p,r){
  const bark=tint(0x9d6641),wood=tint(0xd9966b),bone=tint(0xedbb92)
  const ivory=tint(0xffecd0),rim=tint(0xfff4dd)
  const heads=[],n=97,golden=2.3999632297
  mesh.oval(p.clone().add(point(0,-r*.082,0)),r*.56,r*.172,r*.545,bark,32,11,.19)
  // Older, fused bases branch into several low arches before dividing.
  for(let j=0;j<19;j++){
    const a=(j<7?j*turn/6+.37:j*turn/12+.21)+.091*cos(j*5.82)
    const h=(j===0?.98:j<7?.736:.285)+.067*sin(j*7.52),d=sqrt(1-h*h)
    const D=point(cos(a),0,sin(a))
    const N=point(d*cos(a),h+.54,d*sin(a)).normalize()
    const U=point(-sin(a),0,cos(a)),V=point().crossVectors(U,N)
    const scale=r*(1+.068*sin(j*5.36))
    const base=p.clone().addScaledVector(D,.41*d*r)
    const elbow=p.clone().addScaledVector(D,.49*d*r)
    elbow.y+=scale*(.074+.216*h)
    const joint=p.clone().addScaledVector(D,.639*d*scale)
    joint.y+=scale*(.222+.37*h)
    mesh.stem([[base,.161*r,bark],[elbow,.129*r,wood],[joint,.117*r,bone],
      [joint.clone().addScaledVector(N,.096*r),0,bone]],9)
    heads.push({joint,N,U,V,scale})
  }
  // Five samples per parent, then three per fork, as in the original
  // seeded colony. Distal buds are deterministic about each branch axis.
  for(let i=0;i<n;i++){
    const {joint,N,U,V,scale}=heads[i%heads.length]
    const j=Math.floor(i/heads.length)
    const a=j*golden+N.x*4+.47*random(),s=sqrt((j+.44)/5.58)
    const radius=scale*(.238+.052*random())
    const radial=U.clone().multiplyScalar(cos(a)).addScaledVector(V,sin(a))
    const across=U.clone().multiplyScalar(-sin(a)).addScaledVector(V,cos(a))
    const axis=N.clone().multiplyScalar(1-.63*s*s).addScaledVector(radial,.92*s).normalize()
    const top=joint.clone().addScaledVector(axis,radius)
    const mid=joint.clone().lerp(top,.53).addScaledVector(across,.061*r*(random()-.5))
    const width=r*(.021+.008*random())
    const cream=bone.clone().lerp(ivory,.07+.33*random())
    const pale=cream.clone().lerp(ivory,.63)
    const side=point().crossVectors(across,axis)
    mesh.stem([[joint,width*2.31,wood],[mid,width*1.64,bone],[top,width,cream],
      [top.clone().addScaledVector(axis,width*.61),0,pale]],5)
    // A milk-white axial corallite swells above a narrow neck.
    function bud(root,dir,length,w,axial=false){
      const rimAt=root.clone().addScaledVector(dir,length-.88*w)
      const cap=root.clone().addScaledVector(dir,length-.31*w)
      const rows=[[root,1.04*w,bone]]
      if(axial)rows.push([root.clone().addScaledVector(dir,length-1.61*w),.85*w,cream])
      rows.push([rimAt,.99*w,pale],[cap,.732*w,ivory],[cap.clone().addScaledVector(dir,.31*w),0,rim])
      mesh.stem(rows,axial?6:5)
    }
    // Smaller radial cups break up the older wood below each fork.
    for(let m=0;m<3;m++){
      const angle=a+golden*m
      const root=joint.clone().lerp(mid,.36+.29*m)
      const dir=axis.clone().multiplyScalar(.54)
        .addScaledVector(side,.77*cos(angle)).addScaledVector(across,.77*sin(angle))
      const cap=root.clone().addScaledVector(dir,width*(2.79+.59*sin(angle)))
      mesh.stem([[root,width*.9,bone],[cap,width*.55,cream],
        [cap.clone().addScaledVector(dir,width*.52),0,pale]],4)
    }
    const forks=i%4?2:3
    for(let k=0;k<=forks;k++){
      let centre=top,normal=axis
      if(k<forks){
        const t=.3*random(),q=k*golden+.71*sin(i)
        const b=mid.clone().lerp(top,t)
        const rise=radius*(.704+.26*random()),span=radius*(.338+.15*random())
        const outward=across.clone().multiplyScalar(cos(q)).addScaledVector(side,sin(q))
        centre=joint.clone().addScaledVector(axis,rise).addScaledVector(outward,span)
        normal=axis.clone().addScaledVector(outward,.47).normalize()
        const knee=b.clone().lerp(centre,.54).addScaledVector(outward,.12*span)
        mesh.stem([[b,width*1.37,bone],[knee,width*1.09,cream],[centre,width*.89,cream],
          [centre.clone().addScaledVector(normal,.47*width),0,pale]],4)
      }
      const X=point().crossVectors(normal,side).normalize(),Y=point().crossVectors(normal,X)
      const key=i*4.76-k*5.42
      const len=radius*(.241+.031*cos(key))
      bud(centre,normal,len,width*.861,true)
      for(let m=0;m<3;m++){
        const angle=key+m*turn/3
        const dir=normal.clone().multiplyScalar(.63)
          .addScaledVector(X,.75*cos(angle)).addScaledVector(Y,.75*sin(angle))
        bud(centre,dir,len*(.84+.13*sin(m*4+key)),width*(.723+.095*cos(angle)))
      }
    }
  }
}

// Grow a fluted plate, thinning it toward the free margin. The rim turns
// back underneath the sheet. Its upper and lower surfaces share vertices,
// including the rounded edge, so the silhouette stays soft from below.
export function plate(mesh,random,p,r,hex,lod=1,form='table'){
  const tier=form==='tier',table=tier||form==='table',fold=form==='fold'
  const inset=form==='leaf'&&lod?.136:0
  const N=lod===2?120:lod?76:26,rings=lod===2?8:lod?5:2
  const c=tint(hex),low=c.clone().multiplyScalar(.4)
  const ivory=tint(0xfff2d2)
  const edge=c.clone().lerp(ivory,table?.57:.39)
  const k=random()*turn,tilt=(random()-.5)*(fold?.33:.245),v=point()
  const shape=a=>.89+.105*cos(3*a+k)+.051*sin(5*a+2*k)+.026*cos(8*a+k)
    +(lod?.013*sin(13*a+.43*k):0)+(lod===2?.008*sin(21*a-k):0)
  const height=(a,s)=>r*(.223-inset+(.022+.18*tilt)*s+tilt*cos(a)*s+.039*sin(k+3*a)*s*s+
    (fold?.282:table?.048:.071)*s*s+(fold?.089:.022)*sin(5*a+k+s)*s*s+
    (lod?.011:.005)*cos(8*a+s*3)*s*s)
  const pos=(a,s,thick=0)=>{
    const d=r*s*shape(a)
    return v.set(p.x+d*cos(a),p.y+height(a,s)+r*thick,p.z+d*sin(a)*.89)
  }
  const at=t=>p.clone().add(point(0,r*(t-inset),0))
  mesh.stem([[at(-.138),r*.29,low],[at(.034),r*.174,low],
    [at(.097),r*.176,low],[at(.15),r*.237,c],[at(.202),r*.318,c]],lod?15:6)
  function ring(s,thick,col,gain){
    for(let i=0;i<N;i++){
      const a=turn*i/N
      const P=pos(a,s,thick)
      const ridges=cos(a*(lod?18:7)+s*.86+k)
      const rays=sin(a*6+k-s)
      P.y+=r*s*((lod?.0028:.001)*ridges+.0038*rays)
      mesh.vertex(P,col,gain*(1+.072*ridges+.037*rays))
    }
  }
  mesh.vertex(at(.223),c,.81)
  for(let j=1;j<=rings;j++){
    const s=j/rings*(lod?.951:.93)
    ring(s,0,c,(.78+.25*s)*(table&&lod?.46+.54*smoothstep(s,.82,1):1))
    if(j===1)mesh.start(N)
    else mesh.join(N)
  }
  const lip=form==='leaf'?.012:.018
  if(lod){ring(.987,.001,edge,1);mesh.join(N)}
  ring(1,-lip*.45,edge,1.07);mesh.join(N)
  ring(.995,-lip,edge,.87);mesh.join(N)
  if(lod){ring(.974,-lip*1.34,c,.72);mesh.join(N)}
  for(let j=lod?3:1;j>0;j--){
    const s=lod?.932-(3-j)*.292:.52
    ring(s,-lip*1.54-.082*(1-s)**2,low,.74+.26*s);mesh.join(N)
  }
  mesh.cap(N,at(.11),low,.74)
  if(fold){
    // Overlapping blades with distinct rolled margins.
    const sheets=lod===2?12:8
    for(let j=0;j<sheets;j++){
      const arc=1.34+random()*.81,a0=j*2.39996+k
      const inner=j>=sheets*.6,len=inner?.4+.29*random():.67+.36*random()
      const height=inner?.61+.33*random():.42+.32*random()
      for(let i=0;i<=10;i++){
        const t=min(.99,i/8.2)
        for(let q=0;q<=27;q++){
          const u=q/27,a=a0+(u-.5)*arc+.31*t
          const d=r*(len*t*(.69+.31*sin(u*PI)+.035*sin(14*u+k))+(i===9?.024:i===10?.032:0))
          const y=r*(.19+t*height*(.77+.21*sin(PI*u)+.08*sin(u*11+a0)+.061*sin(5*a-t))
            +(i===9?.009:i===10?-.008:0))
          const P=point(p.x+d*cos(a),p.y+y,p.z+d*sin(a))
          mesh.vertex(P,i>=9||q===0||q===27?edge:c,.43+.57*t)
        }
        if(i)mesh.join(28,false)
      }
    }
  }
  if(!table)return
  // ctgS_IvQ2P8 0:01 and Vu07mxf-i1Y 0:16. Neighbouring tips grow in
  // small fans with a dark shared foot. Use local variations within each
  // fan so adding buds never moves the next colony or the fish above it.
  const tips=tier?(r>.4?193:127):lod===2?483:lod?135:0
  const pale=c.clone().lerp(ivory,.68)
  for(let i=0;i<tips;i++){
    const a=i*2.39996+random()*.11,s=sqrt((i+.4)/tips)*.936
    const bottom=pos(a,s,-.016).clone()
    const phase=k+13.71*i
    const swell=sin(14*s*cos(a)-k)*cos(12*s*sin(a)+.85*k)
    const h=r*(.076+.048*random()+.031*swell-.024*s**4)*(tier?.81:1)
    const width=r*(.014+.008*random())*(lod===2?.74:1)
    const dir=point(.52*s*cos(a)+.18*cos(phase),1,.52*s*sin(a)+.18*sin(phase))
    const axis=bottom.clone().addScaledVector(dir,h)
    const hub=bottom.clone().lerp(axis,.35)
    hub.x+=width*.46*cos(phase);hub.z+=width*.46*sin(phase)
    const wood=c.clone().multiplyScalar(.77+.16*swell+.11*cos(phase))
    const light=wood.clone().lerp(pale,.51+.23*sin(phase))
    mesh.stem(crown([[bottom,width*2.26,low],[hub,width*1.41,wood],
      [hub.clone().lerp(axis,.61),width*.96,wood]],axis,width*.89,light,pale),7)
    const count=(lod===2?2:4)+(sin(phase)>.09?1:0)
    const span=r*(lod===2?.03:.051)
    for(let j=0;j<count;j++){
      const q=phase+turn*j/count+.21*cos(j*3.8+phase)
      const lateral=point(cos(q),0,sin(q))
      const w=width*(.68+.15*cos(2*q+phase))
      const reach=span*(.79+.22*sin(q+2*phase))*(1-.51*s**5*max(0,cos(q-a)))
      const end=axis.clone().addScaledVector(lateral,reach)
      end.y+=h*(-.162+.185*cos(2*q+phase))
      const elbow=hub.clone().lerp(end,.47).addScaledVector(lateral,.26*reach)
      mesh.stem(crown([[hub,w*1.32,wood],[elbow,w*1.07,wood]],end,w,light,pale),6)
      if((i+j)%3===0){
        const bud=elbow.clone().lerp(end,.43)
        bud.x+=1.26*w*sin(q);bud.z-=1.26*w*cos(q)
        mesh.stem(crown([[elbow,.76*w,wood]],bud,.54*w,light,pale),5)
      }
    }
  }
  if(lod){
    const n=lod===2?21:12
    for(let i=0;i<n;i++){
      const a=i*turn/n+.1*random()
      const s=.73+.12*random()
      const R=pos(a,s,-.017).clone()
      const Q=pos(a,s*.55,-.101).clone()
      const B=pos(a,s*.82,-.052).clone()
      mesh.stem([[at(-.024),.089*r,low],[Q,.052*r,low],[B,.031*r,c],[R,0,c]],6)
    }
  }
}

export function mound(mesh,random,p,r,hex,lod=1){
  const n=lod===2?96:lod?41:19,m=lod===2?43:lod?18:8
  const c=tint(hex),anchors=[],seats=[]
  // One continuous lobate surface rather than a cluster of intersecting
  // spheres. A broad lower skirt meets the substrate at a soft angle.
  const k=turn*random()
  const lumps=lod===2?32:16
  for(let i=0;i<lumps;i++){
    const a=i*2.399963+k,e=Math.acos(1-(i+.6)/lumps*.92)
    anchors.push([sin(e)*cos(a),cos(e),sin(e)*sin(a),(.11+.21*random())*(lod?1:.57),(7+4*random())*(lod?1:.65)])
  }
  const sites=[[.95,2.19],[.82,2.24],[1,2.01],[.59,1.84],[1.28,2.44],[1.54,1.85],[1.21,1.51],[.78,3.05]]
  for(let j=0;j<=m;j++){
    const t=j/m,theta=t*PI*.75
    for(let i=0;i<(j?n:1);i++){
      const a=i*turn/n,x=sin(theta)*cos(a),y=cos(theta),z=sin(theta)*sin(a)
      let b=0
      for(let l=0;l<anchors.length;l++){
        const d=anchors[l],q=max(0,1-d[4]*(1-(d[0]*x+d[1]*y+d[2]*z)))
        b+=d[3]*q*q*q
      }
      const surf=.86+b+(lod?.022:.009)*sin(x*13+y*4+k)*cos(15*z+y*8)
        +(lod===2?.011:.003)*sin(27*y+18*z)*sin(26*x+k)
      const P=point(r*x*surf,r*(lod?.18+.768*y*surf:.09+.59*y*surf),r*z*.85*surf).add(p)
      // Map the uninterrupted dome by distance along its meridians. A bump
      // in the tissue can then cross a texture axis without changing polyps.
      mesh.vertex(P,c,(.67+.29*y+.63*b)*(.93+.07*cos(16*z+9*x)),
        theta*r*cos(a),theta*r*sin(a)*.85,1)
      if(lod===2)for(let f=0;f<sites.length;f++){
        if(j===Math.round(sites[f][0]/(PI*.75)*m)&&i===Math.round(sites[f][1]/turn*n))seats[f]=[P,point(x,y,z)]
      }
    }
    if(j===1)mesh.start(n)
    else if(j)mesh.join(n)
  }
  mesh.cap(n,p.clone().add(point(0,-.37*r,0)),c,.39)
  return seats
}

// Local activation and longer-range inhibition produce winding, branching
// valleys. No photograph or image texture is used. A single disk covers
// the visible dome so the grooves have no pole seam.
function maze(random,n){
  let a=new Float32Array(n*n),b=new Float32Array(n*n)
  const sum=new Float32Array((n+1)*(n+1))
  function box(x,y,r){
    const u=max(0,x-r),v=min(n,x+r+1),l=max(0,y-r),h=min(n,y+r+1)
    return (sum[h*(n+1)+v]-sum[h*(n+1)+u]-sum[l*(n+1)+v]+sum[l*(n+1)+u])/((v-u)*(h-l))
  }
  for(let i=0;i<a.length;i++)a[i]=random()-.5
  for(let pass=0;pass<11;pass++){
    for(let j=1;j<=n;j++){
      let run=0
      for(let i=1;i<=n;i++){
        run+=a[(j-1)*n+i-1]
        sum[j*(n+1)+i]=sum[(j-1)*(n+1)+i]+run
      }
    }
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const field=3.12*(box(i,j,2)-box(i,j,6))
      b[j*n+i]=field/sqrt(1+field*field)
    }
    const d=a;a=b;b=d
  }
  return (u,v)=>{
    const x=(u*.47+.5)*(n-1),y=(v*.47+.5)*(n-1)
    const i=Math.floor(x),j=Math.floor(y),k=j*n+i
    const f=x-i,g=y-j
    return (1-g)*((1-f)*a[k]+f*a[k+1])+g*((1-f)*a[k+n]+f*a[k+n+1])
  }
}

export function brainCoral(mesh,random,p,r){
  const field=maze(random,304)
  const steps=278,rings=109,seeds=[]
  const valley=tint(0x754e45),ridge=tint(0xd3ab90),lip=tint(0xf5ddc4)
  for(let j=0;j<=rings;j++){
    const s=j/rings,theta=PI*.614*s
    for(let i=0;i<steps;i++){
      const a=i*turn/steps
      const u=s*cos(a),v=s*sin(a)
      const f=field(u,v),crest=smoothstep(f,-.55,.79)
      const striae=sin(156*u-84*v+4*sin(62*u+81*v))
      const d=r*(.97+.039*crest-.007*max(0,f-.55)*2+.006*striae+.017*cos(4*a)*s)
      const c=valley.clone().lerp(ridge,crest).lerp(lip,.45*(1-smoothstep(Math.abs(f-.44),0,.23)))
      const P=point(cos(a)*sin(theta)*d,.89*d*cos(theta),sin(a)*sin(theta)*d).add(p)
      mesh.vertex(P,c,(.95+.136*striae+.083*random())*(1-.58*s**4))
      if(crest<.28&&s<.74&&random()<.22)seeds.push(P)
    }
    if(j)mesh.join(steps)
  }
  if(!seeds.length)seeds.push(p.clone().add(point(0,.91*r,0)))
  return seeds
}

// Individual buoyant bundles are instanced and remain near the colony.
// Birth time, source valley and drift are deterministic on every replay.
export function release(root,seeds,random){
  const count=742
  const balls=new T.InstancedMesh(new T.SphereGeometry(1,5,3),
    new T.MeshPhongMaterial({color:0xffcfb5,emissive:0x974a39,specular:0xffeed8,shininess:16}),count)
  balls.name='脑珊瑚 · 配子束上浮演示'
  balls.visible=false
  balls.frustumCulled=false
  root.add(balls)
  const parts=Array.from({length:count},()=>({
    seed:seeds[Math.floor(random()*seeds.length)],delay:random()*7,
    speed:.036+random()*.045,size:.00172+.00168*random(),angle:random()*turn
  }))
  const matrix=new T.Matrix4()
  let start=null
  function spawn(on,at){
    if(!balls.visible&&on)start=at??null
    balls.visible=!!on
  }
  function tick(t){
    if(!balls.visible)return
    if(start===null||t<start)start=t
    let n=0
    for(const p of parts){
      const dt=(t-start-p.delay)%19
      if(dt<0)continue
      const r=p.size*smoothstep(dt,0,.34)*(1-smoothstep(dt,15,19))
      const drift=dt*.011
      matrix.makeScale(r,r,r)
      matrix.setPosition(p.seed.x+drift*(.84+.22*sin(t+p.angle)),p.seed.y+dt*p.speed,
        p.seed.z+drift*(.44*cos(t*.61+p.angle)))
      balls.setMatrixAt(n++,matrix)
    }
    balls.count=n
    balls.instanceMatrix.needsUpdate=true
  }
  return {spawn,tick}
}

// Young colonies occupy the exposed tops of existing rock, not random
// positions in the water. Keep the central sandy channel free for fish.
export function fringe(stone,living,soft,id,random,ground){
  const stride=149,total=stride*stride
  const cells=new Int32Array(total).fill(-1),tops=new Float32Array(total).fill(-9)
  const alive=new Float32Array(total).fill(-9)
  const column=x=>Math.floor(x*9)+74
  for(const mesh of [stone,living,soft]){
    const v=mesh.positions
    for(let i=0;i<v.length;i+=3){
      const a=column(v[i]),b=column(v[i+2])
      if(a<0||a>=stride||b<0||b>=stride)continue
      const index=a+b*stride,y=v[i+1]
      if(mesh===stone){
        if(y>tops[index]){cells[index]=i;tops[index]=y}
      }else if(y>alive[index])alive[index]=y
    }
  }
  const candidates=[]
  for(let i=0;i<total;i++){
    const j=cells[i]
    if(j<0)continue
    const x=stone.positions[j],z=stone.positions[j+2],y=tops[i]
    if(id===1&&Math.hypot(x-1.12,z+1.77)<.51)continue
    const clearance=alive[i]-y
    if(clearance>.016&&!(clearance>.17&&id<=5&&Math.abs(x)>.74&&z<-1.5))continue
    if((Math.abs(x)<.62&&z> -3.6)||y<ground(x,z)+.041)continue
    if(z>0&&random()<.87)continue
    if((z< -4.5||Math.abs(x)>3.7)&&random()<.73)continue
    if(id===2&&(x>.32||Math.hypot(x+.26,z+1.33)<.32))continue
    if(id===7&&(y<-.96||Math.hypot(x+.887,z+1.624)<.349||Math.hypot(x-.57,z+1.15)<.296))continue
    const patch=.59+.23*sin(6.17*x-3.94*z)+.18*sin(11.9*z+cos(x*4.2))
    if(random()>patch)continue
    candidates.push(point(x,y-.011,z))
  }
  const count=[0,339,130,301,283,164,126,115,0,239][id]
  const palette=id===7?[0x6d371e,0x8f6033,0x7c6f32,0x90732f,0x5a6c2b]
    :id===9?[0x9d866f,0x9a705b,0xd3ae89,0xa2866b,0x8d826e]
    :[0xba7048,0xa8815e,0xd5b052,0xb69f79,0xc37467,0xe29d61,0xb06885,0xac987c,0x639e8f,0x91a565]
  const pale=tint(0xffebbb)
  for(let i=0;i<count&&candidates.length;i++){
    const j=Math.floor(random()*candidates.length)
    const p=candidates[j]
    candidates[j]=candidates.at(-1)
    candidates.pop()
    const d=Math.hypot(p.x,p.z)
    const w=(.037+.103*random()**1.29)*min(1.83,.62+.16*d)
    const k=turn*random()
    const patch=sin(3.7*p.x+1.49*p.z)+cos(8.7*p.z+3.33*p.x)
    const c=tint(palette[Math.floor((.49+.184*patch+.108*sin(k))*palette.length)],.79+random()*.44)
    const choice=random()
    if(id!==7&&choice<.33){
      // A colony of narrow upward twigs with cream axial corallites.
      const light=c.clone().lerp(pale,.32)
      for(let a=0;a<12;a++){
        const angle=a*2.39996+k,rad=.83*sqrt((a+.4)/12)
        const x=cos(angle)*rad,z=sin(angle)*rad
        const root=p.clone().add(point(.22*x,-.17,.22*z).multiplyScalar(w))
        const y=.63+random()*.67
        const middle=p.clone().add(point(.63*x,y*.5,.63*z).multiplyScalar(w))
        const top=p.clone().add(point(x,y,z).multiplyScalar(w))
        living.stem([[root,.14*w,c],[middle,.098*w,c],[top,.065*w,light],
          [top.clone().add(point(0,.078*w,0)),0,light]],4)
      }
    }else if(choice<.61||id===7){
      // A radial cluster of low overlapping fronds, with the heaviest
      // coloration at the base and a scalloped free margin.
      const size=id===7?6:4
      for(let j=0;j<size;j++){
        const a0=k+j*2.39996
        const hue=c.clone().multiplyScalar(.74+random()*.51)
        const C=hue.clone().lerp(pale,.19)
        const h=w*(.34+random()*.49)*(id===7?2.73:1)
        for(let t=0;t<=3;t++){
          const s=t/3
          for(let u=0;u<=6;u++){
            const a=a0+(u-3)*(id===7?.154:.31)
            const r=w*s*(.74+.37*sin(PI*u/6))
            const y=h*s*(.81+.36*sin(a+k)+.13*cos(5*a+s*3))
            const P=p.clone().add(point(r*cos(a),y,r*sin(a)))
            const batch=id===7?soft:living
            batch.vertex(P,t===3?C:hue,.54+.46*s,id===7?s*.31:0,a0,id===7?u/3-1:0)
          }
          if(t) (id===7?soft:living).join(7,false)
        }
      }
    }else{
      // A common half-buried skirt joins the lobes, even on a steep face.
      living.oval(p,w*.68,w*.51,w*.59,c,10,5,.09)
      for(let j=0;j<3;j++){
        const a=k+2.4*j
        const base=p.clone().add(point(.36*w*cos(a),w*.24,.36*w*sin(a)))
        const radius=w*(.32+.22*random())
        living.oval(base,radius,w*(.34+.3*random()),radius*.85,
          c.clone().multiplyScalar(.86+random()*.38),9,4,.06)
      }
    }
  }
}
