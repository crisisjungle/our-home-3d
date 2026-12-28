import {mortar,pale,slate,terracotta,green,dye} from './frame.js'

function crown552(b,s){
  const {f,shape,edge,belt,light,panel}=s
  // The old city envelope simplified the seven steps to one triangle.
  // The painted outer face in A10 continues into the pair of dormers.
  shape([[28.23,0,9.96],[30.062,0,9.96],[30.062,3.014,7.96],
    [32.642,3.014,7.96],[32.642,3.767,7.294],[33.523,3.767,7.294],
    [33.523,4.554,6.546],[34.715,4.554,6.546],[34.715,4.975,6.268],[35.39,4.975,6.268]],-.421)
  for(const [y,a,c] of [[32.642,2.947,3.804],[32.642,7.25,8.03],[33.523,3.72,4.592],
      [33.523,6.506,7.341],[34.715,4.512,5.021],[34.715,6.22,6.607],[35.39,4.916,6.341]]){
    belt(a,c,y-.18,.155,.113)
    const count=Math.ceil((c-a)/.204)
    for(let j=0;j<count;j++){
      const u=a+(j+.5)*(c-a)/count
      b.line('work',f(u,y+.004,.137),f(u,y-.095,-.49),.061,8,terracotta)
    }
  }
  light(5.43,30.092,31.481,1.338,.105,.166)
  b.rail('work',Array.from({length:13},(_,i)=>{
    const t=Math.PI*i/12
    return f(5.437+.75*Math.cos(t),31.482+.347*Math.sin(t),.101)
  }),.078,7,mortar)
  b.prism('work',f,4.596,6.254,29.675,29.784,.032,.411,slate)
  edge(5.378,30.078,31.589,.074,.097)
  for(const u of [1.53,7.98]){
    const w=u<5?1.486:1.447
    // Two separate shallow tiled hoods and curved dark openings.
    const frame=[[u,28.362,.14],[u+w,28.362,.14],[u+w,28.989,-.112],[u,28.989,-.112]]
    s.face(...frame)
    panel(u,u+w,29.04,29.953,.084)
    for(let i=0;i<7;i++){
      const t=u+.086+i*(w-.167)/6
      b.line('work',f(t,28.412,.164),f(t,28.978,.095),.039,6,terracotta)
    }
    b.rail('work',Array.from({length:17},(_,i)=>{
      const t=Math.PI*i/16
      return f(u+w*.5+w*.452*Math.cos(t),29.475+.169*Math.sin(t),.172)
    }),.03,5,mortar)
  }
  for(const u of [1.163,9.507]){
    const [x,z]=f.plan(u,-.04)
    b.prism('work',f,u-.265,u+.253,29.906,30.38,-.38,.129,mortar)
    b.lathe('work',x,30.38,z,[[0,.305],[.163,.27],[.384,.179],[.498,.316],[.675,.196],
         [.812,.102],[1.05,.086],[1.12,.145],[1.263,0]],8,dye(slate,.577))
  }
  belt(1.5,9.4,28.221,.153,.123)
}

function curl(s,a,b,y0,y1,steps=12){
  const q=[]
  for(let i=0;i<=steps;i++){
    const u=i/steps,h=u*u*(3-2*u)
    q.push([y0+(y1-y0)*u,a[0]+(b[0]-a[0])*h,a[1]+(b[1]-a[1])*h])
  }
  return q
}
function crown551(b,s){
  const {f,shape,belt,edge,light,rake}=s
  const A=[1.418,13.517],B=[2.462,12.537],C=[3.095,11.981],D=[4.307,10.694]
  shape([[27.62,-.027,14.385],[28.375,-.027,14.385],[28.375,...A],
    ...curl(s,A,B,28.377,30.713),[31.56,...B],
    [31.56,...C],...curl(s,C,D,31.561,33.839),[34.427,...D],
    [34.919,3.883,11.118],[35.25,3.837,11.167],[36.608,6.973,8.059]],-.533)
  // Broken pediment and its iron cross. The upper left and right
  // volutes are visible in the winter view and on the tower plate.
  belt(-.078,14.517,27.745,.624,.378)
  belt(2.063,12.879,31.153,.423,.31)
  for(const x of [2.375,4.288,10.124,12.08])edge(x,28.31,31.252,.436,.108)
  for(const x of [4.378,10.118])edge(x,31.522,34.523,.466,.096)
  for(const [x,y,r]of [[3.794,32.357,.697],[11.264,32.318,.691],
       [1.928,28.989,.48],[12.972,29.007,.487]]){
    b.ring('work',f,x,y,.091,r,.038,28,mortar)
    b.ring('work',f,x,y,.139,r*.84,.027,22,pale)
  }
  light(6.688,28.398,29.569,.833,.091,.113)
  light(8.349,28.387,29.57,.768,.082,.113)
  belt(3.875,11.126,34.445,.534,.332)
  rake(3.805,35.219,7.496,36.855,11.217,.469,.318,.453)
  for(const [u,y,r]of [[.969,28.31,.315],[13.927,28.31,.315],[2.776,31.56,.29],[12.328,31.56,.29]]){
    b.prism('work',f,u-r,u+r,y,y+.444,-.379,.168,mortar)
    b.prism('work',f,u-r-.079,u+r+.079,y+.427,y+.534,-.446,.226,green)
    s.orb(u,y+.519,r*.523,.242,-.049,green)
    b.line('iron',f(u,y+.732,-.08),f(u,y+1.156,-.08),.029,7)
    b.line('iron',f(u-.088,y+1.016,-.08),f(u+.088,y+1.016,-.08),.019,7)
  }
  const x=7.518
  b.prism('work',f,x-.367,x+.367,35.56,36.156,-.519,.142,pale)
  s.orb(x,36.002,.218,.712,-.135,dye(slate,.771))
  b.line('iron',f(x,36.593,-.125),f(x,37.926,-.125),.026,8)
  b.line('iron',f(x-.279,37.462,-.125),f(x+.279,37.462,-.125),.022,7)
  b.ring('iron',f,x,37.449,-.125,.182,.014,23)
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4
    b.line('iron',f(x+.151*Math.cos(a),37.45+.151*Math.sin(a),-.125),
      f(x+.282*Math.cos(a),37.45+.282*Math.sin(a),-.125),.011,5)
  }
}

