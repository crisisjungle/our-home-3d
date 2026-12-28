// Piazzetta del Foro di Traiano, measured relative to the door of Loreto.
// The two axes turn with the church. The monument and Ulpia share their own
// alignment. All heights are metres relative to the present day pavement.
import * as THREE from 'three'
import { Carving, PI, TAU, assemble, tex, ivory, cream, ash, coal, shadow } from './stonework.js'
import { palazzi } from './insula.js'
import { pit } from './pit.js'
import { strata, remains, repairs, corniceFrieze, restoredTop, shaftMaterial } from './ulpia.js'
import { relief } from './carved-relief.js'

const bounds=[-127,-54,121,122]
const datum=-5.1
const orientation=-.2135
const pair=[-1,1],metal=0x333d3d,marble=0xd3c6ae,darkMetal=0x3d504b
const pillarFinish=tex('granite')
const capitals=tex('capitalT')
const colX=-28.05,colZ=31.75

// Excavation profile and fence lines from the recorded retaining walls.
// Triangulate the entire concave floor, including both recessed corners.
function excavation(b,far){
  const verts=pit.map(([x,z])=>new THREE.Vector2(x,z))
  const faces=THREE.ShapeUtils.triangulateShape(verts,[])
  strata(b,faces,pit,datum,far)
  const finish=tex('wallT',0xdbb4a2,([,y,u])=>[u*1.15,y*.83])
  for(let i=0;i<pit.length;i++){
    const [x,z]=pit[i],[u,v]=pit[(i+1)%pit.length]
    const angle=Math.atan2(-(u-x),v-z),w=Math.hypot(u-x,v-z)
    b.frame((x+u)/2,(z+v)/2,angle,()=>{
      b.wall(0,datum-.2,0,w+.03,.2-datum,finish)
      b.box(0,.035,0,.4,.17,w+.11,0x958c80)
      for(const s of pair)b.wall(.012*s,-1.26,0,w,.994,tex('retaining',0xffffff,([,y,z])=>[z/3.95,(y+1.26)]))
      if(far)return
      b.box(0,1.04,0,.071,.093,w+.13,metal)
      b.close(()=>{
        const n=Math.max(1,Math.round(w/2.55))
        for(let j=0;j<n;j++){
          const p=(j/n-.5)*w,q=p+w/n
          b.box(0,.55,p,.112,1.09,.112,metal)
          b.box(0,.81,p,.157,.071,.157,metal)
          b.box(0,1.127,p,.153,.095,.154,metal)
          b.bead(0,1.194,p,.078,metal,5,.103)
          for(const s of pair)b.beam([0,.57+s*.358,p],[0,.57-s*.358,q],.046,metal,.054,[1,0,0])
        }
        b.box(0,.23,0,.07,.075,w+.09,metal)
        b.box(0,.916,0,.07,.049,w+.09,metal)
      })
    })
  }
  // The Colonna terrace and the thresholds between the two colonnades.
  b.frame(colX,colZ,orientation,()=>{
    for(let i=0;i<4;i++){
      b.box(0,datum-.067+i*.035,0,15.27-i*1.28,.17,16.49-i*1.61,i%2?0x978f83:0xb4ac9d)
    }
    b.close(()=>{
      for(let i=-4;i<=4;i++){
        b.box(0,datum+.142,i*1.044,9.69,.018,.046,0x938578)
        b.box(i*1.044,datum+.141,0,.046,.017,10.99,0x938578)
      }
    })
  })
  if(far)return
  // The two large brick archways beneath the cross street are separate
  // from the smaller blind recesses along the full curve of the retaining
  // wall. The older Isola photographs and the 2023 restoration differ.
  const passage=(p,r,spring)=>{
    const m=tex('archT',0xe1d6c6)
    b.wall(-.035,datum,p,r*2.57,spring+r+.482,m,1.076)
    b.ring(-.093,datum+spring,p,r+.258,r+.27,.255,.085,0xb48764,24,0,PI)
    for(const k of pair)b.box(-.16,datum+spring*.5,p+k*(r+.126),.213,spring,.228,0xb9896a)
    b.close(()=>{
      for(let i=0;i<25;i++){
        const a=(i+.569)*PI/25
        const at=t=>[-.186,datum+spring+t*Math.sin(a),p+t*Math.cos(a)]
        b.beam(at(r),at(r+.242),.026,limestoneJoint,.067,[1,0,0])
      }
    },2)
  }
  const limestoneJoint=0x967258
  for(let i=3;i<27;i++){
    const [x,z]=pit[i],[u,v]=pit[i+1]
    const length=Math.hypot(u-x,v-z)
    b.frame((x+u)/2,(z+v)/2,Math.atan2(-(u-x),v-z),()=>{
      if(i===22){
        passage(-16.197,2.364,1.733)
        passage(4.764,2.444,1.713)
        for(const p of [-23.416,-8.324,13.477,21.488])b.wall(-.02,datum,p,3.047,3.835,tex('sundialT',0xc2b7a8))
      }else if(length>4.06&&i!==25){
        const n=Math.round(length/(i<18?6.19:8.977))
        for(let j=0;j<n;j++){
          const r=i<18?1.344:1.231,p=length*((j+.5)/n-.5)
          b.wall(-.064,datum,p,r*2,.815,0x493b31)
          b.disc(-.069,datum+.815,p,r,r,0x564a3f,14,0,PI)
          b.ring(-.076,datum+.815,p,r+.243,r+.243,.233,.158,0x9a7862,14,0,PI)
          for(const k of pair)b.box(-.137,datum+.426,p+k*(r+.12),.243,.884,.216,0x9a7862)
        }
      }
      if(length>4.06&&i!==22){
        const n=Math.ceil(length/4.589),step=length/n
        for(let j=0;j<n;j++)b.wall(-.041,-1.78,(j+.5-n/2)*step,step,.971,tex('railingU'))
      }
      b.box(-.073,-.647,0,.139,.174,length,0x8e6d55)
    })
  }
}

