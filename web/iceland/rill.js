// Camera-derived undulations in the grass at the foot of Kirkjufell.
// The older quarter-metre fence path remains an inset of this survey.
import * as T from 'three'
import {inflateMap} from './decode.js'
import data from './rill.json'
import {random} from '../outside-art.js'

function channels(key){
  const value=inflateMap(data[key])
  if(value.length!==data.nx*data.ny)throw Error('Invalid trail survey '+key)
  return value
}

export function footSurface(parent,lattice){
  const {e,n,step,nx,ny,unit}=data
  const packed=channels('rise')
  const delta=new Int8Array(packed.buffer,packed.byteOffset,packed.byteLength)
  const y=new Float32Array(nx*ny)
  for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
    y[k]=parent.sample(e+step*i,n-step*j)+unit*delta[k]
  }
  return lattice(e,n,nx,ny,step,y)
}

// Reuse the roadside grass. Individual stems are inferred, but the
// positions and gradients come from the final collision triangles.
export function vergeStems(scene,add){
  const rand=random(34476920+608),point=new T.Vector3()
  scene.traverse(mesh=>{
    const attrs=mesh.geometry?.attributes
    if(!attrs?.rills||!attrs.drive)return
    const soil=attrs.rills.array,bank=attrs.drive.array
    const pos=attrs.position.array,tri=mesh.geometry.index.array
    for(let j=0;j<tri.length;j+=3){
      const a=tri[j],b=tri[j+1],c=tri[j+2],r=3*a
      if(pos[r+2]<328||pos[r+2]>389||bank[r]<755||bank[r]>2480)continue
      const wet=(soil[4*a+1]+soil[4*b+1]+soil[4*c+1])/93
      const l=soil[4*a+3],u=soil[4*b+3],v=soil[4*c+3]
      const cut=(Math.max(l,u,v)-Math.min(l,u,v))/21
      if(cut<.42||wet<.12||wet>.79||soil[4*a+2]>12||rand()>.055*cut)continue
      const q=3*b,k=3*c
      const bx=pos[q]-pos[r],bz=pos[q+2]-pos[r+2],by=pos[q+1]-pos[r+1]
      const cx=pos[k]-pos[r],cz=pos[k+2]-pos[r+2],cy=pos[k+1]-pos[r+1]
      const det=bx*cz-bz*cx,dx=(by*cz-bz*cy)/det,dz=(bx*cy-by*cx)/det
      const h=.072+.096*rand(),tone=.81+.32*rand()+.0033*(l+u+v-384)
      const count=4+7*rand()
      for(let i=0;i<count;i++){
        const s=Math.sqrt(rand()),t=s*rand()
        for(let d=0;d<3;d++)point.setComponent(d,
          pos[r+d]*(1-s)+pos[3*b+d]*(s-t)+pos[3*c+d]*t)
        add(point.x,point.y,point.z,h*(.57+.51*rand()),dx,dz,rand()*6.28,tone-.31)
      }
    }
  })
}

