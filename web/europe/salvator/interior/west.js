import {A,P,E,pi,sides,colour as C,line,mix} from './kit.js'
import {grille} from './grille.js'
import west from '../model.json'

function pane(k,f,axis,h,width,height,paired){
  const brown=0x4f3b2a
  const half=width*.5
  f.wall(axis,h-.128,.061,width+.246,height+.218,.162,C.shade)
  f.wall(axis,h-.057,.146,width+.131,height+.115,.076,brown)
  const count=paired?2:1
  for(let i=0;i<count;i++){
    const x=axis+(i-(count-1)*.5)*width/count
    for(let row=0;row<3;row++){
      k.patch('frontGlass',2,2,(u,v)=>[
        ...f.pt(x+(u-.5)*width/count,h+height*(row+v)/3,.19),u,v
      ],0xe7d5b7,true)
    }
    f.wall(x,h,.199,.052,height,.041,C.dark)
  }
  for(const s of sides)f.wall(axis+s*half,h,.198,.087,height,.139,C.dark)
  f.wall(axis,h+height*.5,.211,width,.072,.073,brown)
  if(paired)f.wall(axis,h,.204,.122,height,.159,C.dark)
  f.wall(axis,h-.162,.206,width+.418,.152,.459,C.ivory)
  k.emitter(f,axis,h+height*.5,.237,width*height*.404)
}

function doorway(k,f,axis,r,spring){
  const brown=0x5e402a,reed=0x433023
  const arc=t=>[-r*Math.cos(pi*t),spring+r*Math.sin(pi*t)]
  for(const s of sides){
    const x=axis+s*r*.5
    f.wall(x,.011,.067,r-.013,spring-.007,.188,brown)
    f.wall(axis+s*(r+.092),0,.097,.178,spring+.073,.239,C.cream)
    f.wall(axis+s*(r+.101),spring-.127,.163,.242,.137,.214,C.ivory)
    for(const sign of sides)f.wall(x+sign*(r*.5-.066),.061,.167,.119,spring-.111,.057,reed)
    for(let j=0;j<3;j++){
      const y=spring*j/3
      f.wall(x,y+.041,.162,r-.049,.092,.072,reed)
      f.rect('rail',x,y+.068,.203,r-.116,.067,0xd4b591)
    }
    f.wall(axis+s*.122,1.137,.218,.067,.197,.049,C.bronze)
  }
  k.sheet(28,1,(u,v)=>{
    const [x,y]=arc(u)
    return f.pt(axis+x,mix(spring,y,v),.162)
  },brown)
  f.wall(axis,spring-.079,.182,2*r,.129,.079,reed)
  for(const [w,depth,radius,c]of [[.021,.169,.059,C.cream],[.126,.183,.036,C.ivory]]){
    f.curve(27,t=>[axis-(r+w)*Math.cos(pi*t),spring+(r+w)*Math.sin(pi*t),depth],radius,c)
  }
  f.wall(axis,0,.251,2*r+.197,.107,.573,C.sill)
}

function narthex(k){
  const wall=k.frame(.148,0,-E)
  wall.wall(0,-.114,-.313,2*P.outer+.68,19.115,.619,C.ivory)
  // Follow the rear of the three external portals. The lower windows
  // look into the entrance arcade. Their screens are intentionally dim.
  pane(k,wall,0,13.572-7.221,2.767,1.913,true)
  pane(k,wall,0,19.452-7.221,2.047,2.393,true)
  doorway(k,wall,0,west.gate,west.door-7.221)
  for(const s of sides){
    const x=west.doorAxis*s
    pane(k,wall,x,11.65-7.221,1.737,2.469,false)
    doorway(k,wall,x,west.sideGate,10.113-7.221)
    wall.wall(s*4.872,0,.246,.718,5.125,.684,C.lime)
    for(const [y,w,h]of [[.081,.927,.274],[1.213,.832,.132],[4.407,.987,.124]]){
      wall.wall(s*4.872,y,.277,w,h,.817,C.cream)
    }
    wall.rect('limestone',s*4.872,.285,.605,.713,4.122)
  }
  // The rib intersections beneath the gallery are visible from both
  // aisles, from the iron doors and through the open centre of the nave.
  const point=(u,v)=>{
    const x=Math.min(1,Math.abs(2*u-1)),z=Math.min(1,Math.abs(2*v-1))
    const h=Math.max(3.621*Math.sqrt(1-z*z),3.261*Math.sqrt(1-x*x))
    return [mix(.141,A[0]-.487,u),4.407+h,9.668*(v-.5),u,v,.88+.122*h/3.621]
  }
  k.patch('crossRibs',28,32,point)
  for(const s of sides){
    k.rib(line(42,t=>point(t,s<0?t:1-t).slice(0,3)),.062,C.ivory)
    k.rib(line(42,t=>point(s<0?.052:.954,t).slice(0,3)),.083,C.ivory)
  }
}

export function westEnd(k){
  narthex(k)
  grille(k)
}
