// Hand-built fittings share the cabin's teal enamel and brass. All parts,
// including the arch and the telescope, are baked into the one hull mesh.
const sea=0x105b5d,blue=0x215965,ink=0x182b43,plum=0x63394a,walnut=0x6a372d,
  copper=0xc57042,brass=0xf4b35c,gold=0xffd374,ivory=0xffeac5,coral=0xdb5845
const tau=Math.PI*2
export function compass({rod,bead,face},F,x,y,d,r){
  const at=(a,R,z)=>F.at(x+r*R*Math.sin(a),y+r*R*Math.cos(a),d+z)
  rod(at(0,0,.011),at(0,0,.099),r*1.28,r*1.25,plum,32)
  rod(at(0,0,.092),at(0,0,.182),r*1.21,r*1.12,brass,32,5)
  rod(at(0,0,.181),at(0,0,.195),r*1.043,r*1.043,sea,32)
  rod(at(0,0,.195),at(0,0,.206),r*.949,r*.949,blue,32,3)
  for(let i=0;i<8;i++){
    const a=tau*i/8
    const peak=at(a,i%2?.538:.89,.23),mid=at(a,0,.31)
    const pale=i%2?gold:ivory
    face([at(a-.371,.219,.22),peak,mid],pale)
    face([at(a+.371,.219,.22),peak,mid],i%2?copper:brass,5)
    bead(at(a+tau/16,1.13,.177),r*.051,ivory,5,5)
  }
  bead(at(0,0,.294),r*.139,coral,5,8)
}

export function veranda({rod,bead},F){
  // Copper standing seams on the porch roof, capped with brass.
  for(let i=0;i<9;i++){
    const u=-3.774+i*.508
    rod(F.at(u,3.319,-.049),F.at(u,2.638,1.872),.022,.028,copper,6,9)
    bead(F.at(u,2.629,1.859),.041,brass,5,6)
  }
  F.box(-1.73,2.623,1.884,4.267,.058,.069,sea)
  for(const s of [-1,1]){
    // Forged brackets carry the eye towards the porch light.
    const u=-1.484+s*.965
    let a=F.at(u,1.839,1.461)
    for(let j=1;j<=6;j++){
      const angle=Math.PI*j/12
      const b=F.at(u+s*.549*(1-Math.cos(angle)),1.839+.549*Math.sin(angle),1.461)
      rod(a,b,.037,.037,brass,6,5)
      a=b
    }
    F.box(-1.484+s*.399,2.236,.433,.097,.047,.063,brass,5)
  }
  // Lantern guard and the radiating fretwork in the door's fanlight.
  for(let j=0;j<4;j++){
    const a=tau*j/4+.47
    const p=(r,y)=>F.at(-2.618+r*Math.cos(a),y,.352+r*Math.sin(a))
    rod(p(.123,1.409),p(.164,1.739),.014,.014,walnut,5,6)
  }
  F.box(-1.484,2.302,.431,1.064,.08,.069,brass,5)
  for(let j=-2;j<=2;j++)F.line([-1.484,2.303,.373],[-1.484+j*.188,2.461,.373],.027,.032,sea)
  // A strapped overnight case and rolled wool blanket on the porch.
  const u=-2.842
  F.box(u,.253,.842,.773,.407,.412,0xa25031,6)
  F.box(u,.332,.842,.79,.046,.424,walnut,6)
  for(const s of [-1,1]){
    F.box(u+s*.235,.251,.838,.061,.423,.45,plum,6)
    F.box(u+s*.235,.277,1.066,.091,.076,.028,brass,5)
    F.box(u+s*.235,.277,1.083,.053,.038,.014,walnut,6)
  }
  const roll=x=>F.at(u+x,.576,.832)
  rod(roll(-.34),roll(.34),.116,.116,sea,12)
  for(const s of [-1,1]){
    rod(roll(s*.173),roll(s*.212),.126,.126,brass,12,5)
    rod(roll(s*.34),roll(s*.352),.084,.084,ivory,12)
    rod(roll(s*.352),roll(s*.356),.057,.057,blue,12)
  }
  // A little enamel letter box on the outer post.
  F.box(-3.435,1.108,1.639,.458,.321,.218,sea)
  F.box(-3.435,1.303,1.624,.531,.071,.312,coral)
  F.box(-3.435,1.171,1.756,.29,.061,.039,brass,5)
  F.box(-3.435,1.171,1.778,.248,.031,.023,ink)
  F.box(-3.714,1.311,1.635,.035,.423,.035,walnut,6)
  F.box(-3.786,1.473,1.638,.168,.105,.045,coral)
  bead(F.at(-3.435,1.037,1.763),.042,brass,5,6)
}

