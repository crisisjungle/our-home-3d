import {random} from '../outside-art.js'
import survey from './map.json'
import sun from './sun.json'

// Hálsaból turnoff. Manual intersections on Caio 34476920, source frames
// 14, 74, 134 and 224. The stones follow the outside of the bend, with a
// darker turnout beyond. The January 2026 municipal DJI-0806 oblique also
// shows the fan beside Route 54. Positions and widths are estimates in m.
const drive=1197736446,spur=585323712
const ends=new Map([[drive,4],[spur,2]])
export const entryStrip=(id,i)=>i<=(ends.get(id)??0)

// Centre of the painted apron, west of the line of stones. The back
// track turns through the open end of the kerb, north of the last rock.
const branch=[11.03,312.2]
export const entryLane=[[7.9,278.8],[9.68,287.2],[11.6,296.1],[12.09,304.7],branch,[9.64,317.04]]
export const backLane=[branch,[16.6,311.27],[20.15,306.27],[24.99,300]]

// Overlap the first metre of each surviving OSM strip along its own bearing.
function link(id){
  const [,w,points]=survey.roads.find(([key])=>key===id)
  const i=ends.get(id),[x,z]=points[i],[a,b]=points[i+1]
  const l=Math.hypot(a-x,b-z),u=(a-x)/l,v=(b-z)/l
  const corner=(t,d=1)=>[x+d*u+t*w*v,z+d*v-t*w*u]
  return {x,z,w,u,v,corners:[corner(-.5,-2),corner(-.5),corner(.5),corner(.5,-2)]}
}
const north=link(drive),east=link(spur)
const approach=[[-1.58,275.34],[-.82,277.43],[.93,278.54],[2.38,279.62],[3.54,281.46],
  [4.77,285.13],[6.76,291.12],[8.37,296.48],[9.12,301.98],[9.14,306.32],
  [8.57,310.65],[7.44,314.34],[5.71,318.52],[4.24,323.81],[3.17,327.21],
  ...north.corners,[7.66,328.17],[9.63,322.71],[11.38,317.46],[12.86,313.21],
  [14.96,310.05],[15.25,304.11],[14.94,298.2],[14.12,293.19],[12.96,287.26],
  [11.51,281.62],[11.31,279.04],[11.81,276.38],[13.64,273.41],[14.17,270.42]]
const backTrack=[[21.79,304.61],[25.62,299.36],[30.79,296.01],[36.19,293.26],
  ...east.corners,[35.53,290.73],[29.87,293.23],[25.11,297.01]]
const turnout=[[14.21,311.12],[18.31,310.62],[20.48,306.35],[25.73,300.13],
  [30.71,296.47],[36.49,293.58],[46.28,287.61],[52.78,286.65],[62.11,285.57],
  [65.86,278.83],[49.27,271.61],[33.14,272.86],[24.37,274.18],[17.44,280.9],
  [12.18,284.28],[13.83,293.65],[14.81,302.8]]
const island=[[14.76,293.18],[16.18,294.23],[17.39,293.28],[17.51,291.38],
  [16.76,290.91],[15.27,290.36],[14.25,290.81]]

// East, north, half widths on the two axes, exposed height. The first
// pair and the lower, half-buried blocks are visible in several frames.
// Smaller intervening stones and the individual fractures are inferred.
const blocks=[
  [15.19,310,.43,.48,.71],[15.28,309.22,.31,.36,.43],[15.23,307.9,.28,.32,.32],
  [15.09,306.83,.38,.57,.48],[15.17,305.86,.43,.49,.43],[15.19,304.72,.42,.52,.57],
  [15.23,303.46,.38,.61,.46],[15.45,302.28,.39,.52,.53],[15.32,301.54,.32,.4,.36],
  [15.2,300.57,.47,.57,.51],[15.13,299.38,.33,.56,.38],[14.76,298.23,.41,.53,.43],
  [14.54,297.04,.35,.45,.29],[14.61,295.89,.37,.62,.32],[14.42,294.61,.44,.59,.42],
  [14.24,293.67,.33,.46,.31],[14.12,292.25,.27,.48,.24],[13.73,291.35,.21,.45,.17],
  [13.58,290.65,.32,.37,.25],[13.44,289.41,.28,.49,.18],[13.28,288.53,.29,.51,.22],
  [12.96,287.38,.31,.62,.29],[12.86,286.63,.4,.53,.36],[12.51,285.22,.34,.58,.41],
  [12.16,284.13,.27,.53,.27],[11.91,283.29,.22,.45,.19],[11.48,281.51,.24,.59,.22]
]
// Foot, height and width of the plate, top above ground, direction
// of the front face, and inset in the existing road sign atlas.
const plates=[
  [13.08,313.59,.73,.59,2.09,.41,[502,178,82,106]],
  [16.09,304.41,.45,.74,2.24,.39,[602,180,124,74]],
  [16.27,292.21,.46,.42,1.79,.31,[682,277,78,88]],
  [2.41,282.59,.58,.69,1.89,-2.83,[497,291,95,80]],
  [1.21,279.91,.74,.79,1.67,2.04,[601,286,72,68]]
]

