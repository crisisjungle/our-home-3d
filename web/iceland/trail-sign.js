// This is a field observation of a dated closure panel. Draw new symbols
// and abbreviated captions. Do not bake the photograph or a live advisory.
import {notice,driveAt} from './rill.js'

const rect=[78,10,610,488]
export const signRows=896
export const roadStart=signRows-384

export function trailPaint(c){
  const ink='#221c2b',chalk='#f1eee9',red='#b71428'
  c.save()
  c.translate(rect[0],rect[1])
  const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const label=(line,x,y,size,color=chalk,bold=false)=>{
    c.fillStyle=color
    c.font=(bold?'bold ':'')+size+'px Arial, sans-serif'
    c.fillText(line,x,y)
  }
  const line=(x,y,X,Y,w,color)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y)
    c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  const disk=(x,y,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  fill(ink,-5,-5,620,498)
  label('Kirkjufell',43,27,23,chalk,true)
  label('Mountain',43,52,22)
  fill('#f3c526',-3,64,616,143)
  fill(red,40,87,97,97)
  c.lineCap='round'
  for(let i=0;i<4;i++)line(76+i*10,114+[3,-5,-9,1][i],76+i*10,146,8,chalk)
  line(78,152,63,136,9,chalk)
  fill(chalk,72,134,38,24)
  fill(chalk,80,150,25,16)
  disk(92,149,17,chalk)
  label('Fjallið er lokað',179,101,24,ink,true)
  label('til uppgöngu til 15. júní 2023',179,128,23,ink,true)
  label('The mountain is closed',179,156,24,ink)
  label('for hiking until 15 June 2023',179,183,23,ink)
  fill(chalk,40,229,96,96)
  disk(87,249,8,ink)
  line(87,268,87,286,13,ink)
  for(const s of [-1,1]){
    line(87,286,87+s*16,316,6,ink)
    line(87,267,87+s*15,278,5,ink)
  }
  line(102,271,111,315,3,ink)
  line(40,229,136,325,5,red)
  // Original pictograms for unstable ledges, slipping and a fall.
  for(const [x,y] of [[40,335],[91,335],[40,386]])fill(red,x,y,45,45)
  fill(chalk,42,360,22,17)
  for(const [x,y,r] of [[54,341,3],[59,346,2.5],[55,352,3.5],[65,350,2.6],
                      [68,357,3],[73,363,1.9],[72,370,3],[79,373,2.3]])disk(x,y,r,chalk)
  const falling=(x,y,r)=>{
    c.save()
    c.translate(x,y)
    c.rotate(r)
    disk(-10,-11,4,chalk)
    line(-6,-5,3,2,6,chalk)
    for(const side of [-1,1]){
      line(3,2,13,-6*side+3,4,chalk)
      line(13,-6*side+3,16,1-side*6,3,chalk)
      line(-4,-4,-4+side*9,-4-side*5,3.5,chalk)
    }
    c.restore()
  }
  falling(112,356,.32)
  falling(62,406,.2)
  fill(chalk,42,415,19,14)
  line(48,391,75,391,2,chalk)
  const columns=[
    ['Vetrarlokun verndar','göngufólk í bröttum','og hálum hlíðum.','','Ís og lausagrjót eru','varasöm. Forðumst líka','að trufla fugla á','varptíma.'],
    ['Ice forms on steep','slopes. Rocks can come','loose as the snow thaws.','','The seasonal closure','also protects birds that','nest on the slopes of','the mountain.']
  ]
  columns.forEach((strings,i)=>{
    const x=179+207*i
    strings.forEach((s,j)=>label(s,x,239+16*j,13.7,chalk,j===0))
    fill(red,x,389,24,24)
    c.fillStyle=chalk
    c.beginPath();c.moveTo(x+12,391);c.lineTo(x+2,410);c.lineTo(x+22,410);c.fill()
    label('!',x+10,408,13,ink,true)
    label(i?'Stay clear of the slope':'Virðum lokunina',x+31,405,13,chalk,true)
  })
  label('Grundarfjörður',179,451,14,'#c9c6c1')
  label('2022 – 2023',386,451,14,'#c9c6c1')
  c.restore()
}

export function trailFurniture(b,ground,obstacle,plate,delineator){
  const [e,n,w,h,top,yaw]=notice,y=ground.elevation(e,n)
  const c=Math.cos(yaw),s=-Math.sin(yaw)
  b.frame([-e,n],c,s,()=>{
    for(const x of [-.44*w,.44*w]){
      const base=ground.elevation(e-c*x,n+s*x)-.146
      b.slab(x,base,.014,.067,y+top-.046-base,.071,0xb1b1a7,2)
      b.slab(x,y+top-.049,.014,.071,.014,.076,0x858782,2)
      for(const dy of [.22,.73]){
        b.slab(x,y+top-h+dy*h-.022,-.029,.101,.044,.046,0xa3a299,2)
        b.slab(x,y+top-h+dy*h-.012,.044,.023,.024,.018,0x5c5e62,2)
      }
    }
    plate(b,0,y+top-.5*h,-.073,w,h,[rect[0],rect[1]-roadStart,rect[2],rect[3]])
  })
  obstacle(e,n,w,.21,y+top,-c,s)
  // Three reflective markers are visible along the inside of the bend
  // in the 34476920 ascent. Constrain each base to the gravel shoulder.
  for(const [z,r,lean] of [[396.94,.813,-.023],[413.56,.781,.015],[431.67,.732,.049]]){
    const [mid,half,cos]=driveAt(z)
    const x=mid+(half+.14)/cos
    const sin=Math.sqrt(1-cos*cos)
    const base=ground.elevation(x,z)
    b.frame([-x,z],cos,-sin,()=>delineator(b,-1,0,base,0,r,lean))
    obstacle(x,z,.161,.135,base+r+.03)
  }
  // Only the four posts can be resolved beside the ditch. Wires and
  // continuation are uncertain and are not interpolated across the road.
  for(const [x,z,h,r] of [[-60.24,432.64,.95,.041],[-58.1,428.69,.99,.04],
                          [-56.64,422.87,1.29,.058],[-55.49,422.14,.935,.041]]){
    const base=ground.elevation(x,z)
    b.tube(-x,base-.148,z,r,.91*r,h+.148,r<.05?0xaaa495:0xb19c79,7,.15*z)
    obstacle(x,z,2*r,2*r,base+h)
  }
}