function crown550(b,s){
  const {f,shape,belt,edge,rake,oval,vase}=s
  const A=[1.965,10.132],B=[2.576,9.253]
  shape([[26.32,0,f.w],[28.239,0,f.w],[28.239,...A],...curl(s,A,B,28.24,29.614),
      [31.747,...B],[32.15,2.329,9.659],[33.871,5.944,6.111]],-.479)
  belt(.04,12.481,26.112,.769,.41)
  for(const u of [.04,9.997])belt(u,u+2.165,28.054,.205,.219)
  for(const u of [2.548,8.746])edge(u,28.255,31.925,.492,.142)
  rake(2.465,26.731,5.974,28.378,9.668,.643,.472)
  rake(2.231,32.113,5.988,33.913,9.698,.465,.317)
  // Narrow tiled rake in the foreground of V90. Its face is
  // a shallow course, the rolls running down from the small apex.
  for(const end of [2.231,9.698]){
    const y=u=>33.913+(32.113-33.913)*(u-5.988)/(end-5.988)
    for(let j=0;j<5;j++){
      const d=.317-j*.2
      const shade=[.184,.042,.019]
      b.line('work',f(5.988,33.951,d),f(end,32.151,d),.106,7,shade)
      for(let k=1;k<12;k++){
        const u=5.988+(end-5.988)*k/12
        const v=u+(end-5.988)*.011
        b.line('work',f(u,y(u)+.038,d),f(v,y(v)+.038,d),.112,7,dye(shade,1.255))
      }
    }
  }
  oval(5.987,30.073,.613,.802,.088,.057)
  for(const u of [.428,11.516])vase(u,28.212,1.364,.29)
  for(const u of [3.195,8.416]){
    const [x,z]=f.plan(u,-.227)
    b.post('work',x,z,.197,27.631,28.033,10,greyTint)
  }
}
const greyTint=[.252,.237,.206]
function crown549(b,s){
  const {f,shape,belt,edge,light,rake,orb}=s
  const A=[1.468,10.222],B=[2.623,9.257]
  shape([[25.4,0,f.w],[26.563,0,f.w],[26.563,...A],...curl(s,A,B,26.564,27.742),
    [28.824,...B],[29.18,2.176,9.503],[30.957,5.835,6.119]],-.426)
  belt(.014,10.772,25.143,.47,.357)
  belt(.42,10.677,26.474,.132,.117)
  light(5.181,26.885,27.966,.676,.095,.13)
  light(6.512,26.844,27.966,.696,.095,.13)
  edge(3.143,26.552,29.019,.447,.122)
  edge(8.214,26.552,29.019,.437,.122)
  rake(2.155,29.182,5.929,30.992,9.543,.351,.261)
  for(const [u,y,r,h] of [[1.023,26.558,.192,.568],[10.096,26.5,.2,.57],
      [2.966,29.447,.147,.532],[8.546,29.518,.139,.489],[5.778,30.91,.166,.551]]){
    orb(u,y,r,h,.012,dye(slate,1.56))
  }
}

function crown548(b,s){
  const {f,shape,belt,oval,rake,vase}=s
  shape([[24.732,0,f.w],[25.228,0,f.w]],-.421)
  // Side wings carry stone urns and continue behind the sloped
  // tympanum. Keep the central attic wall in front of both wings.
  b.prism('work',f,.044,12.033,24.934,27.049,-.477,-.206,dye(s.tint,.975))
  shape([[24.761,0,f.w,.018],[25.276,0,f.w,.018],[28.927,6.008,6.214,.018]],-.236)
  belt(-.04,12.317,24.745,.396,.291)
  rake(-.004,25.269,6.134,29.012,12.276,.49,.307)
  oval(5.954,26.785,.378,.573,.055,.041)
  vase(.537,26.984,1.432,.267)
  vase(11.057,26.99,1.429,.269)
}
export const crowns=[crown552,crown551,crown550,crown549,crown548]
