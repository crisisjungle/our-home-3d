import * as T from 'three'
import {cord} from './gardens.js'
import {roadside} from './road-profile.js'
import {random} from '../outside-art.js'
import {entryPaint,entryFurniture} from './farm-entry.js'
import {exitPoint,exitMarker} from './parking-plan.js'
import {signRows,roadStart,trailPaint,trailFurniture} from './trail-sign.js'

// The two blue panels and the warning triangle are drawn locally. No pixels
// from the road survey, external fonts or network requests enter the scene.
// Ground tests build the same sign geometry in Node, without a GPU texture.
export function signPaint(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=signRows
  const c=canvas.getContext('2d'),white='#f5f6ec'
  trailPaint(c)
  c.translate(0,roadStart)
  c.fillStyle='#12458b';c.fillRect(0,0,768,154)
  c.strokeStyle='#bfd3de';c.lineWidth=3;c.strokeRect(7,7,754,140)
  c.fillStyle=white;c.font='bold 104px Arial, sans-serif'
  c.textAlign='center'
  c.fillText('Kirkjufellsá',384,111,687)
  c.fillStyle='#0862ab';c.fillRect(0,176,208,208)
  c.strokeStyle=white;c.lineWidth=5;c.strokeRect(4,180,200,200)
  c.beginPath();c.arc(104,280,88,0,2*Math.PI);c.lineWidth=10;c.stroke()
  c.fillStyle=white;c.font='bold 108px Arial, sans-serif';c.fillText('50',104,318)
  entryPaint(c)
  c.translate(240,180)
  c.fillStyle='#c61e1a';c.fillRect(0,0,237,204)
  c.fillStyle='#ffda31';c.beginPath()
  c.moveTo(118,47);c.lineTo(197,182);c.lineTo(40,182);c.fill()
  c.fillStyle='#191f21';c.beginPath();c.arc(118,83,10,0,2*Math.PI);c.fill()
  c.strokeStyle=c.fillStyle;c.lineJoin=c.lineCap='round'
  const stroke=(w,...pts)=>{
    c.lineWidth=w;c.beginPath()
    for(const [x,y] of pts)c.lineTo(x,y)
    c.stroke()
  }
  stroke(9,[94,165],[108,141],[118,125],[149,164])
  stroke(16,[118,124],[113,101])
  stroke(8,[95,133],[103,111],[113,100],[126,112],[143,121])
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

// Local x increases towards the left of an eastbound driver. Only the
// approach face carries lettering. Give the reverse its metal return lip.
function plate(b,x,y,z,width,height,rectangle,triangle=false){
  const [u,v,w,h]=rectangle
  const inverted=triangle==='yield'
  const corners=inverted?[[.5,1],[1,0],[0,0]]:triangle?[[0,1],[1,1],[.5,0]]:[[0,1],[1,1],[1,0],[0,0]]
  const face=corners.map(([a,d])=>[x+width*(.5-a),y+height*(.5-d),z])
  const back=face.map(([X,Y,Z])=>[X,Y,Z+.025])
  b.facet(face.map((p,i)=>[...p,(u+w*corners[i][0])/768,1-(roadStart+v+h*corners[i][1])/signRows]),0xffffff,1,5)
  b.facet(back.map(p=>[...p,0,0]).reverse(),0x717878,.87,2)
  for(let i=0;i<face.length;i++){
    const j=(i+1)%face.length
    b.quad(face[i],face[j],back[j],back[i],0x6d716e,.93,1,1,2)
  }
  for(const dy of [-.28,.23]){
    const span=triangle?width*(.47+(inverted?dy:-dy)):width
    b.slab(x,y+dy*height,z+.036,span*.92,.029,.025,0x8c8d87,2)
  }
}

export function riverSign(b,r,base,top,u){
  b.tube(r,base-.26,u,.036,.032,top-base+.39,0x89908a,10)
  for(const dy of [-.06,.051])b.slab(r,top+dy,u-.032,.084,.026,.081,0x63635e,2)
  plate(b,r+.553,top,u-.084,1.023,.205,[1,1,766,152])
}

// Hollow yellow blade with a sloping head and inset reflector. The rear
// gets its own patch so the post also reads from the opposite direction.
export function delineator(b,side,x,y,z,h,lean=0){
  const ring=[[-.052,-.015],[.029,-.021],[.053,-.01],[.053,.01],[.029,.021],[-.052,.015]]
  const foot=ring.map(([r,u])=>[x+side*r,y-.2,z+u])
  const tip=ring.map(([r,u])=>[x+side*(r+lean),y+h+.52*r,z+u])
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length
    b.quad(foot[i],foot[j],tip[j],tip[i],0xffbf15,.94,1,1,3)
  }
  b.facet(tip.map(p=>[...p,0,0]),0xffdb43,1,3)
  for(const k of [-1,1]){
    const down=k===side?.041:.134
    const p=(r,f)=>[x+side*(r+lean*(1-(down+f)/(h+.2))),y+h+.48*r-down-f,z+k*.022]
    b.quad(p(-.043,0),p(.04,0),p(.04,.083),p(-.043,.083),0xf6f0d7,1.19,1,1,3)
  }
}

