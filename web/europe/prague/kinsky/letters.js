import {ShapeUtils,Vector2} from 'three'
import {frontWall as along} from './mapping.js'

// NÁRODNÍ GALERIE. The type is traced from the 1024 × 101 rectification
// of K36, not a system font. Holes and both acute accents are tangible
// at the oblique upper-gallery angle.
const glyphs={
  N:['0 23 22 23 57 67 57 33 54 27 49 25 49 23 69 23 69 25 64 28 62 34 62 89 54 89 10 36 10 79 13 85 19 87 19 89 0 89 0 87 5 84 6 78 6 29 0 25'],
  A:['0 89 0 87 6 84 11 76 32 22 38 22 62 82 68 87 68 89 37 89 37 87 43 85 43 80 39 70 18 70 14 81 16 85 22 87 22 89',
    '20 65 37 65 28 43'],
  R:['0 23 34 23 45 24 53 27 59 32 61 40 59 48 54 53 47 56 43 57 60 82 67 87 67 89 46 89 27 59 23 59 23 81 25 85 31 87 31 89 0 89 0 87 6 85 7 80 7 30 5 27 0 25',
    '23 27 23 55 31 55 38 52 42 47 43 39 42 33 38 29 33 27'],
  O:['1 55 4 41 11 31 22 24 34 22 48 24 58 30 65 40 68 54 67 66 63 76 55 84 47 88 34 90 20 88 10 81 4 71',
    '18 53 20 38 23 31 28 27 34 26 41 27 46 32 49 41 50 57 49 72 46 80 41 85 34 86 28 85 23 81 20 73'],
  D:['0 23 36 23 49 25 61 31 69 42 72 54 70 68 62 80 53 86 42 89 0 89 0 87 6 85 7 81 7 31 5 27 0 25',
    '23 27 23 82 26 85 34 85 44 82 51 75 54 63 54 46 50 36 43 29 36 27'],
  I:['0 23 38 23 38 25 29 27 27 31 27 81 30 85 38 87 38 89 0 89 0 87 8 85 10 82 10 31 8 27 0 25'],
  G:['69 22 69 45 66 45 61 34 52 28 40 26 31 28 25 35 20 47 19 60 21 73 28 82 37 86 46 85 52 82 52 64 50 61 43 59 43 57 74 57 74 59 70 61 68 64 68 83 53 88 37 90 22 88 11 83 4 73 1 59 3 44 10 32 21 25 36 21 49 22 61 26 65 25 67 22'],
  L:['0 23 36 23 36 25 27 28 25 31 25 81 28 85 41 85 50 82 57 74 62 65 65 65 60 89 0 89 0 87 6 85 8 81 8 31 6 27 0 25'],
  E:['0 23 60 23 60 42 57 42 52 32 46 28 38 27 24 27 24 53 33 53 39 49 42 40 45 40 45 70 42 70 38 60 33 57 24 57 24 82 27 85 41 85 52 82 60 74 63 68 66 68 62 89 0 89 0 87 6 85 8 81 8 31 6 27 0 25'],
  acute:['0 20 11 2 14 1 18 2 17 6 4 20'],
}
const lettering=[
  ['N',4,71],['A',72,143],['acute',101,121],['R',144,208],['O',209,277],
  ['D',281,351],['N',359,432],['I',438,474],['acute',447,468],
  ['G',519,595],['A',597,667],['L',673,740],['E',744,811],
  ['R',816,883],['I',889,933],['E',943,1014],
]
export function inscription(b,cap){
  const place=(x,y,d)=>along(16.67+x*7.38/1024,cap+.025+(89-y)*.00674,d)
  for(const [name,left,right] of lettering){
    const outlines=glyphs[name].map(text=>{
      const xy=text.split(' ').map(Number)
      return Array.from({length:xy.length/2},(_,i)=>new Vector2(xy[i*2],xy[i*2+1]))
    })
    const width=Math.max(...outlines[0].map(p=>p.x))
    const points=outlines.flat()
    const at=(p,d)=>place(left+(right-left)*p.x/width,p.y,d)
    const pair=(i,d)=>at(points[i],d)
    for(const [i,j,k] of ShapeUtils.triangulateShape(outlines[0],outlines.slice(1))){
      b.face('bronze',pair(i,.744),pair(j,.744),pair(k,.744),null,.96)
      b.face('bronze',pair(i,.703),pair(k,.703),pair(j,.703),null,.84)
    }
    for(const row of outlines)for(let i=0;i<row.length;i++){
      const c=row[i],e=row[(i+1)%row.length]
      b.face('bronze',at(c,.744),at(e,.744),at(e,.703),at(c,.703),1.14)
    }
  }
  b.line('bronze',place(1,89,.72),place(1018,89,.72),.017,5,.94)
  for(const x of [112,455])b.line('bronze',place(x,23,.702),place(x-4,15,.702),.008,4)
}
