// The original offline build used C. Current versions use C for
// descent, which also cancels a tour. Read the real command label,
// then verify that the button, body and autopilot agree after input.
module.exports=async function toggleHud(p){
  const state=()=>p.evaluate(()=>{
    const button=document.getElementById('hide-hud')
    return {title:button.title,shown:!document.body.classList.contains('scenic'),
      pressed:button.getAttribute('aria-pressed'),tour:document.getElementById('tour')?.textContent}
  })
  const before=await state(),key=before.title.match(/\b([CZ])\b/i)?.[1]
  if(!key)throw Error('Unknown camera button '+before.title)
  await p.keyboard.press(key.toLowerCase())
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const after=await state()
  if(before.shown===after.shown||String(!after.shown)!==after.pressed||
    before.tour==='接管'&&after.tour!=='接管')
    throw Error('Camera control failed '+JSON.stringify({before,after}))
  return !after.shown
}

