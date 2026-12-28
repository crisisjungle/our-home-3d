// Paired beams on the imposts. Fit to the luminous centres in frames
// 69, 70, 73, 81, 82 and to the physical height of the two cornices.
// The mounting hardware is obscured in the direct view.
// Registered centres in scripts/europe/organ/register.json. Positions
// are absolute here, whereas the survey used X = 112 as its origin.
export const organLights=[[107.5885,23.9906,11.5477],[116.2515,24.0931,11.3552]]
// Smaller lights at the corners of the ledges. The two to the right
// survive even in Zairon's longer exposures. The interior ends of the
// brackets disappear behind the cornice.
export const sideLights=[[108.197,24.07,10.839],[115.205,24.04,10.277],
  [117.29,24.07,10.975],[117.966,24.04,10.607]]
export function readingLights(k){
  alongWindow(k)
  for(const [x,y,z] of organLights){
    const dark=0x5c5447
    const shelf=x<112?22.997:23.485
    k.box('iron',x,shelf,z-.483,.145,.044,.535,dark)
    k.rib('iron',[[x,shelf,z-.212],[x,y,z-.212]],.044,dark,8)
    k.rib('iron',[[x,y+.134,z-.226],[x,y,z]],.147,dark,12)
    k.rib('lit',[[x,y-.008,z+.025],[x,y,z]],.119,0xfff6dc,12)
    k.grid('lit',12,7,(a,b)=>{
      const t=a*Math.PI*2,s=(b-.5)*Math.PI,r=.109*Math.cos(s)
      return [x+r*Math.cos(t),y+.108*Math.sin(s),z+r*Math.sin(t),a,b,4.1]
    })
  }
  for(const [x,y,z]of sideLights){
    const mid=x<112?107.2:116.8,start=mid+(x-mid)*.904,shelf=x<112?22.989:23.462
    k.rib('iron',[[start,shelf-.12,z-.181],[x,y+.021,z-.108]],.022,0x494844,7)
    k.rib('iron',[[x,y+.06,z-.139],[x,y,z]],.082,0x383832,10)
    k.rib('lit',[[x,y,z],[x,y-.01,z+.017]],.056,0xfffef2,10)
  }
}

// Slender black projectors seen against V19. Project the ends of the
// cylinders in photograph 65 onto the eastern pier. The 2018 arrangement
// shows a third body between the two seen in the recent walk.
function alongWindow(k){
  const x=136.65,mat=0x1e1c21
  for(const [y,z,u,v]of [[13.216,10.679,13.456,11.062],[12.636,10.698,12.564,11.18],[12.072,10.717,11.779,11.113]]){
    const ray=t=>[x,y+(u-y)*t,z+(v-z)*t]
    k.rib('iron',[ray(-.381),ray(.009)],.059,0x232229,8)
    for(const [a,b,r,c]of [[-.02,.948,.151,mat],[.16,.23,.159,0x12121a],[.94,1,.138,mat],[1,1.014,.109,0x17171d]]){
      k.rib('iron',[ray(a),ray(b)],r,c,12)
    }
    for(const j of [-1,1]){
      const [,h,d]=ray(.422)
      k.rib('iron',[[x+j*.161,h,d],[x+j*.161,h-.01,10.418]],.016,mat,6)
      k.rib('iron',[[x+j*.141,h,d],[x+j*.193,h,d]],.035,0x292834,7)
    }
  }
  k.box('iron',x,11.733,10.466,.37,1.773,.175,mat)
  k.box('iron',x,11.769,10.178,.181,1.68,.567,mat)
  k.box('iron',125.035,5.039,10.494,.315,.273,.396,0x201e21)
  for(const i of [-1,0,1]){
    k.box('iron',124.867,5.079,10.49+.102*i,.023,.175,.086,0x090809)
  }
  k.rib('iron',[[125.458,5.363,11.113],[125.458,5.138,11.113]],.013,0xb5b5af,7)
  k.rib('iron',[[125.5,5.143,11.118],[125.401,5.149,11.145]],.048,0xc7c4c0,9)
  k.rib('lit',[[125.401,5.149,11.145],[125.389,5.15,11.146]],.038,0xfffcef,9)
}