// OSM way centres, ordered west to east along each row. Surviving shaft
// heights were read from the historical and recent site views. The four
// complete southern columns were reassembled under three upper shafts.
const north=[
  [-58.289,14.165,6.17],[-57.132,19.493,7.06],[-56.034,24.789,7.16],
  [-55.143,29.767,7.68],[-53.915,34.917,7.87],[-52.868,40.026,8.03],
  [-51.491,45.204,7.49],[-50.330,50.266,7.17],[-49.248,55.497,7.37],[-47.605,60.766,8.24],
]
const south=[
  [-84.207,19.908,8.56],[-83.191,25.263,8.91],[-82.015,30.121,9.67],
  [-80.767,35.338,10.17],[-79.617,40.446,10.53],[-78.685,45.652,10.48],
  [-77.381,50.848,12.16],[-76.210,55.915,12.16],[-75.128,61.146,12.16],[-73.841,66.281,12.16],
]
function ruinColumn(b,x,z,y,h,complete,far,id,upper=false){
  const r=upper?.396:.596
  b.frame(x,z,orientation,()=>{
    b.box(0,y+.141,0,2.7*r,.292,2.7*r,marble)
    if(!far)b.lathe(0,0,[[y+.27,1.31*r],[y+.36,1.36*r],[y+.45,1.24*r],[y+.58,1.15*r],[y+.68,1.19*r],[y+.78,r]],marble,14)
    if(h<.96)return
    const bottom=y+(far?.26:.72),top=y+h-(complete?1.19:0)
    if(top<=bottom)return
    const body=upper?tex('granite',0xedf1ff,([x,y,z],j)=>[.5+x+z*.22,j<2?.06:.92]):id<16?shaftMaterial:pillarFinish
    b.cylinder(0,0,bottom,top,r,body,far?6:16,r*.877)
    if(far)return
    // Restored masonry inserts and contrasting basalt/stone bands.
    b.close(()=>{
      repairs(b,id,y,h-(complete?1.2:0),r)
      if(complete){
        b.lathe(0,0,[[top-.04,r],[top+.05,1.1*r],[top+.26,1.22*r],[top+.87,1.49*r,upper?capitals:restoredTop],[top+1.02,1.54*r],[top+1.11,1.47*r]],marble,12)
        b.box(0,top+1.088,0,2.69*r,.189,2.69*r,cream)
        b.around(0,0,1.3*r,8,()=>{
          b.bead(0,top+.76,0,r*.235,marble,6,r*.43)
        })
      }else{
        b.cylinder(.064,0,top,top+.12,r*.7,0x978876,7,.39*r)
      }
    })
  })
}
function ulpia(b,far){
  let id=0
  remains(b,datum,far)
  for(const row of [north,south]){
    for(const [x,z,h]of row){
      const y=h>12?.93:0
      ruinColumn(b,x,z,datum+y,h,h>12,far,id++)
    }
  }
  // Additional fragment, OSM 997422792, beyond the full northern row.
  ruinColumn(b,-85.4625,14.6225,datum,5.3,false,far,20)
  const [x,z]=south[6],[u,v]=south[9],w=Math.hypot(x-u,z-v)
  b.frame((x+u)/2,(z+v)/2,Math.atan2(x-u,v-z),()=>{
    const y=datum+13.09
    b.box(0,y+.92,0,1.63,1.86,w+1.97,0xdad3c6)
    for(const [dy,d,h,m]of [[.16,1.92,.32,cream],[.46,1.82,.13,marble],[1.32,1.96,.14,cream],[1.69,2.04,.19,ash],[1.89,2.29,.27,cream],[2.12,2.06,.21,ivory]]){
      b.box(0,y+dy,0,d,h,w+d,m)
    }
    b.close(()=>{
      if(far)return
      for(const s of pair){
        for(let j=0;j<51;j++)b.box(s*.995,y+1.496,(j-25)*.339,.13,.238,.166,ivory)
      }
    })
    if(!far)for(const k of pair){
      b.frame(0,0,k===1?0:PI,()=>b.wall(-1.171,y+.197,0,w+1.962,1.812,tex('ulpiaBeam')))
    }
    b.box(0,y+2.48,w/6,1.72,.63,w*.667+1.32,cream)
    if(!far)corniceFrieze(b,y,w)
    for(let j=0;j<3;j++){
      ruinColumn(b,0,w*((1+j)/3-.5),y+2.79,8.43,true,far,21+j,true)
    }
  })
}

