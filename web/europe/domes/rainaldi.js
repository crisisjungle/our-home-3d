// Sant'Agnese in Agone. The photographic controls in d3_0, d3_2 and vetD
// distinguish the clocks, the belfries and Rainaldi's glazed lantern.
// Recesses stay open when viewed at an angle across Piazza Navona.
import {PI,TAU,tex,column,arch,pediment,frame} from './stonework.js'
import {lowerOpening,upperOpening,well,dial} from './agone-bells.js'
import {sample} from './agone-terrace.js'

const stone=0xded9d0,light=0xf3efe8,base=0xc1bbb4,shade=0x938a7c
const lead=0x999797,iron=0x353739,bronze=0x97754b
const both=[-1,1]

// A projecting order steps out at each of the four diagonal pairs of
// columns. Its profile continues across the projecting blocks and curves
// back over the opening. The outer corners are square at the lower stage.
function cornice(b,profile,upper){
  const side=upper?[[0,3.07],[.59,3.01],[1.21,2.82],[1.42,3.29],[2.28,2.77],[2.77,2.28],
    [3.29,1.42],[2.82,1.21],[3.01,.59],[3.07,0]]:
    [[0,4.095],[.83,4.017],[1.91,3.84],[1.91,4.14],[2.94,4.14],[2.94,3.94],
      [3.86,3.94],[3.94,3.86],[3.94,2.94],[4.14,2.94],[4.14,1.91],[3.84,1.91],[4.017,.83],[4.095,0]]
  b.around(0,0,0,4,()=>{
    let prev
    for(const [y,t,color=stone]of profile){
      const row=side.map(([x,z])=>[t*x,y,t*z])
      const material=!upper&&y>=32.53?sample('band',([x,h,z])=>[Math.max(x,z)/4.478,(h-32.47)/.722],1.535):color
      for(let i=1;i<row.length;i++){
        if(prev)b.surface([prev[i],prev[i-1],row[i-1],row[i]],material)
        if(!prev||y===profile.at(-1)[0])b.surface([[0,y,0],row[i],row[i-1]],prev?light:shade)
      }
      prev=row
    }
  })
}
function flame(b){
  b.box(0,43.825,0,.419,.298,.428,base)
  b.lathe(0,0,[[43.953,.159],[44.072,.124],[44.267,.292],[44.435,.327],[44.493,.245]],light,8)
  for(const t of [-.19,0,.19]){
    const h=t===0?45.016:44.85
    b.surface([[-.098,44.445,t-.086],[.112,44.434,t+.108],[.085,h,t*1.433]],light)
    b.surface([[.112,44.434,t+.108],[.087,44.445,t-.08],[.085,h,t*1.433]],stone)
  }
}
function crown(b){
  cornice(b,[[40.026,.978],[40.112,1.008,base],[40.234,1.028,light],
    [40.481,1.021],[40.559,1.054,light],[40.996,1.054],[41.112,1.08,light],
    [41.184,1.058,base],[41.327,1.103,stone],[41.676,1.101,base],[41.761,1.133,light],
    [41.914,1.131],[42.016,1.172,stone],[42.112,1.181,light],[42.298,1.178]],true)
  b.lathe(0,0,[[42.282,2.42],[42.74,2.314],[43.784,2.19],[44.072,2.366],[44.25,2.451,light]],stone,24)
  b.around(0,0,0,4,()=>{
    b.wall(-2.367,42.718,0,1.51,.826,sample('console'))
    for(const s of both){
      b.beam([-1.956,43.833,s*.997],[-2.462,42.392,s*1.327],.359,stone,.24)
      b.beam([-1.993,43.714,s*.992],[-2.45,43.897,s*1.322],.33,light,.144)
    }
    b.frame(-2.231,2.231,PI/4,()=>{
      b.box(0,42.947,0,.675,1.157,.648,stone)
      b.box(0,43.587,0,.786,.15,.762,light)
      flame(b)
    })
  })
  // Lead ogee and its raised seams. Heights are inverted from both camera
  // plates using the globe and cornice as independent reference points.
  const arc=[[44.213,2.47],[44.539,2.221],[44.73,1.936],[45.384,1.47],
    [46.011,1.186],[46.783,.99],[47.334,.886],[47.585,.871]]
  b.lathe(0,0,arc,tex('leadA',0xe4e7ef,([x,y,z])=>[
    Math.atan2(z,x)*3/PI,(y-44.21)/3.657]),24,PI/24,false)
  b.around(0,0,0,8,()=>{
    for(let i=1;i<arc.length;i++){
      const [y,r]=arc[i-1],[h,v]=arc[i]
      b.surface([[-r-.051,y,-.062],[-r-.051,y,.062],[-v-.051,h,.062],[-v-.051,h,-.062]],lead)
    }
  },PI/8)
  b.lathe(0,0,[[47.579,.873],[47.673,1.033,light],[47.81,.884],
    [48.13,.783],[48.305,.438,stone],[48.592,.259],[48.68,.37,light],[48.87,.128],[49.147,.104]],lead,12)
  b.bead(0,49.391,0,.349,0x777661,12,.397)
  b.cylinder(0,0,49.743,52.02,.039,iron,7,.022)
  b.box(0,51.397,0,.047,.062,.686,iron)
  b.close(()=>{
    // The two brass collars carry a freely turning pierced olive branch.
    // Trace the metalwork in the Wilfredor elevation relative to the ball.
    for(const end of both)b.bead(0,51.397,end*.329,.054,iron,7,.082)
    for(const y of [50.164,50.498,50.829,51.718])b.bead(0,y,0,.064,iron,7,.058)
    const vane=0x454644
    const stem=(p,q,r=.03)=>b.beam([0,50.335+p[1],p[0]],[0,50.335+q[1],q[0]],r,vane,r)
    const prongs=[
      [[0,.163],[-.197,.299],[-.325,.298],[-.548,.241]],
      [[0,.05],[-.253,.108],[-.418,.042],[-.653,-.037],[-1.021,.055]],
      [[0,-.171],[-.23,-.106],[-.433,-.102],[-.688,-.26],[-1.024,-.288]],
      [[0,-.16],[-.151,-.346],[-.321,-.412],[-.607,-.323]]
    ]
    for(const branch of prongs){
      for(let i=1;i<branch.length;i++){
        const [z,y]=branch[i],prev=branch[i-1]
        stem(prev,[z,y])
        const a=Math.atan2(y-prev[1],z-prev[0]),n=i===branch.length-1?3:1
        for(let j=0;j<n;j++){
          const u=z+(prev[0]-z)*j/n,v=y+(prev[1]-y)*j/n
          for(const s of both){
            const angle=a+s*(.966+.149*j),c=Math.cos(angle),d=Math.sin(angle)
            const leaf=(r,w)=>[0,50.335+v+r*d+w*c,u+r*c-w*d]
            b.surface([leaf(0,0),leaf(.078,-.026),leaf(.144,0),leaf(.066,.026)],vane)
          }
        }
      }
    }
  })
}
// Fit the lower and upper orders independently. The octagonal cap has a
// pronounced step back from the corner pilasters of the rectangular stage.
function order(source,scale,cx=source.ox,cz=source.oz){
  const b=Object.create(source)
  b.surface=function(points,m,uv,shade){
    const scaled=points.map(([x,y,z])=>[x*scale,y,z*scale])
    const {ox,oz}=this
    this.ox=cx+(ox-cx)*scale;this.oz=cz+(oz-cz)*scale
    source.surface.call(this,scaled,m,uv,shade)
    this.ox=ox;this.oz=oz
  }
  return b
}
export function campanile(b,x,z){
  dial(b,z)
  b.frame(x,z,0,()=>{
    b.box(0,23.017,0,8.341,.286,8.341,stone)
    const lower=order(b,.921),upper=order(b,.912)
    for(const s of both)for(const t of both){
      lower.box(2.692*s,27.607,2.692*t,2.487,9.254,2.487,stone)
      // Tone down the shaded stone inside the tunnel of the two arches.
      lower.box(2.566*s,27.388,t*1.471,2.379,8.534,.208,0x776655)
    }
    lower.around(0,0,0,4,i=>lowerOpening(lower,i,z>0))
    cornice(lower,[[31.43,.969],[31.469,.992,light],[31.831,.997],
      [31.881,1.004,base],[32.061,1.013],[32.106,1.038,light],[32.282,1.031],
      [32.53,1.062,light],[32.738,1.06],[32.794,1.079,base],
      [32.957,1.083,light],[33.189,1.083]],false)
    upper.around(0,0,0,4,i=>upperOpening(upper,i))
    well(b,z>0)
    crown(upper)
  })
}