export function footFinish(mat){
  const {e,n,step,nx,ny}=data
  const soil=['tone','cuts','frost','light'].map(channels)
  const cover=soil[1].map(q=>q>>5)
  soil[1]=soil[1].map(q=>q&31)
  const finish=mat?.isShaderMaterial?new T.ShaderMaterial({
    vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader,uniforms:mat.uniforms,
    defines:{...mat.defines,KIRKJUFELL_FOOT:1}
  }):mat
  // Read the final, stitched vertices, including inserted quarter-metre
  // points on all four sides of the path. No new texture or render pass.
  return mesh=>{
    const pos=mesh.geometry.attributes.position.array
    const result=new Uint8Array(pos.length*4/3)
    const bank=new Int16Array(pos.length)
    for(let i=0;i<pos.length;i+=3){
      const x=(-pos[i]-e)/step,y=(n-pos[i+2])/step
      const a=Math.min(nx-2,Math.floor(x)),b=Math.min(ny-2,Math.floor(y))
      const k=a+nx*b,u=x-a,v=y-b
      const o=i/3
      const [mid,half,unit]=driveAt(pos[i+2])
      // The shaded east bank can extend well past the old nine metre
      // verge. Keep distances through the outer fade, in centimetres.
      bank[i]=Math.round(100*T.MathUtils.clamp((-pos[i]-mid)*unit,-63,63))
      bank[i+1]=Math.round(100*half)
      bank[i+2]=Math.round(100/7*((1-u)*((1-v)*cover[k]+v*cover[k+nx])+
                                    u*((1-v)*cover[k+1]+v*cover[k+1+nx])))
      for(let c=0;c<4;c++){
        const q=soil[c]
        const s=(1-u)*q[k]+u*q[k+1],t=(1-u)*q[k+nx]+u*q[k+nx+1]
        result[o*4+c]=Math.round((1-v)*s+v*t)
      }
    }
    mesh.geometry.setAttribute('rills',new T.BufferAttribute(result,4))
    mesh.geometry.setAttribute('drive',new T.BufferAttribute(bank,3))
    mesh.material=finish
  }
}

// Width perpendicular to the surveyed gravel lane at three-metre stations.
const path=data.drive.map(([x,r],i,a)=>{
  const l=Math.max(0,i-1),h=Math.min(i+1,a.length-1)
  return [x,r,1/Math.hypot(1,(a[h][0]-a[l][0])/((h-l)*3))]
})
export function driveAt(n){
  const t=T.MathUtils.clamp((n-321)/3,0,path.length-1)
  const i=Math.min(path.length-2,Math.floor(t)),u=t-i
  const a=path[i],b=path[i+1]
  return [(1-u)*a[0]+u*b[0],(1-u)*a[1]+u*b[1],(1-u)*a[2]+u*b[2]]
}
// The farm bend is painted onto the DEM in footDrive. There is no
// separate road mesh. Reuse its normal distance for footfall and plants.
export function driveEdge(e,n){
  if(n<321||n>439||e< -58||e>15)return Infinity
  const [mid,half,unit]=driveAt(n)
  return Math.abs((e-mid)*unit)-half
}
export function resumeDrive(shades,coords,width){
  const start=429
  let [e,half]=driveAt(start),n=start
  for(let next=start+3;next<=453;next+=3){
    const [x,r]=driveAt(next)
    shades.drive(e,n,x,next,half+r)
    e=x;n=next;half=r
  }
  const [x,z]=coords[coords.length-1]
  shades.drive(e,n,x,z,width)
}