export function bridge({rod,bead,face},F){
  const u=-1.046,y=2.369
  // A bowed lintel over the flight deck. The entire central view remains clear.
  const pt=(a,r,d)=>F.at(u+r*1.611*Math.cos(a),y+r*.507*Math.sin(a),d)
  for(let j=0;j<20;j++){
    const a=j*Math.PI/20,b=(j+1)*Math.PI/20
    face([pt(a,1,.199),pt(a,0,.199),pt(b,1,.199)],j%2?0x186869:sea)
    rod(pt(a,1,.213),pt(b,1,.213),.058,.058,brass,6,5)
    if(j%4===0)rod(pt(a,0,.213),pt(a,1,.213),.027,.027,copper,6,9)
  }
  bead(F.at(u,2.645,.247),.127,brass,5,10)
  for(const s of [-1,1]){
    const x=u+s*1.573
    F.box(x,1.328,.214,.139,2.184,.229,sea)
    F.box(x,1.328,.334,.042,2.16,.058,brass,5)
    for(const h of [.27,1.829,2.338])F.box(x,h,.235,.199,.079,.259,brass,5)
    F.box(s*3.318,.515,.469,.089,.934,.093,sea)
    F.box(s*3.318,.913,.473,.116,.127,.613,walnut,6)
    F.post(s*3.315,.723,.008,1.072,.092,.077,sea,8)
    F.post(s*3.315,.723,.991,1.058,.123,.123,brass,8,5)
    // Facing +Z, the starboard (green) lamp is on the negative X side.
    bead(F.at(s*3.315,1.098,.723),.092,s===1?0x34d6a1:0xf34228,11,8)
    F.line([s*2.603,-.614,.015],[s*2.603,-.292,.074],.142,.526,walnut,6)
    rod(F.at(s*2.603,-.666,.06),F.at(s*2.603,-.238,.772),.081,.081,copper,8,9)
  }
  // Short, clamped spyglass mounted to the balcony rail.
  const X=1.038,ray=t=>F.at(X+.558*t,1.437+.282*t,.695+.78*t)
  F.post(X,.695,.307,1.399,.056,.056,sea,10)
  for(const h of [.922,1.336])F.post(X,.695,h,h+.078,.094,.094,brass,10,5)
  bead(ray(0),.114,walnut,6,8)
  for(const [start,end,r,c,k] of [[-.438,-.378,.068,ink,0],[-.378,-.096,.059,brass,5],[-.096,.207,.094,sea,0],
    [.207,.499,.104,brass,5],[.499,.624,.144,sea,0],[.624,.68,.147,copper,9],[.68,.686,.119,blue,5]])
    rod(ray(start),ray(end),r,r,c,12,k)
}

// A reinforced shoe on each corner where the hull displaces water.
export function keel({face,wall,rod}){
  const frame=wall(0,0,0,-1)
  for(const side of [-1,1])for(const end of [-1,1]){
    const x=3.15*side,z=5.15*end
    const point=(u,v,d)=>[x+u,v,z+d*end]
    const shoe=[[-.77,-.513],[-.77,-.728],[-.581,-.91],[.397,-.91],[.654,-.738],[.654,-.513]]
    for(const s of [-1,1])face(shoe.map(([d,v])=>point(s*.234,v,d)),sea)
    for(let i=1;i<shoe.length;i++){
      const [a,y]=shoe[i-1],[b,Y]=shoe[i]
      face([point(-.234,y,a),point(.234,y,a),point(.234,Y,b),point(-.234,Y,b)],i===3?walnut:sea,6)
    }
    for(const d of [-.388,.171]){
      frame.box(x,-.708,-z-end*d,.492,.399,.104,copper,9)
      rod(point(.224*side,-.729,d),point(.267*side,-.729,d),.039,.039,brass,6,5)
    }
  }
}
