// The 2009 IPR survey represents the pairs of floodlights as high
// rectangular roof projections. Retain their footprints for navigation.
// Daylight profile from Ludek's F43, additional lamp angles from ke81L.
import {faces,uv,workshopAt,plates,roof,setback} from './form.js'

const lambda=.432
const tint=0x4a5157,zinc=0x85877c
function shield(k){
  const west=faces[3]
  const {at,l,r}=west
  const {block,run,rod}=workshopAt(k,at)
  const peak=13.24,half=7.829,ht=4.761
  block(l-.234,r+.039,23.835,25.729,-.328,.007,'lime',.925,'plaster',true)
  for(const [x1,x2]of [[l-.158,peak-4.537],[peak+4.537,r+.086]]){
    run(x1,x2,[[25.629,-.293],[25.651,.077],[25.766,.088],[25.816,.172],[25.881,.17],[25.92,-.298]])
    rod([[x1,25.927,.149],[x2,25.927,.149]],.041)
  }
  // Silhouette from the opposite bank, qw0L. The body of the shield
  // projects over the scrolls. The flanking saints are lower relief.
  const hill=(p,q,s,t)=>Math.sqrt(Math.max(0,1-(p/s)**2-(q/t)**2))
  for(const sign of [-1,1]){
    k.grid('pediment',104,97,(a,b)=>{
      const u=sign*a
      const v=Math.min(b,1-a)
      const x=peak+u*half,y=roof+v*ht
      const boss=.191*hill(u-.002,v-.362,.144,.223)
      const scrolls=.067*hill(u,v-.416,.225,.289)
      const statue=.128*hill(Math.abs(u)-.229,v-.374,.064,.245)
      const framing=Math.min(v,1-a-v)
      const lip=framing<.045?.098:framing<.094?.064:.016
      return [...at(x,y,.133+lip+statue+boss+scrolls),...uv('arms',.498+.488*u,.023+.938*v,b>1-a+.009?0:1)]
    },0xffffff,true)
    // A shallow leaded cap and rear face, tied to the original gable.
    k.grid('pediment',2,2,(a,b)=>{
      const x=peak+a*half*sign,y=roof+ht*(1-a)
      return [...at(x,y+.049,.272-.697*b),...uv('stone',a,b,.67)]
    })
    k.grid('plaster',2,2,(a,b)=>{
      const x=peak+a*half*sign
      return [...at(x,roof+ht*(1-a)*b,-.413),...uv('lime',a,b,.804)]
    })
    rod([[peak,roof+ht+.052,.255],[peak+sign*half,roof+.052,.255]],.044)
    rod([[peak,roof+ht-.124,.239],[peak+sign*(half-.24),roof+.045,.239]],.064,0xc4ae86,'iron')
  }
  run(peak-half-.052,peak+half+.052,[[roof-.077,.086],[roof-.041,.318],[roof+.078,.328],[roof+.11,.031]])
  const small=faces[0],turn=faces[1]
  for(const [f,left,right]of [[small,small.l-.006,small.r-.145],[turn,.191,turn.r+.044]]){
    const {block,run,rod}=workshopAt(k,f.at)
    block(left,right,23.894,25.712,-.631,.006,'lime',.98,'plaster',true)
    run(left-.062,right+.033,[[25.611,.009],[25.637,.082],[25.735,.096],[25.792,.176],[25.86,.173],[25.905,-.672]])
    rod([[left-.061,25.919,.151],[right+.043,25.919,.151]],.044)
  }
}
function lamp(k,at,x,z,theta,tilt){
  const r=.244
  const panel=(u,y,d)=>{
    const a=d*Math.cos(tilt)-y*Math.sin(tilt)
    return at(x+u*Math.cos(theta)+a*Math.sin(theta),y*Math.cos(tilt)+d*Math.sin(tilt),z+a*Math.cos(theta)-u*Math.sin(theta))
  }
  const arc=(u,h,r)=>panel(r*Math.cos(u*Math.PI*2),r*Math.sin(u*Math.PI*2),h)
  const ring=[[-.353,.001],[-.346,.107],[-.236,.128],[-.179,.133],[-.088,.209],[-.02,r],[0,r+.014],[.032,r+.014],[.039,r],[.031,r-.019]]
  for(let i=1;i<ring.length;i++){
    const [a,b]=ring[i-1],[c,d]=ring[i]
    k.grid('iron',14,1,(u,v)=>arc(u,v?c:a,v?d:b),i<7?0x687064:0xb0b7a6)
  }
  k.grid('lens',18,3,(u,v)=>arc(u,.021-.15*v,(r-.019)*(1-v)),0xe0e0d0)
  k.rib('iron',[panel(-.273,-.006,-.114),panel(-.268,-.263,-.18),
    panel(.268,-.263,-.18),panel(.273,-.006,-.114)],.031,tint,6)
}
function fixture(k,f,a,b,h){
  const p=f.at
  const y=23.93+(b-setback)*lambda
  const m=(x,t,z)=>p(a+x,y+t,-b+z)
  const rod=(pts,r,col=tint)=>k.rib('iron',pts.map(v=>m(...v)),r,col,7)
  const width=.64
  for(const s of [-1,1]){
    rod([[s*width,-.3,.38],[s*width,h+.209,.38],[s*width,h+.209,-.515],[s*width,.021,-.515]],.039)
    rod([[s*width,h*.859,.36],[s*width,.15,-.534]],.024,zinc)
    rod([[s*width,h*.875,-.525],[s*width,.108,.36]],.02)
    for(const v of [-.513,.38]){
      rod([[s*width-.13,-v*lambda+.066,v],[s*width+.13,-v*lambda+.066,v]],.059)
    }
  }
  for(const v of [.38,-.513]){
    for(const j of [.29,1.0])rod([[-width,j*h+.017,v],[width,j*h+.017,v]],.039)
  }
  for(const side of [-1,1])lamp(k,(u,y,z)=>m(u,h+.284+y,z),side*.315,.306,side*.46-.01,.028)
  lamp(k,(u,y,z)=>m(u,h-.306+y,z),.1,.319,-.09,-.623)
  const stripe=[[-.5,h-.33,-.428],[-.5,h+.135,-.428],[.08,h+.135,-.428],[.08,h-.33,-.428]]
  k.quad('iron',...stripe.map(v=>m(...v)),0x707568)
  rod([[.163,h+.144,.286],[.345,h+.072,.154],[.517,h-.363,.21],[.662,.167,-.033],[.706,.288,-.558]],.022)
  for(const [du,dv,q]of [[-1.237,.819,true],[1.33,-1.238,false]]){
    const pt=(u,v,d)=>m(du+u-.405,-lambda*(v+dv-.375)+d,v+dv-.375)
    k.grid('iron',1,1,(u,v)=>pt(u*.812,v*.796,.132),q?0x788e7d:0x282932)
    for(const s of [0,.8]){
      k.rib('iron',[pt(0,s,.133),pt(.81,s,.133)],.064,zinc)
      k.rib('iron',[pt(s,0,.145),pt(s,.813,.145)],.051,zinc)
      k.grid('iron',1,1,(u,v)=>pt(.798*u,s,.132*v),tint)
      k.grid('iron',1,1,(u,v)=>pt(s,.798*u,.132*v),tint)
    }
  }
}
export function roofscape(k){
  stacks(k)
  shield(k)
  const front=faces[2]
  for(const [a,b,c]of plates){
    k.grid('slate',1,1,(u,v)=>{
      const [x,y,z]=v?c:u?b:a
      const [i,d]=front.back(x,z)
      return [x,y,z,i/2.3293,-d*1.088/2.2052,.952]
    })
  }
  for(const [x,y,z,h]of [[163.55,25.666,4.871,.971],[176.548,25.665,8.062,.838]]){
    const [a,d]=front.back(x,z)
    fixture(k,front,a,-d,h)
  }
}
// Preserve all original x/z corners, including the different widths of
// each flue. Top elevations are read directly from IPR 79794. Apertures
// counted separately on the 2023 survey, from west to east on each slope.
function stacks(k){
  const data=[
    [29.12,3,[161.35,-1.25],[162.7,-.9],[162.8,-1.35],[161.5,-1.7]],
    [29.12,1,[166.4,.1],[167.25,.35],[167.45,-.4],[166.6,-.6]],
    [29.12,2,[172,1.8],[172.85,2],[173,1.4],[172.15,1.15]],
    [28.97,3,[162.7,-6.2],[163.9,-5.85],[164.05,-6.35],[162.85,-6.7]],
    [28.97,2,[167.45,-4.95],[168.5,-4.65],[168.55,-5],[167.55,-5.25]],
    [28.97,1,[173.55,-3.05],[174.35,-2.8],[174.5,-3.25],[173.65,-3.45]]
  ]
  const mix=(a,b,q)=>a.map((t,i)=>t*(1-q)+q*b[i])
  for(const [y,num,a,b,c,d] of data){
    const pts=[a,b,c,d],middle=mix(mix(a,b,.5),mix(c,d,.5),.5)
    const at=(u,v,h)=>{
      const [x,z]=mix(mix(a,b,u),mix(d,c,u),v)
      return [x,h,z]
    }
    for(let j=0;j<4;j++){
      const from=pts[j],to=pts[(j+1)%4]
      const width=Math.hypot(...from.map((v,i)=>v-to[i]))
      for(const [start,end,scale,n,amp]of [
        [26.753,y-1.074,1.055,'brick',.811],[y-1.074,y-.079,1.055,'brick',.916],
        [y-.081,y+.017,1.207,'stone',.446]
      ]){
        const point=(u,v)=>{
          const [x,z]=mix(middle,mix(from,to,u),scale)
          return [x,start+(end-start)*v,z]
        }
        k.grid('plaster',1,1,(u,v)=>[...point(u,v),...uv(n,u*Math.min(width*.874,1),v,amp*(j%2===1?.94:1))])
        if(n==='stone'){
          k.grid('plaster',1,1,(u,v)=>{
            const [x,h,z]=point(u,1)
            return [...mix([middle[0],h,middle[1]],[x,h,z],v),...uv('stone',u,v,.791)]
          })
        }
      }
    }
    const radius=num===1?.12:.084
    for(let h=0;h<num;h++){
      const [x,,z]=at((h+.5)/num,.485,y)
      k.lathe('iron',x,z,[[y+.016,radius+.031],[y+.046,radius+.022],[y+.055,radius]],10,0x958476)
      k.lathe('iron',x,z,[[y+.055,radius],[y+.022,radius-.003],[y+.022,0]],10,0x302b28)
    }
  }
}
