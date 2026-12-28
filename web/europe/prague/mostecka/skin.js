import * as T from 'three'

// A curved opening needs many short edges. Extending all of them over
// every storey wastes most triangles on the perfectly flat plaster.
// Keep breaks in the profile, UV and illumination, then join neighbouring
// scanlines at their original knots. Use one index per retained corner to
// avoid T-junctions and keep the survey side returns in the same draw call.
export function skin(cache,U,du){
  const last=U.length-1,height=cache[0].length
  const rows=[]
  for(let j=height-1;j>=0;j--){
    const row=new Uint8Array(last+1)
    let start=0
    row[0]=row[last]=1
    for(let i=1;i<last;i++){
      const a=cache[i-1][j],b=cache[i][j],c=cache[i+1][j]
      const q=(U[i]-U[i-1])/(U[i+1]-U[i-1])
      const edge=(l,v,r,eps)=>Math.abs(l+(r-l)*q-v)>eps
      // Detect the first departure from the line through both neighbours.
      if((U[i]-U[start])*du>1.18||
         edge(a.p[0],b.p[0],c.p[0],.0002)||edge(a.p[1],b.p[1],c.p[1],.0002)||
         edge(a.p[2],b.p[2],c.p[2],.0002)||edge(a.value[0],b.value[0],c.value[0],.001)||
         edge(a.value[1],b.value[1],c.value[1],.001)||edge(a.value[2],b.value[2],c.value[2],.009)){
        row[i]=1
        start=i
      }
    }
    rows.push(row)
  }
  const position=[],uv=[],color=[],indices=[]
  let a=[]
  for(let j=0;j<height;j++){
    const b=[]
    for(let i=0;i<=last;i++){
      if(!(rows[j-1]?.[i]||rows[j][i]||rows[j+1]?.[i]))continue
      const pt=cache[i][height-1-j]
      b.push({i,k:position.length/3})
      position.push(...pt.p)
      color.push(...pt.value)
      uv.push(...pt.uv)
    }
    if(j){
      let l=0,h=0
      while(l+1<a.length||h+1<b.length){
        if(!b[h+1]||a[l+1]?.i<=b[h+1].i){
          indices.push(a[l].k,a[l+1].k,b[h].k)
          l++
        }else{
          indices.push(a[l].k,b[h+1].k,b[h].k)
          h++
        }
      }
    }
    a=b
  }
  return geo=>{
    const base=geo.attributes.position.count
    for(const [name,values] of Object.entries({position,uv,color})){
      const attr=geo.attributes[name]
      const joined=new Float32Array(attr.array.length+values.length)
      joined.set(attr.array)
      joined.set(values,attr.array.length)
      geo.setAttribute(name,new T.BufferAttribute(joined,attr.itemSize))
    }
    const all=geo.attributes.position.count<65536?Uint16Array:Uint32Array
    const ids=new all(geo.index.count+indices.length)
    ids.set(geo.index.array)
    for(let i=0;i<indices.length;i++)ids[i+geo.index.count]=base+indices[i]
    geo.setIndex(new T.BufferAttribute(ids,1))
    geo.deleteAttribute('normal')
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }
}
