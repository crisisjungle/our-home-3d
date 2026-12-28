// Dimensions are metres. Four free clustered piers on either side support
// five pointed arcades. The shorter western bay belongs to the tower block.
import { PI,TAU,tex,frame } from '../domes/stonework.js'
import { relief } from '../domes/carved-relief.js'
import { signs,mix,pale,stone,joint,iron,oak,dark,gilding,head,archivolt,interval } from './masonry.js'
import { axes,nave,aisle,outside,centrePier,chapel,choir,tower,barrel,crown,spring,arcRise } from './plan.js'
import { windowAt } from './windows.js'
import { vaults } from './vaults.js'

const lime=0xf3eddf,base=0x938478,shaft=0xb2a49a
const molded=0xac9c8b
const faceStone=0xb2a496

function pier(b,x,s,i){
  const z=centrePier*s
  const cap=spring+.032
  const profile=[[-.097,1.101],[.239,1.101],[.301,1.074],[.344,1.021],
    [.515,1.021],[.636,.913],[.684,.898],[.73,.826],[cap-.371,.826],
    [cap-.323,.85],[cap-.251,.88],[cap-.18,.94],[cap-.116,.926],[cap,.992]]
  b.lathe(x,z,profile,shaft,8,PI/8)
  for(let j=0;j<4;j++){
    const a=j*PI*.5
    b.frame(x,z,a,()=>{
      const r=.725
      b.box(r,5.398,0,.411,10.574,.592,shaft)
      // Narrow rolls between the broad fillets. The darker bands are the
      // actual sandstone courses behind the pulpit in the nave photograph.
      for(const s of signs){
        b.cylinder(r+.017,s*.309,.533,cap,.106,molded,8)
        b.cylinder(r+.184,s*.265,.533,cap,.067,0xcdb69a,8)
      }
      for(let j=0;j<4;j++){
        const y=mix(.672,cap-.216,j/4),h=(cap-.888)/4
        const a=[r+.206,y,-.234],d=[r+.206,y,.234]
        b.surface([d,a,[a[0],y+h,a[2]],[d[0],y+h,d[2]]],tex('pierStone',0xf4ece4,null,1.107))
      }
      for(const [y,r0,h]of [[.42,.372,.269],[.64,.339,.071],[cap-.292,.354,.098],[cap-.11,.42,.117]]){
        b.box(r,y,0,.53,h,r0*2,y>.5?shaft:base)
      }
    })
  }
  for(let j=0;j<4;j++){
    const a=PI/4+j*PI/2
    b.cylinder(x+Math.cos(a)*.762,z+Math.sin(a)*.762,.685,cap,.093,0xb9a38d,8)
  }
  // Statues stand on consoles on the nave side of the arcades.
  b.frame(x,z,s*PI/2,()=>{
    for(const [h,r,d,m] of [[10.729,.31,.37,0xd5c7ac],[10.877,.335,.448,0xcdb89a],
      [11.012,.416,.514,0xe4dbc9],[11.106,.487,.57,pale],[11.249,.502,.561,0xece5d9]]){
      b.box(-.965,h,0,d,.147,2*r,m)
    }
    // Uoaei1's east-facing view and Wang's view towards the organ record
    // the visible surfaces. Recessed sides are modelled in limestone.
    const western=i<=2
    const key=western?(s<0?'statueOrgan':'angelOrgan'):(s<0?'saintLeft':'saintRight')
    const side=s<0
    const stations=western?[[0,38,72],[6,32,78],[12,29,72],[19,31,69],[27,9,81],[38,10,91],
      [51,18,83],[65,14,77],[79,20,75],[94,21,68],[100,18,78]]:
      side?[[0,55,67],[8,29,86],[13,39,76],[23,32,78],[28,19,90],[41,16,83],[53,17,78],[69,22,65],[84,25,73],[95,27,63],[100,26,74]]:
      [[0,41,59],[13,14,86],[19,25,79],[27,20,73],[37,19,90],[46,11,78],[63,16,71],[75,21,67],[91,12,76],[100,18,81]]
    const w=western?33:24,h=100
    const angle=western?.613:-.636
    b.frame(-1.203,0,angle*s,()=>{
      relief(b,key,[w,h],stations.map(([y,l,r])=>[y,l*w/100,r*w/100]),[0,11.329,0],[w/2,h],.02536,.22,0xe6ddcc,.961)
    })
  })
}

