// Only catalogue files on our own origin may be used for adjusted downloads.
const originals=new Map()
function readPrint(path){
  if(!originals.has(path)){
    if(originals.size>=80)originals.delete(originals.keys().next().value)
    originals.set(path,fetch(url(path),{mode:'same-origin'}).then(response=>{
      if(!response.ok)throw Error('SVG fehlt')
      return response.text()
    }).catch(error=>{originals.delete(path);throw error}))
  }
  return originals.get(path)
}
function lightness(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(h=>{
    const v=parseInt(h,16)/255
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
  })
  return .2126*r+.7152*g+.0722*b
}
function adjustPrint(source,path,name,signatureOnly=false){
  const doc=new DOMParser().parseFromString(source,'image/svg+xml')
  if(doc.documentElement.localName!=='svg')throw Error('SVG ungültig')
  const base=lightness(fabrics[name])
  function ratio(c){
    const l=lightness(c)
    return (Math.max(l,base)+.05)/(Math.min(l,base)+.05)
  }
  const pale=ratio('#FFFFFF')>ratio('#000000')
  const mono=!/_(Farbe|Vollfarbe|Illustration)(?:_Dunkel)?\.svg$/.test(path)
  const neutral=pale?'#FFFFFF':'#08121E'
  let changed=false
  for(const part of doc.querySelectorAll('path')){
    const fill=part.getAttribute('fill')||part.parentNode.getAttribute('fill')||'#000000'
    if(fill.startsWith('url(#')&&part.getAttribute('fill-rule')==='nonzero'){
      const gradient=doc.getElementById(fill.slice(5,-1))
      const stops=Array.from(gradient?.querySelectorAll('stop')||[])
      if(stops.some(s=>ratio(s.getAttribute('stop-color'))<2.8)){
        for(const stop of stops){
          const c=stop.getAttribute('stop-color')
          const values=c.slice(1).match(/../g).map(h=>parseInt(h,16))
          const amount=pale ? .5 : .43
          stop.setAttribute('stop-color','#'+values.map(v=>Math.round(v*(1-amount)+(pale?255:0)*amount).toString(16).padStart(2,'0')).join(''))
        }
        changed=true
      }
      continue
    }
    if(!/^#[a-f0-9]{6}$/i.test(fill))continue
    const text=part.getAttribute('fill-rule')==='nonzero'
    const d=part.getAttribute('d')
    const signature=!text&&part===part.parentNode.lastElementChild
    if(ratio(fill)>=(text?3.15:2.55))continue
    if(part.hasAttribute('stroke'))continue
    if(mono){
      part.setAttribute('fill',pale?'#FFFFFF':'#000000')
    }else if(text||signature){
      const [r,g,b]=fill.slice(1).match(/../g).map(x=>parseInt(x,16))
      const warm=r>b+35
      const accent=warm?(pale?'#FFE071':'#72102A'):(pale?'#91F5FF':'#00304C')
      part.setAttribute('fill',!signature&&lightness(fill)>.045&&ratio(accent)>=3.15?accent:neutral)
    }else{
      // Keep fills enclosed by the illustration. Give the ink contour a contrasting edge.
      if(d.length<220&&(d.match(/C/g)||[]).length===4&&!d.includes('L'))continue
      part.setAttribute('stroke',neutral)
      part.setAttribute('stroke-width','5')
      part.setAttribute('stroke-linejoin','round')
      part.setAttribute('paint-order','stroke fill')
    }
    changed=true
  }
  if(signatureOnly)return Array.from(doc.querySelectorAll('path,stop'),p=>[p.getAttribute('fill'),p.getAttribute('stroke'),p.getAttribute('stop-color')].join(':')).join('|')
  if(!changed)return null
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(doc))
}
function adaptPreview(img){
  const studioImage=img.closest('#studio')
  if(!img.dataset.print||!img.isConnected)return
  const name=studioImage?(inkFor.value||fabric):fabric
  const dark=studioImage&&inkFor.value?darkFabrics.has(name):isDark()
  const path=editionPath(img.dataset.print,studioImage?studioEdition.value:ink.value,dark)
  const ticket=name+'|'+path
  if(img.dataset.tone===ticket)return
  img.dataset.tone=ticket
  const note=el('inkNote')
  if(studioImage)note.textContent='Kontrast wird geprüft …'
  const link=studioImage?el('studioDownload'):img.closest('article')?.querySelector('.links .active')
  if(link){link.removeAttribute('href');link.download=path.split('/').pop()}
  if(location.protocol==='file:'||surface.value!=='auto'&&!(studioImage&&inkFor.value)){
    img.src=url(path)
    if(link)link.href=url(path)
    if(studioImage)note.textContent=dark?'Für dunklen Stoff':'Für hellen Stoff'
    return
  }
  readPrint(path).then(source=>{
    if(!img.isConnected||img.dataset.tone!==ticket)return
    const adjusted=path.includes('/S01_02_A2_')?null:adjustPrint(source,path,name)
    img.src=adjusted||url(path)
    if(link&&!adjusted)link.href=url(path)
    if(link&&adjusted){
      link.href=adjusted
      link.download=path.split('/').pop().replace('.svg','_'+name+'.svg')
    }
    if(studioImage)note.textContent=(dark?'Dunkler Stoff':'Heller Stoff')+(adjusted?' · Kontrast angepasst':'')
  }).catch(()=>{
    if(!img.isConnected||img.dataset.tone!==ticket)return
    img.src=url(path)
    if(link)link.href=url(path)
    if(studioImage)note.textContent='Originalfarben · Kontrast prüfen'
  })
}
const visiblePrints=new Set()
const watchPrints=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const img=entry.target
    if(entry.isIntersecting&&img.isConnected){visiblePrints.add(img);adaptPreview(img)}
    else visiblePrints.delete(img)
    if(!img.isConnected)watchPrints.unobserve(img)
  }
},{rootMargin:'120px'})


async function nextPrint(delta){
  const img=el('garmentView').querySelector('img')
  if(!img?.dataset.print)return
  const paths=[false,true].map(d=>editionPath(img.dataset.print,studioEdition.value,d))
  const sources=await Promise.all(paths.map(f=>location.protocol==='file:'?null:readPrint(f).catch(()=>null)))
  if(!img.isConnected||!studio.open)return
  const choices=new Map()
  let current=0
  for(const name of ['',...Object.keys(fabrics)]){
    const dark=Number(name?darkFabrics.has(name):isDark()),path=paths[dark]
    const signature=path+(sources[dark]&&!path.includes('/S01_02_A2_')?adjustPrint(sources[dark],path,name||fabric,true):'')
    if(!choices.has(signature))choices.set(signature,name)
    if(name===inkFor.value)current=Array.from(choices.keys()).indexOf(signature)
  }
  inkFor.value=Array.from(choices.values())[(current+delta+choices.size)%choices.size]
  inkFor.onchange()
}