// KartaView 2855610 (Kjarrval, June 2019), frames 348–376, 379–391,
// 397 and 402–406. Interpolate the unseen posts between identified pairs.
// Leave clear gaps at the farm drive, lay-by and parking entrances.
export function approachPosts(b,obstacle,ground){
  entryFurniture(b,ground,obstacle,plate)
  trailFurniture(b,ground,obstacle,plate,delineator)
  // Parking exit on the south side. The triangle on the far side at
  // Hálsaból faces the opposite direction and is a separate object.
  {
    const [e,n]=exitPoint(...exitMarker),y=ground.elevation(e,n)
    const c=Math.cos(.468),s=Math.sin(.468)
    b.frame([-e,n],c,s,()=>{
      b.tube(0,y-.213,0,.033,.028,2.554,0x919695,10)
      plate(b,0,y+2.075,-.061,.662,.575,[497,291,95,80],'yield')
    })
    obstacle(e,n,.682,.19,y+2.363,-c,s)
  }
  const rnd=random(4311)
  for(const t of [-1163,-1111.02,-1058.3,-1002,-948.4,-895.1,-843,-788,-739,-687,
    -634,-581,-527,-435.7,-387.3,-336,-284,-239,-189,-141,-97,-51.4,40,90,
    // East of the bridge: approximate spacing and phase from KartaView
    // 2855610 frames 413–462. Skip the open faces of the three turnouts.
    128,179,229,280,330,379,421,472,519.5,567.5,619.5,665.5,716,766,
    817.5,868.2,916.5,964.5,1014,1065.5,1112.5]){
    for(const side of [-1,1]){
      const offset=t===-1111.02?(side>0?3.871:4.312):4.03+.2*rnd()
      const [e,n,c,s]=roadside(t,side*offset)
      const y=ground.elevation(e,n)
      const h=.897+.073*rnd()
      const lean=t===-1111.02&&side<0?.086:0
      b.frame([-e,n],c,s,()=>delineator(b,side,0,y,0,h,lean))
      obstacle(e,n,.14,.13,y+h+.03)
    }
  }
  // Pedestrians and advisory speed on one pole, downhill towards the old
  // pull-off. The sequence predates the present car park west of here.
  const e=47.94,n=250.43,y=ground.elevation(e,n)
  const [,,c,s]=roadside(-456,0)
  b.frame([-e,n],c,s,()=>{
    b.tube(0,y-.25,0,.035,.029,2.104,0x959995,9)
    plate(b,0,y+1.503,-.077,.498,.498,[1,177,206,206])
    plate(b,0,y+2.004,-.077,.55,.474,[240,180,236,203],true)
  })
  obstacle(e,n,.59,.131,y+2.252,-c,s)
}

// Wire lines turn away from the road at the stock entrances. Leave the
// mapped trail, parking junction and Mýrar gate open. The long runs and
// their end posts are estimated from the oblique ground views.
export function pastureFence(b,ground,obstacle,wires){
  const rnd=random(4369)
  const add=wires?.add??((...args)=>cord(b,...args))
  function run(points){
    const posts=[]
    for(let i=1;i<points.length;i++){
      const [e,n]=points[i-1],[E,N]=points[i]
      const count=Math.ceil(Math.hypot(E-e,N-n)/4.42)
      for(let j=i===1?0:1;j<=count;j++){
        const x=e+(E-e)*j/count,z=n+(N-n)*j/count
        const y=ground.elevation(x,z)
        const end=!j||j===count
        const r=end?.067:.03+.01*rnd(),h=1.01+.107*rnd()
        b.tube(-x,y-.17,z,r,.89*r,h+.17,end?0xa38b6b:0xd2c09d,6,rnd())
        obstacle(x,z,r*2,r*2,y+h)
        posts.push({x,y,z,lift:0})
      }
    }
    const sag=.029,top=.903
    // Raise the lower ties together at each post where a ridge would
    // otherwise break a span. Preserve the top wire and the post heights.
    for(let i=1;i<posts.length;i++){
      const a=posts[i-1],b=posts[i]
      for(let j=1;j<24;j++){
        const t=j/24,h=ground.elevation(a.x+t*(b.x-a.x),a.z+t*(b.z-a.z))
        const lift=h+.044-a.y-t*(b.y-a.y)-.23+4*sag*t*(1-t)
        a.lift=Math.max(a.lift,lift)
        b.lift=Math.max(b.lift,lift)
      }
    }
    for(let i=1;i<posts.length;i++){
      const a=posts[i-1],b=posts[i]
      for(const height of [.23,.45,.69,top]){
        const tie=p=>[-p.x,p.y+height+p.lift*(top-height)/(top-.23),p.z]
        add(tie(a),tie(b),.0039,0x685f4f,sag)
      }
      for(const t of [.25,.5,.75]){
        const x=-a.x+t*(a.x-b.x),z=a.z+t*(b.z-a.z)
        const y=a.y+t*(b.y-a.y)-4*sag*t*(1-t)
        add([x,y+.23+a.lift+t*(b.lift-a.lift),z],[x,y+top,z],.0025,0x736952)
      }
    }
  }
  run([[-605.27,574.47],[-533.1,536.2],[-451.7,487.4],[-388.7,444.2]])
  run([[-585,589.1],[-519.2,557.4],[-481.1,532.8],[-413.9,487.4],[-366.4,454.4],
    [-319.9,421.6],[-272.3,394.7]])
  run([[-372.8,434.1],[-328.9,402.8],[-275.8,369.5]])
  run([[-252.6,381.8],[-230.6,368.6],[-180.6,347.2]])
  run([[-250.7,361.13],[-217.6,344.52],[-172.7,320.1]])
  run([[32,282],[67.4,273.7],[99.9,267.6],[147,234.3],[192.4,214],[236.3,174]])
  run([[45,237],[74.4,226.6],[112.8,207],[156.7,188.3],[193.8,169.2]])
}