function arch(b,x0,x1,s,i){
  const a=[x0,s*centrePier],c=[x1,s*centrePier],d=centrePier-nave
  b.line(...(s>0?[c,a]:[a,c]),w=>{
    const r=w/2-.767
    const height=spring+arcRise+.735
    head(b,-d,d+.398,spring,0,r,arcRise,height,faceStone,.248)
    for(const sign of signs){
      interval(b,-d,d+.398,spring-.071,height,-w/2*(sign<0?1:0)+Math.max(0,sign)*r,
        sign<0?-r:w/2,faceStone)
    }
    for(const back of [false,true])b.frame(back?d+.371:-d,0,back?PI:0,()=>{
      for(const [u,c,t,p]of [[.01,0x988877,.085,.136],[.109,0xd4bf9e,.074,.169],
        [.206,0xa4927d,.102,.079],[.311,0xd2c0a4,.079,.112]]){
        archivolt(b,.024,spring,0,r+u,arcRise+u,t,p,c,.248)
      }
    })
    // Spandrels and limewashed wall to the clerestory.
    interval(b,-d+.012,d+.372,height-.033,barrel+2.24,-w/2-.016,w/2+.016,lime)
    const edge=-d-.007
    const y=14.528,radius=1.426
    // Thin plaster above the stone voussoirs.
    b.wall(edge,y,0,w+.013,barrel-y+2.431,lime)
    windowAt(b,edge-.02,21.337,0,radius*2,6.182,4,s>0?'south':'north')
    for(const side of signs){
      b.box(edge-.042,22.415,side*(w/2-.206),.106,11.346,.116,0xe2d9ca)
      b.box(edge-.054,26.146,side*(w/2-.206),.231,.213,.286,pale)
    }
  })
}

function wallPier(b,x,z,h){
  b.cylinder(x,z,-.05,h,.17,0x9e8970,8)
  for(const d of signs)b.cylinder(x+.159*d,z,.1,h,.082,0xb59b7e,7)
  b.cylinder(x,z,-.026,.582,.317,base,8)
}

function lateral(b,a,c,s,i){
  const z=s*outside
  b.line(...(s>0?[[c,z],[a,z]]:[[a,z],[c,z]]),w=>{
    interval(b,0,.3,-.161,16.24,-w/2-.051,w/2+.051,lime)
    b.box(-.083,.357,0,.17,.717,w,base)
    b.box(-.075,.746,0,.218,.07,w,faceStone)
    // The second bay counted from the east contains a lateral doorway.
    const gate=i===3,sacristy=i===4&&s>0
    if(gate||sacristy){
      const r=sacristy?1.064:1.153,y=sacristy?2.923:3.23
      b.wall(-.23,.011,0,2*r,y,oak)
      b.disc(-.233,y,0,r,1.16,0x61462c,18,0,PI)
      archivolt(b,-.138,y,0,r,1.137,.236,.184,molded,.3)
      for(const side of signs){
        b.box(-.22,y*.49,side*(r+.126),.242,y+.081,.204,molded)
        for(let j=0;j<2;j++){
          frame(b,-.251,.213+y*j*.465,side*r*.503,.866*r,1.218,.06,.045,dark)
        }
      }
      b.box(-.237,y/2,0,.074,y,.092,dark)
      b.bead(-.28,1.147,.195,.057,gilding,7)
    }
    if(!sacristy){
      const painted=s>0?gate:i===1
      const sill=gate?7.996:4.807
      windowAt(b,-.027,sill,0,painted?3.384:2.507,13.643-sill,painted?4:3,
        painted?'colour':'clear')
    }
  })
  wallPier(b,c,s*(outside-.134),sideSpringHeight)
}