// Local coordinates on the shallow pad. The two signs in photographs
// from 2021 and 2023 have different panels but occupy the same clearing.
export const notice=[-18.13,417.86,1.187,.95,1.737,.149]
const [east,north]=notice
export const footTint=`
#ifdef KIRKJUFELL_FOOT
  vec2 stepPoint=en-vec2(${east},${north});
  vec2 across=mat2(.98892,-.14845,.14845,.98892)*stepPoint;
  float padLine=length((across+vec2(-.09,.77))*vec2(.674,.51));
  float blade=.057*grassShade+.119*grain+.19*shingle+.17*grit;
  float clearing=1.-smoothstep(.67,1.15,padLine+clamp(blade,-.21,.211));
  float scrub=smoothstep(.07,.91,rillBand.y+.471*blade);
  float tuftHeight=clamp(.16+.91*grassShade+.27*grit,.0,1.);
  float clod=smoothstep(.291,.91,scrub+.63*grassShade+.19*clumps+.17*grit);
  vec3 peat=mix(vec3(.259,.237,.17),vec3(.228,.259,.139),tuftHeight);
  peat*=1.+.21*shingle+.71*grassShade+.47*grain+.37*jointDetail;
  float mown=(1.-crossing)*(.517-.279*tuftHeight)*clod*smoothstep(.0,.22,rillBand.y);
  albedo=mix(albedo,peat,mown);
  albedo*=clamp(1.+mix(.089,.054,autumn)*rillBand.x-mix(.057,.032,autumn)*scrub,.77,1.28);
  // Clumps of the brighter low vegetation break up the lee of the outcrops.
  float rillShelter=clamp(.19+.98*grassShade+.83*clumps+.47*shingle,.0,1.);
  albedo*=1.+.069*scrub*rillShelter*autumn;
  vec3 slate=mix(vec3(.179,.178,.176),vec3(.449,.441,.429),clumps);
  slate*=1.+.71*grain+1.21*shingle+.62*grit+.375*chips;
  albedo=mix(albedo,slate*mix(.914,1.184,smoothstep(16.,47.,dist)),clearing);
  // The pale veins do not persist on the summer photographs. Keep the
  // moist patch but only add the thin blue-white cover on the cold preset.
  float rimeFleck=noise(en*vec2(2.631,5.34))-.477;
  float rimeDrift=noise(en*vec2(.962,1.683))-.506;
  // Paired grass lips along the outside bend. The grain stretches
  // across the drainage rather than along the tyre tracks.
  float grassApron=smoothstep(322.,334.,en.y)*(1.-smoothstep(397.,421.,en.y));
  float grassHollow=smoothstep(3.,4.86,rillLane.x)*(1.-smoothstep(7.3,9.,rillLane.x));
  float bankSide=smoothstep(2.9,5.,rillLane.x)*(1.-smoothstep(30.,44.,rillLane.x))*grassApron;
  vec2 sodAxis=mat2(.944,.33,-.33,.944)*en+vec2(.19,-.61)*pos.y;
  float hummock=noise(sodAxis*vec2(1.18,2.66)+vec2(.23*joint,.15*fieldScale))-.49;
  float mossClot=noise(sodAxis*vec2(3.13,4.68)+vec2(.62,.31)*hummock)-.498;
  float turfEnds=noise(sodAxis*vec2(7.1,13.7)+.21*rimeFleck)-.51;
  float grassEnds=.5*mossClot+.41*turfEnds+.48*shingle+.41*grassShade;
  // The centimetre-scale material fades before the aerial scale.
  vec2 closeSod=sodAxis*vec2(.139,.17)+vec2(.09,.04)*joint;
  vec2 grassDx=dFdx(closeSod),grassDy=dFdy(closeSod);
  float sodDetail=.0;
  float nearHollow=bankSide*(1.-smoothstep(18.,48.,dist));
  if(nearHollow>.001){
    float gritMat=textureGrad(grass,closeSod,.779*grassDx,.779*grassDy).r-.493;
    vec2 fibres=textureGrad(turf,closeSod*1.96,1.52*grassDx,1.52*grassDy).gb-.5;
    sodDetail=nearHollow*clamp(2.13*gritMat+dot(fibres,vec2(1.41,.861)),-.53,.78);
    rockHeight+=.034*sodDetail;
  }
  float iceGrit=.53*blade+.314*grit+.557*rimeFleck+.42*rimeDrift+.171*shingle;
  float thaw=smoothstep(.048,.857,rillBand.z+1.21*iceGrit);
  thaw*=smoothstep(.0,.077,rillBand.z);
  albedo*=1.-.22*thaw;
  // On the low end of the ascent the grass hides most of the low
  // roadside snow. The higher branches under the board are still bright.
  float angle=smoothstep(.052,.207,(cameraPosition.y-pos.y)/max(dist,1.));
  float grassVerge=smoothstep(.8,1.9,rillLane.x)*(1.-smoothstep(5.8,8.1,rillLane.x));
  float grassLedge=smoothstep(.099,.227,(cameraPosition.y-pos.y)/max(dist,1.));
  float brittle=clamp(.554+1.47*grassEnds+.83*iceGrit+.21*hummock,.07,1.18);
  float frost=autumn*thaw*mix(.231+.769*angle,.089+.911*grassLedge,grassVerge);
  frost*=mix(.948+.17*grassEnds,brittle,grassVerge);
  rockHeight+=bankSide*(.061*grassEnds+.053*hummock);
  rockHeight+=.097*blade*mown-.036*scrub+.057*clearing*shingle+.026*frost;
#endif
`

