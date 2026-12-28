import * as T from 'three'
import {smooth} from './tracks.js'

function lines(ctx,text,x,y,px,space,color,family='KirkKai'){
  ctx.font=px+'px '+family
  ctx.fillStyle=color;ctx.textBaseline='alphabetic'
  for(const ch of text){
     ctx.fillText(ch,x,y)
     x+=ctx.measureText(ch).width+space
  }
}
async function kai(){
 const face=new FontFace('KirkKai','local("KaitiSC-Regular"), local("Kaiti SC Regular"), local("STKaiti"), local("KaiTi")')
 document.fonts.add(await face.load())
 await document.fonts.load('95px KirkKai','冰岛教会山四季')
}
function inscription(cue,w){
 const credit=!!cue.credit
 const width=credit?1800:1444,height=406
 const scale=Math.max(.875,w*2/3840)
 const sheet=document.createElement('canvas')
 sheet.width=Math.round(width*scale);sheet.height=Math.round(height*scale)
 const g=sheet.getContext('2d')
 g.scale(scale,scale)
 const ivory='#fffaf0',gold='#f9e6be'
 g.shadowColor='rgba(4,8,13,.92)';g.shadowBlur=8*scale;g.shadowOffsetY=2*scale
 if(credit){
   // Single line in the reflection, with a little less tracking in the
   // Western text so the version and name can be read in one glance.
   const chars=Array.from(cue.credit)
   g.font='96px KirkKai'
   const western=ch=>/[a-zA-Z.0-9]/.test(ch)
   const widthOf=(ch,i)=>g.measureText(ch).width+(i===chars.length-1?0:western(ch)&&western(chars[i+1])?3:12)
   const steps=chars.map(widthOf)
   let x=(width-steps.reduce((sum,value)=>sum+value,0))*.5
   chars.forEach((ch,i)=>{lines(g,ch,x,height/2+34,96,0,ivory);x+=steps[i]})
 }else{
   // Slight graduated shade behind the small letters on sunlit roofs.
   g.save();g.shadowColor='transparent'
   g.translate(548,214);g.scale(1,.307)
   const shade=g.createRadialGradient(0,0,40,0,0,564)
   shade.addColorStop(0,'rgba(4,9,15,.44)');shade.addColorStop(.56,'rgba(4,9,15,.31)')
   shade.addColorStop(1,'rgba(4,9,15,0)')
   g.fillStyle=shade;g.fillRect(-590,-590,1180,1180);g.restore()
   lines(g,cue.where,210,205,97,14.7,ivory)
   lines(g,cue.name,215,286,44,7,gold,'Baskerville, "Times New Roman", serif')
 }
 const ink=new T.CanvasTexture(sheet)
 ink.minFilter=T.LinearMipmapLinearFilter
 const tx=credit?.5-width/7680:(cue.left??.065)-210/3840
 return {ink,rect:[tx,cue.bottom-height/4320,width/3840,height/2160],lod:Math.max(0,Math.log2(3840*scale/w))}
}
function plate(cue,w){
 if(cue.credit||!cue.season&&!cue.title)return inscription(cue,w)
 const title=!!cue.title
 const width=title?1620:1444,height=title?638:482
 const plate=document.createElement('canvas')
 const scale=Math.max(.875,w*2/3840)
 plate.width=Math.round(width*scale);plate.height=Math.round(height*scale)
 const g=plate.getContext('2d')
 g.scale(scale,scale)
 const ivory='#fffaf0',gold='#f9e6be'
 // Let the field show through the titles. No opaque panel or fixed bar.
 const x=276,y=height/2
 g.save()
 g.translate(x+(title?476:391),y+5)
 g.scale(1,title?.383:.308)
 const grad=g.createRadialGradient(0,0,35,0,0,title?722:574)
 grad.addColorStop(0,'rgba(7,13,18,.28)');grad.addColorStop(.52,'rgba(7,13,18,.205)')
 grad.addColorStop(1,'rgba(7,13,18,0)')
 g.fillStyle=grad;g.fillRect(-800,-800,1600,1600)
 g.restore()
 g.shadowColor='rgba(5,13,21,.87)'
 g.shadowBlur=6.5*scale;g.shadowOffsetY=2*scale
 if(title){
    lines(g,cue.title,x,y+42,161,36,ivory)
    lines(g,cue.where,x+12,y+146,62,11.5,gold)
 }else{
    lines(g,cue.season,x,y+58,163,0,ivory)
    g.fillStyle=gold;g.fillRect(x+217,y-71,2.6,142)
    lines(g,cue.where,x+271,y+2,87,13.5,ivory)
    lines(g,cue.name,x+277,y+68,40,7.2,gold,'Baskerville, "Times New Roman", serif')
 }
 const ink=new T.CanvasTexture(plate)
 ink.minFilter=T.LinearMipmapLinearFilter
 const tx=(cue.left??.065)-x/3840,ty=(cue.bottom??.129)-height/4320
 return {ink,rect:[tx,ty,width/3840,height/2160],lod:Math.max(0,Math.log2(3840*scale/w))}
}
export async function subtitles(w){
 await kai()
 const plates=new Map()
 return {paint(s){
    const cue=s.caption
    if(!cue)return
    const t=s.t,start=cue.in??.22,end=cue.out??s.duration-.16
    const alpha=smooth(start,start+(cue.rise??.66),t)*(1-smooth(end-(cue.fall??.63),end,t))
    if(alpha<.0001)return
    const key=JSON.stringify(cue)
    if(!plates.has(key))plates.set(key,plate(cue,w))
    const {ink,rect,lod}=plates.get(key)
    s.ink=ink;s.alpha=alpha;s.rect=rect;s.lod=lod
 }}
}
