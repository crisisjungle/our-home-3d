// Render the reference poses, the legacy position and ten close or oblique checks.
const {spawnSync}=require('node:child_process')
const [ref]=require('./views.json')
const {eye,target,up,fov,hShift,shift,nearClip,frame:[w,h]}=ref
const view=(eye,target,fov,w=1122,h=675)=>({eye,target,fov,w,h})
const poses={
  roofLane:view([-383,56,-52],[-620,53,-192],49,1216,756),
  roofCastle:view([-364,88,38],[-676,98,-350],43,1216,756),
  roof29:{eye,target,up,fov,hShift,shift,nearClip,w,h,cylinder:ref.cylinder,ref:'roof29'},
  roof29fly:{...ref.fly,w:1344,h:771,ref:'roof29'},
  l20:{...view([-338.06775,35.25876,-96.13994],[-352.63818,34.80342,-109.83282],70.369313,1920,1200),
    up:[-.02473075,.99967015,-.00692756],nearClip:3.2},
  l20r:{...view([-337.6392568,35.4435396,-96.1185419],[-352.40166,34.9005313,-109.6009969],69.9785888,1920,1200),
    up:[-.02014827,.99963135,-.01819929],hShift:.009851577,shift:-.008659878,nearClip:3.2},
  upper:view([-395,33.8,-129.5],[-404,28.5,-119.6],47,1166,724),
  look:view([-385.25,38.63,-94.62],[-400.3,26.6,-116.93],49,1176,785),
  vent:view([-451,31.6,-49],[-452,26.3,-69],40),
  ventB:view([-455.6,32.8,-89],[-452,27,-70],39),
  hood:view([-461,36,-38],[-477,24,-62],42),
  skylights:view([-438,36,-65],[-433,23,-89],57),
  northRow:view([-418,33,-106],[-440,24,-129],46),
  facade:view([-461,37,-77],[-472,27,-102],50)
}
for(const id of ['roof29','roof29fly','upper','vent','hood'])poses[id+'night']={...poses[id],night:true}
if(!process.env.MLDIR)throw Error('Set MLDIR to a dated directory outside the repository')
const result=spawnSync(process.execPath,[require.resolve('../mala_capture.cjs'),...Object.keys(poses)],
  {stdio:'inherit',env:{...process.env,MLPOSE:JSON.stringify(poses)}})
if(result.error)throw result.error
process.exitCode=result.status??1
