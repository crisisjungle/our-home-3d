import {dialog,close} from './ui.js'
import {catalog,thumbnail} from './goods-models.js'
const make=(tag,cls='',str='')=>{
  const el=document.createElement(tag);el.className=cls;el.textContent=str;return el
}
function button(str,cls,run){
  const b=make('button',cls,str);b.type='button';b.onclick=run;return b
}
const get=k=>catalog.find(p=>p.key===k)
const tabs={shop:'商城',add:'录入',bag:'我的物品',bin:'回收站'}
const hex=(ctx,x,y)=>'#'+[...ctx.getImageData(x,y,1,1).data.slice(0,3)].map(n=>n.toString(16).padStart(2,'0')).join('')

// 原图只在当前表单内解码，导入时仅留下用户确认的模板、名称、高度和色值。
async function readPhoto(file,canvas){
  if(!file.type.startsWith('image/')||file.size>24*1024*1024)throw Error()
  const image=await createImageBitmap(file)
  const factor=Math.min(1,640/Math.max(image.width,image.height))
  canvas.width=Math.max(1,Math.round(image.width*factor));canvas.height=Math.max(1,Math.round(image.height*factor))
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close()
  return hex(ctx,Math.floor(canvas.width/2),Math.floor(canvas.height/2))
}
export function marketPanel({api,db,known,purchase,stash,place,trash,undo,pointAt}){
  const thumbs=new Map()
  function photo(p,color=p.colors[0]){
    const id=p.key+color
    if(!thumbs.has(id)){
      if(thumbs.size>=32)thumbs.delete(thumbs.keys().next().value)
      thumbs.set(id,thumbnail(api.studio.renderer,p,color))
    }
    return thumbs.get(id)
  }
  function img(p,color){
    const el=make('img','gd-item')
    el.src=photo(p,color);el.alt=p.name
    return el
  }
  return function open(tab='shop'){
    if(!Object.hasOwn(tabs,tab))tab='shop'
    const s=dialog('家居小铺','<div class="gd-app"><nav aria-label="家居小铺分类"></nav><div class="gd-error" role="alert" hidden></div><div class="gd-page"></div></div>')
    const nav=s.querySelector('nav'),err=s.querySelector('.gd-error'),page=s.querySelector('.gd-page')
    for(const [id,label] of Object.entries(tabs)){
      const b=button(label,'gd-tab',()=>open(id))
      b.setAttribute('aria-pressed',id===tab)
      nav.append(b)
    }
    function showError(error){
      if(typeof error!=='string'||!error)return
      err.hidden=false;err.textContent=error;err.scrollIntoView({block:'nearest'})
    }
    const line=make('div','gd-meta')
    line.append(make('span','',tab==='bin'?'仅保存在这台设备上':tab==='bag'?db.items.length+' 件入藏 · 含回收站':tab==='add'?'本机取色 · 免费录入':'同款可多次购买'),make('b','',db.coins+' 体验币'))
    page.append(line)
    if(tab==='shop'){
      const grid=make('div','gd-grid')
      for(const p of catalog){
        const b=button('','gd-product',()=>detail(p))
        b.dataset.sku=p.key
        const caption=make('span','gd-caption')
        caption.append(make('b','',p.name),make('span','',p.price+' 币'))
        b.append(img(p),caption);grid.append(b)
      }
      page.append(grid,make('small','gd-foot','只使用本地体验币，购买后可在「我的物品」中收纳或取出。'))
    }
    function detail(p){
      const add=tab==='add'
      err.hidden=true
      page.replaceChildren(line)
      const info=make('div','gd-detail'),left=make('div','gd-view'),form=make('form','gd-form')
      const preview=img(p)
      left.append(preview)
      const name=make('input'),size=make('input'),tint=make('input'),choose=make('select'),swatches=make('div','gd-swatches')
      const field=(label,input)=>{const wrap=make('label','gd-field',label);wrap.append(input);form.append(wrap)}
      const title=make('strong','gd-name',p.name),note=make('div','gd-note',p.note)
      name.maxLength=24;name.placeholder='如，窗边的小夜灯'
      size.type='number';size.min='3';size.max='110';size.required=true;size.step='.1'
      tint.type='color';tint.setAttribute('aria-label','自定义颜色')
      function color(c){
        tint.value=c
        preview.alt=p.name
        preview.src=photo(p,c)
        for(const b of swatches.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.color===c))
      }
      function updateTemplate(keep=false){
        title.textContent=p.name;note.textContent=p.note
        size.value=p.cm
        swatches.replaceChildren()
        for(const c of p.colors){
          const b=button('','gd-tint',()=>color(c))
          b.dataset.color=c;b.style.setProperty('--gd-tint',c)
          b.setAttribute('aria-label','选择颜色 '+c)
          swatches.append(b)
        }
        if(add)swatches.append(tint)
        color(keep?tint.value:p.colors[0])
      }
      tint.addEventListener('change',()=>color(tint.value))
      if(add){
        let pending=0,hasPhoto=false
        const holder=make('div','gd-upload'),canvas=make('canvas','gd-image'),labels=make('div','gd-photo-buttons')
        const msg=make('small','gd-hint','照片不上传。读取中心颜色后，还可点照片取色。')
        canvas.hidden=true
        s.closest('dialog').addEventListener('close',()=>{
          pending++
          canvas.width=canvas.height=1
          canvas.hidden=true
        },{once:true})
        canvas.onclick=e=>{
          const r=canvas.getBoundingClientRect()
          const x=Math.floor((e.clientX-r.left)*canvas.width/r.width),y=Math.floor((e.clientY-r.top)*canvas.height/r.height)
          color(hex(canvas.getContext('2d'),x,y))
        }
        for(const camera of [false,true]){
          const file=make('input')
          file.type='file';file.hidden=true;file.accept='image/*'
          if(camera)file.setAttribute('capture','environment')
          const b=button(camera?'拍照':'选择照片',camera?'gd-camera':'',()=>file.click())
          file.onchange=async()=>{
            const f=file.files[0]
            if(!f)return
            const request=++pending
            file.value='';err.hidden=true;finish.disabled=true
            const tmp=make('canvas')
            try{
              const c=await readPhoto(f,tmp)
              if(request!==pending||!canvas.isConnected)return
              canvas.width=tmp.width;canvas.height=tmp.height
              canvas.getContext('2d',{willReadFrequently:true}).drawImage(tmp,0,0)
              canvas.hidden=false;hasPhoto=true;color(c)
              msg.textContent='点照片取色 · 仅保存色值和物品信息'
            }catch{if(request===pending)showError('请换一张不超过 24 MB 的 JPG 或 PNG 图片。')}
            finally{if(request===pending)finish.disabled=false}
          }
          labels.append(b,file)
        }
        holder.append(canvas,labels,msg)
        left.append(holder)
        for(const item of catalog)choose.add(new Option(item.name,item.key))
        choose.onchange=()=>{
          const auto=name.value===p.name
          p=get(choose.value)
          if(auto)name.value=p.name
          updateTemplate(hasPhoto)
        }
        field('选择相近的模型',choose)
        name.value=p.name
        field('物品名称',name)
        field('高度（厘米）',size)
      }else{
        line.firstChild.replaceWith(button('‹ 全部商品','gd-back',()=>open('shop')))
        form.append(title,note,make('span','gd-height','高度 '+p.cm+' 厘米'))
      }
      form.append(make('div','gd-tone','外观颜色'),swatches)
      updateTemplate()
      const finish=make('button','gd-finish',add?'免费录入并摆放':'购买并摆放 · '+p.price+' 币')
      finish.type='submit'
      if(!add&&db.coins<p.price){finish.textContent='体验币不足';finish.disabled=true}
      form.append(finish)
      info.append(left,form)
      page.append(info,make('small','gd-foot',add?'物品按所选模板等比缩放，照片仅用于取色。可直接填写，暂不生成照片中的几何形状。':'按当前视线寻找空位。回收可撤销，体验币不退回。'))
      form.onsubmit=e=>{
        e.preventDefault()
        if(!form.isConnected||!s.closest('dialog').open||finish.disabled)return
        finish.disabled=true
        const error=purchase(p,{name:name.value||p.name,color:tint.value,cm:size.valueAsNumber,source:add?'entry':'shop'})
        if(error){showError(error);finish.disabled=false}
      }
    }
    if(tab==='add')detail(catalog[0])
    if(tab==='bag'||tab==='bin'){
      const bin=tab==='bin'
      const rows=bin?[...db.bin].reverse():db.items.filter(r=>!db.bin.some(b=>b.uid===r.uid)).reverse()
      if(!rows.length){
        const text=make('div','gd-empty')
        text.append(make('strong','',bin?'回收站是空的':'还没有添置物品'),make('span','',bin?'拿着物品对准家里的纸篓，选择「扔进垃圾桶」。也可以把小件直接投进桶口。':'去商城挑选，或把自己买的物品拍照录入。'))
        if(!bin)text.append(button('去商城','gd-finish',()=>open('shop')))
        page.append(text)
      }
      if(bin&&rows.length)line.firstChild.replaceWith(button('撤销上次丢弃','gd-back',()=>undo()))
      for(const row of rows){
        const o=known.get(row.uid),r=db.items.find(i=>i.uid===row.uid)
        const item=make('div','gd-row'),title=make('div','gd-item-name'),controls=make('div','gd-row-actions')
        const text=r?((r.source==='shop'?'购入':'录入')+' · '+r.cm+' cm'):'原有物品'
        const status=bin?'已回收':r.stored?'已收纳':o.userData.zone
        title.append(make('b','',o.name),make('small','',status+' · '+text))
        item.append(r?img(get(r.type),r.color):make('span','gd-kind',o.userData.zone),title,controls)
        if(bin){
          controls.append(button('放回原处','gd-lnk',()=>undo(row)),button('拿出来','gd-act',()=>showError(undo(row,true))))
        }else{
          if(!r.stored)controls.append(button('定位','gd-lnk',()=>{close();pointAt(o)}),button('收纳','gd-lnk',()=>{stash(o);open(tab)}),button('回收','gd-lnk',()=>{trash(o);close()}))
          controls.append(button(r.stored?'取出摆放':'移到面前','gd-act',()=>showError(place(o))))
        }
        page.append(item)
      }
    }
  }
}
