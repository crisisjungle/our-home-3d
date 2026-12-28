// Run the offline artefact, including real shaders, without a development server.
// npm run test:europe [-- /path/to/alternate.html]    EUROPE_HOME=1 checks G/T.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const file=path.resolve(process.argv[2]||path.join(__dirname,'..','教堂之城·飞屋旅行.html'))
const url=pathToFileURL(file)
async function run(){
  assert.ok(fs.existsSync(file),'先运行 npm run build:europe')
  const errors=[],external=[]
  const browser=await chromium.launch({headless:true,channel:process.env.EUROPE_CHROME||'chrome',
    args:['--enable-unsafe-swiftshader']})
  try{
    const p=await browser.newPage({viewport:{width:1168,height:755},acceptDownloads:true})
    p.setDefaultTimeout(45000)
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{
      if(m.type()==='error'||/GL_INVALID|context lost|THREE.WebGLProgram|Computed radius is NaN/.test(m.text()))errors.push(m.text().slice(0,350))
    })
    p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())})
    await p.goto(url.href+'?qa',{timeout:95000})
    await p.waitForFunction(()=>document.documentElement.dataset.ready)
    assert.equal(await p.evaluate(()=>document.documentElement.dataset.ready),'true',errors.join('\n'))
    const press=async key=>p.keyboard.press(key)
    const click=async action=>p.locator('[data-do="'+action+'"]:visible').first().click({timeout:6500})
    const draw=()=>p.evaluate(()=>{europe.step(.016,true);for(const v of document.getAnimations())v.finish()})
    const state=()=>p.evaluate(()=>({...europe.flight.state,indoor:europe.world.indoor?.id,original:europe.world.original}))
    await draw()
    assert.equal((await state()).id,'milan')
    await press('m')
    async function chartSignature(){
      return await p.locator('.chart img').evaluate(async img=>{
        await img.decode()
        return [img.naturalWidth,img.naturalHeight,img.src.length,img.src.slice(-128)]
      })
    }
    const mixedMap=await chartSignature()
    assert.deepEqual(mixedMap.slice(0,2),[1152,720])
    const destinations=await p.locator('.row[data-do^=go-]').evaluateAll(buttons=>buttons.map(v=>v.dataset.do.slice(3)))
    for(const k of ['bridge','milan','francis','salvator','mala','nicholas','tyn','castle','fiore','agnese','loreto','nome'])assert.ok(destinations.includes(k),k)
    await click('go-bridge');await draw()
    assert.equal((await state()).id,'bridge')
    const bell=p.locator('button[data-do=bells]')
    assert.equal(await bell.getAttribute('aria-pressed'),'false')
    await press('n')
    await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('圣维特大教堂'),null,{timeout:5500})
    assert.equal(await bell.getAttribute('aria-pressed'),'true')
    await click('bells')
    assert.equal(await bell.getAttribute('aria-pressed'),'false')
    await press('i');await click('ring-fiore')
    await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('乔托钟楼'),null,{timeout:5500})
    await press('n');assert.equal(await bell.getAttribute('aria-pressed'),'false')
    assert.equal(await p.evaluate(()=>europe.world.land(163.22,34.344)),null)
    assert.ok(await p.evaluate(()=>europe.world.land(168.37,35.39)>8))
    await press('g');await draw()
    assert.equal((await state()).mode,'walk')
    await press('g');await draw()
    assert.equal((await state()).mode,'air')
    await press('b');await draw();assert.equal((await state()).original,true)
    await press('m')
    assert.notDeepEqual(await chartSignature(),mixedMap)
    assert.equal(await p.locator('.chart [data-do=go-milan]').count(),0)
    await click('close')
    await press('b');await draw();assert.equal((await state()).original,false)
    await press('m')
    assert.deepEqual(await chartSignature(),mixedMap)
    await click('close')
    await press('p');await draw();assert.equal((await state()).tour,true)
    await press('p');await draw();assert.equal((await state()).tour,false)
    await press('m');await click('go-milan');await draw()
    await press('f');await p.waitForFunction(()=>europe.world.indoor?.id==='milan');await draw()
    await press('i')
    assert.ok((await p.locator('a[href^=https]').count())>5)
    await click('close')
    await click('views');await click('spot-14');await draw()
    const moved=await p.evaluate(()=>{
      const {world:w,flight:f}=europe,dir=w.camera.quaternion.clone()
      for(let i=0;i<400;i++)f.tick(1/20)
      europe.draw(true)
      return dir.angleTo(w.camera.quaternion)
    })
    assert.ok(moved>.10,'主祭台镜头没有抬起')
    await press('f');await draw()
    assert.equal((await state()).indoor,undefined)
    // Three shut bays guide a visitor along the steps. Only the two
    // genuinely open entrances see through to the correct aisle.
    for(const [start,axis,gate] of [[-23.255,-13.819,'ambrogio'],[23.115,13.659,'carlo']]){
      await p.evaluate(z=>{
        const {world:w,flight:f}=europe,m=w.byId.milan
        f.view('milan',102) // Ambrogio, followed by Carlo and the north terrace
        w.camera.position.set(m.x-3.72,m.base+1.63,m.z+z)
        europe.draw(true)
      },start)
      assert.match(await p.locator('#door').innerText(),/前往/)
      assert.ok(await p.evaluate(()=>europe.flight.closestDoor()==null))
      if(start<0)await press('f')
      else await p.click('#door')
      await draw()
      assert.ok(await p.evaluate(gate=>{
        const {world:w,flight:f}=europe
        const opening=w.byId.milan.output.group.getObjectByName('Duomo · veduta della navata laterale')
        return !w.indoor&&f.closestDoor()?.key===gate&&opening.visible&&w.people.group.parent===w.scene
      },gate),'No view down the open '+gate+' aisle')
      await p.keyboard.down('w')
      const before=await p.evaluate(()=>{
        const {world:w,flight:f}=europe
        for(let i=0;i<128;i++)f.tick(1/36)
        const eye=w.camera.position,m=w.byId.milan
        return [eye.x-m.x,eye.z-m.z,eye.toArray(),w.camera.quaternion.toArray()]
      })
      await p.keyboard.up('w')
      assert.ok(before[0]>.66&&before[0]<=.823&&Math.abs(before[1]-axis)<.005,JSON.stringify(before))
      if(start<0)await p.click('#door')
      else await press('f')
      await p.waitForFunction(()=>europe.world.indoor?.id==='milan')
      await draw()
      const aisle=await p.evaluate(()=>{
        const {world:w,flight:f}=europe,r=w.indoor,pt=w.camera.position
        return [r.views[f.state.roomView].gate,pt.x,pt.z,r.canWalk(pt.x,pt.z),
          w.people.group.parent===r.scene,w.renderer.getContext().getError()]
      })
      assert.deepEqual(aisle,[gate,3.15,axis,true,true,0])
      await press('f')
      assert.ok(await p.evaluate(eye=>{
        const {world:w,flight:f}=europe
        return !w.indoor&&!!f.closestDoor()&&w.camera.position.toArray().every((v,i)=>Math.abs(v-eye[2][i])<.001)&&
          w.camera.quaternion.toArray().every((v,i)=>Math.abs(v-eye[3][i])<.001)
      },before),'Door return moved the visitor')
    }
    await p.evaluate(()=>europe.flight.view('milan',0))
    // The checker must read the WebP bytes without colour management
    // changing the plot number. Two gates cut the mosaic into separate runs.
    const stop=await p.evaluate(()=>{
      const {world:w}=europe
      const roof=w.prague.lookup(-480.98,-201.459)
      const seats=w.people.actors.filter(a=>a.stopped&&!a.room&&a.x> -514&&a.x< -501&&a.z> -199&&a.z< -168)
      return [roof.id,roof.y,w.land(-513.251,-165.791),w.land(-502.449,-197.033),
        w.land(-512.821,-170.67),w.land(-502.592,-196.314),seats.length]
    })
    assert.equal(stop[0],'76178')
    assert.ok(stop[1]>45&&stop[1]<47)
    assert.deepEqual(stop.slice(2,4),[null,null])
    assert.ok(stop[4]>10&&stop[5]>10&&stop[6]>=6)
    const junction=await p.evaluate(()=>{
      const {flight:f,world:w}=europe
      function checkCrossings(w){
        const passers=w.people.actors.filter(a=>!a.room&&!a.square&&!a.seated)
        let closest=Infinity,total=0,largest=0
        for(let frame=0;frame<96;frame++){
          const time=6.73+(frame-24)/12,local=[]
          for(const a of passers){
            const {x,z}=a.stopped?a:a.line.sample(a.base+time*a.rate+a.amplitude*Math.sin(.26*time+a.offset),a.side)
            if(x<595||x>727||z< -155||z> -69)continue
            for(const p of local){
              const d=(x-p.x)**2+(z-p.z)**2
              if(d<closest)closest=d
            }
            local.push({x,z})
          }
          total+=local.length
          largest=Math.max(largest,local.length)
        }
        return {closest:Math.sqrt(closest),total,largest}
      }
      function arcadeSurvey(w){
        // Test real through routes including both changes of direction.
        // The railings are in front of the doorways. Never cross them.
        const errors=[],lines=[
          [[-498.15,-229.75],[-483.3,-228.6],[1.98,6.598,11.36],[-.407,14.57],3],
          [[-517.45,-230.85],[-498.15,-229.4],[3.33,7.27,12.31,16.51],[-.04,19.402],1],
          [[-483.30,-228.60],[-480.65,-258.75],[3.79,9.267,15.12,20.76,25.5],[2.37,28.12],0]
        ]
        let steps=0
        for(const [a,c,centres,[u0,u1],gates] of lines){
          const dist=Math.hypot(c[0]-a[0],c[1]-a[1]),dx=(c[0]-a[0])/dist,dz=(c[1]-a[1])/dist
          function ask(u,d){return w.land(a[0]+dx*u-dz*d,a[1]+dz*u+dx*d)}
          function lane(u,d,x,z,len){
            let prev
            for(let j=0;j<=len*50;j++){
              const y=ask(u+j*x/50,d+j*z/50)
              if(y==null||prev!=null&&Math.abs(y-prev)>.135){
                errors.push([a[0],u,d,x,z,j,y,prev]);break
              }
              prev=y;steps++
            }
          }
          for(const side of [-.41,0,.41]){
            for(const [j,u] of centres.entries()){
              if(j>=centres.length-gates){
                if(ask(u+side,0)!=null)errors.push(['fence',a[0],u+side])
                lane(u+side,-.58,0,-1,3.17)
              }else{
                // Pass to one side of the lamp or crossing post, return to
                // the bay axis inside and continue at the same stride.
                const turn=a[0]===-483.3?[1.15,0,1.03,0,-.38][j]:a[0]===-517.45&&j===2?-.738:0
                if(turn){
                  lane(u+turn+side,1.97,0,-1,2.81)
                  lane(u+turn+side,-.84,-Math.sign(turn),0,Math.abs(turn))
                  lane(u+side,-.84,0,-1,2.31)
                }else lane(u+side,1.97,0,-1,5.12)
              }
            }
            lane(u0,(a[0]===-517.45?-2.902:-2.73)+side,1,0,u1-u0)
          }
          for(let j=1;j<centres.length;j++){
            const u=(centres[j-1]+centres[j])*.5
            if(ask(u,-.4)!=null)errors.push(['pier',a[0],u])
          }
        }
        return {errors,steps}
      }
      function checkStation(w){
       // Every post must block a walking camera. The crowd members share the
       // same ground and must not cut the 2010 arcades or the platform edges.
       const obs=[[-490.146,-163.756],[-489.029,-179.022],[-487.862,-196.275],[-485.781,-211.583],
        [-511.811,-217.406],[-516.684,-175.385],[-508.258,-214.403],[-512.44,-209.79],
        [-513.56,-199.15],[-514.79,-181.6],[-505.267,-228.64],[-502.681,-216.269],
        [-487.843,-211.605],[-482.57,-232.555],[-472.83,-231.37],[-481.911,-243.753],[-481.037,-254.589]]
       const errors=obs.filter(a=>w.land(...a)!=null)
       const local=(x,z)=>x<-456&&x>-526&&z< -162&&z>-258
       let closest=Infinity,frames=0,walkers=0,seats=0,waiting=0,paths=0,inside=0
       const passers=[]
       for(const a of w.people.actors){
        if(a.room||a.square)continue
        const at=a.stopped?a:a.line.sample(a.base,a.side)
        if(!local(at.x,at.z))continue
        if(a.seated){
          seats++
          const x=a.x+.366*Math.sin(a.yaw),z=a.z+.366*Math.cos(a.yaw)
          if(w.land(a.x,a.z)!=null||Math.abs(a.y-w.prague.ground(x,z))>.001)
             errors.push(['chair',a.kind,a.x,a.z])
          continue
        }
        if(a.stopped)waiting++
        else walkers++
        passers.push(a)
       }
       for(let j=0;j<1200;j++){
        const t=j/10,list=[]
        for(const a of passers){
         const {x,z}=a.stopped?a:a.line.sample(a.base+t*a.rate+a.amplitude*Math.sin(.26*t+a.offset),a.side)
         if(!a.stopped||j===0){
          if(w.land(x,z)==null&&errors.length<8)errors.push([j,a.kind,x,z])
          if(x< -483&&z< -230)inside++
         }
         for(const p of list)closest=Math.min(closest,(p.x-x)**2+(p.z-z)**2)
         list.push({x,z})
         frames++
        }
       }
       for(const r of w.people.routes.filter(v=>v.district==='station')){
         for(const side of [-.54,0,.54])for(let s=0;s<r.line.total;s+=.018){
           const {x,z}=r.line.sample(s,side*r.width)
           if(w.land(x,z)==null&&errors.length<10)errors.push(['edge',x,z])
           paths++
         }
       }
       return {errors,waiting,walkers,seats,frames,inside,paths,closest:Math.sqrt(closest)}
      }
      function checkKarmel(w){
       const area=(x,z)=>x>-573&&x<-540.8&&z>-129&&z<-65
       const routes=w.people.routes.filter(a=>a.district==='karmel')
       const lines=new Set(routes.map(v=>v.line))
       const group=w.people.actors.filter(a=>!a.room&&!a.square&&(
         a.stopped?area(a.x,a.z):lines.has(a.line)))
       const errors=[]
       let step=0,closest=1000,positions=0,edges=0
       const stops=group.filter(v=>v.stopped).length
       for(const p of [[-561.522,-68.536],[-552.041,-66.108],[-556.223,-121.176],[-558.3516,-112.039]])
         if(w.land(...p)!=null)errors.push(['post',...p])
       for(const r of routes)for(const side of [-.5,0,.5]){
         let prev=null
         for(let s=0;s<r.line.total;s+=.018){
           const {x,z}=r.line.sample(s,side*r.width),y=w.land(x,z)
           if(y==null&&errors.length<6)errors.push(['edge',s,side,x,z])
           if(prev!=null&&y!=null)step=Math.max(step,Math.abs(y-prev))
           prev=y
           edges++
         }
       }
       // A full clock circuit and five passes behind the tram.
       for(let i=0;i<2050;i++){
         const t=i*.1,seen=[]
         for(const a of group){
           const {x,z}=a.stopped?a:a.line.sample(a.base+t*a.rate+a.amplitude*Math.sin(.26*t+a.offset),a.side)
           if((!i||!a.stopped)&&w.land(x,z)==null&&errors.length<10)errors.push(['visitor',i,x,z])
           for(const b of seen)closest=Math.min(closest,(b.x-x)**2+(b.z-z)**2)
           seen.push({x,z})
           positions++
         }
       }
       return {errors,closest:Math.sqrt(closest),step,stops,walking:group.length-stops,positions,edges}
      }
      function checkUpper(w){
        const errors=[]
        let closest=Infinity,edgeStep=0,positions=0,samples=0
        const lanes=w.people.routes.filter(a=>['trinity','hartig','collegePass'].includes(a.district))
        const lines=new Set(lanes.map(a=>a.line))
        const moving=w.people.actors.filter(a=>lines.has(a.line))
        const fixed=w.people.actors.filter(a=>a.stopped&&!a.square&&!a.room&&!a.seated&&
          a.x> -676&&a.x< -625&&a.z> -259&&a.z< -96)
        for(const route of lanes){
          for(const side of [-.54,0,.54]){
            let last=null
            for(let s=0;s<route.line.total;s+=.045){
              const {x,z}=route.line.sample(s,side*route.width),y=w.land(x,z)
              if(y==null&&errors.length<6)errors.push([route.district,s,side,x,z])
              if(last!=null&&y!=null)edgeStep=Math.max(edgeStep,Math.abs(y-last))
              samples++
              last=y
            }
          }
        }
        // 160 s exceeds one lap for each of the three routes.
        for(let i=0;i<1601;i++){
          const t=i*.1,seen=fixed.slice()
          for(const a of moving){
            const {x,z}=a.line.sample(a.base+t*a.rate+a.amplitude*Math.sin(.26*t+a.offset),a.side)
            if(w.land(x,z)==null&&errors.length<9)errors.push(['actor',i,x,z])
            for(const b of seen)closest=Math.min(closest,(b.x-x)**2+(b.z-z)**2)
            seen.push({x,z})
            positions++
          }
        }
        return {errors,closest:Math.sqrt(closest),edgeStep,positions,samples,walkers:moving.length}
      }
      const westSquare=checkUpper(w)
      const strip=()=>[[514.25,369.48],[519.69,370.96]].map(([x,z])=>w.land(x,z))
      const first=strip(),pass=arcadeSurvey(w),crowd=checkCrossings(w),station=checkStation(w),karmel=checkKarmel(w)
      f.toggleOriginal(true)
      const native=strip(),second=arcadeSurvey(w),restored=checkStation(w),nativeKarmel=checkKarmel(w),nativeWest=checkUpper(w)
      f.toggleOriginal(false)
      return {first,native,again:strip(),pass,second,crowd,station,restored,karmel,nativeKarmel,westSquare,nativeWest}
    })
    assert.deepEqual(junction.first,[5.61,5.61])
    assert.deepEqual(junction.first,junction.again)
    assert.ok(junction.native.every(x=>x>9&&x<9.6))
    for(const scan of [junction.pass,junction.second]){
      assert.deepEqual(scan.errors,[])
      assert.ok(scan.steps>=17000)
    }
    for(const west of [junction.westSquare,junction.nativeWest]){
      assert.deepEqual(west.errors,[])
      assert.ok(west.walkers>=31&&west.positions>=49631&&west.samples>=18000)
      assert.ok(west.closest>.51&&west.edgeStep<.18,JSON.stringify(west))
    }
    for(const street of [junction.karmel,junction.nativeKarmel]){
      assert.deepEqual(street.errors,[])
      assert.ok(street.stops>=8&&street.walking>=46&&street.positions>=110700)
      assert.ok(street.edges>56000&&street.closest>.53&&street.step<.18,JSON.stringify(street))
    }
    for(const group of [junction.station,junction.restored]){
      assert.deepEqual(group.errors,[])
      assert.ok(group.waiting>=35&&group.walkers>=18&&group.seats>=4)
      assert.ok(group.frames>=63600&&group.inside>13000&&group.paths>31000)
      assert.ok(group.closest>.49,JSON.stringify(group))
    }
    assert.ok(junction.crowd.closest>.48&&junction.crowd.total>=22800,JSON.stringify(junction.crowd))
    // Alternate E2/U0 with the same 2019 tower view. The original lane
    // geometry must return, including the 39 triangles retired for E2.
    const squareDates=await p.evaluate(({marks,traffic})=>{
      const {world:w,flight:f}=europe
      const runs=[],take=name=>w.scene.getObjectByName(name)
      for(const original of [true,false]){
        w.setOriginal(original)
        for(const ref of ['u0','e2','roof19','e2','u0','roof16']){
          f.view('mala',marks[ref])
          w.render(.01,6.73,0,true)
          if(w.camera.userData.calendar!==ref)throw Error('日期错误 '+ref)
          const captured=w.people.actors.filter(a=>a.sceneDate===ref)
          const seen=key=>!!take(key)?.visible
          const state=[seen('Praha · Mostecká · 2016 · road16'),seen('38/24 · říjen 2016'),seen('38/24 · září 2012'),
            seen('Malostranské náměstí · říjen 2016'),seen('Malostranské náměstí · září 2012'),
            take('Malá Strana · lane').geometry.index.count/3]
          const sample={ref,state,original}
          const tables=w.people.actors.filter(a=>a.seated&&a.sceneDate==='u0')
          if(tables.length!==8)throw Error('座位数不符')
          for(const a of tables){
            const {x,y,z,yaw}=a
            const floor=w.prague.walk(x,z)
            const feet=w.prague.walk(x+.366*Math.sin(yaw),z+.366*Math.cos(yaw))
            if(!Number.isFinite(y+floor+feet)||Math.abs(y-floor)>.001||Math.abs(y-feet)>.033||
                ref==='u0'&&(w.land(x,z)!=null||w.surface(x,z)<y+.79))throw Error('座面或地面异常 '+JSON.stringify({x,y,z,ref,feet,floor,land:w.land(x,z),top:w.surface(x,z)}))
          }
          if(ref==='e2'||ref==='u0'){
            const people=captured.filter(a=>!a.seated)
            const blocks=traffic.filter(v=>v.ref===ref&&w.land(...v.pose.slice(0,2))==null)
            const blocked=[],walkers=people.filter(a=>!a.stopped)
            let gap=20,pace=0,count=0
            const total=walkers[0].line.total
            const locations=people.map(a=>a.stopped?a:a.line.sample(0))
            for(let j=0;j<=480;j++){
              for(const [i,p]of people.entries()){
                if(j&&p.stopped)continue
                const pos=locations[i]
                const q=p.stopped?p:p.line.sample(j*total/480)
                const y=w.land(q.x,q.z)
                if(!Number.isFinite(y)&&blocked.length<12)blocked.push([i,j,q.x,q.z])
                pace=Math.max(pace,Math.hypot(pos.x-q.x,pos.z-q.z))
                locations[i]=q
                count++
              }
              for(const [i,p]of locations.entries())for(let k=0;k<i;k++)
                gap=Math.min(gap,Math.hypot(p.x-locations[k].x,p.z-locations[k].z))
            }
            Object.assign(sample,{count,pace,gap,blocked,vehicles:blocks.length,people:people.length,chairs:captured.length-people.length})
          }
          runs.push(sample)
        }
      }
      return runs
    },{marks:Object.fromEntries(require('../scripts/europe/pairs.cjs').filter(s=>s.id==='mala').map(s=>[s.key,s.index])),
       traffic:require('../web/europe/prague/roofline/crossing.json')})
    for(const a of squareDates){
      const wet=a.ref==='e2',cafe=a.ref==='u0'
      assert.deepEqual(a.state,[wet,wet,cafe,wet,cafe,wet?824:846])
      if(wet||cafe){
        assert.equal(a.vehicles,wet?3:2)
        assert.equal(a.people,wet?24:12)
        assert.equal(a.chairs,cafe?8:0)
        assert.ok(!a.blocked.length&&a.gap>.6&&a.pace<.06,JSON.stringify(a))
      }
    }
    // V0 is a dated exposure. Only it should reveal the August parking
    // line, the vehicles and the people registered from the tower.
    const summer=await p.evaluate(({marks,traffic})=>{
      const {world:w,flight:f}=europe
      const actors=w.people.actors.filter(a=>a.sceneDate==='roof19')
      const walkers=actors.filter(a=>!a.stopped)
      const loop=walkers[0].line.total/walkers[0].rate,range=[]
      const point=(a,t)=>a.stopped?a:a.line.sample(a.base+a.rate*t)
      const calendar=key=>w.camera.userData.calendar===key
      for(const original of [false,true]){
        w.setOriginal(original)
        const go=key=>{
          f.view('mala',marks[key])
          w.render(0,6.73,0,true)
          if(!calendar(key))throw Error('小城街景日期错误 '+key)
          const mesh=name=>w.scene.getObjectByName('Praha · Mostecká · '+name)
          const car=w.scene.getObjectByName('Mostecká · srpen 2019')
          const occupied=traffic.map(([x,z])=>w.land(x,z)==null).filter(Boolean).length
          return [!!mesh('setts')?.visible,!!mesh('2019 · road19')?.visible,
            !!mesh('2019 · kanál')?.visible,!!car?.visible,occupied]
        }
        const first=go('roof19'),rest=go('roof16'),other=go('roof29'),again=go('roof19')
        let d=100,step=0,miss=0,path=0
        const errors=[],n=2879,positions=actors.map(a=>point(a,6.73))
        // Check the actual spherical turns and the two lane changes
        // around the parked vehicles as well as the stationary queue.
        for(let k=0;k<n;k++){
          const t=6.73+loop*k/n
          for(let i=0;i<actors.length;i++){
            const a=actors[i]
            if(k&&a.stopped)continue
            const b=point(a,t),c=positions[i]
            if(!Number.isFinite(w.land(b.x,b.z))&&errors.length<8)errors.push([i,k,b.x,b.z])
            step=Math.max(step,Math.hypot(b.x-c.x,b.z-c.z))
            if(!a.stopped&&Math.abs(Math.hypot(b.dx,b.dz)-1)>.0001)miss++
            positions[i]=b
            path++
          }
          for(let i=0;i<positions.length;i++){
            if(k&&actors[i].stopped)continue
            const a=positions[i]
            for(let j=0;j<positions.length;j++){
              if(i===j)continue
              const b=positions[j]
              d=Math.min(d,(b.x-a.x)**2+(b.z-a.z)**2)
            }
          }
        }
        for(const a of walkers){
          const start=point(a,6.73),returning=point(a,6.73+loop)
          if(Math.hypot(start.x-returning.x,start.z-returning.z)>.0001||returning.metres-start.metres<201)miss++
        }
        range.push({original,first,again,rest,other,d:Math.sqrt(d),errors,step,miss,path,n:actors.length})
      }
      w.setOriginal(false)
      return range
    },{marks:Object.fromEntries(require('../scripts/europe/pairs.cjs').filter(s=>s.key.startsWith('roof')).map(s=>[s.key,s.index])),
       traffic:require('../web/europe/prague/roofline/park19.json').map(r=>r.pose.slice(0,2))})
    for(const pass of summer){
      assert.deepEqual(pass.first,[false,true,true,true,16])
      assert.deepEqual(pass.again,pass.first)
      assert.deepEqual(pass.rest,[true,false,false,false,0])
      assert.deepEqual(pass.other,pass.rest)
      assert.deepEqual(pass.errors,[])
      assert.ok(pass.miss===0&&pass.path>=95101&&pass.n>=127&&pass.d>.58&&pass.step<.114,JSON.stringify(pass))
    }
    const belfry=await p.evaluate(({refs,ledger})=>{
      const {world:w,flight:f}=europe
      const results=[]
      for(const {key,index} of refs){
        f.view('nicholas',index)
        europe.step(.018,true)
        const stopped=w.people.actors.filter(a=>a.sceneDate===key)
        const seen=stopped.filter(a=>w.people.registry.get(a.kind).pair.some(mesh=>{
          const m=mesh.instanceMatrix.array
          for(let i=0;i<mesh.count;i++)
            if(Math.hypot(m[i*16+12]-a.x,m[i*16+14]-a.z)<.008)return true
          return false
        })).length
        const start=w.camera.position.clone(),check=()=>{
          if(w.camera.userData.calendar!==key)return false
          for(const [ref,x,z,,,,h] of ledger.vehicles){
            const floor=w.prague.walk(x,z)
            if((w.land(x,z)==null)!==(ref===key)||(w.surface(x,z)>floor+h)!==(ref===key))return false
          }
          for(const [ref,x,z] of ledger.stands)
            if(w.land(x,z)!=null&&ref===key)return false
          for(const ref of ['crown24','crown157','crown72']){
            const g=w.scene.getObjectByName('Zvonice · '+ref)
            if(!g||g.visible!==(ref===key))return false
          }
          return true
        }
        let stable=check(),worst=0,count=0
        const errors=[]
        // Test exposed passengers against their own footwells, and
        // shaded door visitors against the raised inner passage.
        for(const guest of stopped){
          const {x,z,kind,seated,floorY}=guest,floor=w.land(x,z)
          if(!guest.aboard){
            if(floor==null||Math.abs(floorY-floor)>.001)errors.push(['inside tower',kind,x,z,floor])
            continue
          }
          const vehicle=ledger.vehicles[seated?0:1]
          const [ref,X,Z,a,L,W]=vehicle,c=Math.cos(a),s=Math.sin(a)
          const u=((x-X)*c+(z-Z)*s)/L,v=((z-Z)*c-(x-X)*s)/W
          const deck=floorY-w.prague.walk(x,z)
          if(floor!=null||ref!==key||u<-.069||u>.148||Math.abs(v)>.316||
             (seated?v>-.045:v<.045)||Math.abs(deck-(seated?.245:.35))>.024||
             w.surface(x,z)<floorY+(seated?1.18:1.65))
            errors.push(['footwell',kind,u,v,deck])
        }
        // Central crossings before, on and behind the sill. The back of
        // the tower and both stepped shoulders remain closed.
        const rad=1.85808332*Math.PI/180
        const landing=(u,d)=>w.land(-563.059411+Math.cos(rad)*u-Math.sin(rad)*d,
          -142.510409+Math.sin(rad)*u+Math.cos(rad)*d)
        for(const [u,d] of [[0,-3.626],[.813,-2.4],[-.812,-1.21],[.48,-.712],[-.49,-.38]])
          if(landing(u,d)!=null)errors.push(['tower wall',u,d])
        for(let j=0;j<358;j++){
          const d=-j*.01,floor=landing(.298,d)
          if((floor==null||Math.abs(floor-(d<-.566?12.478:12.346))>.001)&&errors.length<5)
            errors.push(['tower sill',d,floor])
        }
        // Walk past all the bays. Triplets span the central lane, the
        // opposite aisle and the crossing beside the municipal tower.
        for(const [x,z,u,v] of [[-570,-139.826,-543,-139.826],[-570,-135.41,-543,-135.41],
          [-560.466,-141.918,-560.466,-134.779]]){
          let last
          const n=Math.ceil(Math.hypot(u-x,v-z)*65)
          for(let j=0;j<=n;j++){
            const a=x+(u-x)*j/n,b=z+(v-z)*j/n
            const y=w.land(a,b)
            if(y==null&&errors.length<3)errors.push([a,b])
            if(last!=null&&y!=null)worst=Math.max(worst,Math.abs(y-last))
            last=y
            count++
          }
        }
        f.input.keys.add('KeyD')
        for(let n=0;n<12;n++)f.tick(.018)
        f.input.keys.delete('KeyD')
        europe.step(.017,true)
        stable=stable&&check()
        results.push({key,stable,seen,n:stopped.length,count,worst,errors,moved:start.distanceTo(w.camera.position)})
      }
      f.view('nicholas',0)
      europe.step(.018,true)
      return results
    },{ledger:require('../web/europe/prague/cupola/tower_street.json'),
      refs:require('../scripts/europe/pairs.cjs').filter(a=>['crown10','crown24','crown72','crown157','guest134'].includes(a.key)).map(({key,index})=>({key,index}))})
    assert.equal(belfry.length,5)
    for(const p of belfry){
      assert(p.stable&&p.moved>.12,JSON.stringify(p))
      assert.equal(p.seen,['crown24','crown72'].includes(p.key)?2:0)
      assert.deepEqual(p.errors,[])
      assert(p.count>=3978&&p.worst<.063,JSON.stringify(p))
    }
    const season=await p.evaluate(async({scenes,vehicles})=>{
      const {world:w,flight:f}=europe
      const terrace=w.scene.getObjectByName('Malostranské náměstí · letní zahrádka')
      const parking=w.scene.getObjectByName('Praha · parked traffic')
      const piles=w.scene.getObjectByName('Malostranské náměstí · 13. 1. 2010')
      const samples=[[-631.879,-184.53],[-643.85,-217.34],[-644.4572,-225.6915],[-645.9838,-225.7577]]
      const seats=w.people.actors.filter(a=>a.summerSeat)
      const tables=w.people.actors.filter(a=>a.streetCafe)
      const cafe=w.scene.getObjectByName('Mecenáš · 20. 5. 2019')
      const pictures=[]
      for(const {index,key}of scenes.filter(s=>['guest111','guest112','guest134','trinity133','trinity149','precinct132'].includes(s.key))){
        f.view('nicholas',index)
        europe.step(.017,true)
        const {x,z,y}=w.camera.position
        const summer=!['trinity133','precinct132','guest134'].includes(key)
        let count=0
        const drawnSeats=[]
        for(const seat of seats){
          for(const mesh of w.people.registry.get(seat.kind).pair)for(let i=0;i<mesh.count;i++){
            const a=mesh.instanceMatrix.array,j=i*16
            if(Math.hypot(a[j+12]-seat.x,a[j+13]-seat.y,a[j+14]-seat.z)<.008){count++;drawnSeats.push(seat.kind-1000)}
          }
        }
        // Five chair centres overlap winter car bodies, a sixth lies
        // in the 18.3 cm walking clearance. No canopy is present.
        const gaps=seats.filter(a=>w.land(a.x,a.z)!=null)
        const matched=summer?seats.every(a=>w.land(a.x,a.z)==null&&w.surface(a.x,a.z)>a.y+2.14):
          gaps.length===4&&gaps.every(a=>w.surface(a.x,a.z)<17.25)&&
          seats.filter(a=>w.surface(a.x,a.z)>17.65).length===5&&seats.every(a=>w.surface(a.x,a.z)<18.3)
        const traffic=parking.children.filter(g=>g.visible).map(g=>g.userData.cars)
        const parked=vehicles.filter(v=>summer?(key==='trinity149'?v.ref===149:v.ref===111||v.ref===112):
          [132,133,134].includes(v.ref))
        const solid=parked.every(({pose:[u,v,,,,h,,floor]})=>w.land(u,v)==null&&w.surface(u,v)>=floor+h)
        const layer=+((y-w.land(x,z)).toFixed(3))
        const winter=piles?.visible,barriers=samples.filter(([u,v])=>w.land(u,v)==null).length
        const may=key==='guest111'||key==='guest112'
        const good=cafe.visible===may&&tables.length===4&&tables.every(a=>{
          const x=a.x+.366*Math.sin(a.yaw),z=a.z+.366*Math.cos(a.yaw)
          return Math.abs(a.y-w.prague.ground(x,z))<.001&&(!may||w.land(a.x,a.z)==null)
        })
        const indoor=tables.filter(a=>w.people.registry.get(a.kind).pair.some(mesh=>{
          const m=mesh.instanceMatrix.array
          for(let i=0;i<mesh.count;i++){
            if(Math.hypot(m[i*16+12]-a.x,m[i*16+14]-a.z)<.008)return true
          }
          return false
        })).length
        // The scene, the map of colliders and the active weather must
        // stay in agreement after navigation input. V111 faces the
        // stone guard on the right. Test the open pavement on the
        // left and measure plan distance so head bob cannot pass it.
        const begin=w.camera.position.clone(),move=key==='guest111'?'KeyA':'KeyW'
        f.input.keys.add(move)
        for(let j=0;j<18;j++)f.tick(.029)
        f.input.keys.delete(move)
        europe.step(.019,true)
        const dist=Math.hypot(begin.x-w.camera.position.x,begin.z-w.camera.position.z)
        const holds=()=>w.camera.userData.ridge===key&&piles.visible===winter&&cafe.visible===may&&
          parking.children.some(g=>g.visible&&g.userData.cars===traffic[0])&&
          parked.every(({pose:[u,v]})=>w.land(u,v)==null)
        let stayed=holds()
        if(key==='guest112'){
          await f.enter('nicholas',0)
          europe.step(.011,true)
          stayed=stayed&&w.indoor?.id==='nicholas'&&!w.camera.userData.ridge
          f.leave();europe.step(.011,true)
          stayed=stayed&&holds()
        }
        f.takeOff(3.2)
        f.input.keys.add('KeyE')
        for(let j=0;j<9;j++)f.tick(.025)
        f.input.keys.delete('KeyE')
        europe.step(.011,true)
        stayed=stayed&&holds()
        pictures.push({key,good,indoor,drawnSeats,stayed,dist,winter,barriers,summer,traffic,solid,vehicleCount:parked.length,visible:terrace?.visible,matched,layer,count})
      }
      f.view('nicholas',0)
      europe.step(.017,true)
      return {pictures,occupied:seats.length,cleared:parking.children.every(g=>!g.visible)}
    },{scenes:require('../scripts/europe/pairs.cjs').filter(s=>s.id==='nicholas').map(({index,key})=>({index,key})),
      vehicles:require('../web/europe/prague/cupola/parking.json')})
    assert.equal(season.cleared,true)
    assert.equal(season.occupied,10)
    assert.equal(season.pictures.length,6)
    for(const pic of season.pictures){
      assert.ok(pic.visible===pic.summer&&pic.matched,JSON.stringify(pic))
      const cars=pic.key==='trinity149'?7:pic.summer?2:25
      assert.deepEqual(pic.traffic,[cars])
      assert.equal(pic.vehicleCount,cars)
      assert.ok(pic.solid&&pic.good&&pic.stayed&&pic.dist>.05,JSON.stringify(pic))
      if(!['guest111','guest112'].includes(pic.key))assert.equal(pic.indoor,0)
      if(pic.key==='guest111')assert.equal(pic.indoor,4)
      assert.equal(pic.layer,1.63)
      assert.equal(pic.winter,!pic.summer)
      assert.equal(pic.barriers,pic.summer?0:4)
      if(!pic.summer)assert.equal(pic.count,0)
      if(pic.key==='guest112')assert.equal(pic.count,season.occupied)
      // At 1168 × 755 the 1.28 m culling margin includes the two
      // near seats immediately beyond the right edge of V111.
      if(pic.key==='guest111')assert.deepEqual(pic.drawnSeats,[31,61,85,15])
    }
    const samples=await p.evaluate(()=>{
      const {world:w,flight:f}=europe
      f.view('mala',15)
      const p=f.centerHit()
      const q=w.prague.roadEvidence
      return [q(p.x,p.z),q(-244.82,-503.97),q(-239.2,-509.64),
        q(685,-86),q(-515,-135),q(-1280,801)]
    })
    assert.equal(samples[0].val,1)
    assert.equal(samples[0].id,'1000227492302')
    assert.equal(samples[1]?.val||0,0)
    assert.equal(samples[2].val,2)
    assert.equal(samples[3].surface,'铺装石')
    assert.equal(samples[4].id,'1000424557482')
    assert.equal(samples[4].surface,'未注明')
    assert.equal(samples[5],null)
    await draw();await press('i')
    assert.match(await p.locator('#side').innerText(),/西段黑白拼石/)
    await press('Escape')
    const via=await p.evaluate(require('../scripts/europe/galleria/via-walk.cjs'))
    console.log('Via San Raffaele',JSON.stringify(via))
    assert.deepEqual(via.errors,[])
    assert.deepEqual(via.rises,[146,146,146,162,162,162,162,162])
    assert.deepEqual(via.fall,via.rises.slice().reverse().map(x=>-x))
    assert.ok(via.outside&&via.distance>23.98&&via.distance<24.18&&Math.abs(via.landed)<.05)
    assert.ok(via.walkers===36&&via.samples===82836&&!via.blocked&&via.closest>.8)
    const north=await p.evaluate(require('../scripts/europe/milan/flank/walk.cjs'))
    console.log('Duomo north',JSON.stringify(north))
    assert.deepEqual(north.failures,[])
    assert.deepEqual(north.passable,[])
    assert.deepEqual(north.inaccessible,[])
    assert.ok(north.walkers===89&&north.resting===20&&north.samples>=105000)
    assert.ok(!north.blocked&&north.closest>.77&&north.delta<.003&&north.rise<.06)
    const survey=await p.evaluate(async sites=>{
      const {world:w,flight:f}=europe,result={total:0,rooms:[],warnings:[],walk:0}
      const gl=w.renderer.getContext()
      // A small readback at the centre catches empty frames and context loss.
      const buf=new Uint8Array(32*32*4)
      // A centre line can be clear while an outer lane crosses a bollard
      // or a fence. Test both edges as well as the centre. Roof paths have
      // a separate height, independent of the street-level collision map.
      result.footsteps=0
      function testPedestrians(room=null){
        const clear=(x,z)=>room?w.indoor.canWalk(x,z):w.land(x,z)!=null
        for(const [id,{line,width,room:where,square}] of w.people.routes.entries()){
          if(where!==room||square?.y>25)continue
          for(const side of [-.54,0,.54]){
            for(let t=0;t<line.total;t+=.15){
              const {x,z}=line.sample(t,width*side)
              result.footsteps++
              if(!clear(x,z)){
                result.warnings.push(['footpath',room||'street',id,side,x,z])
                break
              }
            }
          }
        }
        for(const a of w.people.actors){
          if(!a.stopped||a.room!==room||a.square?.y>25)continue
          // The additional May 2019 table and its seats are present
          // only with the corresponding shopfront. Tested above in situ.
          if(a.sceneDate&&a.sceneDate!==w.camera.userData.calendar)continue
          if(a.streetCafe&&!['guest111','guest112'].includes(w.camera.userData.ridge))continue
          // The only vehicle occupants are checked in their active
          // dated scene against the deck, cabin bounds and collisions.
          if(a.aboard&&a.sceneDate==='crown72')continue
          if(a.seated){
            // Occupied chairs are collision objects. The feet, just
            // forward of the seat, must meet the local survey surface.
            const x=a.x+.366*Math.sin(a.yaw),z=a.z+.366*Math.cos(a.yaw)
            const level=a.summerSeat?w.scene.getObjectByName('Malostranské náměstí · letní zahrádka')
              ?.userData.terrace.deckY:w.prague.ground(x,z)
            if(room||clear(a.x,a.z)||!Number.isFinite(a.y)||!Number.isFinite(level)||Math.abs(a.y-level)>.001)
              result.warnings.push(['chair',room,a.kind,a.x,a.z])
          }else if(!clear(a.x,a.z))result.warnings.push(['stationary',room,a.kind,a.x,a.z])
        }
      }
      testPedestrians()
      // Return to the exact point and orientation outside, including a
      // walk that started at the neighbouring bridge, in both city layers.
      for(const original of [false,true,false]){
        w.setOriginal(original)
        for(const [id,i,j] of [['francis',3,29],['salvator',4,38]]){
          f.view(id,i)
          if(f.closestDoor()?.id!==id)result.warnings.push(['door',id,original])
          f.view('bridge',j)
          f.view(id,i)
          const eye=w.camera.position.clone(),q=w.camera.quaternion.clone()
          f.state.id='bridge';f.state.view=j
          await f.enter(id)
          if(w.indoor?.id!==id)result.warnings.push(['wrong door',id])
          f.leave()
          if(f.state.id!=='bridge'||f.state.view!==j||eye.distanceTo(w.camera.position)>.0001||q.angleTo(w.camera.quaternion)>.0001)
            result.warnings.push(['return to square',id,original])
        }
      }
      // The doorway prompt, the three sloping surfaces and the free
      // passage between the two transept chapels share live city data.
      f.view('milan',62)
      const mm=w.byId.milan
      for(const z of [-23.255,-13.819,0,13.659,23.115]){
        const at=(x,z0=z)=>w.land(mm.x+x,mm.z+z0)
        let old=at(-30.25),risers=0
        for(let n=1;n<=568;n++){
          const x=-30.25+n*.05,y=at(x)
          if(old==null||y==null||Math.abs(y-old)>.181){
            result.warnings.push(['west steps',x,z,old,y])
            break
          }
          if(y-old>.084)risers++
          old=y
        }
        if(risers!==5)result.warnings.push(['west risers',z,risers])
        w.camera.position.set(mm.x-3.85,mm.base+1.63,mm.z+z)
        const open=z===-13.819||z===13.659
        const hit=f.closestDoor()
        if(open?hit?.id!=='milan'||hit.axis!==z:!!hit)result.warnings.push(['west bay',z,hit?.name])
        if(!open&&at(-.21)!==null)result.warnings.push(['closed bronze',z])
        if(open){
          for(let offset=-.52;offset<.53;offset+=.13){
            for(let x=-1.51;x<.822;x+=.012){
              const y=at(x,z+offset)
              if(y==null||Math.abs(y-mm.base)>.031){
                result.warnings.push(['blocked open leaf',x,z,offset,y]);break
              }
            }
          }
          for(const [x,d] of [[.87,0],[.1,-.63],[.1,.63]]){
            if(at(x,z+d)!==null)result.warnings.push(['vestibule edge',z,x,d])
          }
        }
      }
      for(const s of [-1,1]){
        let previous=null
        for(let k=0;k<=340;k++){
          const z=s*(42.16-.05*k),level=w.land(mm.x-5.625,mm.z+z)
          if(level==null||previous!=null&&Math.abs(level-previous)>.04){
            result.warnings.push(['access ramp',z,previous,level])
            break
          }
          previous=level
        }
      }
      for(const k of [69,68]){
        f.view('milan',k)
        const q=w.camera.position.clone()
        await f.enter('milan',83)
        if(!w.indoor.canWalk(111.9,-24.25)||w.indoor.canWalk(116.02,-24)||
           w.indoor.canWalk(116,-33.62))result.warnings.push(['north altars collision'])
        for(let j=0;j<=196;j++)if(!w.indoor.canWalk(112.011,-35.91+j*.06)){
          result.warnings.push(['north altars aisle',j])
          break
        }
        f.leave()
        if(q.distanceTo(w.camera.position)>.002)result.warnings.push(['return to Milan door',k])
      }
      // The public walk crosses the outer stone edging, but stops at
      // the octagonal grille. Flying over the king needs full clearance.
      const kx=171.990555,kz=21.526228
      if(w.land(kx,kz)!=null||Math.abs(w.surface(kx,kz)-18.12)>.04)
        result.warnings.push(['charles IV',w.land(kx,kz),w.surface(kx,kz)])
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4+.2162
        const at=d=>w.land(kx+d*Math.cos(a),kz+d*Math.sin(a))
        if(at(3.11)!=null||at(4.23)==null)
          result.warnings.push(['Charles IV enclosure',j,at(3.11),at(4.23)])
      }
      // Museum approach in the local axes of IPR 79794. The separate
      // lower courtyard is not accessible from the upper promenade.
      const axis=Math.hypot(24,6.5)
      const museum=(u,d)=>w.land(160+(24*u-6.5*(d-.44275))/axis,5.9+(6.5*u+24*(d-.44275))/axis)
      for(const u of [24.69,25,25.5,25.98,26.61]){
        let old=museum(u,.36),risers=0
        for(let i=1;i<=140;i++){
          const y=museum(u,.36+i*.05)
          if(y==null||old==null||Math.abs(y-old)>.18)result.warnings.push(['museum step',u,i,old,y])
          if(y-old>.124)risers++
          old=y
        }
        if(risers!==7||museum(u,.281)!=null)result.warnings.push(['museum gate',u,risers])
      }
      for(const u of [.61,4,8,13,17,20,22,23,23.42]){
        const rail=4.951-.0254*u
        if(museum(u,rail-1)!=null||museum(u,rail)!=null||museum(u,rail+.23)<8.55)
          result.warnings.push(['court',u])
      }
      if(w.land(156.655,18.94)!=null||w.land(148.09,17.21)!=null||w.land(149.12,17.61)==null)
        result.warnings.push(['flowerbed or river fence'])
      // Ten concentric treads descending from the Old Town St Nicholas
      // to the measured, slightly sloping footway. Check the first riser
      // at street level as well as the top landing and the closed wall.
      function stair(v){return w.land(601+.18172*v,-142.82+.98335*v)}
      let previousTread=stair(-.12),riserCount=0
      if(previousTread==null||Math.abs(previousTread-8.117)>.012||stair(-.58)!=null)
        result.warnings.push(['old-nicholas',previousTread,stair(-.58)])
      for(let j=0;j<=67;j++){
        const h=stair(j*.05)
        if(h==null||previousTread-h>.204||h-previousTread>.004)result.warnings.push(['riser',j,previousTread,h])
        if(previousTread-h>.143)riserCount++
        previousTread=h
      }
      if(riserCount!==10)result.warnings.push(['old-nicholas steps',riserCount])
      // At 10 s of Old Town Square (1) there is blue sky to the left
      // of the opaque globe. A stale triangle mask obstructs about
      // 100 px of this view with the old untextured church wall.
      f.view('tyn',16)
      w.resize(1120,630,1)
      result.leftEdge=[]
      for(const original of [false,true,false]){
        w.setOriginal(original)
        w.render(1/50,6.73,0,true)
        const strip=new Uint8Array(132*4)
        gl.readPixels(0,512,132,1,gl.RGBA,gl.UNSIGNED_BYTE,strip)
        let start=132
        for(let j=0;j<120;j++){
          let sky=0
          for(let u=j;u<j+10;u++)sky+=+(strip[u*4+2]>strip[u*4]+9)
          if(sky>=8){start=j;break}
        }
        result.leftEdge.push(start)
        if(start>40||start<4)result.warnings.push(['old-town-square foreground wall',original,start])
      }
      w.resize()
      function check(name){
        europe.draw(true)
        const {drawingBufferWidth:x,drawingBufferHeight:y}=gl
        gl.readPixels(x/2-16,y/2-16,32,32,gl.RGBA,gl.UNSIGNED_BYTE,buf)
        const error=gl.getError()
        if(!x||!y||gl.isContextLost()||error||w.renderer.info.render.triangles<64||
           !buf.some((v,i)=>i%4!==3&&v>1))
          result.warnings.push([name,'empty',error])
        result.total++
      }
      for(const key of sites){
        for(let i=0;i<1024;i++){
          f.view(key,i)
          if(f.state.view!==i)break
          const {x,y,z}=w.camera.position,mode=f.state.mode
          const name=key+' '+i
          if(!Number.isFinite(x+y+z+w.camera.fov)||!w.camera.quaternion.toArray().every(Number.isFinite))
            result.warnings.push([name,'camera'])
          // A change of date can open a lane, move a chair or bring
          // back a stall. Draw first, then test the active collision set.
          check(name)
          if(mode==='walk'){
            result.walk++
            if(w.land(x,z)==null)result.warnings.push([name,'wall',x,z])
          }
          if(mode==='air'&&w.surface(x,z)>y-.39)result.warnings.push([name,'buried'])
          if(key==='bridge'&&i>=51){
            const t=({56:35.7,65:21.8,82:32.81,114:43.81})[i]
            if(t){
              const p=w.camera.position,prev=p.clone()
              let length=0
              for(let j=0;j<2400;j++){
                f.tick(t/2400)
                length+=prev.distanceTo(p)
                const y=w.land(p.x,p.z)
                if(y==null||Math.abs(p.y-y-1.63)>.1||Math.abs(p.y-prev.y)>.04){
                  result.warnings.push([name,'walk',j,p.x,p.z,p.y,y]);break
                }
                prev.copy(p)
              }
              if(Math.abs(length-({56:51.104,65:24.299,82:42.305,114:43.026})[i])>.08)
                result.warnings.push([name,'walk length',length])
            }
            if(i===51){
              f.tick(6.4064)
              if(Math.abs(w.camera.userData.riverSecond-6.6066)>.0001)result.warnings.push([name,'end of film'])
            }
            if([101,102,105].includes(i)){
              f.input.z=1
              let y=w.camera.position.y
              for(let j=1;j<=15;j++){
                f.tick(1/60)
                if(Math.abs(y-w.camera.position.y)>.029)result.warnings.push([name,'eye height',j])
                y=w.camera.position.y
              }
              f.input.z=0
            }
            if(i===109){
              const seats=w.people.actors.filter(a=>a.riverSeat&&a.sceneDate===w.camera.userData.calendar)
              if(seats.length!==7||seats.filter(a=>a.kind>=2000).length!==3||
                !seats.every(a=>[a.x,a.y,a.z,a.yaw].every(Number.isFinite)&&a.seated))
                result.warnings.push([name,'river seats',seats.length])
            }
          }
          if(key==='milan'&&document.querySelector('#views [data-do="views"]').innerText.includes('沿西梯')){
            const m=w.byId.milan
            for(let n=0;n<22*36;n++){
              f.tick(1/36)
              const p=w.camera.position,u=p.x-m.x,a=p.z-m.z,h=p.y-m.base-1.63
              // The two flights start at the intermediate terrace, 30.89 m
              // above the nave pavement. Keep the 6.292 m rise independent.
              if(!(h>=30.889&&h<=37.183&&a>=9.978&&a<=17.65&&u>=1.02&&(a>=17.21||u<1.46)))
                {result.warnings.push(['steps',n,u,a,h]);break}
            }
            result.stairRise=w.camera.position.y-y
            check('stair door')
          }
          if(key==='tyn'&&document.querySelector('#views [data-do="views"]').innerText.includes('穿过骑楼')){
            for(let n=0;n<36*30;n++){
              f.tick(1/30)
              const t=w.camera.position,ground=w.land(t.x,t.z)
              if(ground==null||Math.abs(t.y-ground-1.63)>.30){result.warnings.push(['school',n]);break}
            }
            result.door=w.camera.position.x
            if(f.closestDoor()?.id!==key)result.warnings.push([key,"door"])
            check('school door')
          }
        }
        if(!w.roomAvailable(key))continue
        await f.enter(key)
        result.rooms.push(w.indoor.id)
        testPedestrians(key)
        const buffers=new Set()
        w.indoor.group.traverse(q=>{
          if(!q.geometry||buffers.has(q.geometry))return
          buffers.add(q.geometry)
          for(const [k,v]of Object.entries(q.geometry.attributes)){
            if(!(v.array instanceof Float32Array))continue
            const a=v.array
            for(let j=0;j<a.length;j++)if(!Number.isFinite(a[j])){
              result.warnings.push([key,q.name,k,j,'invalid geometry'])
              break
            }
          }
        })
        for(const [n,v] of w.indoor.views.entries()){
          f.roomView(n)
          const [x,y,z]=v.eye
          if(y<2&&!w.indoor.canWalk(x,z))result.warnings.push([key,n,v.name,'obstacle'])
          check(key+' inside '+n)
        }
        f.leave()
      }
      const route=f.route,prev=w.camera.position.clone(),dir=prev.clone()
      let margin=Infinity,turn=0
      for(let i=0;i<route.total*24;i++){
        const {eye,target}=route.sample(i/24)
        const [x,y,z]=eye
        margin=Math.min(margin,y-w.surface(x,z))
        dir.set(target[0]-x,target[1]-y,target[2]-z)
        if(i)turn=Math.max(turn,prev.angleTo(dir))
        prev.copy(dir)
      }
      for(const sky of [0,1,2]){
        f.changeSky(sky)
        f.tour(0)
        for(let s=0;s<route.total;s+=9){f.seekTour(s);check('flight '+s)}
        f.stop()
      }
      return {...result,margin,seconds:route.total,maxDegreesPerSecond:turn*24*180/Math.PI}
    },destinations)
    console.log(survey)
    assert.ok(survey.total>=180&&survey.rooms.length>=10&&survey.door>776&&Math.abs(survey.stairRise-6.292)<.005)
    assert.ok(survey.margin>2&&survey.maxDegreesPerSecond<35)
    assert.deepEqual(survey.warnings,[])
    await p.evaluate(()=>europe.flight.view('milan'))
    await p.setViewportSize({width:390,height:844});await draw()
    await click('map');await click('go-tyn');await draw()
    assert.equal((await state()).id,'tyn')
    await click('views');await click('spot-12');await draw()
    await p.keyboard.down('w')
    const delta=await p.evaluate(()=>{
      const at=europe.world.camera.position.clone()
      for(let i=0;i<24;i++)europe.flight.tick(1/30)
      return europe.world.camera.position.distanceTo(at)
    })
    await p.keyboard.up('w');assert.ok(delta>.08,'手动行走不能接管跟随')
    await draw()
    const photo=p.waitForEvent('download')
    await press('x')
    const d=await photo
    assert.match(d.suggestedFilename(),/\.png$/)
    assert.ok(!await d.failure());await d.delete()
    assert.deepEqual(errors,[])
    assert.deepEqual(external,[])
    await p.close()
    if(process.env.EUROPE_HOME){
      const home=await browser.newPage()
      // Headless Chromium can continue drawing the house behind a popup.
      // Count actual submissions and verify both standby and resumption.
      await home.addInitScript(()=>{
        const gl=WebGL2RenderingContext.prototype,draw=gl.drawElements
        let calls=0
        gl.drawElements=function(...args){
          if(this.canvas.id==='view')calls++
          return draw.apply(this,args)
        }
        window.houseSubmissions=()=>calls
      })
      const homePage=pathToFileURL(path.join(path.dirname(file),'我们的家.html'))
      await home.goto(homePage.href,{timeout:120000})
      await home.waitForFunction(()=>document.querySelector('#boot')?.hidden===true,null,{timeout:120000})
      for(const [key,search] of [['g',''],['t','?tour']]){
        await home.keyboard.press(key)
        const link=home.locator('a[data-europe]:visible').first()
        const popup=home.waitForEvent('popup',{timeout:120000})
        await link.click({timeout:15000})
        const destination=await popup
        const held=await home.evaluate(()=>houseSubmissions())
        await destination.waitForFunction(()=>document.documentElement.dataset.ready==='true',null,{timeout:120000})
        const href=new URL(destination.url())
        assert.equal(href.pathname,url.pathname)
        assert.equal(href.search,search)
        assert.equal(await home.evaluate(()=>houseSubmissions()),held,'后台飞屋仍在绘制')
        await destination.close()
        await home.bringToFront()
        await home.keyboard.press('Escape')
        await home.waitForFunction(before=>!document.querySelector('#modal').open&&houseSubmissions()>before,held,{timeout:8000})
      }
      await home.close()
    }
    console.log('教堂之城 · 离线资源、视角、漫游、自动航线、室内外切换、窄屏和摄影检查通过')
  }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
