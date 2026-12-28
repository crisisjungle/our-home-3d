// Top of the south sacristy portal, looking east along the ambulatory.
// All relief coordinates use the March 2026 full height plate. Each
// point can project away from it independently of neighbouring mouldings.
import {S} from './vestry.json'
const {eye:[cx,cy,cz],plane,l,r,b,top,uv}=S
const mix=(x,y,t)=>x+(y-x)*t
const tau=Math.PI*2
export function unproject(x,y,d){
  const f=(d-cz)/(plane-cz)
  return [cx+(x-cx)*f,cy+(y-cy)*f,d]
}
export function upperPortal(k,m){
  const marble=0xd3bca6,bright=0xe0cab3,warm=0xba9b80
  const {point,rod}=m
  function tex(x,y,d,gain=1){
    const t=(plane-cz)/(d-cz)
    const s=cx+(x-cx)*t,v=cy+(y-cy)*t
    return [...point(x,y,d),
      uv[0]+(s-l)*uv[2]/(r-l),uv[1]+(v-b)*uv[3]/(top-b),gain]
  }
  // Fluted pilasters. Both offsets are measured to the front faces.
  // The upper part is not an extrusion all the way to the ashlar.
  function stem(x,d,rows,N,flutes,phase=0){
    k.grid('vestry',N,rows.length-1,(u,t)=>{
      const [y,h,a=h,gain=1,groove=0]=rows[Math.round(t*(rows.length-1))]
      const theta=(u-.5)*tau+phase,rad=1+groove*Math.cos(flutes*theta)
      const dx=h*Math.sin(theta)*rad
      const dz=a*Math.cos(theta)*rad
      // The back of a shaft can only be seen in a grazing view. Pull
      // the same marble around the edge; avoid sampling background wall.
      const depth=d+dz
      const colour=tex(x+dx*.91,y,d+Math.abs(dz),gain*(.82+.18*Math.cos(theta)))
      return [...point(x+dx,y,depth),...colour.slice(3)]
    })
  }
  function bud(x,y,d,angle,rise,reach,size,tone){
    // Undercut tip, then curl back in towards the ridge.
    const a=Math.sin(angle),b=Math.cos(angle)
    const stem=[[0,0],[.255,.22],[.671,.373],[.962,.616],[.982,.866],[.747,1]]
    const p=stem.map(([h,v])=>[x+a*h*reach,y+v*rise,d+b*h*reach])
    rod('stone',p,[.72,.79,.86,1.31,.98,.25].map(q=>q*size),tone,6)
    if(size>.014)for(const side of [-1,1]){
      const f=side*size*1.38
      rod('stone',[p[1],[p[2][0]+b*f,p[2][1],p[2][2]-a*f],
        [p[3][0]+b*f,p[3][1]+.004,p[3][2]-a*f],p[4]],[.17,.69,.87,.21].map(q=>q*size),bright,5)
    }
  }
  function turret(sign){
    const x=sign*.99-.004,d=.241
    stem(x,d,[
      [4.542,.123,.141],[4.645,.124,.151,1,.071],
      [5.304,.136,.158,1,.07],[5.365,.146,.168,1,.08],[5.429,.12,.138,.95,.08],
      [5.62,.114,.116,1,.12],[5.842,.125,.145,.93,.121],
      [5.942,.105,.116,1,.13],[6.002,.09,.096,.91,.124],
      [7.013,.062,.077,1,.13],[7.051,.091,.11,.94,.052],[7.086,.081,.089],
      [7.118,.046,.052],[7.201,.053,.055],[7.232,.085,.089],
      [7.278,.071,.07,1,.2],[7.34,.047,.049],[7.357,.023,.024]
    ],32,4)
    // Fine rolls follow the ribs of the square shaft. Head mouldings
    // are set at right angles to each other instead of painted chevrons.
    for(const theta of [0,Math.PI/2,-Math.PI/2,Math.PI]){
      const a=Math.cos(theta),b=Math.sin(theta)
      const at=(s,y,r)=>[x+b*r+a*s,y,d+a*r-b*s]
      const paths=[[5.328,5.65,.141,.091],[5.369,5.707,.139,.116],[5.394,5.755,.119,.128],
        [6.972,7.066,.082,.083],[7.01,7.107,.084,.098],[7.032,7.123,.083,.106]]
      for(const [foot,peak,w,r] of paths){
        rod('stone',[at(-w,foot,r),at(-w*.48,mix(foot,peak,.717),r+.009),
          at(0,peak,r),at(w*.48,mix(foot,peak,.717),r+.009),at(w,foot,r)],
          peak>7?.01:.0078,peak>7?warm:marble,6)
      }
      for(let j=0;j<3;j++){
        const off=(j-1)*.081
        rod('stone',[at(off,4.564,.11),at(off,5.327,.119),at(off*.64,5.503,.123)],.0074,marble,6)
      }
      rod('stone',[at(0,5.742,.136),at(0,6.033,.099),at(0,6.964,.075)],.0081,bright,6)
      // Ten ranks with large leafy consoles at the spring and summit.
      for(let j=0;j<10;j++){
        const h=5.858+j*.1139,r=.119-.00345*j
        bud(x+b*(r-.022),h,d+a*(r-.022),theta,.068,.035,.0124,marble)
      }
      for(const y of [5.392,5.553,5.708,5.797])bud(x+b*.115,y,d+a*.115,theta,.071,.036,.0141,bright)
      bud(x+b*.041,7.161,d+a*.041,theta,.124,.107,.025,marble)
    }
    const h=sign<0?7.439:7.493
    stem(x,d,[[7.282,.003],[7.294,.037,.049],[h-.076,sign<0?.05:.087,.07],[h-.036,.049,.065],[h,.004,.006]],12,4)
  }
  for(const s of [-1,1])turret(s)
  calvary(k,tex)
}
// Inverse rays for the working crop [690,0]–[1580,1300] of the full
// frame. Use the same projection on both sides of the kerf. Small
// undercuts are estimates between visible points of the profile.
function calvary(k,tex){
  const [f,ox,oy,lens]=S.lens,R=S.basis
  function at(x,y,d,gain){
    const u=((690+x*890/592)*664/2275-ox)/f,v=(y*1300/864*664/2275-oy)/f
    let a=1
    for(let i=0;i<3;i++)a=1/(1+lens*a*a*(u*u+v*v))
    const ray=i=>a*(u*R[i]-v*R[3+i])-R[6+i]
    const t=(d-cz)/ray(2)
    return tex(cx+ray(0)*t,cy+ray(1)*t,d,gain)
  }
  function curve(x,P){
    let i=1
    while(i<P.length-1&&x>P[i][0])i++
    const [a,h]=P[i-1],[b,k]=P[i]
    return mix(h,k,Math.max(0,Math.min(1,(x-a)/(b-a))))
  }
  const g=(x,w)=>Math.exp(-((x/w)**2))
  // Carve one continuous front, a narrower back and two bevelled sides.
  // The cut lines follow the stone outline, including the rearward fold
  // of each leaf. No edge stretches all the way back to the masonry.
  function form(N,M,rows,carve,back,shade=1){
    const t=rows[0][0],b=rows[rows.length-1][0]
    const L=rows.map(a=>[a[0],a[1]]),H=rows.map(a=>[a[0],a[2]])
    const vertex=(u,v,w=0)=>{
      const y=mix(b,t,v),a=curve(y,L),h=curve(y,H)
      const x=mix(a,h,u)
      const depth=mix(carve(x,y,u),back,w)
      const gain=typeof shade==='function'?shade(x,y,u):shade
      return at(x,y,depth,gain*(1-.31*w))
    }
    k.grid('vestry',N,M,(u,v)=>vertex(u,v))
    k.grid('vestry',2,M,(u,v)=>vertex(1-u,v,1))
    for(const edge of [0,1]){
      k.grid('vestry',1,M,(u,v)=>vertex(edge,v,edge?u:1-u))
      k.grid('vestry',N,1,(u,v)=>vertex(u,edge,edge?1-v:v))
    }
  }
  // The rectangular support behind the figures is visible in the
  // restored plate. It carries the incised lines of the nimbus.
  form(127,108,[[65,148,449],[329,143,453]],(x,y)=>{
    const q=x-299,s=q<0?-1:1,a=Math.abs(q)
    const stem=.039*g(q,20)
    const bar=.052*g(y-(121-q*.025),19)
    const end=.037*g(a-132,15)*g(y-120,23)
    const body=.077*g(q,27)*g(y-183,55)
    const head=.11*g(q+17,23)*g(y-113,22)
    const neck=.05*g(q,21)*g(y-142,22)
    const arm=.069*g(y-(160-.46*a),9.7)*g(a-62,78)+.061*g(a-113,9)*g(y-108,11)
    const legs=.073*g(Math.abs(q)-9,8.9)*g(y-272,46)
    const robe=.077*g(q,29)*g(y-220,20)
    const hem=.058*g(y-192-1.045*q,17)*g(q-62,39)
    const angel=.067*g(a-103,34)*g(y-202+s*4,46)+.046*g(a-112,14)*g(y-168,14)
    return .013+Math.max(bar+end,stem)+Math.max(body,head,neck,arm,legs,robe,hem,angel)
  },-.005,(x,y)=>.549+.328*g(x-298,143)*g(y-197,116))
  form(28,16,[[53,311,329],[61,287,330],[82,266,328],[107,272,319]],
    (x,y)=>.056+.034*g(x-290,22),.012,.87)
  // Small boss directly under the feet and tiered acanthus capital.
  form(58,72,[[304,284,311],[326,276,323],[336,263,326],[357,262,337],
    [374,265,331],[389,271,325],[406,269,325],[418,286,310]],
    (x,y,u)=>.141+(.096+.027*Math.cos(23*u+.22*y))*Math.sin(Math.PI*u)+.026*g(y-353,24),.069)
  form(95,77,[[396,264,321],[403,226,353],[423,217,372],[429,183,415],
    [445,175,427],[460,180,412],[471,188,410],[491,194,406],
    [502,219,375],[539,256,334],[557,260,332]],
    (x,y,u)=>.178+.066*Math.sin(Math.PI*u)+.069*g(y-463,45)
       +(.039*Math.sin(42*u+.044*y)+.026*Math.cos(y*.136))*g(y-453,48),.076,1.165)
  form(65,31,[[552,254,332],[575,220,369],[597,221,370],[613,225,364],
    [621,241,352],[629,253,341]],(x,y,u)=>.197+.159*(1-Math.abs(u-.5)*1.3)
      +.024*g(y-570,6)+.022*Math.sin(37*u)*g(y-606,18),.068)
  form(27,46,[[605,274,321],[625,265,324],[756,259,328],[819,246,337]],
    (x,y,u)=>.201+.084*(1-Math.abs(u-.5)*1.4),.032)
  for(const side of [-1,1]){
    const rows=[[674,339,418],[693,328,417],[707,326,410],
      [723,327,424],[747,331,419],[761,329,373],[791,326,362]]
    form(44,45,side>0?rows:rows.map(([y,x,r])=>[y,592-r,592-x]),
      (x,y,u)=>.21+.083*g(y-718,32)+.042*Math.sin(u*18+.057*y)*g(y-709,36),.074)
  }
}
