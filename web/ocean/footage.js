// Scripts from a remote site are never loaded into the home document. Use
// YouTube's regular, user-initiated player; it handles rights and playback.
export function watchLink({video,start=0}) {
  if(!/^[\w-]{11}$/.test(video))throw Error('视频编号有误')
  return 'https://www.youtube.com/watch?v='+video+(start?'&t='+Math.floor(start)+'s':'')
}
export function showFootage(slot,film){
  const link=watchLink(film)
  const embed=/^https?:/.test(location.origin)
  const frame=document.createElement('iframe')
  const anchor=document.createElement('a')
  anchor.href=link;anchor.target='_blank';anchor.rel='noopener noreferrer'
  anchor.textContent='在 YouTube 观看 ↗'
  slot.replaceChildren()
  if(embed){
    frame.title='实拍 · '+film.title
    frame.allow='fullscreen; picture-in-picture; encrypted-media'
    frame.allowFullscreen=true
    frame.referrerPolicy='strict-origin'
    frame.src='https://www.youtube.com/embed/'+film.video+'?playsinline=1&rel=0&start='+Math.floor(film.start||0)
    slot.append(frame)
  }else{
    const p=document.createElement('p')
    p.textContent='本地版可另开原片，放在模型旁边看。视频需要联网。'
    slot.append(p)
    const side=document.createElement('button')
    side.textContent='并排开窗 ↗'
    side.onclick=()=>{
      const w=Math.max(380,Math.floor(screen.availWidth*.47))
      window.open(link,'_blank','popup,noopener,noreferrer,width='+w+',height='+Math.round(w*.85)+',left='+Math.max(0,screen.availWidth-w))
    }
    slot.append(side)
  }
  slot.append(anchor)
}