// Reuse the two empty corners of the parking tile in yardPaths. The mask
// for the two surfaces is separate from the contact and daylight shadows.
// The road samples the same ground as the supports and clearance queries.
const tile=ring=>ring.map(([e,n])=>[18-.54*e,n-31])
export function entryMask(polygon,data,width,offset){
  polygon(0,tile(approach))
  polygon(0,tile(backTrack))
  polygon(1,tile(turnout),tile(island))
  function shade(e,n,w,d,channel,power){
    const x=(n-145-124)*4,z=(e+6+96)*4
    for(let j=Math.floor(z-4*w);j<=z+4*w;j++)for(let i=Math.floor(x-4*d);i<=x+4*d;i++){
      const r=((i+.5-x)/(4*d))**2+((j+.5-z)/(4*w))**2
      if(r>=1)continue
      const k=2*((offset+j)*width+i)+channel
      data[k]=Math.max(data[k],Math.round(255*power*(1-r)**2))
    }
  }
  const [x,y,z]=sun.day
  for(const [e,n,w,d,h] of blocks){
    shade(e,n,w+.38,d+.42,0,.86)
    shade(e+.65*h*x/y,n-.65*h*z/y,w+.26,d+.29,1,.96)
  }
  for(const [k,[e,n,h,w,t,a]] of plates.entries()){
    const c=Math.cos(a),s=Math.sin(a)
    for(const u of k===4?[-.44*w,.44*w]:[0]){
      const p=e-c*u,q=n+s*u
      shade(p,q,.34,.34,0,.71)
      for(let i=.06;i<t;i+=.12)shade(p+i*x/y,q-i*z/y,.24,.24,1,.41)
    }
    for(let i=t-h;i<t;i+=.15)for(let u=-w*.45;u<w*.5;u+=.12)
      shade(e-c*u+i*x/y,n+s*u-i*z/y,.32,.32,1,.86)
  }
}
// The mapped gravel strips in settlement.js use a different tint and
// texture scale. Blend into that finish over the final few metres.
const endBlend=({x,z,u,v,w})=>`
    vec2 q=pt-vec2(${x},${z});
    vec2 axis=vec2(${u},${v});
    float advance=dot(q,axis),across=abs(dot(q,vec2(axis.y,-axis.x)))/${w.toFixed(2)};
`
export const entryLight=`
  vec3 entryTie(vec3 c,vec2 pt){
    float blend,rut=.0;
    if(pt.y>322.){
      ${endBlend(north)}
      blend=smoothstep(-8.,-.46,advance);
      rut=1.-smoothstep(.018,.105,abs(across-.247));
    }else if(pt.x>34.){
      ${endBlend(east)}
      blend=smoothstep(-7.,-.46,advance)*(1.-smoothstep(.5,1.7,across));
    }else return c;
    vec2 xz=vec2(-pt.x,pt.y);
    float worn=noise(xz*.89)+.38*noise(xz*.12);
    float scuff=.31+.29*noise(xz*3.3)+.37*noise(xz*12.)+.46*worn+.19*rut;
    vec3 gravel=vec3(.28302,.22751,.18219)*scuff*(.31+2.41*farmSample(xz*.487,.0));
    return mix(c,gravel,blend);
  }
  vec3 entrySurface(vec3 base,vec2 pt){
    vec2 uv=vec2((pt.y-155.)/192.,.75+(114.-.54*pt.x)/512.);
    vec2 mask=texture2D(yardPaths,uv).rg;
    vec2 shadow=vec2(0.);
    if(pt.x> -2.&&pt.x<21.&&pt.y>276.&&pt.y<318.)
      shadow=texture2D(yardPaths,vec2((pt.y-269.)/192.,.75+(pt.x+102.)/512.)).rg;
    if(max(mask.r,mask.g)>.02){
      float grain=farmSample(pt*.47,.0);
      float stone=farmSample(mat2(.13,-.19,.19,.13)*pt,.0);
      float coarse=fbm(pt*.312);
      float fine=noise(pt*6.71);
      float scatter=clamp(3.67*(grain-.248)+1.75*(stone-.25)+.36*(fine-.5),-.61,.86);
      float edge=.21*(coarse-.49)+.11*(fine-.51)+.094*scatter;
      float path=smoothstep(.471,.702,mask.r+edge);
      float mottle=noise(mat2(.293,-.216,.108,.147)*pt);
      float apron=smoothstep(.336,.78,mask.g+edge+.31*(mottle-.48)+.28*(coarse-.46));
      apron*=1.-smoothstep(43.,63.,pt.x+8.2*(mottle-.42)+3.1*scatter);
      path*=1.-smoothstep(17.,22.,pt.x)+smoothstep(23.,43.,pt.x);
      // Smooth fit through the midpoints of the measured cross-sections.
      // Tyre polish spreads and disappears as the lane fans out at Route 54.
      float z=pt.y-303.;
      float axis=12.4+z*z*(-.01614+z*(-.0000738+.00000788*z));
      float wheel=abs(abs(pt.x-axis)-.87);
      float traffic=1.-smoothstep(.08,.68+.24*coarse,wheel);
      traffic*=smoothstep(273.,281.,pt.y)*(1.-smoothstep(323.,332.,pt.y));
      vec3 dust=mix(vec3(.232,.171,.094),vec3(.392,.312,.194),coarse);
      float fringe=smoothstep(.56,.93,mask.r+.19*scatter);
      dust*=.76+.21*fringe+.133*traffic+.084*mottle;
      vec3 bed=mix(vec3(.045,.036,.027),vec3(.109,.091,.074),coarse);
      bed*=.54+.68*noise(pt*.61)+.26*mottle;
      float close=1.-smoothstep(.014,.067,length(fwidth(pt)));
      float grit=noise(pt*44.7);
      vec3 c=mix(bed,dust,path)*(.92+mix(.86,.43,path)*scatter+.17*fine);
      // At the main turnoff the same grey gravel continues around the
      // bend. Keep the older, warmer aggregate on the east spur.
      vec3 normal=normalize(N.y<0.?-N:N);
      if(pt.x<20.&&path>.0){
        float drive=(1.-smoothstep(16.,20.,pt.x))*path;
        float damp=coarse-.47;
        float dry=mottle-.46;
        float gritBed=farmSample(mat2(.256,-.162,.162,.256)*pt,.0);
        float sand=clamp(4.22*(grain-.25)+2.14*(gritBed-.25),-.76,1.16);
        vec3 stoneTint=mix(vec3(.217,.189,.152),vec3(.369,.302,.192),autumn);
        vec3 layer=stoneTint*clamp(.923+.59*sand+.185*traffic+.49*damp+.24*dry+.178*(fine-.46),.32,1.94);
        float relief=1.-smoothstep(7.,69.,length(vec2(-pt.x,pt.y)-cameraPosition.xz));
        if(relief>.0){
          vec2 stoneUV=pt*.155;
          float baseChip=farmSample(stoneUV,.0);
          vec2 slope=vec2(farmSample(stoneUV+vec2(.002,0.),.0),farmSample(stoneUV+vec2(0.,.002),.0))-baseChip;
          normal=normalize(normal+vec3(slope.x,0.,-slope.y)*2.61*drive*relief);
          layer*=1.+clamp(1.84*(baseChip-.257)+.12*(fine-.46),-.46,.49)*relief;
        }
        c=mix(c,layer*(.81+.19*fringe),drive);
      }
      c*=1.+close*(.57*(grit-.52)+.21*smoothstep(.78,.93,grit+.53*scatter));
      c*=.61+.39*smoothstep(274.,286.,pt.y+.94*coarse);
      float broken=smoothstep(.64,.86,.67*mottle+.61*coarse+.24*scatter);
      apron*=1.-.23*broken;
      if(path>.0)c=mix(c,entryTie(c,pt),smoothstep(.08,.88,path));
      vec3 light=surface(c,normal,.95);
      base=mix(base,light,max(apron,path));
    }
    return base*(1.-.61*shadow.x)*(1.-.57*shadow.y*lightMix.x);
  }
`

