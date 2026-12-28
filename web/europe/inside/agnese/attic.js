// Chabe01, south transept, 3 September 2022 (photo 13). Each figure
// has its own measured silhouette. Separate lower sections preserve the
// void between the calves. Two children flank the figure at index 2.
import {ivory,soft} from '../tecla/stonework.js'

export function attic(a,profiles){
  const {courses,tablet,portrait,block}=a
  const axes=[-2.727,-1.734,-1.089,1.099,1.742,2.756]
  for(const [i,x] of axes.entries()){
    const tag='attic'+i
    const center=i===2||i===3
    const start=center?7.038:6.961
    const parts=[tag,tag+'L',tag+'R'].filter(key=>profiles[key])
    const foot=Math.min(...parts.map(key=>profiles[key][1].at(-1)[0]))
    courses(x,.174,.318,[[start,start+.071,1.008,ivory,.058],
      [start+.071,foot-.125,.948,soft],[foot-.125,foot-.084,1.001,ivory,.029],
      [foot-.084,foot-.063,1.049,soft,.062],[foot-.063,foot,1.039,ivory,.051]])
    tablet('pedestal'+i,x-.119,x+.119,start+.134,foot-.165,.961,.978)
    // Low plinths, slightly wider than either foot. The extremities are
    // partly concealed behind the carved cornice in a low-angle view.
    const top=Math.max(...parts.filter(key=>key!==tag||center).map(
      key=>profiles[key][1].at(-1)[0]).filter(h=>h<foot+.146))
    block(x-.197,x+.197,foot-.023,top+.01,.554,1.034,ivory)
    for(const key of parts)portrait(key,key===tag?17:11,1.102)
  }
}
