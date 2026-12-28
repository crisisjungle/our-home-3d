import track from './tilt.json'
const duration=(track.last-track.first)/track.rate
function camera(seconds){
  const u=Math.max(0,Math.min(duration,seconds))*track.rate/track.step
  const i=Math.min(track.keys.length-2,Math.floor(u))
  const [yaw,pitch]=track.keys[i].map((v,j)=>v+(u-i)*(track.keys[i+1][j]-v))
  const [x,y,z]=track.eye
  return {eye:track.eye,target:[x+100*Math.cos(yaw),y+100*Math.tan(pitch),z+100*Math.sin(yaw)],fov:track.fov}
}
export const altarFilm={name:'从圣幕仰望玫瑰窗 · 22 秒',...camera(0),motion:{duration,camera}}