const sideSpringHeight=10.656
function apseWalls(b){
  for(const [j,border]of [choir,chapel(-1),chapel(1)].entries()){
    for(let k=0;k<border.length-1;k++){
      const a=border[k],c=border[k+1]
      const main=j===0,high=main?30.47:16.246
      b.line(a,c,w=>{
        interval(b,0,.38,-.178,high,-w/2-.139,w/2+.139,lime)
        b.box(-.084,.447,0,.207,.963,w,base)
        if(main){
          const nextToArch=k===0||k===5
          if(!nextToArch){
            windowAt(b,-.03,5.041,0,2.793,22.228,3,'choir')
            b.box(-.146,4.852,0,.297,.214,w,0xd3beac)
          }else{
            windowAt(b,-.03,21.347,0,2.348,6.274,4,k?'south':'north')
          }
          for(const s of signs){
            b.box(-.116,14.105,s*(w/2-.063),.254,28.676,.206,0xf5efdf)
            for(const h of [23.018,23.167])b.box(-.164,h,s*(w/2-.078),.304,.108,.417,pale)
          }
        }else if(k>0&&k<4)windowAt(b,-.026,4.614,0,1.982,8.892,2,'clear')
      })
      if(!main){
        wallPier(b,...a,sideSpringHeight)
      }
    }
  }
}

function western(b){
  // Six-light tracery and pointed west window above the organ loft.
  b.frame(tower,0,PI,()=>{
    interval(b,0,.349,-.073,30.68,-outside-.41,outside+.41,lime)
    windowAt(b,-.022,9.39,0,5.284,16.532,6,'west')
    for(const s of signs)windowAt(b,-.014,4.058,s*10.028,1.886,8.095,2,'clear')
    b.wall(-.086,.001,0,1.9,3.028,'oakDoor')
    for(const s of signs){
      b.wall(-.174,2.155,s*2.369,.892,1.36,s>0?'portalNorth':'portalSouth')
      frame(b,-.213,2.13,s*2.369,.909,1.39,.043,.064,gilding)
    }
  })
  for(const s of signs){
    b.line([tower-.18,outside*s],[axes[0]+.046,outside*s],w=>{
      interval(b,-.11,.24,-.143,16.013,-w/2-.083,w/2+.083,lime)
    })
    const left=s*(nave-.774),right=s*(aisle+.997)
    const a=Math.min(left,right),c=Math.max(left,right)
    // Narrow openings through the solid tower walls to the two side bays.
    for(const [x0,x1]of [[tower-.113,3.837],[6.279,axes[0]+.028]]){
      interval(b,x0,x1,-.098,15.831,a,c,molded)
    }
    interval(b,3.816,6.295,3.347,15.824,a,c,molded)
    interval(b,tower-.057,axes[0]+.086,15.818,30.85,
      Math.min(nave*s,aisle*s),Math.max(nave*s,aisle*s),lime)
    const z=s*(outside+aisle)/2
    for(const q of signs){
      b.box(axes[0]-.809,7.871,z+q*2.533,1.876,15.89,2.485,shaft)
    }
    head(b,axes[0]-1.861,axes[0]+.181,3.285,z,1.302,1.587,15.82,molded,.3)
  }
}

export function structure(b){
  western(b)
  for(const s of signs){
    for(const [i,x]of axes.entries()){
      pier(b,x,s,i)
      if(i<5){
        arch(b,x,axes[i+1],s,i)
        lateral(b,x,axes[i+1],s,i)
      }
    }
  }
  apseWalls(b)
  vaults(b)
}
