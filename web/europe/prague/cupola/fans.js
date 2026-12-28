import * as T from 'three'

// A row on the axis of a turned moulding or a lamp globe is a fan:
// both corners at the pole have different UVs but occupy one position.
// Keep the useful triangle of each such cell after Float32 conversion.
// Do not cull thin stonework or weld UV seams.
export function poleFans(geometry){
  const p=geometry.attributes.position.array
  const a=geometry.index.array
  const equal=(i,j)=>p[i]===p[j]&&p[i+1]===p[j+1]&&p[i+2]===p[j+2]
  let k=0
  for(let j=0;j<a.length;j+=3){
    const r=a[j]*3,s=a[j+1]*3,t=a[j+2]*3
    if(equal(r,s)||equal(s,t)||equal(t,r))continue
    if(k<j){a[k]=a[j];a[k+1]=a[j+1];a[k+2]=a[j+2]}
    k+=3
  }
  if(k<a.length)geometry.setIndex(new T.BufferAttribute(a.subarray(0,k),1))
}