function pilaster(b,z,w){
  b.box(-.117,31.645,z,.51,10.26,w,light)
  for(const [y,d,h,u,t] of [[26.266,.784,.415,1.225,stone],[26.61,.666,.247,1.182,light],
    [26.793,.624,.101,1.129,base],[35.208,.557,.138,1.082,base],
    [35.66,.698,.793,1.153,light],[36.211,.864,.275,1.374,light]]){
    b.box(.079-d*.5,y,z,d,h,w*u,t)
  }
  b.wall(-.633,35.279,z,1.149*w,.783,tex('RainaldiFoot'),2.38)
}
function archedHood(b){
  // The mouldings are circular segments, not complete semicircles.
  const a=.587,c=PI-a
  for(let i=0;i<16;i++){
    const at=j=>{
      const v=a+j*(c-a)/16
      return [-.248,32.478+2.004*Math.sin(v),3.097*Math.cos(v)]
    }
    const u=at(i),v=at(i+1)
    b.surface([u,v,[v[0],33.331,v[2]],[u[0],33.331,u[2]]],base)
  }
  b.ring(-.081,32.516,0,3.352,2.346,.189,.752,light,22,a,c)
  b.ring(-.133,32.483,0,3.199,2.133,.127,.437,stone,22,a,c)
  b.ring(-.204,32.492,0,3.121,2.012,.097,.274,light,22,a,c)
  b.wall(-.327,33.781,0,1.677,.603,tex('drumAg',0xffffff,
    ([,y,z])=>[.506+z/5.59,.457+(y-33.781)/7.047]),2.132)
}
export function tambour(source,x){
  const b=order(source,.923,x,0)
  // The strongly foreshortened corners are paired pilasters, with a
  // projecting return above each pair. The ochre lintel visibly covers the
  // upper part of each aperture, above a much shorter area of black glass.
  const r=11.942
  b.lathe(x,0,[[22.764,13.339],[24.232,13.182],[25.263,12.697],[25.625,13.217,light],
    [25.991,13.042],[26.33,12.927],[36.431,12.927],[37.069,13.14],[38.19,13.37]],stone,8)
  b.around(x,0,r,8,i=>{
    // Window reveal and stepped frame. The lighter transom is a separate
    // piece of the frame in front of the inset dark glazing.
    b.wall(-.022,27.366,0,3.128,6.09,base)
    b.wall(-.047,27.541,0,2.895,4.456,tex('RainaldiGlass'),1.317)
    b.wall(-.052,31.995,0,2.895,1.29,tex('RainaldiLintel'),1.556)
    frame(b,-.02,27.475,0,3.196,5.909,.142,.216,shade)
    frame(b,-.026,27.116,0,3.767,6.447,.223,.421,light)
    frame(b,-.177,27.048,0,3.99,6.683,.103,.327,stone)
    b.box(-.354,27.084,0,.761,.23,4.483,light)
    b.box(-.173,26.841,0,.664,.253,4.19,base)
    b.box(-.186,33.527,0,.711,.241,4.062,light)
    b.box(-.117,33.682,0,.572,.095,4.271,base)
    for(const s of both){
      b.box(-.285,32.733,s*2.047,.237,1.228,.177,light)
      b.box(-.149,33.119,s*2.182,.381,.393,.268,stone)
      b.box(-.25,32.845,s*2.179,.419,.12,.401,light)
      pilaster(b,s*3.435,1.007)
      pilaster(b,s*4.471,.961)
    }
    if(i%2)pediment(b,-.469,33.647,0,5.183,1.498,light,.227)
    else archedHood(b)
    b.close(()=>{
      for(const z of [-.713,0,.713])b.box(-.082,29.786,z,.041,4.417,.049,0x171d21)
      for(let h=28.268;h<31.967;h+=.739)b.box(-.082,h,0,.041,.048,2.907,0x161c22)
    })
    // Deep, stepped cornice above both orders of the drum. The ogee
    // returns bend inwards towards the oculus directly over the window.
    for(const s of both){
      const row=[[0,-.269],[1.129,-.237],[2.076,-.14],[2.741,-.046],[2.741,-.586],[4.104,-.586],[5.26,-.586]]
      let prev
      for(const [y,d,m] of [[36.308,.004,light],[36.506,.143,stone],[36.73,.161,base],
        [36.843,.224,light],[37.426,.234,stone],[37.651,.385,light],[37.748,.478,base],
        [37.979,.718,light],[38.131,.742,stone],[38.161,.641,lead]]){
        const cur=row.map(([v,t])=>[t-d,y,v*s])
        for(let j=1;j<row.length;j++){
          if(prev)b.surface([prev[j-1],prev[j],cur[j],cur[j-1]],m)
          if(y>38.15)b.surface([cur[j-1],cur[j],[1.674,y,cur[j][2]],[1.674,y,cur[j-1][2]]],lead)
        }
        prev=cur
      }
    }
  })
  b.lathe(x,0,[[38.036,12.591],[38.123,12.57]],stone,48)
}

