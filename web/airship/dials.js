import * as T from 'three'

// The moving parts are real needles, rims, switches and a banking drum.
// Only ink, graduation lines and the luminous readouts are painted on glass.
const tau=2*Math.PI
const pale='#ffe7b0',gold='#e8b36f',cyan='#93ebdb',red='#ff7253'
function plate(width,height){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  const ctx=c.getContext('2d')
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return {ctx,tex}
}
function ink(ctx,weight,size,tint,text,x,y){
  ctx.fillStyle=tint
  ctx.font=weight+' '+size+'px "Avenir Next", "PingFang SC", system-ui, sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(text,x,y)
}
function line(ctx,tint,width,...path){
  ctx.beginPath()
  for(let i=0;i<path.length;i+=2)ctx.lineTo(path[i],path[i+1])
  ctx.lineWidth=width;ctx.strokeStyle=tint;ctx.stroke()
}
function arc(ctx,tint,width,r,a=0,b=tau){
  ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.lineWidth=width;ctx.strokeStyle=tint;ctx.stroke()
}
export const needleAngle=x=>(.76-1.52*T.MathUtils.clamp(x,0,1))*Math.PI
export function scalePlate(label,units,max,steps,tint,warning){
  const {ctx,tex}=plate(512,512)
  ctx.translate(256,256)
  const fill=ctx.createRadialGradient(0,54,16,0,4,256)
  fill.addColorStop(0,'#284143');fill.addColorStop(.78,'#12272c');fill.addColorStop(1,'#061116')
  ctx.fillStyle=fill;ctx.fillRect(-256,-256,512,512)
  arc(ctx,'#aa8758',3,237)
  const angle=f=>-needleAngle(f)-Math.PI/2
  arc(ctx,tint,6,221,angle(0),angle(warning))
  if(warning<1)arc(ctx,red,6,221,angle(warning),angle(1))
  for(let i=0;i<=steps*5;i++){
    const v=i/(steps*5),a=angle(v),s=Math.sin(a),c=Math.cos(a)
    const r=i%5===0?183:202
    line(ctx,v>warning?red:pale,r===183?6:3,c*r,s*r,213*c,213*s)
    if(i%5===0)ink(ctx,600,31,pale,''+Math.round(v*max),c*153,s*153)
  }
  ink(ctx,600,32,tint,label,0,-70)
  ink(ctx,500,26,pale,units,0,66)
  arc(ctx,'#8e774e',2,110,1.2,1.94)
  line(ctx,gold,3,-61,187,-10,187,0,176,10,187,61,187)
  ink(ctx,600,19,gold,'Q F   •   0 1',0,210)
  return tex
}

export function attitude(){
  const {ctx,tex}=plate(384,384)
  let previous=''
  function update(roll,pitch){
    const key=Math.round(roll*330)+' '+Math.round(pitch*315)
    if(previous===key)return
    previous=key
    ctx.save()
    ctx.translate(192,192)
    ctx.save()
    ctx.rotate(roll);ctx.translate(0,-pitch*257)
    const fill=ctx.createLinearGradient(0,-192,0,192)
    fill.addColorStop(0,'#0d4058');fill.addColorStop(.494,'#62b5c9')
    fill.addColorStop(.503,'#b6663d');fill.addColorStop(1,'#412120')
    ctx.fillStyle=fill;ctx.fillRect(-320,-320,640,640)
    line(ctx,'#ffffdd',5,-270,0,270,0)
    for(let i=-6;i<=6;i++){
      if(!i)continue
      const w=i%2?25:50
      line(ctx,pale,3,-w,23*i,w,23*i)
      if(w===50)for(const s of [-1,1])ink(ctx,600,16,pale,String(5*Math.abs(i)),s*69,23*i)
    }
    ctx.restore()
    const shade=ctx.createRadialGradient(0,0,72,0,0,193)
    shade.addColorStop(0,'#12171800');shade.addColorStop(.83,'#111b2360');shade.addColorStop(1,'#071318ee')
    ctx.fillStyle=shade;ctx.fillRect(-192,-192,384,384)
    arc(ctx,'#112328',20,181)
    for(let i=-8;i<=8;i++){
      const a=i*Math.PI/18,c=Math.cos(a),s=Math.sin(a),r=i%3?167:155
      line(ctx,pale,i%3?3:5,r*s,-r*c,179*s,-179*c)
    }
    ctx.rotate(roll)
    line(ctx,'#ffce6e',7,-11,-135,0,-154,11,-135,-11,-135)
    ctx.rotate(-roll)
    for(const s of [-1,1]){
      line(ctx,'#242425',17,116*s,0,46*s,0,24*s,15)
      line(ctx,'#ffd67a',8,116*s,0,46*s,0,24*s,15)
    }
    arc(ctx,'#161a20',16,8);arc(ctx,'#ffcd5c',7,8)
    ctx.restore()
    tex.needsUpdate=true
  }
  update(0,0)
  return {tex,update}
}

export function headingTape(){
  const {ctx,tex}=plate(768,100)
  const labels=['N','NE','E','SE','S','SW','W','NW']
  let previous=''
  function update(bearing){
    const degree=Math.round(bearing)%360
    if(previous===degree)return
    previous=degree
    ctx.fillStyle='#0a2024';ctx.fillRect(0,0,768,100)
    for(let i=Math.floor(degree/5)*5-65;i<degree+65;i+=5){
      const x=384+(i-degree)*6.42,n=(i+360)%360
      const tint=n===0?red:n%45?gold:pale
      line(ctx,tint,n%15?3:5,x,90,x,n%15?76:65)
      if(!(n%15))ink(ctx,700,n%45?24:37,tint,n%45?''+n:labels[n/45],x,38)
    }
    for(let k=0;k<2;k++){
      const v=k*768,g=ctx.createLinearGradient(v,0,v+(k?-104:104),0)
      g.addColorStop(0,'#061313f0');g.addColorStop(1,'#06131300')
      ctx.fillStyle=g;ctx.fillRect(0,0,768,100)
    }
    line(ctx,red,6,372,99,384,73,396,99)
    tex.needsUpdate=true
  }
  update(0)
  return {tex,update}
}

export function readout(){
  const left=plate(352,96),right=plate(352,96)
  function show(display,n,unit,tint){
    const {ctx,tex}=display
    if(display.value===n)return
    display.value=n
    ctx.fillStyle='#08181e';ctx.fillRect(0,0,352,96)
    ink(ctx,600,79,tint,String(n),147,52)
    ink(ctx,600,42,tint,unit,286,61)
    tex.needsUpdate=true
  }
  function update(speed,height){
    show(left,Math.round(speed),'m/s',cyan)
    show(right,Math.round(height),'m',pale)
  }
  update(0,0)
  return {speed:left.tex,height:right.tex,update}
}
