
(async()=>{
  const root=document.getElementById('bio-public');
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const kindLabel=k=>({T:'Teoria',P:'Prática',E:'Extensão'}[k]||'Tipo a confirmar');
  const mins=t=>{let [h,m]=String(t).split(':').map(Number);return h*60+m};
  const ov=(a,b)=>a.day===b.day&&Math.max(mins(a.start),mins(b.start))<Math.min(mins(a.end),mins(b.end));

  let DATA;
  try{
    const r=await fetch('biomedicina-2027-1.json',{cache:'no-store'});
    if(!r.ok) throw new Error('Falha ao carregar JSON');
    DATA=await r.json();
  }catch(err){
    root.innerHTML='<div class="bio-note"><b>Não foi possível carregar a base de horários.</b></div>';
    return;
  }

  const id=o=>o.code+'|'+o.offer;
  const get=x=>DATA.offers.find(o=>id(o)===x);
  const groups=()=>{const m=new Map();DATA.offers.forEach(o=>{const k=o.code+'|'+o.name;if(!m.has(k))m.set(k,[]);m.get(k).push(o)});return m};

  root.innerHTML=`<div class="bio-hero"><small>UFPR · CURSO DE BIOMEDICINA</small><h1>${esc(DATA.title||'BIOMEDICINA 2027-1')}</h1><p>Monte sua grade, selecione as turmas e consulte docentes, horários e ensalamento.</p></div>
  <div class="bio-panel"><div class="bio-controls">
    <label>Período<select id="bio-period"><option value="1º período">1º período</option><option value="3º período">3º período</option><option value="5º período" selected>5º período</option><option value="7º e 8º período">7º e 8º período</option></select></label>
    <label>Nº de optativas<select id="bio-nopt"><option>0</option><option>1</option><option selected>2</option><option>3</option></select></label>
    <label>Ordenar<select id="bio-sort"><option value="free">Mais horas livres</option><option value="days">Menos dias</option><option value="late">Início mais tarde</option></select></label>
    <label>Buscar<input id="bio-search" type="text" placeholder="código ou disciplina"></label>
  </div></div>
  <div class="bio-panel bio-section"><div class="bio-title"><h2>1. Disciplinas obrigatórias</h2><button class="bio-btn bio-light" id="bio-clear" type="button">Limpar</button></div><div id="bio-mandatory"></div></div>
  <div class="bio-panel bio-section"><div class="bio-title"><h2>2. Optativas disponíveis</h2><button class="bio-btn bio-light" id="bio-allopt" type="button">Marcar todas</button></div><div id="bio-optional"></div></div>
  <div class="bio-panel bio-section"><div class="bio-title"><h2>3. Otimizador</h2><button class="bio-btn bio-primary" id="bio-run" type="button">Encontrar combinações</button></div><div id="bio-summary" class="bio-note">Escolha uma oferta em cada disciplina obrigatória e selecione as optativas desejadas.</div><div id="bio-results" class="bio-results"></div></div>
  <div class="bio-panel bio-section bio-grade-panel"><div class="bio-title"><h2>4. Grade selecionada</h2><div class="bio-grade-actions" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button class="bio-btn bio-light" id="bio-print" type="button">Imprimir</button><button class="bio-btn bio-primary" id="bio-pdf" type="button">Baixar PDF</button></div></div><div id="bio-pdf-status" class="bio-note" role="status" hidden></div><div id="bio-grid" class="bio-table"></div></div>`;

  const $=x=>document.getElementById(x);
  const printStyle=document.createElement('style');
  printStyle.textContent='@media print{@page{size:A4 landscape;margin:10mm}#bio-public .bio-grade-actions,#bio-public #bio-pdf-status{display:none!important}#bio-public .bio-table{overflow:visible!important}#bio-public .bio-table table{min-width:0!important;width:100%!important}#bio-public .bio-table tr{break-inside:avoid}#bio-public .bio-table thead{display:table-header-group}#bio-public .bio-grade-panel{padding:0}}';
  document.head.appendChild(printStyle);


  // PDF export, self-contained: standard Helvetica and Helvetica-Bold, Windows-1252.
  const pdfWidths={regular:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],bold:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]};
  const pdfExtra={'€':128,'‚':130,'ƒ':131,'„':132,'…':133,'†':134,'‡':135,'ˆ':136,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'˜':152,'™':153,'š':154,'›':155,'œ':156,'ž':158,'Ÿ':159};
  function pdfBytes(value){
    return Array.from(String(value??'').normalize('NFC')).map(c=>{
      const n=c.codePointAt(0);
      return (n>=32&&n<=126)||(n>=160&&n<=255)?n:(pdfExtra[c]??(c==='\n'||c==='\t'?32:63));
    });
  }
  const pdfHex=s=>pdfBytes(s).map(n=>n.toString(16).padStart(2,'0')).join('');
  const pdfMeasure=(s,size,bold=false)=>pdfBytes(s).reduce((a,b)=>a+pdfWidths[bold?'bold':'regular'][b],0)*size/1000;
  function pdfWrap(value,width,size,bold=false){
    const lines=[];let line='';
    for(const word of String(value??'').trim().split(/\s+/).filter(Boolean)){
      const next=line?line+' '+word:word;
      if(pdfMeasure(next,size,bold)<=width){line=next;continue}
      if(line){lines.push(line);line=''}
      let chunk='';
      for(const c of word){
        if(chunk&&pdfMeasure(chunk+c,size,bold)>width){lines.push(chunk);chunk=''}
        chunk+=c;
      }
      line=chunk;
    }
    if(line)lines.push(line);
    return lines;
  }

  function createGradePDF(arr,period,days,semester){
    const W=841.89,H=595.28,margin=27,tableW=W-2*margin;
    const timeW=76,colW=(tableW-timeW)/days.length,cellPad=6;
    const green='0.09 0.42 0.23',dark='0.09 0.14 0.18',muted='0.34 0.40 0.43',line='0.78 0.83 0.81',light='0.93 0.97 0.94',opt='0.94 0.98 0.91';
    const pages=[];let cmds=[],y=0;
    const num=n=>Number(n.toFixed(2)).toString();
    const rect=(x,top,w,h,fill,stroke)=>{cmds.push('q',fill?fill+' rg':'',stroke?stroke+' RG 0.5 w':'',`${num(x)} ${num(H-top-h)} ${num(w)} ${num(h)} re ${fill&&stroke?'B':fill?'f':'S'}`,'Q')};
    const txt=(s,x,top,size=10,bold=false,color=dark)=>{cmds.push(`BT /F${bold?2:1} ${num(size)} Tf ${color} rg 1 0 0 1 ${num(x)} ${num(H-top-size)} Tm <${pdfHex(s)}> Tj ET`)};
    function finish(){if(cmds.length){pages.push(cmds);cmds=[]}}
    function newPage(table=true){
      finish();
      rect(margin,margin,tableW,54,green);
      txt('UFPR | CURSO DE BIOMEDICINA',margin+12,margin+7,10,true,'1 1 1');
      txt('GRADE HORÁRIA SELECIONADA — '+semester,margin+12,margin+23,17,true,'1 1 1');
      txt(period+' | '+arr.length+' oferta(s) selecionada(s)',margin,margin+62,11,true,green);
      y=margin+82;
      if(table){
        const header=25;
        rect(margin,y,timeW,header,green,'1 1 1');txt('Horário',margin+cellPad,y+6,11,true,'1 1 1');
        days.forEach((day,i)=>{const x=margin+timeW+i*colW;rect(x,y,colW,header,green,'1 1 1');txt(day,x+cellPad,y+6,11,true,'1 1 1')});
        y+=header;
      }
    }
    function cellLines(items){
      const out=[];
      const append=(s,size,bold,color)=>{
        for(const text of pdfWrap(s,colW-2*cellPad,size,bold))out.push({text,size,bold,color,advance:size+3});
      };
      items.forEach(([o,p],i)=>{
        if(i)out.push({text:'',size:7,bold:false,color:dark,advance:6});
        append(o.code+' · '+(p.sharedOffer||o.offer),10.2,true,green);
        append(o.name,10,false,dark);
        append(kindLabel(p.kind)+(o.type.startsWith('Optativa')?' · Optativa':''),9.4,true,green);
        if(p.teacher)append(p.teacher,9.1,false,muted);
        if(p.room)append('Sala: '+p.room,9.1,false,muted);
      });
      return out;
    }
    const heightOf=ls=>ls.reduce((n,l)=>n+l.advance,0);
    const maxBottom=H-48;
    const times=[...new Set(arr.flatMap(o=>o.parts.map(p=>p.start+'|'+p.end)))].map(x=>x.split('|')).sort((a,b)=>mins(a[0])-mins(b[0])||mins(a[1])-mins(b[1]));
    newPage(times.length>0);
    for(const t of times){
      const cells=days.map(day=>arr.flatMap(o=>o.parts.filter(p=>p.day===day&&p.start===t[0]&&p.end===t[1]).map(p=>[o,p])));
      const pending=cells.map(cellLines);
      let continuation=false;
      do{
        const desired=Math.max(34,...pending.map(ls=>heightOf(ls)+2*cellPad));
        if(y+desired>maxBottom&&y>margin+82+25+1)newPage(true);
        const limit=maxBottom-y-2*cellPad;
        const shown=pending.map(ls=>{
          let n=0,h=0;
          while(n<ls.length&&h+ls[n].advance<=limit){h+=ls[n].advance;n++}
          return ls.splice(0,n);
        });
        const rh=Math.max(34,...shown.map(ls=>heightOf(ls)+2*cellPad));
        if(rh>maxBottom-y+0.01)throw Error('Não foi possível ajustar o horário no PDF.');
        rect(margin,y,timeW,rh,light,line);
        const label=t[0]+'–'+t[1];txt(label,margin+cellPad,y+cellPad,10.2,true,dark);
        if(continuation)txt('(continua)',margin+cellPad,y+cellPad+14,8,false,muted);
        shown.forEach((ls,i)=>{
          const x=margin+timeW+i*colW;
          rect(x,y,colW,rh,cells[i].length?(cells[i].every(([o])=>o.type.startsWith('Optativa'))?opt:light):'1 1 1',line);
          let cy=y+cellPad;
          if(!ls.length&&!continuation&&!cells[i].length)txt('—',x+cellPad,cy,9,false,muted);
          ls.forEach(l=>{if(l.text)txt(l.text,x+cellPad,cy,l.size,l.bold,l.color);cy+=l.advance});
        });
        y+=rh;
        continuation=true;
        if(pending.some(ls=>ls.length))newPage(true);
      }while(pending.some(ls=>ls.length));
    }
    const without=arr.filter(o=>!o.parts.length);
    if(without.length){
      if(y+46>maxBottom)newPage(false);
      txt('Disciplinas sem horário semanal cadastrado',margin,y+11,12,true,green);y+=32;
      for(const o of without){
        const ls=pdfWrap(o.code+' · '+o.offer+' — '+o.name,tableW,10.5,true);
        if(y+ls.length*14>maxBottom)newPage(false);
        ls.forEach(l=>{txt(l,margin,y,10.5,true);y+=14});
      }
    }
    finish();
    pages.forEach((page,i)=>{
      const label='UFPR · Biomedicina '+semester+' | Página '+(i+1)+' de '+pages.length;
      page.push(`BT /F1 9 Tf ${muted} rg 1 0 0 1 ${num(margin)} 24 Tm <${pdfHex(label)}> Tj ET`);
    });
    // Build a true PDF file. All stream text is hex-encoded, keeping byte offsets exact.
    const objects=['','<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
    const pageIds=[];
    for(const page of pages){
      const pid=objects.length,cid=pid+1,stream=page.filter(Boolean).join('\n')+'\n';
      pageIds.push(pid);
      objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cid} 0 R >>`);
      objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
    }
    objects[2]=`<< /Type /Pages /Kids [${pageIds.map(i=>i+' 0 R').join(' ')}] /Count ${pageIds.length} >>`;
    const info=objects.length;objects.push(`<< /Title <${pdfHex('Grade Horária Biomedicina '+semester)}> /Author (UFPR - Curso de Biomedicina) >>`);
    let pdf='%PDF-1.4\n';const offsets=[0];
    for(let i=1;i<objects.length;i++){offsets.push(pdf.length);pdf+=`${i} 0 obj\n${objects[i]}\nendobj\n`}
    const xref=pdf.length;
    pdf+=`xref\n0 ${objects.length}\n0000000000 65535 f \n`;
    for(let i=1;i<offsets.length;i++)pdf+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
    pdf+=`trailer\n<< /Size ${objects.length} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return new Uint8Array(Array.from(pdf,c=>c.charCodeAt(0)));
  }

  let selectedGrade=[],selectedPeriod='';
  function setPDFStatus(message){
    const el=$('bio-pdf-status');
    el.textContent=message;el.hidden=!message;
  }
  function downloadGrade(){
    if(!selectedGrade.length){setPDFStatus('Gere as combinações e clique em “Usar esta grade” antes de baixar o PDF.');return}
    try{
      const bytes=createGradePDF(selectedGrade,selectedPeriod,DATA.days,DATA.semester||'2027-1');
      const blob=new Blob([bytes],{type:'application/pdf'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='Grade_Biomedicina_'+(DATA.semester||'2027-1')+'.pdf';
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      setPDFStatus('PDF gerado. Verifique os downloads do navegador.');
    }catch(err){console.error('Erro ao gerar PDF:',err);setPDFStatus('Não foi possível gerar o PDF. Tente novamente ou use a opção Imprimir.')}
  }



  function offerMeta(o){
    const teachers=(o.teachers||[]).map(t=>{
      const name=esc(t.name||'');
      if(!name) return '';
      return t.lattes
        ? `<span>Docente: ${name} · <a class="bio-lattes" href="${esc(t.lattes)}" target="_blank" rel="noopener">Currículo Lattes</a></span>`
        : `<span>Docente: ${name}</span>`;
    }).filter(Boolean);
    const rooms=[...new Set((o.parts||[]).map(p=>p.room).filter(Boolean))];
    const roomText=rooms.length ? `<span>Local: ${rooms.map(esc).join(' / ')}</span>` : `<span>Local: a definir</span>`;
    return `<span class="bio-meta">${teachers.join('<br>')}${teachers.length?'<br>':''}${roomText}${o.obs?'<br><span>'+esc(o.obs)+'</span>':''}</span>`;
  }

  function lattesFor(o,name){
    const n=(name||'').trim().toLowerCase();
    const t=(o.teachers||[]).find(x=>(x.name||'').trim().toLowerCase()===n);
    return t&&t.lattes?` · <a class="bio-lattes" href="${esc(t.lattes)}" target="_blank" rel="noopener">Currículo Lattes</a>`:'';
  }

  function filteredGroups(){
    const p=$('bio-period').value,q=$('bio-search').value.toLowerCase().trim();
    return [...groups().entries()].filter(([k,v])=>v.some(o=>o.period===p)&&(!q||k.toLowerCase().includes(q)));
  }

  function renderChoices(){
    const gs=filteredGroups();
    const mand=gs.filter(([k,v])=>v.some(o=>o.type==='Obrigatória'));

    $('bio-mandatory').innerHTML=mand.length?mand.map(([k,os])=>`<div class="bio-course"><div class="bio-head"><b>${esc(os[0].code)} · ${esc(os[0].name)}</b><span class="bio-badge">Obrigatória</span></div><div class="bio-offers">${os.filter(o=>o.type==='Obrigatória').map(o=>`<label class="bio-offer"><input type="radio" name="bm-${esc(os[0].code)}-${esc(os[0].name)}" value="${esc(id(o))}"><b>${esc(o.offer)}</b><span><span class="bio-slots">${o.parts.length?o.parts.map(s=>`<span class="bio-slot">${s.day} ${s.start}–${s.end} ${kindLabel(s.kind)}${s.sharedOffer?' · '+esc(s.sharedOffer):''}${s.room?' · '+esc(s.room):''}</span>`).join(''):'<span class="bio-slot">sem horário cadastrado</span>'}</span>${offerMeta(o)}</span></label>`).join('')}</div></div>`).join(''):'<div class="bio-note">Não há disciplinas obrigatórias cadastradas para este período.</div>';

    const opt=[...groups().entries()].filter(([k,v])=>v.some(o=>(o.type||'').startsWith('Optativa')));
    $('bio-optional').innerHTML=opt.map(([k,os])=>`<div class="bio-course"><div class="bio-head"><b>${esc(os[0].code)} · ${esc(os[0].name)}</b><span class="bio-badge opt">Optativa</span></div><div class="bio-offers">${os.filter(o=>(o.type||'').startsWith('Optativa')).map(o=>`<label class="bio-offer"><input class="bio-oc" type="checkbox" value="${esc(id(o))}"><b>${esc(o.offer)}</b><span><span class="bio-slots">${o.parts.map(s=>`<span class="bio-slot opt">${s.day} ${s.start}–${s.end} ${kindLabel(s.kind)}${s.sharedOffer?' · '+esc(s.sharedOffer):''}${s.room?' · '+esc(s.room):''}</span>`).join('')}</span>${offerMeta(o)}</span></label>`).join('')}</div></div>`).join('');
  }

  function mandSelected(){return [...root.querySelectorAll('#bio-mandatory input:checked')].map(x=>get(x.value))}
  function optSelected(){return [...root.querySelectorAll('.bio-oc:checked')].map(x=>get(x.value))}
  function valid(arr){for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++)for(const a of arr[i].parts)for(const b of arr[j].parts)if(ov(a,b))return false;return true}

  function metric(arr){
    let days={};
    arr.flatMap(o=>o.parts).forEach(p=>(days[p.day]??=[]).push([mins(p.start),mins(p.end)]));
    let free=0,nd=Object.keys(days).length;
    Object.values(days).forEach(r=>{
      r.sort((a,b)=>a[0]-b[0]);let m=[];
      r.forEach(x=>{if(!m.length||x[0]>m.at(-1)[1])m.push([...x]);else m.at(-1)[1]=Math.max(m.at(-1)[1],x[1])});
      free+=Math.max(0,m.at(-1)[1]-m[0][0]-m.reduce((s,x)=>s+x[1]-x[0],0))
    });
    let first=Math.min(...arr.flatMap(o=>o.parts.map(p=>mins(p.start))),9999);
    return{free,days:nd,first};
  }

  function combos(gs,n){
    if(n===0)return[[]];
    let out=[];
    function r(i,c){
      if(c.length===n){out.push([...c]);return}
      for(let j=i;j<gs.length;j++)for(const o of gs[j])if(valid([...c,o])){c.push(o);r(j+1,c);c.pop()}
    }
    r(0,[]);
    return out;
  }

  function optimize(){
    const mand=mandSelected(),n=+$('bio-nopt').value,opts=optSelected();
    const required=filteredGroups().filter(([k,v])=>v.some(o=>o.type==='Obrigatória')).length;
    if(mand.length!==required){$('bio-summary').innerHTML=`<b>Selecione uma oferta em cada uma das ${required} disciplinas obrigatórias.</b>`;return}
    if(!valid(mand)){$('bio-summary').innerHTML='<b>⚠ Há conflito entre as ofertas obrigatórias escolhidas.</b>';renderGrid(mand);return}

    const m=new Map();
    opts.forEach(o=>{const k=o.code+'|'+o.name;if(!m.has(k))m.set(k,[]);m.get(k).push(o)});
    let rs=combos([...m.values()],n).map(c=>{const all=[...mand,...c];return{all,...metric(all)}}).filter(x=>valid(x.all));

    const sort=$('bio-sort').value;
    rs.sort((a,b)=>sort==='days'?a.days-b.days||b.free-a.free:sort==='late'?b.first-a.first||b.free-a.free:b.free-a.free||a.days-b.days);

    $('bio-summary').innerHTML=`<b>${rs.length}</b> combinações sem conflito encontradas.`;
    $('bio-results').innerHTML=rs.slice(0,12).map((x,i)=>`<article class="bio-result ${i===0?'best':''}"><b>#${i+1} ${i===0?'★ Melhor opção':''}</b><div class="bio-slots" style="margin:10px 0">${x.all.map(o=>`<span class="bio-slot ${(o.type||'').startsWith('Optativa')?'opt':''}">${esc(o.code)} · ${esc(o.offer)}</span>`).join('')}</div><small>🕐 ${x.free.toFixed(1)} h livres · 📅 ${x.days} dias</small><br><button class="bio-btn bio-primary bio-use" type="button" data-x='${esc(JSON.stringify(x.all.map(id)))}'>Usar esta grade</button></article>`).join('');
    root.querySelectorAll('.bio-use').forEach(b=>b.addEventListener('click',()=>renderGrid(JSON.parse(b.dataset.x).map(get))));
  }

  function renderGrid(arr){
    selectedGrade=arr.filter(Boolean);selectedPeriod=$('bio-period').value;setPDFStatus('');
    if(!selectedGrade.length){$('bio-grid').innerHTML='';return}
    const times=[...new Set(arr.flatMap(o=>o.parts.map(p=>p.start+'|'+p.end)))].map(x=>x.split('|')).sort((a,b)=>mins(a[0])-mins(b[0])||mins(a[1])-mins(b[1]));
    let h='<table><thead><tr><th>Horário</th>'+DATA.days.map(d=>`<th>${d}</th>`).join('')+'</tr></thead><tbody>';
    times.forEach(t=>{
      h+=`<tr><td class="bio-time">${t[0]}–${t[1]}</td>`;
      DATA.days.forEach(d=>{
        let c=[];
        arr.forEach(o=>o.parts.filter(p=>p.day===d&&p.start===t[0]&&p.end===t[1]).forEach(p=>c.push([o,p])));
        h+='<td>'+(c.length?c.map(x=>`<div class="bio-card ${(x[0].type||'').startsWith('Optativa')?'opt':''}"><b>${esc(x[0].code)} · ${esc(x[1].sharedOffer||x[0].offer)}</b><br>${esc(x[0].name)}<br><small>${kindLabel(x[1].kind)} · ${x[1].teacher.split(' / ').map(n=>esc(n)+lattesFor(x[0],n)).join(' / ')}${x[1].room?' · Sala: '+esc(x[1].room):''}</small></div>`).join(''):'<span class="bio-empty">—</span>')+'</td>'
      });
      h+='</tr>';
    });
    $('bio-grid').innerHTML=h+'</tbody></table>';
  }

  $('bio-period').addEventListener('change',()=>{renderChoices();$('bio-results').innerHTML='';renderGrid([])});
  $('bio-search').addEventListener('input',renderChoices);
  $('bio-run').addEventListener('click',optimize);
  $('bio-print').addEventListener('click',()=>{if(!selectedGrade.length){setPDFStatus('Gere as combinações e clique em “Usar esta grade” antes de imprimir.');return}window.print()});
  $('bio-pdf').addEventListener('click',downloadGrade);
  $('bio-clear').addEventListener('click',()=>{root.querySelectorAll('input[type=radio],input.bio-oc').forEach(x=>x.checked=false);$('bio-results').innerHTML='';renderGrid([])});
  $('bio-allopt').addEventListener('click',()=>root.querySelectorAll('.bio-oc').forEach(x=>x.checked=true));

  renderChoices();
})();


