/* Replay the solved flight cameras, or record the game through its UI.
 * Launch from the project root. Run with a frozen HTML for historical
 * comparisons. All test products stay outside the project. */
const {mkdirSync}=require('node:fs')
const {resolve,join}=require('node:path')
const {execFileSync}=require('node:child_process')
const [label,input,...jobs]=process.argv.slice(2)
if(!label||!input||!jobs.length||!/^[a-z0-9_-]{1,24}$/i.test(label)){
  throw Error('capture.cjs LABEL INPUT.html survey checkpoints photos flight autumn off review …')
}
const root=resolve(process.env.CAPTURE_ROOT||'/tmp/ai-runs/home/kirk-real')
const html=resolve(input),out=join(root,label)
const measurements=['caio_001','caio_007','caio_013','caio_018','caio_023','caio_027','caio2_001','caio2_009','caio2_018']
const survey=['photo','south','ledge','high','bay','back','ridge','meadow','huts','cabin','real16','west','ford','real99','fells','lip','evening','night']
const checkpoints=['veil','wall83','wall84','arc','ledgeSide','cottage','guest','caio_013Fall','west','pier','bay']
const sites=['wc65','wc82','wc94','wc97','wc98','wc99','wall83','wall84','veil','guest','cottage','scree','ledge','cliff','bay','pier','upperview','lower','ortho','comparison','estuary','farmyard']
mkdirSync(out,{recursive:true})
function run(script,args,env){
  execFileSync(process.execPath,[resolve(__dirname,'..',script+'.cjs'),...args],
    {env:{...process.env,EXTRA:join(__dirname,'views.json'),...env},stdio:'inherit'})
}
function inspect(name,seconds,keys,width=1920,height=width*9/16,splat=1,settings={}){
  run('survey',[html,join(out,name),seconds?'motion':'still',keys.join(',')],
    {WIDTH:width,HEIGHT:height,SECONDS_PER:seconds,SPLAT:splat,...settings})
}
for(const job of jobs){
  if(job==='bar'){
    const file=join(out,'gravel32.json'),lens=require('./views.json').site32full
    require('node:fs').writeFileSync(file,JSON.stringify({gravel32:[...lens.slice(0,2),5]}))
    inspect('Gravel',0,['gravel32'],1440,1080,1,{EXTRA:file,FLOW:0})
    inspect('LowWater',4,['gravel32'],1152,864,1,{EXTRA:file,FLOW:0})
    inspect('HighWater',4,['fall137full'],1296,864,1,{FLOW:2})
    inspect('Shore',4,['barApproach','wetCrowns','mudShelf','wetFace','lowerShallows'],1296,864,1,{FLOW:2})
  }else if(job==='vista'||job==='cascade'||job==='deck'){
    for(const key of job==='vista'?['walked']:job==='deck'?['bar32']:['close84','close137']){
      const {w,h,start,sky,stage}=require('./viewer-kit.cjs').walkingPhoto(key)
      const file=join(out,key+'.json')
      require('node:fs').writeFileSync(file,JSON.stringify({[key]:[start,start,sky]}))
      inspect(job==='vista'?'Vista':key,0,[key],w,h,1,{EXTRA:file,FLOW:stage})
    }
  }else if(job==='walking'){
    inspect('68',0,['bank68full'],1440,1080)
    inspect('81',0,['day81'],1536,864)
    inspect('Still',0,['day82','day98','day99','day100','bank83full','bank84full',
      'site99full','site100full','facade02','facade12','facade15','facade16'],1536,1024)
    inspect('Historic',0,['site99full','site100full'],1536,1024,1,{HISTORIC_BANK:1})
    inspect('Porch',0,['facade11','facade13','facade14'],1440,1080)
    inspect('Flood',0,['pool135','fall137full'],1536,1024,1,{FLOW:2})
    if(label==='new'){
      // Keep the original autumn pair intact. The seventh sky is only
      // present in the current build, at exactly the same poses.
      const keys=['pool135','fall137full'],views=require('./views.json')
      const file=join(out,'Spring.json')
      require('node:fs').writeFileSync(file,JSON.stringify(Object.fromEntries(
        keys.map(k=>[k,[...views[k].slice(0,2),6]]))))
      inspect('Spring',0,keys,1536,1024,1,{FLOW:2,EXTRA:file})
    }
    inspect('Aerial',0,['caio20_003','caio24_010','caio_001','caio_013','caio2_009',
      'caio20_003Fall','caio24_010Fall','caio_001Fall','caio_013Fall','caio2_009Fall'],1600,900)
  }else if(job==='walk-film'){
    inspect('Moving',4,['bank84full','site99full','facade02','day98'],1296,864)
    inspect('Valley',5,['foothill36','rapidLow','gateEye','mouthZoom'],1440,810)
  }else if(job==='survey')inspect('survey',3,survey,1600)
  else if(job==='checkpoints')inspect('recheck',3,checkpoints,1600)
  else if(job==='photos')inspect('photos',0,measurements)
  else if(job==='sites')inspect('sites',0,sites)
  else if(job==='fullframe')inspect('fullframe',0,sites.filter(k=>k.startsWith('wc')||['wall83','wall84','veil','guest'].includes(k)).map(k=>k+'full'),1800,1200)
  else if(job==='off')inspect('off',0,[...measurements,...sites],1920,1080,0)
  else if(job==='east'){
    inspect('east',0,['eastern','easternDusk','easternSun',...Array.from({length:6},(_,i)=>'eastApproach'+i)],2050,820)
    inspect('side',10,['eastRun','eastClose'],1600)
  }
  else if(job==='cape'){
    inspect('cape',0,['hnausar','lantern','door','lighthouseNight','hnausarrim','cape94','bjarkarvik','kroanes','shingle','capeArc','capes','capetop'])
    inspect('shore',6,['hnausar','hnausarrim','kroanes','capeArc'],1600)
  }
  else if(job==='bridge'){
    inspect('beam',0,['bridgeEast','bridgeSide','bridgeUnder','bridgeRoadWest','bridgeRoadN',
      'walk100','walk101','walk102','walk103','walk104','walk105'])
  }
  else if(job==='crossing'){
    const approach=names=>names.map(k=>'r54_'+k)
    inspect('road',0,approach(['k350','k357','k380','k391','k403','k405','k406','channel','post',
      'mouth','name','lagoon','arail','crest','hillside','isthmus','return','shrubs','cast','dark']))
    inspect('straight',6,approach(['arail','channel','lagoon','cast']),1600)
  }
  else if(job==='myrar'){
    const inn=['farm','gatePass','stoneWall','oldDoors','fresh','front','moonlit'].map(k=>'myrar_'+k)
    inspect('farmstead',5,inn,1600)
  }
  else if(job==='details')inspect('details',6,['transit','bankrun','stairway','footbridge','overfalls'],1600)
  else if(job==='meadow'){
    inspect('fen',0,['south98','south98Sun','flower','stand','surveyFen','edgeFen','islandFen','fenRidge'])
    inspect('sedge',6,['wool','wool2'],1600)
    inspect('tussock',12,['fenRise'],1600)
  }
  else if(job==='passes')inspect('passes',9,['shoreline','scarp','tarn','cairn'],1600)
  else if(job==='bank'){
    inspect('shelf',0,['wet68full'],1920,1440)
    inspect('parapet',0,['bank68full'],1920,1440)
    inspect('hike',0,['bank83full','bank84full'],1800,1200)
    inspect('stream',8,['wet68','wall83','wall84','veil'])
  }
  else if(job==='outlet')inspect('outlet',0,['over9','lip9','spit9','shore9','peakcheck'])
  else if(job==='upper'){
    const ids=['site99','site100','site36','gap15','gap14','gap22']
    inspect('bend',0,[...ids.map(k=>k+'full'),...ids.map(k=>k+'fullSun'),'fall35full','fall137full'],1800,1200)
    inspect('bend43',0,['site32full','site32fullSun'],1920,1440)
    inspect('cove',0,['site99','site36','site32','brinkEast','brinkNorth','sod','toScar','fromCrest',
      'rockSplash','rockTop','gravelPool','tip','tooth','poolShingle','slip','notchBelow','fromPath','cross','plume'])
    inspect('spill',6,['poolArc','bankPass','lipArc','rockTop','tooth','poolShingle','tip'],1600)
  }
  else if(job==='northern'){
    inspect('boat',0,['wc94full','wc78full','wc65full'],1800,1200)
    inspect('north',0,['wc94','wc78','wc81','northFace','northSun','dome','northern','shoreward','chimney',
      'net','column','shoulder','bench','northTalus','esker','promontory','twinPeak','halo','cleft','horns',
      'rockTopWest','vitiPhoto','vitiNight','bayPhoto'])
    inspect('outward',9,['northFerry','northGlide','capCross','grassRun'],1600)
  }
  else if(job==='top')inspect('top',7,['topRun','shoreline','bank68','bank83','bank84'],1600)
  else if(job==='southern'){
    const ids=['south98','south82','south99','south100']
    inspect('highland',0,[...ids.map(k=>k+'full'),...ids.map(k=>k+'fullSun')],1920,1282)
    inspect('foothill',0,['south81full','south81','south81Sun',...ids,...ids.map(k=>k+'Sun')])
    inspect('riser',8,['toeCross','plateau','basaltPass','fallingLight'],1600)
  }
  else if(job==='rocks')inspect('rocks',0,['lowerToe','frontToe','eastToe','talus','knoll','oldRoad','pathOver','fromShip37','bridgeRoad'])
  else if(job==='crags'){
    inspect('aerial',0,['aerial12','aerial12fall'],1800,1200)
    inspect('crest',0,['ledge12','ledge12fall'],1614,1058)
    inspect('path',0,['hike12','hike12fall'],1600,1200)
    inspect('fromsea',0,['ship93','ship94','ship78'],1760,990)
    inspect('spur',0,['northFace','northern','grassRunEnd','fanHigh','fanLedge','fanToe','northLip',
      'northGroove','northDown','northFissure','northUp','fanDark','fanE','boatE','fanFace','northWash'])
    inspect('posts',0,['hillY','hillEast','hillRise','hillWire','hillHigh','hillFromAbove',
      'hillTowardFarm','hillTowardBay','hillStudy','hillStudySun','bank7','bank12','bank16','fly7','fly12','fly16','ridge7'])
    inspect('climb',8,['gateTrack','ledgeTrack','pillarTrack'],1600)
  }
  else if(job==='headwater'){
    inspect('inflow',0,['creekPeak24','creekReal','creekSplit','creekBar','creekThreshold','creekMap','creekHead'])
    inspect('creek',6,['creekDrive','creekNear','creekBar','creekOver','creekSeam'],1600)
  }
  else if(job==='gallery'||job==='legacy-gallery'){
    // The initial build had a single current and no autumn sky setting.
    const original=job==='legacy-gallery'
    for(const [folder,ids,w,h] of [
      ['porch',['01','02','12','15','16'],1800,1200],
      ['porch43',['11','13','14'],1600,1200]
    ])inspect(folder,0,ids.map(n=>'facade'+n),w,h)
    for(const [flow,keys] of [[1,['sod68','sod106','sod83']],[2,['sod137','sod84']],[0,['sod114']]]){
      run('survey',[html,join(out,'sod'+flow),'still',keys.join(',')],
        {WIDTH:1536,HEIGHT:864,...(original?{}:{FLOW:flow})})
    }
    if(!original)inspect('fall',0,['caio_001Fall','caio_013Fall','caio2_009Fall'])
  }else if(job==='shelves'){
    inspect('terrace',0,['grass35','rim35','gill35','skirt35','slate34','arch34','tuft35'],1536)
    inspect('downstream',4,['glide35','slide35','lift35'],1440)
  }else if(job==='farm'||job==='sun'){
    // Keep each lens' native aspect ratio. The moving shots below are
    // independent widescreen cameras with different angles of view.
    const suffix=job==='sun'?'Sun':'',folder=job==='sun'?'dry':'porch'
    const lenses=ids=>ids.map(id=>'facade'+id+suffix)
    inspect(folder,0,[...lenses(['01','02','12','15','16']),...['hay','threshold','play'].map(id=>id+suffix)],1800,1200)
    inspect(folder+'43',0,lenses(['11','13','14']),1600,1200)
    if(job==='farm')
    inspect('yards',5,['front','hay','play','match12','stair','threshold'],1600)
    else inspect('autumn',6,['frontSun','haySun','match12Sun','guestSun','wc82Sun','ridgecam2Sun','bank68Sun'],1600)
  }
  else if(job==='clear'){
    inspect('clear',0,['wc82fullSun','wc99fullSun','wc98fullSun','wc94fullSun','bank83fullSun','bank84fullSun','guestfullSun'],1800,1200)
    inspect('lawn',0,['bank68fullSun'],1920,1440)
  }
  else if(job==='obliques'){
    inspect('square',0,['px774','px774f'],1996,1996)
    inspect('summit-photo',0,['ridgecam2'],1614,1058)
  }
  else if(job==='overlook'){
    inspect('site',0,['dji806','dji822','standA','standB','standC','stairArt1','stairArt2','standNorth'])
    inspect('platform',0,['dji809'],1280,1920)
    inspect('steps',4,['standSweep','standSteps','standBend','standBank'])
  }else if(job==='alcove'){
    inspect('rockwall',0,['wall145','g145','upperSeat','upperPath','sunAlcove','lowerAlcove','eastPool','moonAlcove'],1920,1440)
    inspect('pool',0,['pool135'],1800,1200)
    inspect('rockwalk',5,['alcoveBank','alcoveStep','alcoveRail','alcoveRise'])
  }else if(job==='reserve'||job==='reserve-autumn'){
    const suffix=job==='reserve'?'':'Fall'
    const series=(group,n)=>Array.from({length:n},(_,i)=>group+'_'+String(i+1).padStart(3,'0')+suffix)
    inspect('hold'+suffix,0,[...series('caio20',9),...series('caio24',12)])
    inspect('flyC'+suffix,8,['caio20'+suffix])
    inspect('flyD'+suffix,11,['caio24'+suffix])
  }else if(job==='flight'||job==='autumn'){
    const suffix=job==='flight'?'':'Fall'
    inspect('flyA'+suffix,26,['caio'+suffix])
    inspect('flyB'+suffix,17,['caio2'+suffix])
  }else if(job==='cascades')inspect('cascades',7,['veil','wall83','wall84','arc'])
  else if(job.startsWith('game-'))run('record',[label,job.slice(5)],
    {CAPTURE_FILE:html,CAPTURE_ROOT:root,CAPTURE_WIDTH:1920,CRF:19,LOCAL_AUDIO:1})
  else throw Error('Unknown job '+job)
}
