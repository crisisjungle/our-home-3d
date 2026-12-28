// Front, side and ends of the two existing grilles. Santa Tecla has open
// scrolls above the top rail, Santa Prassede has a continuous row of knobs.
// Nuovi Annali, p. 200, figures 6a and 6b, and the frontal views on pp. 196,199.
import {both,mix} from './stonework.js'
import {bronze} from './bronze.js'
const iron=0x2f2725,steel=0x493934,brass=0xab7950,high=0xba9370
export function enclosure(a,half,d,base,top,prassede=false){
  const {block,k,point,lathe,oval}=a
  const scale=(top-base)/1.485
  const H=h=>base+scale*h
  const post=(x,z,cross)=>{
    block(x-.032,x+.032,H(.305),H(1.224),z-.032,z+.032,steel,'iron')
    block(x-.059,x+.059,H(.034),H(.346),z-.061,z+.061,steel,'iron')
    lathe(x,z,[[H(.314),.072],[H(.37),.034],[H(.424),.064],[H(.499),.039],
      [H(.549),.048],[H(.597),.024],[H(.931),.045],[H(.969),.095],[H(1.09),.065],
      [H(1.163),.062],[H(1.214),.09]],iron,'iron',7)
    if(!cross)bronze(a,x,z,H,cross,prassede)
    else{
      oval(x+.091*cross,H(1.061),z,.029,.047,.036,brass,'gold',7,5)
      for(const s of both)k.rib('gold',[[0,.893],[.054,.957],[.071,1.088],[.039,1.146]].map(
        ([r,h])=>point(x+.093*cross,H(h),z+r*s)),.011,high,5)
    }
    lathe(x,z,[[H(1.264),.068],[H(1.287),.058],[H(1.302),.029],[H(1.319),.031],
      [H(1.37),.051],[H(1.422),.061],[H(1.451),.044],[H(1.459),.021],
      [H(1.472),.028],[H(1.485),.002]],brass,'gold',8)
  }
  function run(x0,z0,x1,z1,count,cross=0){
    const X=t=>mix(x0,x1,t),Z=t=>mix(z0,z1,t)
    const width=Math.hypot(x1-x0,z1-z0)
    const pos=(r,h,off=0)=>point(X(r/width)+off*cross,H(h),Z(r/width)+(cross?0:off))
    const horizontal=(y,Y,f,c,key='iron')=>block(Math.min(x0,x1)-f,Math.max(x0,x1)+f,H(y),H(Y),Math.min(z0,z1)-f,Math.max(z0,z1)+f,c,key)
    horizontal(0,.061,.059,steel)
    horizontal(.058,.08,.046,brass,'gold')
    horizontal(.348,.395,.048,iron)
    horizontal(.392,.414,.049,brass,'gold')
    horizontal(1.16,1.254,.052,iron)
    horizontal(1.246,1.283,.067,brass,'gold')
    const pitch=width/count
    for(let j=0;j<count;j++){
      if(!cross||j)post(X(j/count),Z(j/count),cross)
      const divisions=prassede?7:9
      for(let m=1;m<divisions;m++){
        const u=(j+m/divisions)/count
        const r=m===4&&!cross&&j===2?.021:.011
        lathe(X(u),Z(u),[[H(.404),r*2],[H(.439),r*1.36],[H(.476),r*1.57],[H(.505),r],
          [H(1.117),r],[H(1.139),r*2.04],[H(1.167),r*1.68]],steel,'iron',5)
      }
      if(prassede){
        // The inside of each rail has paired curls beneath the rivets.
        // Contrary to Santa Tecla's guard, none of them projects above it.
        for(let m=1;m<divisions;m++){
          const off=pitch*(j+m/divisions)
          for(const sign of both){
            const path=[[0,1.049],[.015,1.101],[.041,1.126],[.04,1.157],[.023,1.163],[.019,1.137]]
            k.rib('iron',path.map(([r,h])=>pos(off+sign*r,h,.007)),.0053,steel,4)
          }
          const c=(off+pitch*.5/divisions)/width
          oval(X(c)+cross*.049,H(1.205),Z(c)+(cross?0:.048),.016,.016,.016,high,'gold',6,4)
        }
      }
      // Flat scrollwork made from bent iron strip. Both edges move
      // around the same bend as the craftsman's flat bar.
      function scroll(axis,H0,direction,up){
        const pts=up?[[.002,0],[.024,.048],[.048,.072],[.058,.105],[.042,.122],[.023,.114],[.034,.098]]:
          [[0,0],[.021,.052],[.047,.071],[.048,.104],[.026,.115],[.013,.099],[.026,.094]]
        k.grid('iron',pts.length-1,1,(u,v)=>{
          const i=Math.round(u*(pts.length-1))
          const [x,y]=pts[i],l=pts[Math.max(0,i-1)],r=pts[Math.min(i+1,pts.length-1)]
          const f=(v-.5)*.014/Math.hypot(r[1]-l[1],r[0]-l[0])
          return [...pos(axis+direction*(x+f*(l[1]-r[1])),H0+y+f*(r[0]-l[0]),.008),u,v]
        },steel)
      }
      const curls=prassede?3:4
      for(let m=0;m<curls;m++){
        const c=pitch*(j+(m+.5)/curls)
        const x=X(c/width),z=Z(c/width)
        lathe(x,z,[[H(.075),.015],[H(.154),.022],[H(.205),.043],[H(.241),.034],
          [H(.266),.016],[H(.354),.013]],brass,'gold',5)
        for(const sign of both){
          scroll(c+sign*.033,.082,sign,false)
          scroll(c+sign*.038,.215,sign,true)
        }
        if(prassede){
          for(const ratio of [-.5,.5]){
            const t=(j+(2*m+1.5+ratio)/7)/count
            lathe(X(t),Z(t),[[H(1.271),.022],[H(1.331),.012],[H(1.38),.031],
              [H(1.417),.023],[H(1.435),.002]],brass,'gold',6)
          }
        }else{
          lathe(x,z,[[H(1.274),.03],[H(1.34),.011],[H(1.37),.022],[H(1.435),.007],[H(1.465),.001]],steel,'iron',5)
          for(const sign of both)scroll(c,1.292,sign,true)
        }
      }
    }
    post(x1,z1,cross)
  }
  run(-half,d,half,d,5)
  for(const s of both)run(s*half,d,s*half,1.026,2,s)
}
