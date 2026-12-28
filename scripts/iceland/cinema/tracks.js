// Metric tracks: east, north, elevation, target E/N/H, vertical FOV, bank
// in radians. End-point tangents preserve a moving cut on both sides.
export function path(keys,t){
  if(!Array.isArray(keys)||typeof keys[0]==='number')return keys
  if(keys.length===1)return keys[0]
  const v=t*(keys.length-1),i=Math.max(0,Math.min(keys.length-2,Math.floor(v))),f=v-i
  const a=keys[i],b=keys[i+1],before=keys[i-1],after=keys[i+2]
  return a.map((x,j)=>{
    const end=b[j]??0,delta=end-x
    const beginT=before?.[j]===undefined?delta:.5*(end-before[j])
    const endT=after?.[j]===undefined?delta:.5*(after[j]-x)
    return x+delta*f*f*(3-2*f)+f*(1-f)*((1-f)*beginT-f*endT)
  })
}

export const smooth=(a,b,t)=>{
  t=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return t*t*(3-2*t)
}
export function frameAt(take,u){
 const t=(take.duration||0)*u,r=u*(1-(take.ease||0))+(take.ease||0)*smooth(0,1,u)
 const s={...take,u,t,pose:path(take.poses,r),time:(take.clock??15)+t*(take.speed??1)}
 for(const key of ['ship','home'])if(take[key])s[key]=path(take[key],r)
 for(const [key,v] of Object.entries(take.curves||{})){
   if(Array.isArray(v[0]))s[key]=path(v,u)
   else s[key]=path(v.map(x=>[x]),u)[0]
 }
 if(s.diopter!==undefined)s.focus=1/Math.max(.0001,s.diopter)
 if(take.fadeIn)s.fade=smooth(0,take.fadeIn,t)
 if(take.fadeOut)s.fade=smooth(0,take.fadeOut,take.duration-t)
 for(const k of ['mix','snow','amber'])if(s[k]!=null)s[k]=Math.max(0,Math.min(1,s[k]))
 return s
}