// Paint only legible shapes. KartaView 2855610/376 resolves the reverse of
// the give-way sign and the lower double post edge-on in the drone frames.
// Lettering and the small central emblems are below the source resolution.
export function entryPaint(c){
  const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const face=(color,...points)=>{
    c.fillStyle=color;c.beginPath()
    for(const p of points)c.lineTo(...p)
    c.fill()
  }
  fill('#ece9d8',500,176,86,110)
  fill('#1a4884',502,178,82,77)
  fill('#f8f6df',535,194,15,54)
  fill('#f2f1df',518,183,49,15)
  fill('#bd3325',521,186,43,9)
  fill('#b4673e',502,255,82,29)
  fill('#493c29',600,178,128,78)
  fill('#dbac3a',605,183,118,68)
  c.strokeStyle='#973124';c.lineWidth=5
  c.beginPath();c.arc(632,208,13,0,2*Math.PI);c.stroke()
  fill('#ddd9cf',680,275,82,92)
  fill('#866751',716,282,6,76)
  fill('#946d58',706,309,27,5)
  fill('#bd241f',495,289,99,84)
  face('#f0c52f',[514,301],[575,301],[544,352])
  fill('#efefdb',599,284,76,72)
  face('#254773',[605,297],[615,288],[670,288],[670,306],[615,306])
  fill('#34436b',601,343,72,10)
}