export const footLight=`
#ifdef KIRKJUFELL_FOOT
  vec3 rime=mix(vec3(.189,.228,.276),vec3(.507,.568,.64),
        clamp(.09+rillBand.z+.19*grit+.27*grain,.0,1.));
  diffuse=mix(diffuse,rime,.51*frost);
  float edgeContact=length(vec2(abs(across.x)-.526,across.y));
  cavity*=1.-.64*(1.-smoothstep(.028,.217,edgeContact));
  // Intersect the actual vertical plane of the sign for a contact
  // shadow. The sun and the ship use the same world coordinates.
  vec2 shadeDir=mat2(.98892,-.14845,.14845,.98892)*vec2(-sunDir.x,sunDir.z);
  float toFace=(-.073-across.y)*sign(shadeDir.y)/max(.001,abs(shadeDir.y));
  float atFace=across.x+toFace*shadeDir.x;
  float heightOnFace=pos.y+toFace*sunDir.y;
  float ink=step(.001,toFace)*(1.-smoothstep(.545,.649,abs(atFace)));
  ink*=smoothstep(20.037,20.141,heightOnFace)*(1.-smoothstep(21.,21.098,heightOnFace));
  shadow*=1.-.901*ink*lightMix.x;
#endif
`

export const footDusk=`
#ifdef KIRKJUFELL_FOOT
  vec2 boundary=min(en-vec2(-60.,320.),vec2(64.,548.)-en);
  float spread=smoothstep(.6,13.,min(boundary.x,boundary.y))*
        (1.-smoothstep(409.,493.,en.y))*autumn;
  float intensity=clamp(1.+.453*rillBand.w,.71,1.517);
  lit*=mix(vec3(1.),vec3(1.32,1.43,1.66)*intensity,spread);
  lit+=vec3(.00237,.00186,.00193)*spread;
  vec3 grassRusset=vec3(1.164,.975,.91);
  float grassHigh=rillBand.w;
  float grassTuft=clamp(1.+.123*grassHigh-.107*scrub,.68,1.31);
  lit*=mix(vec3(1.),vec3(grassTuft),.31*bankSide);
  // A low-frequency light value from the ascent views. Apply a bounded
  // gain in linear light, then vary the fine blades in world metres.
  float grassTarget=.0177*pow(clamp(1.+.27*grassHigh,.43,1.63),1.97);
  float grassBalance=clamp(grassTarget/max(.002,dot(lit,vec3(.247,.68,.073))),.22,2.43);
  float mixSide=bankSide*autumn;
  float grassRough=clamp(.89*grassEnds+.41*hummock+.19*grain+.38*rimeFleck,-.51,.67);
  lit*=mix(vec3(1.),grassRusset*pow(grassBalance,.67),mixSide);
  lit*=1.-.237*grassHollow*grassApron*autumn;
  float footPatch=noise(sodAxis*vec2(3.81,1.68)+vec2(.39*turfEnds,.69*mossClot))-.5;
  float bankMoss=smoothstep(.048,.281,grassEnds+.633*hummock+.32*rimeDrift+.597*footPatch);
  float bankSod=smoothstep(.04,.77,rillBand.y+.15*grassEnds);
  vec3 sodColour=mix(vec3(.965,.961,1.091),vec3(1.26,1.32,.934),bankMoss);
  lit*=mix(vec3(1.),sodColour,bankSide*bankSod);
  float brokenMat=clamp(.37*footPatch+.17*mossClot+.21*hummock+.17*rimeDrift,-.33,.36);
  float pea=smoothstep(.263,.513,footPatch+.31*mossClot+.64*shingle+.31*grassShade);
  lit*=1.+bankSide*(mix(.33,.677,autumn)*grassRough+brokenMat);
  lit*=1.+bankSide*bankSod*(.43*pea-.058);
  lit*=1.+sodDetail*mix(.68,1.,autumn);
  float fresh=smoothstep(.087,.863,rillLane.z+.28*rimeFleck+.33*grassShade
              +.36*grain+.27*shingle+.15*rimeDrift)*smoothstep(.0,.183,rillLane.z);
  float dull=dot(lit,vec3(.278,.639,.083));
  vec3 flush=mix(lit*vec3(.864,1.36,.757),vec3(1.31,1.06,.342)*dull,.67);
  lit=mix(lit,flush*(1.+.34*rimeFleck+.216*rimeDrift),fresh*autumn);
  lit*=1.+spread*clamp(.179*rimeFleck+.16*grain+.127*shingle,-.21,.21);
  float translucent=clamp(.49+.38*rillBand.z+.813*iceGrit+.37*grain,.16,1.14);
  translucent*=1.+grassVerge*clamp(.31*footPatch+.32*turfEnds,-.26,.33);
  lit=mix(lit,mix(vec3(.172,.236,.317),vec3(.287,.274,.353),grassVerge)*translucent,frost*.71);
#endif
`

