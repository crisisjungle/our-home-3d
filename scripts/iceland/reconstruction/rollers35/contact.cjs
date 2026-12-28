// Capture both sides of the south inlet. The fan joins the denser
// lip grid to an upstream row with six times the nominal spacing.
const {capture}=require('../gpu-channel.cjs')
const windows={}
for(let level=0;level<3;level++){
  for(const [prefix,name]of [['flow','Kirkjufellsfoss · 两级溪瀑'],['pool','Kirkjufellsá · 回流和水潭']]){
    windows[prefix+level]={name,level,box:[-6.37,-11.38,18.21,2.42,-2.42,21.68],air:false}
  }
}
const times=[...Array.from({length:13},(_,i)=>4.3+.313*i),4.3+1/30,4.3+2/30,4.4,4.3+4/30,119.995,120.002]
capture(process.argv[2],process.argv[3],windows,times).catch(e=>{console.error(e);process.exitCode=1})