// Four overlapping photographic sectors. The azimuth of true north here
// is 28.3 degrees measured from the longitudinal axis of Loreto. The
// rectified shafts keep the camera's tangential foreshortening at the edges.
function historiatedShaft(b,y,far){
  const shaftHeight=26.92,base=3.695/2,tip=3.20/2,n=far?4:20
  const sides=['reliefN','reliefE','reliefS','reliefW']
  // Approximate a daylight albedo under the renderer lights. The western
  // and southern photographs carry a strong tree shadow over the first
  // four bands. Adjust vertex reflectance, leaving each photograph intact.
  const finishes=[0xa8c6ff,0xe6edff,0xe6ebff,0xd3e5ff]
  const row=(angle,t)=>{
    const r=base+(tip-base)*t
    return [Math.cos(angle)*r,y+shaftHeight*t,Math.sin(angle)*r]
  }
  for(let j=0;j<4;j++){
    const a=.494+j*PI/2
    const low=far?[0,1]:[0,.134,.157,.175,.185,.195,.206,.217,.249,.49,.71,1]
    for(let i=0;i<n;i++){
      const p=(i/n-.5)*PI/2,q=p+PI/(2*n)
      const u=.5-Math.sin(p)*.46,v=.5-Math.sin(q)*.46
      for(let k=0;k<low.length-1;k++){
        const t=low[k],s=low[k+1]
        const m=(t+s)*.5
        const shadowed=j>1&&m<(j===2?.207:.189)
        const gain=shadowed?Math.min(8.6,8.4-(m-.145)*78):
          j===0?5.16-m*1.95:j===1?3.21-m*.99:1.53
        const mat=tex(sides[j],shadowed?0xffedd6:finishes[j])
        b.surface([row(a+p,t),row(a+q,t),row(a+q,s),row(a+p,s)],mat,[[u,t],[v,t],[v,s],[u,s]],gain)
      }
    }
  }
  if(far)return
  // The raised margin between consecutive turns is small but casts a
  // readable edge when seen obliquely. The frieze widens toward the top.
  b.close(()=>{
    const turns=23,steps=32*turns
    const groove=(t,d)=>{
      const f=.828*t+.172*t*t,p=row(-t*TAU*turns,f)
      return [p[0]*1.008,p[1]+d,p[2]*1.008]
    }
    for(let i=0;i<steps;i++){
      const p=i/steps,q=(i+1)/steps
      b.surface([groove(p,0),groove(q,0),groove(q,.022),groove(p,.022)],0x9c8e75)
    }
  })
}
function peter(b,y,far){
  // The actual image has sky on three sides. Trace the projected cloak,
  // face, sleeve and book independently and close the bronze on the rear.
  const back=0x354342
  if(far){
    b.lathe(0,0,[[y,.577],[y+1.43,.626],[y+2.3,.78],[y+2.84,.264]],back,7)
    b.bead(0,y+3.08,0,.278,back,6,.342)
    b.beam([0,y+2.193,0],[-.32,y+2.78,-1.852],.362,back,.348)
    return
  }
  const bronze=(rows,x=0,d=.49,bright=2.81)=>relief(b,tex('pietro',0xf8e6c8),[266,222],rows,[x,y,0],[157,186],.0194,d,back,bright,.992)
  bronze([[49,149,168],[56,145,182],[61,136,186],[74,130,186],[89,119,207],[101,111,209],[119,107,211],[127,105,209],[144,97,207],[165,97,212],[177,97,212],[188,99,219]])
  bronze([[17,148,166],[22,141,171],[34,138,175],[45,143,173],[52,149,168],[59,146,171]],-.177,.326,3.64)
  bronze([[98,78,84],[104,74,117],[116,79,116],[142,85,114],[165,96,112],[183,97,109]],-.067,.228)
  bronze([[81,42,52],[87,39,61],[95,49,68],[107,57,77],[113,69,76]],-.153,.162)
  bronze([[52,186,198],[58,180,205],[65,177,209],[77,187,221],[89,181,229],[97,192,235],[103,194,214],[117,206,214]],-.39,.277)
  b.bead(.081,y+3.015,0,.284,back,12,.339)
  for(const k of pair){
    b.beam([.228,y+.068,k*.719],[.297,y+1.799,k*.573],.088,0x293936,.147)
    b.beam([.306,y+.137,k*.31],[.447,y+2.121,k*.147],.139,0x304041,.125)
  }
  b.ring(.119,y+3.016,0,.533,.518,.053,.112,darkMetal,32)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    b.beam([.092,y+3.016,0],[.092,y+3.016+.516*Math.sin(a),.529*Math.cos(a)],.052,back,.078,[1,0,0])
  }
  for(const k of pair){
    b.ring(-.338,y+1.868+k*.066,-1.69,.134,.169,.039,.041,darkMetal,12)
    b.beam([-.356,y+1.913,-1.729],[-.354,y+2.125+k*.15,-2.616],.053,darkMetal,.056)
    b.box(-.341,y+2.191+k*.149,-2.508,.079,.145,.092,darkMetal)
  }
  b.box(-.243,y+1.818,.864,.343,.397,.472,0x2d3533)
}
function trajanColumn(b,far){
  const top=datum+5.29,y=top+1.685
  b.frame(colX,colZ,orientation,()=>{
    // Inscription faces the Basilica Ulpia on the ancient SE face.
    b.box(0,datum+.725,0,6.13,1.17,6.16,marble)
    b.box(0,datum+2.74,0,5.41,3.3,5.42,marble)
    b.box(0,top-.433,0,5.74,.873,5.74,marble)
    b.box(0,top-.93,0,6.18,.284,6.18,cream)
    if(!far){
      b.around(0,0,2.728,4,i=>{
        if(i===2){
          b.wall(-.01,datum+1.44,0,1.43,1.39,coal)
          b.wall(-.016,datum+2.81,0,4.48,1.54,tex('senatus'))
          for(const s of pair)b.wall(-.012,datum+1.4,1.671*s,1.9,1.37,tex('trophy'))
        }else b.wall(-.01,datum+1.16,0,5.46,3.26,tex(i?'dacia':'trophy'))
      })
      for(const h of [1.05,1.22,4.07,4.31,5.1])b.box(0,datum+h,0,5.92,.104,5.92,cream)
    }
    b.box(0,top+.435,0,4.88,.87,4.88,cream)
    b.lathe(0,0,[[top+.87,2.16],[top+1.04,2.33],[top+1.29,2.38,tex('torus')],[top+1.52,2.18,tex('torus')],[y,1.89]],marble,far?12:36)
    b.close(()=>{
      if(far)return
      b.around(0,0,2.82,4,()=>{
        b.box(0,top+.735,0,.041,.043,5.66,metal)
        b.box(0,top+.226,0,.045,.042,5.66,metal)
        for(let i=-3;i<=3;i++)b.box(0,top+.425,i*.94,.061,.921,.054,metal)
      })
    })
  })
  b.frame(colX,colZ,0,()=>historiatedShaft(b,y,far))
  b.frame(colX,colZ,orientation,()=>{
    const shaft=y+26.92,deck=shaft+1.16
    b.lathe(0,0,[[shaft,1.6],[shaft+.143,1.69],[shaft+.17,1.84],[shaft+.47,2.016],[shaft+.56,2.04]],marble,far?12:32)
    b.box(0,deck-.325,0,4.34,.65,4.34,cream)
    if(!far){
      b.around(0,0,2.18,4,i=>{
        if(i===2)b.wall(0,deck-.62,0,4.33,.54,tex('abacus'))
        b.box(0,deck+.963,0,.048,.068,4.38,metal)
        for(let j=0;j<7;j++)b.box(0,deck+.48,(j-3.5)*.623,.04,.97,.044,metal)
      })
      b.around(0,0,1.858,36,i=>{
        b.bead(0,shaft+.302,0,.132,cream,6,.284)
        b.box(-.076,shaft+.298,.14,.131,.419,.034,ash)
      })
    }
    const summit=datum+38.402
    b.lathe(0,0,[[deck,1.35],[deck+.26,1.52],[deck+1.73,1.39],[deck+1.87,1.51],[deck+2.05,1.49],[deck+2.78,1.19],[summit-.11,.71],[summit,.83]],marble,far?8:24)
    peter(b,summit,far)
  })
}