function stoneRow(b,ground,obstacle){
  const rand=random(34476920)
  const colors=[0x75685d,0x574f47,0x635950,0x7c7366,0x666266]
  for(const [e,n,w,d,h] of blocks){
    const y=ground.elevation(e,n),angle=rand()*Math.PI
    const color=colors[Math.floor(rand()*colors.length)]
    const count=5+Math.floor(rand()*3)
    const foot=[],rim=[],cap=[]
    const peak=[-e+w*(rand()-.5)*.62,y+h,n+d*(rand()-.5)*.72,0,0]
    for(let i=0;i<count;i++){
      const a=angle+(i+.29*rand())*2*Math.PI/count
      const x=w*Math.cos(a),z=d*Math.sin(a),r=.33+.56*rand()
      const base=ground.elevation(e+x,n+z)
      foot.push([-e-x*.91,Math.min(base,y)-.18,n+z*.91,0,0])
      rim.push([-e-x,Math.min(y+.49*h,base+h*(.62*rand()-.14)),n+z,0,0])
      cap.push([-e-x*r,y+h*(.54+.40*rand()),n+z*r,0,0])
    }
    for(let i=0;i<count;i++){
      const j=(i+1)%count
      b.facet([foot[i],rim[i],rim[j],foot[j]],color,.86,4)
      b.facet([rim[i],cap[i],cap[j],rim[j]],color,1.27,4)
      b.facet([cap[i],peak,cap[j]],color,1.18,4)
    }
    obstacle(e,n,2*w,2*d,y+h)
    // Slivers escaping onto both margins. Keep them below the stones'
    // contact envelope and retire them with the other small road chips.
    for(let i=0;i<4;i++){
      const p=e+(rand()>.49?1:-1)*w*(.89+.58*rand()),q=n+d*(2*rand()-1)
      const y=ground.elevation(p,q),r=.023+.11*rand()**2
      const edge=t=>[-p+r*Math.sin(t),y-.044,q+1.32*r*Math.cos(t),2,0]
      const top=[-p,y+.53*r,q,2,0]
      for(let j=0;j<4;j++)b.facet([edge(j*Math.PI/2),edge((j+1)*Math.PI/2),top],color,1.31,4)
    }
  }
}

export function entryFurniture(b,ground,obstacle,plate){
  stoneRow(b,ground,obstacle)
  for(const [i,[e,n,h,w,t,a,uv]] of plates.entries()){
    const c=Math.cos(a),s=Math.sin(a),y=ground.elevation(e,n)
    b.frame([-e,n],c,s,()=>{
      for(const x of i===4?[-.44*w,.44*w]:[0]){
        const base=ground.elevation(e-c*x,n+s*x)-.18
        b.tube(x,base,0,.029,.026,y+t-.043-base,i===3?0x474742:0x918f86,8)
      }
      if(i===3)b.slab(.073,y+.93,.051,.182,.226,.201,0x363331,2)
      plate(b,0,y+t-.5*h,-.073,w,h,uv,i===3?'yield':false)
    })
    obstacle(e,n,w,i===3?.52:.2,y+t,-c,s)
  }
}
