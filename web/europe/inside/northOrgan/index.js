// North gallery only. The verso of the south shutters and the two
// modern cases are not sources for painted details on this organ.
import {northBench} from './bench.js'
import {cutter} from '../retrocoro/work.js'
import {frieze} from '../retrocoro/frieze.js'
import {northScreen} from './screen.js'
import {northModern} from './modern.js'
import {leaves} from './leaves.js'
import {northCase} from './case.js'

export function northOrgan(k){
  const work=northBench(k)
  northScreen(work)
  northCase(work)
  leaves(k)
  northModern(work)
  // Plate XLII, rows 2 and 3. At the northern pulpit westernmost is
  // the Coronation. The opposite (south) gallery carries the Nativity.
  const old=cutter(k,(u,h,d)=>[112-u,h,-11.336-d],2.883)
  const modern=cutter(k,(u,h,d)=>[121.616-u,h,-9.503-d],2.872)
  frieze(old,9,5.815,3.082,4.783,.032)
  frieze(modern,8,6.961,3.11,4.921,.027)
}
