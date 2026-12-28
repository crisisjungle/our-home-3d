// The earlier stone front next to the church survives in the 1983–95
// Battisti complex. Keep the decorated strip independent from the granite
// offices, the recessed flag bay, the ground passage and the slotted corner.
import {IRON,PANE,LAMP,IVORY,STONE,SKYLIGHT,VENT,LEAD,tone,cornice} from './stone.js'
import {picture,strip,pane,DISPLAY,GRIT,GRANITE} from './street-stone.js'
import survey from './via.json' with {type:'json'}
import {plate} from './street-roofs.js'

const plaster=0xe1d8c9,ash=0xbcb5a7,pearl=0xc3beba,sand=0xaca395,metal=0x524e4d
const glass=0x504941,warm=0xd5cabc
const side=[-1,1]
function segment(f,c,y,r,h,depth){
  const k=f.detail?14:6
  for(let i=0;i<k;i++){
    const point=(j,s,z)=>[c+(2*j/k-1)*r,y+s+h*(1-(2*j/k-1)**2),z]
    f.q([point(i,0,depth),point(i+1,0,depth),point(i+1,.111,depth),point(i,.111,depth)],null,plaster)
    f.q([point(i,0,depth),point(i+1,0,depth),point(i+1,0,.22),point(i,0,.22)],null,sand)
    f.q([point(i,.114,depth),point(i+1,.114,depth),point(i+1,.114,.214),point(i,.114,.214)],null,ash)
  }
}
function balcony(f,c,y){
  const r=1.061
  f.block(c-r,c+r,y-.159,y+.023,.047,.821,plaster,true)
  f.block(c-r+.048,c+r-.048,y+.686,y+.791,.607,.827,plaster,true)
  if(f.detail)for(let i=0;i<8;i++){
    const x=c+(i-3.5)*.221
    f.pillar(x,.705,[[y,.087],[y+.163,.084],[y+.337,.046],[y+.491,.091],[y+.689,.058]],ash,6)
  }
  for(const s of side){
    const x=c+r*s
    f.block(x-.092,x+.092,y-.04,y+.826,.024,.82,ash,true)
    f.block(x-.133,x+.133,y-.462,y-.158,.163,.655,sand,true)
  }
  picture(f,'grayBalcony',c-r,c+r,y-.094,y+.862,.83)
}
const colonnade=6.466
function earlier(f){
  const w=f.w
  f.panel(0,6.308,w,18.097,-.193,null,0xdcd6cc)
  for(const [i,c] of [1.873,4.6].entries()){
    const r=1.183,spring=4.597,l=c-r,u=c+r
    f.opening(i===0?0:w/2,i===0?w/2:w,0,6.362,c,spring,r,.158,-.48,0xb7ac99)
    pane(f,l-.011,u+.011,.02,3.671,-.373,2,1,.046,0x3e3933,0x594841)
    picture(f,'grayDoor',l,u,.157,3.313,-.364,0xd9c8b9,null,DISPLAY)
    picture(f,'grayArch',l,u,3.659,5.923,-.314,0xd2cbc5,[.162,.098,.871,.918])
    f.block(l,u,3.341,3.615,-.379,.192,sand)
    f.panel(l+.092,3.355,u-.092,3.485,.201,null,0xf6d9ae,LAMP)
    f.block(l-.096,u+.096,.012,.148,-.166,.234,ash)
    f.arch(c,spring,r,r+.126,.129,.343,plaster)
    f.arch(c,spring,r+.159,r+.203,.148,.291,ash)
    if(f.detail){
      f.block(c-.039,c+.039,3.591,5.771,-.173,-.077,metal,true)
      f.block(l,u,4.545,4.609,-.26,-.063,metal,true)
      for(const a of [l,u])f.block(a-.081,a+.081,3.487,spring,.127,.266,ash)
    }
    picture(f,'grayOrders',c-1.371,c+1.371,6.516,12.649,-.108,i?0xfffbed:0xece3d6)
    picture(f,'grayA',c-1.025,c+1.025,6.936,10.285,.037,0xfffaed)
    for(const s of side){
      const x=c+s*.82
      f.pillar(x,.159,[[6.948,.239],[7.352,.214],[7.452,.151],[9.338,.129],
        [9.651,.222],[9.766,.241]],ash,f.detail?11:6)
      picture(f,'grayPilaster',x-.188,x+.188,9.253,9.764,.323)
      f.block(x-.218,x+.218,9.735,9.924,.029,.434,plaster)
    }
    segment(f,c,10.016,1.057,.378,.539)
    picture(f,i?'grayR':'grayL',c-.569,c+.569,10.602,12.278,.047)
    f.block(c-.859,c+.859,12.297,12.462,-.151,.331,ash)
    f.block(c-.937,c+.937,10.437,10.579,.021,.241,plaster)
    balcony(f,c,6.431)
  }
  for(const x of [.226,w/2,w-.287]){
    f.block(x-.172,x+.172,.026,4.685,-.259,.28,ash)
    f.block(x-.235,x+.235,.03,.527,-.217,.352,plaster)
    f.block(x-.253,x+.253,4.236,4.571,.032,.362,plaster)
    f.block(x-.303,x+.303,6.057,12.667,-.187,.163,ash)
    picture(f,'grayPilaster',x-.271,x+.271,6.67,10.244,.196)
    picture(f,'grayPilaster',x-.27,x+.27,10.574,12.452,.191)
    if(f.detail)f.block(x-.207,x+.207,.676,4.117,.278,.318,plaster)
  }
  picture(f,'grayHead',w/2-.618,w/2+.618,10.749,12.308,.211)
  for(const [y,d,h] of [[5.982,.322,.153],[6.211,.397,.205],[6.555,.351,.192],
    [10.351,.284,.165],[12.563,.386,.222],[12.901,.597,.264],[13.22,.344,.204],
    [15.297,.31,.163],[16.39,.483,.265],[17.258,.883,.442],[17.713,1.189,.321],[18.051,1.204,.131]])cornice(f,y,d,h,plaster)
  for(let j=0;j<5;j++){
    const c=w/2+1.056*(j-2)
    picture(f,j!==2?'grayLight':'grayCrest',c-.479,c+.479,13.227,15.182,.117)
    f.arch(c,14.614,.437,.502,.092,.27,ash,f.detail?11:6)
    f.block(c-.537,c-.437,13.229,14.619,.103,.259,plaster)
  }
  f.block(w/2-.638,w/2+.649,13.104,13.326,.127,.618,ash)
  picture(f,'grayStrip',.113,w-.096,15.363,16.356,.144)
  picture(f,'grayCornice',0,w,16.552,17.469,.399)
  if(f.detail)for(let i=0;i<15;i++){
    const x=.184+(w-.37)*i/14
    f.block(x-.081,x+.081,16.778,17.343,.289,.761,sand)
    f.block(x-.093,x+.093,17.194,17.595,.31,.94,plaster)
  }
}

