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
  const mono=!path.endsWith('_Farbe.svg')
  const neutral=pale?'#FFFFFF':'#08121E'
  let changed=false
  for(const part of doc.querySelectorAll('path')){
    const fill=part.getAttribute('fill')||part.parentNode.getAttribute('fill')||'#000000'
    if(!/^#[a-f0-9]{6}$/i.test(fill))continue
    const text=part.getAttribute('fill-rule')==='nonzero'
    const d=part.getAttribute('d')
    const signature=part===part.parentNode.lastElementChild
    if(ratio(fill)>=(text?3.15:2.55))continue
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
  if(signatureOnly)return Array.from(doc.querySelectorAll('path'),p=>[p.getAttribute('fill'),p.getAttribute('stroke')].join(':')).join('|')
  if(!changed)return null
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(doc))
}
function adaptPreview(img){
  const path=img.dataset.print
  const name=img.closest('#studio')?(inkFor.value||fabric):fabric
  if(!path||!img.isConnected||img.dataset.tone===name)return
  img.dataset.tone=name
  const studioImage=img.closest('#studio')
  const note=el('inkNote')
  if(studioImage)note.textContent='Kontrast wird geprüft …'
  const link=studioImage?el('studioDownload'):img.closest('article')?.querySelector('.links .active')
  if(link){link.removeAttribute('href');link.download=path.split('/').pop()}
  readPrint(path).then(source=>{
    if(!img.isConnected||img.dataset.tone!==name)return
    const adjusted=adjustPrint(source,path,name)
    img.src=adjusted||url(path)
    if(link&&!adjusted)link.href=url(path)
    if(link&&adjusted){
      link.href=adjusted
      link.download=path.split('/').pop().replace('.svg','_'+name+'.svg')
    }
    if(studioImage)note.textContent=adjusted?'Kontrast angepasst · SVG in dieser Farbfassung':'Originalfarben'
  }).catch(()=>{
    if(!img.isConnected||img.dataset.tone!==name)return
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
  const path=img.dataset.print
  const source=await readPrint(path).catch(()=>null)
  if(!source||!img.isConnected||!studio.open)return
  const choices=new Map()
  let current=0
  for(const name of ['',...Object.keys(fabrics)]){
    const signature=adjustPrint(source,path,name||fabric,true)
    if(!choices.has(signature))choices.set(signature,name)
    if(name===inkFor.value)current=Array.from(choices.keys()).indexOf(signature)
  }
  inkFor.value=Array.from(choices.values())[(current+delta+choices.size)%choices.size]
  inkFor.onchange()
}