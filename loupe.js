// Render a larger copy of the SVG at the pointer, without changing the print file.
const lens=document.createElement('span')
lens.className='loupe'
lens.setAttribute('aria-hidden','true')
let original,copy,raf
const changed=new MutationObserver(()=>{if(original)buildCopy(original)})
function hideLoupe(){
  cancelAnimationFrame(raf)
  changed.disconnect()
  lens.remove()
  original=copy=null
}
function buildCopy(target){
  changed.disconnect()
  original=target
  const shirt=target.classList.contains('garment')
  copy=document.createElement(shirt?'span':'img')
  if(shirt){
    copy.className=target.className
    if(target.dataset.side)copy.dataset.side=target.dataset.side
    for(const child of target.children)copy.append(child.cloneNode(true))
  }else{
    copy.src=target.src
    copy.style.objectFit='contain'
  }
  copy.querySelectorAll('img').forEach(im=>im.loading='eager')
  lens.classList.toggle('onShirt',shirt)
  lens.replaceChildren(copy)
  const host=target.closest('dialog')||document.body
  if(lens.parentNode!==host)host.append(lens)
  changed.observe(target,{attributes:true,subtree:true,attributeFilter:['src']})
}
const area='#garmentView .garment, #zoom #large, #budgetCompare.single #editions .garment'
document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||e.buttons)return hideLoupe()
  const target=e.target.closest(area)
  if(!target)return hideLoupe()
  cancelAnimationFrame(raf)
  raf=requestAnimationFrame(()=>{
    if(!target.isConnected)return hideLoupe()
    const {left,top,width,height}=target.getBoundingClientRect()
    if(!width||!height)return hideLoupe()
    if(target!==original)buildCopy(target)
    const power=target.dataset.side==='Ärmel'?5:3
    const radius=lens.offsetWidth/2
    const x=Math.max(radius,Math.min(innerWidth-radius,e.clientX))
    const y=Math.max(radius,Math.min(innerHeight-radius,e.clientY))
    lens.style.transform='translate3d('+(x-radius)+'px,'+(y-radius)+'px,0)'
    copy.style.width=width*power+'px'
    copy.style.height=height*power+'px'
    // Keep the fabric filter at the source resolution and magnify only its result.
    const cloth=copy.querySelector('.cloth')
    if(cloth){
      cloth.style.width=width+'px'
      cloth.style.height=height+'px'
      cloth.style.transformOrigin='0 0'
      cloth.style.transform='scale('+power+')'
      if(target.closest('#budgetCompare.detail')){
        cloth.style.transformOrigin='0 0'
        const source=getComputedStyle(target.querySelector('.cloth'))
        const [ox,oy]=source.transformOrigin.split(' ')
        cloth.style.transform='scale('+power+') translate('+ox+','+oy+') '+source.transform+' translate(-'+ox+',-'+oy+')'
      }
    }
    const dx=e.clientX-x+radius-(e.clientX-left)*power
    const dy=e.clientY-y+radius-(e.clientY-top)*power
    copy.style.transform='translate3d('+dx+'px,'+dy+'px,0)'
  })
})
for(const event of ['pointerdown','keydown','scroll','resize','blur','close'])
  window.addEventListener(event,hideLoupe,true)
document.addEventListener('pointerout',e=>{if(!e.relatedTarget)hideLoupe()})