export const footDrive=`
  #ifdef KIRKJUFELL_FOOT
    float fadeIn=smoothstep(320.,326.,p.z)*(1.-smoothstep(432.,439.,p.z));
    if(fadeIn>.0&&abs(rillLane.x)<4.3){
      vec2 xy=vec2(-p.x,p.z);
      float grain=farmSample(xy*.47,.0)-.25;
      float stone=farmSample(mat2(.256,-.162,.162,.256)*xy,.0)-.25;
      float sand=clamp(4.22*grain+2.14*stone,-.76,1.16);
      float grog=noise(xy*8.34)-.46;
      float damp=fbm(xy*vec2(.391,.24))-.47;
      float dry=noise(xy*1.139)-.46;
      float jut=.16*sand+.31*grog+.28*damp+.29*dry;
      float strip=abs(rillLane.x)-rillLane.y;
      float extent=1.-smoothstep(-.358,.438,strip+1.49*jut);
      float worn=abs(abs(rillLane.x+.09*dry)-.868);
      float tyres=1.-smoothstep(.06,.526,worn+.073*jut);
      vec3 colour=vec3(.217,.189,.152)*clamp(.923+.59*sand+.185*tyres+.49*damp+.24*dry+.178*grog,.32,1.94);
      colour=mix(colour,vec3(.369,.302,.192)*clamp(.964+.54*sand+.127*tyres+.261*damp+.199*dry+.19*grog,.43,1.76),autumn);
      vec3 normal=normalize(N);
      float close=1.-smoothstep(7.,69.,dist);
      if(close>.0){
        vec2 uv=xy*.155;
        float base=farmSample(uv,.0);
        vec2 slope=vec2(farmSample(uv+vec2(.002,0.),.0),
                        farmSample(uv+vec2(.0,.002),.0))-base;
        normal=normalize(normal+vec3(slope.x,0.,-slope.y)*2.61*close);
        colour*=1.+clamp(1.84*(base-.257)+.12*grog,-.46,.49)*close;
      }
      vec3 layer=surface(colour,normal,.975)*shipShadow(p,craft,flying);
      float fray=1.-smoothstep(-.32,1.12,strip+1.41*jut);
      col*=1.-.117*fray*(1.-extent)*fadeIn;
      float glaze=autumn*smoothstep(.139,.711,rillBand.z+.267*jut+.24*grog);
      col=mix(col,layer,fadeIn*extent*(1.-glaze));
    }
  #endif
`

