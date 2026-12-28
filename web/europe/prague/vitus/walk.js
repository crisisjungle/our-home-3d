import {nave,choir,outerApse,chapelRadius} from './plan.js'

function inside(x,z,polygon){
  let yes=false
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[j],b=polygon[i]
    if((a[1]>z)!==(b[1]>z)&&x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))yes=!yes
  }
  return yes
}
const outer=[...outerApse,[98,0]]
const chapels=chapelRadius.map((points,i)=>[outerApse[i],...points,outerApse[i+1]])
function insideChoir(x,z){
  if(inside(x,z,outer))return true
  for(const polygon of chapels)if(inside(x,z,polygon)){
    for(let j=1;j<polygon.length;j++){
      const a=polygon[j-1],b=polygon[j],dx=b[0]-a[0],dz=b[1]-a[1]
      const t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)))
      if(Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<.54)return false
    }
    return true
  }
  return false
}

export function walkable(piers) {
  return function canWalk(x,z) {
    const a=Math.abs(z)
    if(!Number.isFinite(x+z)||x<.85||x>117.17||a>25.22||z< -21.32)return false
    if(x<8.01&&a>5.42)return false
    // Protruding NW corner of the St Wenceslas chapel and votive shelf.
    if(x>57.38&&x<60.68&&z>12.56&&z<16.38&&x+z>71.82)return false
    if(x>98) {
      if(!insideChoir(x,z))return false
      if(x>115.38&&a<2.09||x>110.28&&z>7)return false
    }else if(a>13.62){
      // Follow the actual south-west passage into the Wenceslas chapel.
      if(z>0&&x>58.54&&x<=70.49){
        if(x<60.03)return z>16.94&&z<18.12
        if(z<15.87||x>69.32)return false
        if(z>18.06&&z<22.4&&x>68.12||x>63.18&&x<68.83&&z>22.62)return false
        return true
      }
      if(x>49.11&&x<62.1){
        // Spring line of the repositioned Wohlmut gallery.
        if(z< -13.81)return false
      }else if(x>8.37&&x<29.36&&a<19.34){
        if(nave.some(k=>Math.abs(k-x)<.76))return false
      }else if(x>63.32&&x<69.35&&z<0&&a<20.41){
        if(x>65.04&&z< -19.25)return false
      }else if(x>70.65&&x<97.45&&(z>0||x>84.61)&&a<(x<77?21.08:18.67)){
        if(choir.some(k=>Math.abs(k-x)<.68))return false
      }else return false
    }
    if(x>24.07&&x<46.99&&a>1.89&&a<6.16)return false
    if(x>25.35&&x<29.03&&a<1.11)return false
    if(x>70.21&&x<76.38&&a<2.96)return false
    if(x>81.33&&x<105.45&&a<6.05)return false
    if(x>94.42&&x<99.76&&z>9.04&&z<13.72)return false
    if(x>83.5&&x<91.46&&z>12.08&&z<14.81)return false
    if(x>68.32&&x<74.21&&z< -4.25&&z> -6.72)return false
    return !piers.some(([px,pz,k])=>Math.hypot(x-px,z-pz)<(k==='tower'?2.36:k==='cross'?1.88:k==='side'?1.14:1.45))
  }
}
