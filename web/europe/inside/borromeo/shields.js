// Only the photographed part of the band under the sloping sill
// (Duomo Milano TV 11:51). The left edge cuts a coat in half. Keep the
// observed colour fields. The devices are too small to identify.
const cream=0xd6cbc0,claret=0x882a23,charcoal=0x383330,ochre=0xc09538
const colors=[
  [claret],[cream,charcoal,-1],[charcoal,ochre,1],[cream,claret,2],
  [claret,ochre,0],[cream,ochre,0],[0x2a3e56],[0x455441],
  [0x79251d,charcoal,1],[0x4b4840],[0x50604a,claret,0],[0x672727],[cream,ochre,0]
]
function shield(k,x,y,j){
  const [a,b,c]=colors[j],h=.149,w=.105
  const point=(s,t,d=.046,r=1)=>{
    const cut=.99-.93*Math.max(0,(.47-t)/.47)**1.68-.045*Math.max(0,t-.82)/.18
    const roll=.0047*(1-s*s)*cut
    return [x+w*s*r*cut,y+h*r*(2*t-1),-38.4+d+roll]
  }
  k.grid('stone',10,9,(u,v)=>[...point(u*2-1,v,.04,1.096),u*.108,v*.103,.865],0xb7a88c)
  k.grid('stone',9,8,(u,v)=>[...point(u*2-1,v),u*.114,v*.109],a)
  if(!b)return
  const band=(y0,width,slope)=>{
    k.grid('stone',10,3,(u,v)=>{
      const s=2*u-1,a=y0+s*slope
      const lo=Math.min(.991,Math.max(.004,a)),hi=Math.min(.998,Math.max(.011,a+width))
      const t=lo+(hi-lo)*v
      return [...point(s,t,.048),u*.108,t*.092]
    },b)
  }
  if(c===2){
    for(let i=0;i<3;i++)band(.13+.332*i,.144,.211)
  }else if(c===0)band(.68,.32,0)
  else band(.411,.194,c*.304)
}

export function border(k,layout){
  const [east,y,pitch]=layout.shields
  const x=112.025,stage=layout.stage
  // The two exposed corners of the ledge are cropped in A. Its length
  // is bounded by the engaged pier to the west and the east respond.
  for(const [y0,y1,d,col] of [[-.247,-.22,.078,0x62574f],[-.222,-.151,.142,0x998679],
    [-.153,-.103,.195,0xbeb0a3],[-.109,-.073,.171,0x696055],[-.074,.001,.236,0xc8b6ab]]){
    k.box('stone',x,stage+y0,-38.4+d*.5,6.769,y1-y0,d,col)
  }
  for(let j=0;j<colors.length;j++)shield(k,east+(j-12)*pitch,y,j)
}
