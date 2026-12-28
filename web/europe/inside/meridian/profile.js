// Carlo Monti, 1976, pp.43,52,54–55,58,61. Chart 2.11.1 has north
// pointing to the right. East (down the page) has NEGATIVE readings.
// Distances are metres north of I. Coordinates in the two photographs
// are relative to the actual brass axis at the Leo/Gemini meeting.
import data from './measurements.json' with {type:'json'}
const [X,Z]=data.origin
const stations=data.stations
const turn=Math.tan(data.bearingArcsec*Math.PI/(180*3600))
export const meridian={
  ...data,x:X,z:Z,length:data.north,
  hole:[X+data.aperture[0],data.aperture[1],Z+data.aperture[2]]
}
export const leo=data.markers[1][0]
export function axis(d){
  const s=Math.min(data.stationF,Math.max(0,d))
  const index=Math.min(stations.length-2,Math.floor(s/5))
  const [a,xa,ya]=stations[index],[b,xb,yb]=stations[index+1]
  const f=(s-a)/(b-a)
  return [X+turn*s-.001*(xa+(xb-xa)*f),.001*(ya+(yb-ya)*f),Z-d]
}

// Direct pinhole projection in local equatorial coordinates at I, using
// the photographed solar centre. Over three minutes the declination is
// held fixed. This keeps the small curvature of the path on the ground
// and the few seconds between true noon and crossing the local brass.
// Eq. 2.12 and the occulted disc contour are independent checks.
const phi=(45+27/60+32.85/3600)*Math.PI/180
const sp=Math.sin(phi),cp=Math.cos(phi)
const omega=Math.PI/(12*3600)
const [px,h,pz]=meridian.hole
const ds=leo+data.gemini[1]
const [ax,ay,az]=axis(ds)
const east=ax+data.gemini[0]-px,north=pz-az,rise=h-ay
const east0=east,polar=sp*rise-cp*north,meridian0=cp*rise+sp*north
const radii=data.sun.map(d=>d/2)
export function sunlight(seconds){
  const a=omega*seconds,s=Math.sin(a),c=Math.cos(a)
  const e=east0*c+meridian0*s
  const m=meridian0*c-east0*s
  const n=sp*m-cp*polar
  const up=cp*m+sp*polar
  const t=(h-axis(Z-pz+n*rise/up)[1])/up
  const x=px+t*e,z=pz-t*n,d=Z-z
  return {x,y:h-up*t,z,d,offset:x-axis(d)[0],radii}
}