const level=6.079,top=21.272
function granite(f,l,r,y,h,z=0,c=0xf1ebe4){
  f.panel(l,y,r,h,z,null,c,GRIT,[l,y,r,h])
}
function rail(f,a,r,y,z){
  f.block(a,r,y+.641,y+.679,z-.041,z+.026,0x464442,true)
  if(!f.detail)return
  for(let j=0;j<3;j++)f.block(a,r,y+.127+j*.171,y+.145+j*.171,z-.026,z+.015,metal,true)
  for(const x of [a+.033,r-.033])f.block(x-.022,x+.022,y,y+.671,z-.043,z+.022,metal,true)
}
function hotelWindow(f,c,r,y,h,j){
  f.panel(c-r-.079,y-.026,c+r+.079,h+.079,-.004,null,0x555351)
  picture(f,j%2?'hotel':'bay',c-r,c+r,y,h,.011,0xa2978c)
  if(f.detail){
    for(const x of [c-r,c+r,c])f.block(x-.033,x+.033,y,h,.018,.093,0x6c6861)
    f.block(c-r-.074,c+r+.074,y-.079,y+.014,-.022,.118,pearl)
    f.block(c-r-.079,c+r+.079,h-.043,h+.054,-.027,.137,pearl)
    rail(f,c-r,c+r,y,.198)
  }
}
function corner(f,width,height){
  f.panel(0,level,width,height,-.047,null,0x686360)
  for(let j=0;j<5;j++){
    const y=level+j*2.803,h=y+1.923
    granite(f,0,width,y,y+.453,.018)
    granite(f,0,width,h+.174,y+2.806,.018)
    const n=f.detail?22:11
    for(let i=0;i<=n;i++){
      const x=(width-.116)*i/n
      f.block(x,x+(f.detail?.076:.123),y+.438,h+.2,-.237,.022,0xb5ada4,true)
    }
  }
  granite(f,0,width,19.971,height,.019)
  f.floor(0,width,-2.126,.02,level,null,0x706960)
  f.block(width-.284,width+.121,.01,level,-.417,.021,pearl,true)
  f.block(0,width,2.861,3.043,-2.403,-.076,warm,true)
  rail(f,.07,width,3.021,-.091)
}
const modern=[
  [6.949,8.677],[9.638,11.351],[12.272,13.982],[14.946,16.621],[17.667,19.571]
]
function facing(f,limit){
  const c=20.731,left=c-4.198,right=c+4.198
  // The middle three bays are set back over the recessed entrance,
  // directly facing the transverse gallery. The wall does not cross
  // the walk at ground level.
  granite(f,0,limit,level,top,-.053)
  for(const [j,[y,h]] of modern.entries()){
    for(const [a,r,n] of [[3.509,left,4],[left,right,3],[right,limit,4]]){
      if(a===left&&j>=1&&j<=3)continue
      const step=(r-a)/n
      for(let i=0;i<n;i++)hotelWindow(f,a+(i+.5)*step,step*(j===4?.413:.316),y,h,j+i)
    }
  }
  // Open glass loggia. The broad jambs and the central plinth project
  // to different depths. The narrow top row continues across the opening.
  f.panel(left,9.553,right,16.821,-.018,null,0x3a3b40,SKYLIGHT,[0,0,13,11])
  f.block(c-1.203,c+1.203,9.447,12.738,-.12,.341,pearl,true)
  granite(f,c-1.195,c+1.195,9.468,12.706,.352)
  f.block(left,right,9.362,9.508,-.161,.231,pearl,true)
  f.block(left,right,16.794,16.977,-.133,.231,pearl,true)
  for(const x of [left,right])f.block(x-.121,x+.121,9.412,16.81,-.117,.186,warm,true)
  f.block(c-.771,c+.771,12.572,12.765,.203,.991,ash,true)
  for(const n of [-1,0,1]){
    const x=c+n*.546
    f.block(x-.025,x+.029,12.72,16.547,.831,.902,metal,true)
  }
  const end=f.child(0,.013,0,-3.387)
  corner(f,3.496,top)
  corner(end,end.w,top)
  // Side windows are independent of the upper paired hotel windows.
  for(const [a,r,n] of [[3.509,left,4],[right,limit,4]]){
    const w=(r-a)/n
    for(let j=0;j<n;j++){
      const l=a+j*w,u=l+w,m=l+w/2
      pane(f,l-.067,u+.074,.086,level,-.491,2,2,.027,metal,glass)
      f.block(l-.138,l+.145,.013,level,-.594,.019,pearl,true)
      granite(f,l-.137,l+.142,.013,level,.024)
      f.block(l,u,3.497,3.708,-.621,-.094,sand,true)
      rail(f,l,u,3.697,-.135)
      if(a===3.509&&j<=1){
        // The 2015 shopfront photograph includes three bays, the middle
        // one is unobstructed. Its jamb, sill, surround and fascia are
        // built separately from the sample of the display.
        picture(f,'ice',l+.183,u-.199,.923,3.917,-.282,0xf4eddd,null,DISPLAY)
        granite(f,l+.144,u-.134,.012,.887,-.163)
        f.block(l+.127,u-.134,.866,.963,-.453,.044,pearl,true)
        f.block(l+.207,u-.184,3.811,4.073,-.431,-.124,metal)
        f.block(l-.088,l+.089,1.276,2.694,.014,.151,0x695345,true)
        f.panel(l-.037,1.416,l+.036,2.48,.163,null,0xfff7eb,LAMP)
      }else{
        picture(f,'bay',l+.177,u-.171,.086,3.483,-.382,0x645d56)
        if(f.detail)f.block(m-.039,m+.039,.018,3.414,-.387,-.26,metal,true)
      }
    }
  }
  for(const x of [left,right]){
    f.block(x-.268,x+.279,.019,level,-2.254,.038,pearl,true)
    granite(f,x-.262,x+.274,.026,level,.043)
  }
  f.band(top-.164,.167,.137,.296,sand,0,limit)
}
function courtyard(b){
  const rim=survey.court
  const h=24.311
  plate(b,[rim],h,0xbdbab1)
  // The seven-storey return straddles the public ground passage. Leave
  // the full route footprint free, including the acute turn on the south.
  plate(b,[rim],level-.049,0x846d5b)
  for(let i=0;i<rim.length;i++){
    const f=b.frame(rim[(i+1)%rim.length],rim[i])
    granite(f,0,f.w,level-.043,h,-.014)
    if(i<=2){
      if(i===0)granite(f,2.446,f.w,.02,level,.009)
      if(f.w>=4){
        for(let j=0;j<2;j++)for(const [k,[y,s]] of modern.concat([[20.913,22.78]]).entries())
          hotelWindow(f,f.w*(j+.5)/2,.836,y,s,j+k)
      }
      f.block(0,f.w,level-.136,level+.064,-.074,.12,warm)
    }
  }
  for(const i of [0,1,2]){
    // OSM vertices here mark the three passage exits. Place supports
    // on the spandrels between the entrances, never on a route vertex.
    const x=(rim[i][0]+rim[i+1][0])*.5,z=(rim[i][1]+rim[i+1][1])*.5
    const f=b.frame([x,z],[x+1,z])
    f.pillar(-.063,.078,[[.022,.231],[.252,.229],[.27,.168],[5.78,.168],[6.08,.292]],0xb1aa9c,8)
  }
}
function portico(floor,b){
  // Covered link follows OSM way 165419179 through the public courtyard.
  const line=survey.ciro
  let distance=0
  for(let j=1;j<line.length;j++){
    const f=b.frame(line[j-1],line[j]),walk=floor?.frame(line[j-1],line[j])
    const w=f.w,r=j===1?2.409:1.731
    walk?.floor(-.339,w+.47,-r,r,.048,null,0xf9efe5,GRANITE,[[-r,distance],[r,distance],[r,distance+w],[-r,distance+w]])
    if(j<=2){
      f.floor(0,w+.803,-r-.212,r+.212,level-.032,null,0x7c736a)
      for(const s of side){
        const z=s*r,a=j===1?2.16:0,end=j===2&&s===1?w-1.07:w+.27
        f.panel(a-.048,.024,end,level,z,null,0x45504c,SKYLIGHT,[0,0,end*.59,3])
        f.block(a,end,2.887,3.151,z-.147,z+.146,0x695e55,true)
        for(let x=a;x<end-.09;x+=2.517)f.block(x-.117,x+.153,.014,level,z-.188,z+.182,0x726e60,true)
      }
      if(f.detail)f.floor(.201,w*.886,-.083,.081,level-.062,null,0xfaf5d4,LAMP)
    }
    distance+=w
  }
  if(floor)for(const [i,route] of [survey.ciroSouth,survey.ciroMiddle].entries()){
    for(let j=1;j<route.length;j++){
      const f=floor.frame(route[j-1],route[j])
      f.floor(-.12,f.w+.23,-1.197,1.197,.039+i*.004,null,0xe4ded7,GRANITE,[[0,0],[f.w,0],[f.w,2.394],[0,2.394]])
    }
  }
  courtyard(b)
}
export function battisti(b,floor){
  const v=survey.battisti
  const f=b.frame(v[7],v[4]),limit=f.w-colonnade
  // Single retained strip with a set-back return. Avoid a second front
  // in the opening between the shopfronts.
  earlier(f.child(limit,0,f.w,0))
  facing(f,limit)
  const reveal=f.child(limit,0,limit,-3.514)
  granite(reveal,0,reveal.w,16.878,top,.017)
  granite(f,limit,f.w,17.883,top,-3.499)
  f.floor(limit,f.w,-3.511,.049,18.059,null,ash,LEAD)
  for(let i=0;i<v.length;i++){
    if(i===4||i===5||i===6)continue
    const a=b.frame(v[i],v[(i+1)%v.length])
    // The north passage exits between service courts on the other side.
    let l=i===7?3.329:0
    const h=i===8||i===9||i===11?level:0
    const back=i<4
    granite(a,l,a.w,back?7.291:h,top,-.064)
    if(i===7)granite(a,0,l,0,level,-2.51)
    if(a.w>4.43&&!back){
      const count=Math.round((a.w-l)/3.06),step=(a.w-l)/count
      for(let j=0;j<count;j++){
        const c=l+step*(j+.5)
        for(const [k,[y,h]] of modern.entries())hotelWindow(a,c,Math.min(1.068,step*.32),y,h,k)
        if(i===7)pane(a,c-step*.395,c+step*.395,.161,level,-.02,2,2,.033,metal,glass)
      }
    }
    if(i===8||i===9){
      const l=i===8?0:2.267,r=i===8?a.w-2.23:a.w
      granite(a,l,r,.027,level,-.063)
    }
  }
  const cap=v.slice()
  cap.splice(4,4,f.base(f.w,-3.516),f.base(limit,-3.516),f.base(limit),v[7])
  plate(b,[cap],top,0xc8beb0)
  const ceiling=f.child(16.536,0,24.925,0)
  ceiling.floor(0,ceiling.w,-7.584,0,level+.004,null,metal)
  for(const x of [0,ceiling.w]){
    const r=ceiling.child(x,-7.65,x,0)
    r.panel(0,0,r.w,level,0,null,0x434a48,SKYLIGHT,[0,0,5,3])
  }
  portico(floor,b)
}
