import wide from './wide.json' with {type:'json'}

// Use the off-axis framing of the current public plates. Ob6 only has
// the historical registration and stays on that separate old camera.
export function registered(view){
  const id=view[0].replace(/^full/,'')
  const q=wide.find(k=>k.key===id)
  return q?[id,q.eye,q.target,q.fov,0,q.up,q.hShift,q.shift]:view
}
