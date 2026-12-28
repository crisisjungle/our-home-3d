import * as T from 'three'

// One locally typeset texture for the surfaces and the detached spray. Keep
// the same character indices in all passes so a strand can break into type.
export function letters(){
  const sheet=document.createElement('canvas')
  sheet.width=256;sheet.height=384
  const ctx=sheet.getContext('2d')
  const glyphs='01010123456789ABCDEF{}[]<>/|+*=:-?%#@~^&01abcdefxyz0123456789();'
  ctx.fillStyle='#fff'
  ctx.font='bold 39px Menlo, Consolas, monospace'
  ctx.textAlign='center'
  for(let i=0;i<64;i++){
    const ch=glyphs[i],m=ctx.measureText(ch)
    const shift=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
    ctx.fillText(ch,(i%8+.5)*32,((i>>3)+.5)*48+shift,26)
  }
  const font=new T.CanvasTexture(sheet)
  font.minFilter=T.LinearMipmapLinearFilter
  return font
}

export const type=/*glsl*/`
uniform sampler2D letters;
float dice(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1197,.0973));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
}
float letter(float index,vec2 local,float lod){
  vec2 tile=vec2(mod(index,8.),7.-floor(index*.125));
  return textureLod(letters,(tile+clamp(local,.045,.955))*.125,clamp(lod,0.,2.95)).a;
}
`
