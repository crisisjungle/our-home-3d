// Bind an AO bake to actual positions, not file order. A geometry edit
// invalidates only the changed part and cannot shift all subsequent colours.
export function fingerprint(g){
  const p=g.attributes.position.array
  let h=2166136261
  for(let j=0;j<p.length;j++)h=Math.imul(h^Math.round(p[j]*2500),16777619)
  return p.length+'-'+(h>>>0).toString(36)
}