export function belvedere(b,x){
  b.frame(x,0,0,()=>{
    b.lathe(0,0,[[53.3,3.13],[53.62,3.208],[53.701,3.239,iron],[53.784,3.214,lead]],lead,48)
    b.lathe(0,0,[[53.738,2.443],[54.412,2.467],[54.695,2.372],[54.819,2.255,light],
      [59.346,2.255],[59.455,2.653],[59.709,2.699],[59.835,2.958,light],
      [60.074,2.866],[60.244,2.922,light],[60.377,2.831]],stone,8)
    b.around(0,0,2.089,8,()=>{
      arch(b,-.018,53.921,0,.922,4.32,.132,light,0x5b6263)
      b.wall(-.072,54.08,0,.821,3.611,0x818788)
      b.close(()=>{
        for(const y of [54.85,55.809,56.819,57.729])b.box(-.084,y,0,.056,.045,.871,iron)
        b.box(-.081,55.872,0,.047,3.737,.033,iron)
        b.ring(-.084,57.666,0,.664,.674,.069,.144,stone,18,0,PI)
        b.wall(-.122,58.368,0,1.024,.551,tex('RainaldiUrn'),1.368)
      })
    })
    b.around(0,0,2.479,8,()=>{
      b.box(.125,54.262,0,.716,1.041,.738,stone)
      b.box(.103,54.756,0,.785,.177,.793,light)
      column(b,0,0,54.789,59.393,.213,light,base,9)
      b.box(.069,59.716,0,.887,.748,.676,stone)
      b.box(.115,60.154,0,1.173,.342,.884,light)
      b.lathe(0,0,[[60.258,.235],[60.603,.195],[60.746,.128],[60.866,.16],
        [61.113,.097],[61.384,.075],[61.541,.113],[61.996,.031]],light,7)
    },PI/8)
    b.close(()=>{
      b.lathe(0,0,[[54.719,3.527],[54.772,3.527]],iron,56,0,false)
      b.around(0,0,3.521,84,()=>b.box(0,54.228,0,.036,1.086,.038,iron))
    })
    const profile=[[60.263,2.326],[60.616,2.136],[60.807,1.847],[60.881,1.888,light],
      [61.097,1.583],[61.443,1.526],[61.846,1.39],[62.217,.914],[62.487,.55],
      [63.154,.426],[63.335,.579,stone],[63.499,.359],[64.253,.196]]
    b.lathe(0,0,profile,lead,8)
    b.around(0,0,0,8,()=>{
      for(let j=1;j<profile.length-1;j++){
        const [p,r]=profile[j-1],[q,s]=profile[j]
        b.surface([[-r-.104,p,-.087],[-r-.104,p,.087],[-s-.104,q,.087],[-s-.104,q,-.087]],stone)
      }
    },PI/8)
    // Both independent photo projections place the centre of the globe
    // close to the published 65 m. The cross rises beyond it into the sky.
    b.bead(0,65,0,.626,bronze,16,.864)
    b.frame(0,0,-.277,()=>{
      b.box(0,67.16,0,.081,2.878,.084,iron)
      b.box(0,67.267,0,.091,.093,2.07,iron)
      for(const s of both){
        for(const p of both){
          b.ring(.038,67.269+.104*p,.809*s,.149,.142,.047,.078,iron,9)
          b.ring(.038,67.269+.967*p,.098*s,.135,.162,.046,.078,iron,9)
        }
        b.ring(.038,67.263,1.018*s,.172,.112,.042,.078,iron,10)
      }
    })
  })
}
