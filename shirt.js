const fabrics = {
  Weiß:'#FFFFFF', Naturweiß:'#ECE7E0', Hellgrau:'#C8C9C7', Anthrazit:'#535253',
  Schwarz:'#25282A', Marine:'#263147', Königsblau:'#005A92', Himmelblau:'#9BB7D4',
  Petrol:'#006E7F', Waldgrün:'#2F472C', Oliv:'#676247', Gelb:'#F7B718',
  Orange:'#F4633A', Rot:'#BD162C', Bordeaux:'#6A2A39', Rosa:'#F2C1D1'
}
let fabric='Weiß', shirtMode=false, preferredSide='Vorne'
const studio=el('studio'), palette=el('palette')
function tint(name){
  fabric=name
  const rgb=fabrics[name].slice(1).match(/../g).map(n=>parseInt(n,16))
  // Map midtones to the selected fabric and preserve light in the folds.
  rgb.forEach((v,i)=>{
    const channel=el('dye'+i), slope=.42+.72*v/255
    channel.setAttribute('slope',slope)
    channel.setAttribute('intercept',v/255-.905*slope)
  })
  document.querySelectorAll('.swatch').forEach(b=>b.setAttribute('aria-pressed',b.title===name))
  document.querySelectorAll('.fabricName').forEach(b=>b.textContent=name)
  document.querySelectorAll('.contrast').forEach(b=>b.hidden=rgb[0]*.3+rgb[1]*.6+rgb[2]*.1>135)
}
function colors(container){
  for(const [name,value] of Object.entries(fabrics)){
    const b=node('button','','swatch')
    b.style.backgroundColor=value;b.title=name;b.setAttribute('aria-label',name)
    b.onclick=()=>tint(name)
    container.append(b)
  }
}
colors(el('swatches'));colors(el('studioColors'));tint(fabric)
function toggleShirts(on){
  shirtMode=on;palette.hidden=!on
  el('onShirt').setAttribute('aria-pressed',on)
  el('onPaper').setAttribute('aria-pressed',!on)
  draw()
}
el('onShirt').onclick=()=>toggleShirts(true)
el('onPaper').onclick=()=>toggleShirts(false)
el('exitStudio').onclick=()=>studio.close()
function garment(t,files,active,links){
  const style=form.value==='C_'?'A2':form.value
  const sideOf=k=>k.includes('Hinten')?'Rücken':k.includes('Aermel')?'Ärmel':'Vorne'
  const find=k=>files.find(([key])=>key.startsWith(k))
  const solo=find('A'+style[1]),pair=files.filter(([k])=>k.startsWith('B'+style[1]))
  const front=pair.find(([k])=>sideOf(k)==='Vorne'),back=pair.find(([k])=>sideOf(k)==='Rücken')
  const sleeve=find('C_')
  const single=solo||files.find(([k])=>/^(GP|SVG)/.test(k))
  let split=style.startsWith('B')||!single
  const views=()=>({'Vorne':split?front:single,'Rücken':back,'Ärmel':sleeve})
  let side=form.value==='C_'?'Ärmel':preferredSide
  if(!views()[side])side=sideOf(active[0][0])
  if(side==='Rücken')split=true
  function select(s){
    side=s;preferredSide=s
    if(s==='Rücken')split=true
    refresh()
    if(studio.open)renderStudio()
  }
  function preview(){
    const frame=node('span','','garment'), cloth=node('span','','cloth'),print=node('img','','print')
    frame.dataset.side=side
    print.alt=t.id+' · '+side;print.loading='lazy'
    print.src=url((views()[side]||active[0])[1])
    if(t.group==='G')frame.classList.add('logoPrint')
    frame.append(cloth,print)
    return frame
  }
  function tabs(){
    const row=node('div','','sides')
    for(const [s,file] of Object.entries(views())){
      if(!file)continue
      const btn=node('button',s)
      btn.setAttribute('aria-pressed',s===side)
      btn.onclick=()=>{select(s);(studio.open?studio:wrap).querySelector('.sides [aria-pressed=true]')?.focus({preventScroll:true})}
      row.append(btn)
    }
    return row
  }
  function renderStudio(){
    const [key,path]=views()[side]||active[0]
    el('garmentView').replaceChildren(preview())
    el('sideChooser').replaceChildren(tabs())
    el('studioTitle').textContent=t.text
    el('studioId').textContent=t.id+' / '+t.cat
    el('studioDownload').href=url(path)
    el('studioDownload').download=path.split('/').pop()
    el('studioDownload').textContent=(names[key.replace(/_Farbe$/,'')]||'Motiv')+' · SVG herunterladen'
    const options=el('placement')
    options.hidden=!(single&&front)
    options.value=split?'pair':'single'
    options.onchange=()=>{split=options.value==='pair';select('Vorne')}
  }
  const wrap=node('div','','shirtCard')
  function refresh(){
    const show=node('button',shirtMode?'':'Auf dem Shirt ansehen','tryOn')
    show.setAttribute('aria-label','Auf dem Shirt ansehen · '+t.id)
    show.onclick=()=>{renderStudio();studio.showModal()}
    wrap.replaceChildren(show)
    if(shirtMode){
      const path=(views()[side]||active[0])[1]
      for(const a of links.children)a.classList.toggle('active',a.getAttribute('href')===url(path))
      show.append(preview())
      wrap.append(tabs())
    }
  }
  refresh()
  return wrap
}


const comparison=el('budgetCompare')
const editions={M:'Monochrom',F:'Vollton',C:'Vollfarbe',D:'Illustration'}
function openComparison(){
  if(!el('editions').children.length){
    colors(el('compareColors'))
    for(const [code,name] of Object.entries(editions)){
      const path='Vergleich/Budget-403/'+code+'-'+name+'.svg'
      const column=node('section'), frame=node('span','','garment')
      const print=node('img','','print'), download=node('a','SVG herunterladen')
      print.alt='Budget 403 · '+name
      print.src=download.href=url(path)
      download.download=path.split('/').pop()
      download.setAttribute('aria-label',name+' als SVG herunterladen')
      frame.append(node('span','','cloth'),print)
      column.append(node('h3',code+' · '+name),frame,download)
      el('editions').append(column)
    }
  }
  tint(fabric)
  if(!comparison.open)comparison.showModal()
  comparison.scrollTop=0
}
el('compareButton').onclick=openComparison
el('compareClose').onclick=()=>comparison.close()
el('compareZoom').onclick=()=>{
  const detail=comparison.classList.toggle('detail')
  el('compareZoom').setAttribute('aria-pressed',detail)
  el('compareZoom').textContent=detail?'Ganzes Shirt':'Druck vergrößern'
}
const checkComparison=()=>{if(location.hash==='#budget-403')openComparison()}
window.addEventListener('hashchange',checkComparison)
comparison.onclose=()=>{
  if(location.hash==='#budget-403')history.replaceState(null,'',location.pathname+location.search)
}
checkComparison()