// Tree positions correspond to the surviving line west of the excavation.
// Crown heights, spreads and branch angles follow the public street views.
const crowns=[
  [-29.4,-3.9,17.46,5.82],[-29.5,2.7,17.95,5.57],[-33.6,7.2,16.93,5.46],
  [-38.4,.2,16.86,5.06],[-47.4,2.9,15.82,4.66],[-53.3,9.1,8.21,3.36],
  [-56.4,2.9,13.41,4.08],[-66.4,3.6,13.84,4.78],[-70,12.9,13.72,3.87],
  [-78.4,2,14.59,4.42],[-82.7,11.1,13.43,3.84],[-89.8,-2.3,15.03,4.79],
  [-93.3,4,14.76,4.55],[-102.6,1.8,15.32,4.61],[-112.7,5.6,14.93,4.57],
]
function umbrella(b,x,z,h,r,index,far){
  b.frame(x,z,index*2.49,()=>{
    const trunkMat=tex('trunk',0xe0d0bc)
    const branch=h-5.92,shift=.37*Math.sin(index+.8)
    b.cylinder(0,0,-.2,branch,.257,trunkMat,far?5:9,.176)
    if(!far){
      b.cylinder(0,0,0,.21,.37,trunkMat,8,.257)
      b.close(()=>{
        for(let i=0;i<7;i++){
          const a=i*TAU/7+index*.713
          const d=(.54+.09*Math.sin(i*2.334))*r
          const x1=d*Math.cos(a),z1=d*Math.sin(a)
          const elbow=[x1*.58,branch+.94+i*.125,z1*.58]
          const tip=[x1,h-2.35,z1]
          b.beam([0,branch-1.89+i*.35,0],elbow,.201,trunkMat,.216)
          b.beam(elbow,tip,.118,trunkMat,.147)
          b.beam(elbow,[x1-.72*Math.sin(a),h-2.59,z1+.72*Math.cos(a)],.092,trunkMat,.124)
        }
      })
    }
    const needles1=tex('needles',0xdbe0c3)
    const needles2=tex('pine',0xe0edd7)
    const n=far?8:18
    const point=(j,k)=>{
      const f=k/(far?3:6),a=TAU*j/n
      const variation=Math.sin(a*5+index)+.87*Math.cos(a*7-index)
      const crown=r*(.99+.059*variation)
      const spread=[.082,.76,.963,.99,.916,.704,.113][far?k*2:k]
      return [shift+Math.cos(a)*crown*spread, h-r*(.841-.821*f)+.174*variation, Math.sin(a)*crown*spread]
    }
    for(let j=0;j<n;j++){
      const q=far?3:6
      for(let k=0;k<q;k++){
        const t=k/q,u=(k+1)/q,p=j*5/n,c=(j+1)*5/n
        b.surface([point(j,k),point(j+1,k),point(j+1,k+1),point(j,k+1)],
          k<q*.39?needles2:needles1,[[p,t*2],[c,t*2],[c,u*2],[p,u*2]],1.94+t*2.3)
      }
      b.surface([[shift,h,0],point(j,q),point(j+1,q)],needles1,null,3.28)
    }
    if(!far)b.close(()=>{
      for(let i=0;i<14;i++){
        const a=i*2.43,t=.76+.21*Math.cos(i*1.33)
        b.bead(shift+r*.71*Math.cos(a),h-(.49+.098*Math.sin(i*.63))*r,r*.71*Math.sin(a),r*.32*t,needles1,6,r*.286*t)
      }
    })
  })
}
export async function forum(){
  const b=new Carving()
  const build=far=>{
    excavation(b,far)
    ulpia(b,far)
    trajanColumn(b,far)
    palazzi(b,far)
    crowns.forEach((tree,i)=>umbrella(b,...tree,i,far))
  }
  build(false)
  b.distant(()=>build(true))
  const monument=await assemble(b,null,'图拉真广场 · 图拉真柱与乌尔皮亚大殿遗址',bounds)
  function approach(x,z){
    // Do not treat the tree canopy as a solid volume at pedestrian height.
    if(z< -11||z>18||x> -21)return null
    let cover=false
    for(const [tx,tz,h,r]of crowns){
      const d=(tx-x)**2+(tz-z)**2
      if(d<.47**2)return null
      if(d<(r+1.2)**2)cover=true
    }
    return cover?0:null
  }
  return {...monument,id:'loreto',bounds,approach}
}
