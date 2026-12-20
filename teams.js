(() => {
  const ui = id => document.getElementById('te'+id)
  const editor = document.getElementById('teamsEditor')
  const canvas = ui('Stage').querySelector('canvas')
  const motifs = new Map(data.map(t=>[t.id,t]))
  const slot = (name,id,x,y,w,h) => ({name,id,x,y,w,h,size:100,manual:false})
  const rooms = {
    modern: [slot('Links','S25_19',412,180,216,304),slot('Rechts','S26_36',1079,180,216,304)],
    technik: [slot('A2-Poster','E144',1179,106,355,480)],
    loft:[slot('Wandrahmen','S25_19',1257,123,334,494)],
    huette:[slot('Holzrahmen','E003',189,127,279,419)],
    chaos:[slot('Wandposter','S10_08',1150,72,332,444)],
    kueche:[slot('Magnetposter','S07_03',220,144,288,363)],
    grossraum:[slot('Flipchart','S26_33',1222,159,359,517)],
    datenlabor:[slot('Bilderrahmen','E144',148,108,314,424)],
    aquarium:[slot('Holzrahmen','S05_01',1342,81,268,399)],
    spiel:[slot('Kastenseite','S25_13',82,146,285,394)],
    bett:[slot('Posterleiste','S26_25',1210,132,364,480)],
    musik:[slot('Wandrahmen','S19_03',73,94,316,435)],
    retro:[slot('Bilderrahmen','E144',1347,109,265,377)],
    server:[slot('Wandrahmen','S08_04',115,170,261,356)],
    bastler:[slot('Wandrahmen','S10_08',1339,105,279,403)],
    glas:[slot('Rahmen am Pfeiler','S08_04',184,155,309,524)],
    redaktion:[slot('Flipchart','S25_19',1244,164,304,457)],
    cowork:[slot('Pinnwand','S26_34',1200,193,371,506)],
    atelier:[slot('Links','',74,105,229,310),slot('Rechts','',1371,105,230,310)],
    projekt:[slot('Kork links','',80,263,152,211),slot('Kork Mitte','',296,263,151,211),slot('Kork rechts','',1396,222,223,308)],
    vinyl:[slot('Links oben','',259,64,195,199),slot('Rechts oben','',1220,64,195,199),slot('Links unten','',259,314,195,200),slot('Rechts unten','',1220,314,195,200)]
  }
  let room='modern', active=0, revision=0
  const current = () => rooms[room][active]
  const assets = window.teamsAssets = Object.create(null)
  const scripts = new Map(), photos = new Map()
  const path = t => t.files.GP || t.files.A2_Grafik_Vorne_Farbe
  // Local files cannot be exported from a canvas directly in Chromium.
  // Load only the requested group of embedded SVGs for file:// sessions.
  function bundle(key) {
    if(!scripts.has(key)) {
      const job = new Promise((resolve,reject)=>{
        const script=document.createElement('script')
        script.src='teams/'+encodeURIComponent(key)+'.js'
        script.onload=()=>assets[key]?resolve(assets[key]):reject(new Error(key))
        script.onerror=()=>reject(new Error(key))
        document.head.append(script)
      })
      scripts.set(key,job)
      job.catch(()=>scripts.delete(key))
    }
    return scripts.get(key)
  }
  async function load(src){
    const img=new Image()
    img.src=src
    await img.decode()
    return img
  }
  async function photo(key){
    if(!photos.has(key)){
      const job=bundle(key).then(load)
      photos.set(key,job)
      job.catch(()=>photos.delete(key))
    }
    return photos.get(key)
  }
  const cache=new Map()
  function print(t){
    if(cache.has(t.id))return cache.get(t.id)
    if(cache.size>=8)cache.delete(cache.keys().next().value)
    const image=loadPrint(t)
    cache.set(t.id,image)
    image.catch(()=>cache.delete(t.id))
    return image
  }
  async function loadPrint(t){
    if(location.protocol!=='file:')return load(url(path(t)))
    const packed=(await bundle(t.group))[t.id]
    const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0))
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    return load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(await new Response(stream).text()))
  }
  function shelf(ctx,x,y,h,titles){
    const tones=['#17374b','#763924','#c9b188','#2c5050','#462e26','#8a6334']
    ctx.save()
    for(const [j,title] of titles.entries()){
      const w=[17,15,20,16,19,14][j],height=h-[2,6,0,4,1,7][j]
      ctx.save()
      ctx.translate(x,y)
      ctx.fillStyle=tones[j]
      ctx.fillRect(0,-height,w,height)
      const g=ctx.createLinearGradient(0,0,w,0)
      for(const [a,b] of [[0,'#0009'],[.18,'#ffecbb42'],[.6,'#0001'],[1,'#000b']])g.addColorStop(a,b)
      ctx.fillStyle=g;ctx.fillRect(0,-height,w,height)
      ctx.fillStyle=j===2?'#272011':'#ffedcd'
      ctx.fillRect(2,-7,w-4,1)
      ctx.translate(w/2,-height+4);ctx.rotate(Math.PI/2)
      ctx.textBaseline='middle';ctx.font='bold 9px Arial'
      ctx.fillText(title,0,0,height-14)
      ctx.restore()
      x+=w
    }
    ctx.restore()
  }
  function library(ctx){
    const stack=(center,base,books)=>{
      for(const [name,w,h,dx,color,fg] of books){
        const x=center+dx-w/2,y=base-h
        ctx.save()
        ctx.shadowColor='#100701ce';ctx.shadowBlur=6;ctx.shadowOffsetY=3
        ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,2);ctx.fill()
        ctx.shadowColor='transparent'
        const g=ctx.createLinearGradient(x,y,x,y+h)
        for(const [offset,c] of [[0,'#1b08066b'],[.12,'#ffdea633'],[.33,'#fdda9218'],[.8,'#28140029'],[1,'#0e0704a0']])g.addColorStop(offset,c)
        ctx.fillStyle=g;ctx.fillRect(x,y,w,h)
        ctx.fillStyle=fg;ctx.font='bold 12px Georgia';ctx.textBaseline='middle'
        ctx.fillText(name,x+9,y+h*.51,w-29)
        ctx.fillRect(x+w-13,y+3,1,h-6);ctx.fillRect(x+w-10,y+3,2,h-6)
        ctx.restore();base=y
      }
    }
    stack(1365,315,[
      ['SQL Server 2022 Administration Inside Out',244,25,0,'#253f51','#efe5cb'],
      ['T-SQL Fundamentals',210,20,-7,'#994032','#ffefcc'],
      ['Data Engineering with Databricks Cookbook',239,19,4,'#c9b993','#201611']
    ])
    stack(1490,506,[
      ['The Data Warehouse Toolkit',225,23,0,'#75361e','#fff2ce'],
      ['Designing Data-Intensive Applications',218,22,-9,'#d7c7a6','#29211a'],
      ['The Pragmatic Programmer',192,19,-2,'#204b45','#f4e3ba']
    ])
  }
  ui('Seat').onchange=()=>{ui('Person').style.display=ui('Seat').checked?'block':'none'}
  async function render(){
    const token=++revision
    const frames=rooms[room].map(s=>({...s}))
    ui('Save').disabled=true
    ui('Status').textContent='Vorschau wird geladen …'
    try {
      const [bg,...art]=await Promise.all([photo(room),...frames.map(s=>s.id?print(motifs.get(s.id)):null)])
      if(token!==revision)return
      const ctx=canvas.getContext('2d',{alpha:false})
      const ratio=Math.max(canvas.width/bg.naturalWidth,canvas.height/bg.naturalHeight)
      ctx.setTransform(ratio,0,0,ratio,(canvas.width-bg.naturalWidth*ratio)/2,(canvas.height-bg.naturalHeight*ratio)/2)
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(bg,0,0)
      // Keep the near poster and partition sharp, soften the distant desks.
      const focus={glas:[548,1672,2.4],redaktion:[0,1203,4.7],cowork:[0,1020,4.5]}[room]
      if(focus){
        const [start,end,blur]=focus
        ctx.save()
        ctx.beginPath()
        ctx.rect(start,0,end-start,941)
        ctx.clip()
        ctx.filter='blur('+blur+'px)'
        ctx.drawImage(bg,0,0)
        ctx.restore()
      }
      if(room==='datenlabor')library(ctx)
      if(room==='retro')shelf(ctx,360,193,85,['The C Programming Language','Code Complete','The Art of Computer Programming','Compilers','Clean Code','The Pragmatic Programmer'])
      if(room==='server')shelf(ctx,550,300,108,['SQL Server 2022 Administration Inside Out','T-SQL Fundamentals','The Data Warehouse Toolkit','Data Engineering with Databricks Cookbook','Learning Spark','Designing Data-Intensive Applications'])
      if(room==='bastler')shelf(ctx,273,483,122,['The Art of Electronics','Make: Electronics','Getting Started with Arduino','Practical Electronics for Inventors','Learning Python','Programming Arduino'])
      ctx.save()
      ctx.globalCompositeOperation='multiply'
      frames.forEach(({x,y,w,h,size},j)=>{
        const img=art[j]
        if(!img)return
        const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight)*size/100
        const width=img.naturalWidth*scale, height=img.naturalHeight*scale
        if(room==='spiel'){
          // Project the print into the tapering outline of the paper on the fixed side of the wardrobe.
          const left=x+(w-width)/2
          const work=document.createElement('canvas')
          work.width=Math.max(1,Math.round(width*ratio))
          work.height=Math.round(height*ratio*1.1)
          work.getContext('2d').drawImage(img,0,0,work.width,work.height)
          const start=Math.round(left*ratio),end=Math.round((left+width)*ratio)
          ctx.save()
          ctx.setTransform(1,0,0,1,0,0)
          for(let px=start;px<end;px++){
            const t=(px/ratio-x)/w
            const scale=1.04-.08*t
            const j=(px-start)/(end-start)
            const u=j*(1-.08*width/w*(1-j))
            const src=u*work.width
            ctx.drawImage(work,Math.max(0,Math.min(work.width-1,src)),0,1,work.height,px,ratio*(y+h/2-3*t-height*scale/2),1,height*scale*ratio)
          }
          ctx.restore()
        }else ctx.drawImage(img,x+(w-width)/2,y+(h-height)/2,width,height)
      })
      ctx.restore()
      ui('Status').textContent='Full HD · 1920 × 1080 px'
      ui('Save').disabled=false
    }catch(error){
      if(token!==revision)return
      ui('Status').textContent='Bild konnte nicht geladen werden. Bitte Motiv wechseln oder Galerie neu öffnen.'
      console.error(error)
    }
  }
  function mark(){
    for(const btn of ui('Choices').children){
      btn.setAttribute('aria-pressed',String(btn.dataset.id===current().id))
    }
  }
  function update(){
    ui('Rooms').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.room===room)))
    ui('Stage').querySelectorAll('button').forEach(b=>b.remove())
    ui('Slots').replaceChildren()
    rooms[room].forEach((s,j)=>{
      const hit=node('button'), tab=node('button')
      hit.style.cssText='left:'+s.x/16.72+'%;top:'+s.y/9.41+'%;width:'+s.w/16.72+'%;height:'+s.h/9.41+'%'
      hit.setAttribute('aria-label',s.name+' bearbeiten')
      hit.title=s.name+' bearbeiten'
      hit.tabIndex=-1
      ui('Stage').append(hit)
      tab.append(node('strong',s.name+(s.id?' · '+s.id:'')),node('span',s.id?motifs.get(s.id).text:'Kein Motiv'))
      tab.setAttribute('aria-pressed',String(active===j))
      tab.onclick=hit.onclick=()=>{
        active=j
        update()
        ui('Search').focus({preventScroll:true})
        ui('Search').select()
      }
      ui('Slots').append(tab)
    })
    ui('Label').textContent=room==='modern'?(active?'Rechter Rahmen':'Linker Rahmen'):current().name
    ui('Swap').hidden=rooms[room].length!==2
    const free=rooms[room].filter(s=>!s.id).length
    const available=rooms[room].filter(s=>!s.manual).length
    ui('Random').disabled=!available
    ui('Random').textContent=free===rooms[room].length?'Zufall · freie Plätze füllen':'Zufall · neu mischen'
    ui('Empty').hidden=rooms[room].length===1
    ui('Empty').disabled=free===rooms[room].length
    ui('Hint').textContent=available ? 'Manuell gewählte Motive bleiben stehen.' : 'Alle Motive manuell gewählt. Zum Mischen einen Platz leeren.'
    ui('Size').value=current().size
    ui('Size').disabled=ui('Clear').disabled=!current().id
    ui('Percent').textContent=current().size+' %'
    mark()
  }
  function list(){
    const group=ui('Group').value
    const terms=foldQuery(ui('Search').value.trim()).split(/[\s,+&]+/).filter(Boolean)
    const result=data.filter(t=>(!group||group===t.group||t.alsoIn?.includes(group))&&terms.every(w=>matchesWord(t,w)))
    const fragment=document.createDocumentFragment()
    for(const t of result){
      const btn=node('button'), img=new Image(), label=node('span')
      btn.dataset.id=t.id
      btn.title=t.id+' · '+t.text
      img.alt=''
      img.loading='lazy'
      img.src=url(path(t))
      label.append(node('small',t.id+' · '+t.cat),document.createTextNode(t.text))
      btn.append(img,label)
      fragment.append(btn)
    }
    ui('Choices').replaceChildren(fragment)
    ui('Choices').scrollTop=0
    ui('Count').textContent=result.length?result.length+' Treffer · Zum Einsetzen auswählen':'Keine Treffer. Suche oder Rubrik ändern.'
    mark()
  }
  for(const [key,name] of [...new Map(data.map(t=>[t.group,t.cat]))].sort(([a],[b])=>a.localeCompare(b,'de',{numeric:true}))){
    ui('Group').add(new Option(key+' · '+name,key))
  }
  ui('Rooms').onclick=e=>{
    if(!e.target.dataset.room)return
    room=e.target.dataset.room
    active=0
    update();render()
  }
  ui('Choices').onclick=e=>{
    const button=e.target.closest('button[data-id]')
    if(!button)return
    current().id=button.dataset.id
    current().manual=true
    update();render()
    if(matchMedia('(max-width:850px)').matches)editor.scrollTop=0
  }
  ui('Search').oninput=ui('Group').onchange=list
  ui('Size').oninput=e=>{
    current().size=Number(e.target.value)
    ui('Percent').textContent=current().size+' %'
    render()
  }
  ui('Swap').onclick=()=>{
    const [left,right]=rooms[room]
    ;[left.id,right.id]=[right.id,left.id]
    ;[left.manual,right.manual]=[right.manual,left.manual]
    ;[left.size,right.size]=[right.size,left.size]
    update();render()
  }
  ui('Empty').onclick=()=>{
    for(const s of rooms[room]){s.id='';s.manual=false;s.size=100}
    update();render()
  }
  ui('Random').onclick=()=>{
    const slots=rooms[room]
    const used=new Set(slots.map(s=>s.id))
    const pool=data.filter(t=>t.group!=='G'&&!used.has(t.id))
    for(const s of slots.filter(s=>!s.manual).sort((a,b)=>a.w-b.w)){
      const short=s.w<=200?pool.filter(t=>t.text.length<=55):[]
      const candidates=short.length?short:pool
      const choice=candidates[Math.floor(Math.random()*candidates.length)]
      s.id=choice.id
      pool.splice(pool.indexOf(choice),1)
    }
    update();render()
  }
  ui('Clear').onclick=()=>{current().id='';current().manual=false;current().size=100;update();render()}
  ui('Save').onclick=()=>{
    const ids=rooms[room].map(s=>s.id||'leer').join('-')
    const name='Teams-'+room+'-'+ids+'.png'
    canvas.toBlob(blob=>{
      if(!blob){ui('Status').textContent='PNG-Export fehlgeschlagen.';return}
      const link=document.createElement('a')
      link.href=URL.createObjectURL(blob)
      link.download=name
      document.body.append(link);link.click();link.remove()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    },'image/png')
  }
  ui('Open').onclick=()=>{
    editor.showModal()
    if(!ui('Choices').childElementCount)list()
    update();render()
  }
  ui('Close').onclick=()=>editor.close()
})()
