// V30, north transept. Dall'Orto 3472 registers three large centres and
// four corner flowers with the altar. DSC03102 gives the slab outline.
// Cut the field and inscription into the same plane. No surface overlap.
export function archintoFloor(k,x,z,tint){
  const xs=[x.lo,82.515,83.821,x.hi],zs=[z.lo,-34.179,-32.298,z.hi]
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const stone=i===1&&j===1
    k.grid(stone?'archinto':'floor',1,1,(v,u)=>{
      const X=xs[i]+u*(xs[i+1]-xs[i]),Z=zs[j]+v*(zs[j+1]-zs[j])
      if(stone)return [X,0,Z,.001+.998*u,.999-.998*v,1]
      const a=X-83.168,b=Z+33.4339
      return [X,0,Z,.25+(.99999*b-.0039*a)/3.6676,
        .25+(.99999*a+.0039*b)/3.6808,1]
    },tint)
  }
}
