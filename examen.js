/* niveles, exámenes, repaso y progreso (todo guardado solo en este aparato) */
const LV=["Fácil","Medio","Difícil"];
const LVW=["Escuche y toque la foto","Vea la foto y escoja la palabra","Vea la foto y escriba la palabra"],LVS=["Lea en inglés y escoja qué significa","Lea la situación y escoja qué diría","Ponga las palabras en orden"];
const STARS=n=>`<span class="lv" aria-hidden="true">${"●".repeat(n+1)}${"○".repeat(2-n)}</span>`;
let hist=[],miss={};
try{const h=JSON.parse(localStorage.getItem("mi-ingles-examenes")||"{}");if(Array.isArray(h.hist))hist=h.hist;if(h.miss)miss=h.miss}catch(e){}
const saveH=()=>{try{localStorage.setItem("mi-ingles-examenes",JSON.stringify({hist:hist.slice(-300),miss}))}catch(e){}};
const phrases=()=>SITS.flatMap(s=>s.words);
const item=id=>all().find(w=>w.id===id)||mine.find(w=>w.id===id)||phrases().find(w=>w.id===id);
const tema=id=>SITS.find(s=>s.id===id)||DATA.packs.find(p=>p.id===id);
const temaName=id=>id==="repaso"?"Repaso":id==="todo"?"Todo mezclado":(tema(id)||{es:""}).es;
/* pendientes: lo que falló y todavía no contesta bien */
const pending=()=>Object.keys(prog).filter(id=>prog[id]==="no").map(item).filter(Boolean);
const learnedAgain=()=>[...new Set(hist.flatMap(h=>h.bad.map(b=>b.id)))].filter(id=>prog[id]!=="no").map(item).filter(Boolean);
function grade(w,lv,ok){if(!ok){prog[w.id]="no";miss[w.id]=Math.max(miss[w.id]||0,lv)}
 else if(prog[w.id]==="no"){if(lv>=(miss[w.id]??2)){delete miss[w.id];if(lv)prog[w.id]="ok";else delete prog[w.id]}}
 else if(lv)prog[w.id]="ok"}
const when=t=>new Date(t).toLocaleDateString("es-MX",{day:"numeric",month:"short"})+", "+new Date(t).toLocaleTimeString("es-MX",{hour:"numeric",minute:"2-digit"});
const pct=h=>Math.round(100*h.ok/h.n);
const levels=(id,s)=>`<div class="modes three">${LV.map((l,i)=>{const h=hist.filter(x=>x.tema===id&&x.lv===i),b=h.length?Math.max(...h.map(pct)):null;
 return`<button class="mode" data-go="ex/${id}/${i}"><b>${l} ${STARS(i)}</b><span>${id==="todo"?["Escuche y escoja","Escoja la respuesta correcta","Escriba y ordene"][i]:(s?LVS:LVW)[i]}</span><em>${b==null?"Sin hacer todavía":`Su mejor: ${b} de 100`}</em></button>`}).join("")}</div>`;
const phraseList=ws=>`<div class="phr">${ws.map(w=>`<button class="line" data-say="${esc(w.en)}"><b>${esc(w.en)}</b><i>${esc(w.es)}</i></button>`).join("")}</div>`;
const saySetup=()=>app.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>say(b.dataset.say,.75));

function sitsView(){app.innerHTML=`<h1>Situaciones</h1><p>Lo que se dice en cada lugar. Escoja a dónde va.</p><div class="modes">${SITS.map(s=>`<button class="mode" data-go="s/${s.id}"><b>${esc(s.es)}</b><span>${s.words.length} frases, ${s.words.filter(w=>prog[w.id]==="ok").length} aprendidas</span></button>`).join("")}</div>`}
function sitView(id){const s=SITS.find(x=>x.id===id);if(!s)return go("situaciones");
 app.innerHTML=`<h1>${esc(s.es)}</h1><p>Toque una frase para escucharla.</p>
 <div class="phr">${s.words.map(w=>`<button class="line" data-say="${esc(w.en)}"><small>${esc(w.sit)}</small><b>${esc(w.en)}</b><i>${esc(w.es)}</i></button>`).join("")}</div>
 <h2>Examen</h2><p>Escoja el nivel.</p>${levels(id,true)}`;saySetup()}
function examsView(){app.innerHTML=`<h1>Exámenes</h1><p>Hasta 10 preguntas. Al final ve su calificación y lo que falló.</p>
 <h2>Todo mezclado</h2>${levels("todo")}
 <h2>Palabras</h2><div class="modes">${DATA.packs.map(p=>`<button class="mode" data-go="e/${p.id}"><b>${esc(p.es)}</b><span>${p.words.length} palabras</span></button>`).join("")}</div>
 <h2>Situaciones</h2><div class="modes">${SITS.map(p=>`<button class="mode" data-go="e/${p.id}"><b>${esc(p.es)}</b><span>${p.words.length} frases</span></button>`).join("")}</div>`}
function examTema(id){const t=tema(id);if(!t)return go("examenes");app.innerHTML=`<h1>Examen: ${esc(t.es)}</h1><p>Escoja el nivel.</p>${levels(id,id.startsWith("s-"))}`}

let ex=null;
function exam(id,lv,ids){lv=+lv;let ws;
 if(id==="repaso"){ws=ids||shuffle(pending()).slice(0,10);if(!ws.length)return go("repasar")}
 else{const t=id==="todo"?{words:[...shuffle(all()).slice(0,5),...shuffle(phrases()).slice(0,5)]}:tema(id);if(!t||!(lv>=0&&lv<=2))return go("examenes");ws=shuffle(t.words).slice(0,10)}
 ex={id,lv,q:ws.map(w=>({w,lv:id==="repaso"?(miss[w.id]??(prog[w.id]==="no"?2:1)):lv})),i:0,ans:[]};ask()}
function ask(){window.scrollTo(0,0);const q=ex.q[ex.i];if(!q)return result();const{w,lv}=q,ph=!!w.sit;
 const head=`<p class="count">Pregunta ${ex.i+1} de ${ex.q.length}</p><div class="bar" aria-hidden="true"><i style="width:${100*ex.i/ex.q.length}%"></i></div>`;
 const foot=`<p class="msg" id="m" aria-live="polite"></p><div class="row"><button class="btn main" id="nx" hidden>${ex.i===ex.q.length-1?"Ver mi calificación":"Siguiente"}</button></div>`;
 const settle=(ok,mine)=>{ex.ans.push({id:w.id,lv,ok,mine});$("#m").className="msg "+(ok?"ok":"no");$("#m").textContent=ok?`✓ ¡Muy bien! ${w.en} = ${w.es}`:`✗ La respuesta es: ${w.en} = ${w.es}`;$("#nx").hidden=false;$("#nx").focus({preventScroll:true});$("#nx").scrollIntoView({block:"nearest"});say(w.en)};
 const others=(n)=>{const src=ph?SITS.find(s=>s.words.includes(w)).words:(DATA.packs.find(p=>p.words.includes(w))||{words:all()}).words;return shuffle(src.filter(x=>x!==w&&x.en!==w.en&&x.es!==w.es&&!(w.alt||[]).includes(x.en)&&!(x.alt||[]).includes(w.en))).slice(0,n)};
 const pick=(html,opts,label,sel)=>{app.innerHTML=`<div class="play">${head}${html}${foot}</div>`;const bs=[...app.querySelectorAll(sel)];
  bs.forEach((b,i)=>b.onclick=()=>{const ok=opts[i]===w;bs.forEach((x,j)=>{x.disabled=true;if(opts[j]===w)x.classList.add("good");else if(j===i)x.classList.add("bad","mia")});settle(ok,label(opts[i]))})};
 const lines=(o,k)=>`<div class="opts">${o.map(x=>`<button class="opt">${esc(x[k])}</button>`).join("")}</div>`;
 if(lv===0){const o=shuffle([w,...others(ph?2:3)]),top=`<h1>${esc(w.en)}</h1><div class="row"><button class="btn sun" id="s">Escuchar</button></div>`;
  if(ph)pick(`${top}<p>¿Qué significa?</p>${lines(o,"es")}`,o,x=>x.es,".opt");
  else{pick(`${top}<p>Toque la foto correcta.</p><div class="deck two">${o.map(x=>carta(x,null,"")).join("")}</div>`,o,x=>`${x.en} (${x.es})`,".carta");app.querySelectorAll(".carta").forEach((b,i)=>b.setAttribute("aria-label","Foto "+(i+1)))}
  $("#s").onclick=()=>say(w.en);say(w.en)}
 else if(lv===1){const o=shuffle([w,...others(ph?2:3)]);
  pick(ph?`<h1>¿Qué diría usted?</h1><p class="sit">${esc(w.sit)}</p>${lines(o,"en")}`:`${bigCarta(w,null,"")}<p class="es">¿Cómo se dice <b>${esc(w.es)}</b>?</p>${lines(o,"en")}`,o,x=>x.en,".opt")}
 else if(!ph){app.innerHTML=`<div class="play">${head}${bigCarta(w,null,"")}<p class="es">En español: <b>${esc(w.es)}</b></p><form id="f"><label for="q">Escriba la palabra en inglés</label><input type="text" id="q" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" lang="en" enterkeyhint="done"><div class="tiles" id="t"></div><div class="row"><button class="btn main" id="c">Revisar</button><button type="button" class="btn" id="ns">No la sé</button></div></form>${foot}</div>`;
  const end=(ok,v)=>{if(!$("#nx").hidden)return;$("#q").readOnly=true;$("#q").blur();$("#c").hidden=$("#ns").hidden=true;if(!ok&&v)$("#t").innerHTML=tiles(diff(v,norm(w.en)));settle(ok,v||"No contestó")};
  $("#f").onsubmit=e=>{e.preventDefault();const v=norm($("#q").value);if(!v){$("#m").className="msg";$("#m").textContent="Escriba la palabra primero.";return}end(v===norm(w.en)||(w.alt||[]).map(norm).includes(v),v)};$("#ns").onclick=()=>end(false,"")}
 else{const T=w.en.replace(/[.,?!]/g,"").split(" ").map(t=>t==="I"?t:t.toLowerCase());let mix=T.map((_,i)=>i);do mix=shuffle(mix);while(mix.map(i=>T[i]).join(" ")===T.join(" "));let used=[];
  app.innerHTML=`<div class="play">${head}<p class="sit">${esc(w.sit)}</p><p class="es">Diga: <b>${esc(w.es)}</b></p><div class="tray" id="tr"></div><div class="tray bank" id="bk">${mix.map(i=>`<button class="chip" data-i="${i}">${esc(T[i])}</button>`).join("")}</div><div class="row" id="ac"><button class="btn main" id="c" disabled>Revisar</button><button class="btn" id="u">Borrar una</button><button class="btn" id="ns">No la sé</button></div>${foot}</div>`;
  const draw=()=>{$("#tr").innerHTML=used.length?used.map(i=>`<span class="chip">${esc(T[i])}</span>`).join(""):"<span class='hint'>Toque las palabras en orden</span>";app.querySelectorAll("#bk button").forEach(b=>b.disabled=used.includes(+b.dataset.i));$("#c").disabled=used.length<T.length};draw();
  const end=(ok,v)=>{$("#ac").hidden=true;app.querySelectorAll("#bk button").forEach(b=>b.disabled=true);settle(ok,v||"No contestó")};
  app.querySelectorAll("#bk button").forEach(b=>b.onclick=()=>{used.push(+b.dataset.i);draw()});$("#u").onclick=()=>{used.pop();draw()};
  $("#c").onclick=()=>{const v=used.map(i=>T[i]).join(" ");end(v===T.join(" "),v)};$("#ns").onclick=()=>end(false,"")}
 $("#nx").onclick=()=>{ex.i++;ask()}}
function result(){const r=ex,ok=r.ans.filter(a=>a.ok).length;const prev=hist.filter(h=>h.tema===r.id&&h.lv===r.lv);
 r.ans.forEach(a=>grade(item(a.id)||{id:a.id},a.lv,a.ok));save();
 const h={t:Date.now(),tema:r.id,lv:r.id==="repaso"?null:r.lv,ok,n:r.ans.length,bad:r.ans.filter(a=>!a.ok).map(a=>({id:a.id,lv:a.lv,mine:a.mine}))};hist.push(h);hist=hist.slice(-300);saveH();ex=null;
 history.replaceState(null,"","#/h/"+h.t);examDetail(h,true,r.id==="repaso"?null:prev[prev.length-1]);$("#back").hidden=false;$("#back").onclick=()=>go("progreso")}
function examDetail(h,fresh,prev){if(!h)return go("progreso");const p=pct(h),d=prev?p-pct(prev):0;
 app.innerHTML=`<div class="play">${fresh?`<h1>${p===100?"¡Perfecto!":p>=70?"¡Muy bien!":"¡Siga practicando!"}</h1>`:"<h1>Su examen</h1>"}<p>${esc(temaName(h.tema))}${h.lv==null?"":", nivel "+LV[h.lv].toLowerCase()}. ${esc(when(h.t))}</p>
 <p class="score"><b>${p}</b> de 100</p><p>${h.ok} de ${h.n} respuestas correctas</p>${fresh&&prev?`<p class="es">${d>0?`<b>Subió ${d} ${d===1?"punto":"puntos"}</b> desde la última vez.`:d<0?`La última vez sacó ${pct(prev)}. Repase y vuelva a intentarlo.`:"Igual que la última vez."}</p>`:""}</div>
 ${h.bad.length?`<h2>Lo que falló</h2><p>Toque una para escucharla.</p>${h.bad.map(b=>{const w=item(b.id);return w?missCard(w,b.mine):""}).join("")}`:`<p class="es" style="text-align:center">No falló ninguna.</p>`}
 <div class="row">${h.bad.length?`<button class="btn main" id="pr">Practicar las que fallé</button>`:""}${h.lv==null?"":`<button class="btn" data-go="ex/${h.tema}/${h.lv}">Hacer el examen otra vez</button>`}<button class="btn" data-go="progreso">Ver mi progreso</button><button class="btn" data-go="">Inicio</button></div>`;
 saySetup();const b=$("#pr");if(b)b.onclick=()=>practice(h.bad.map(x=>item(x.id)).filter(Boolean))}
const missCard=(w,mineA)=>`<button class="miss" data-say="${esc(w.en)}">${w.img?`<img src="${esc(w.img)}" alt="" loading="lazy">`:""}<span>${w.sit?`<small>${esc(w.sit)}</small>`:""}<b>${esc(w.en)}</b><i>${esc(w.es)}</i>${mineA?`<small>Usted contestó: ${esc(mineA)}</small>`:""}</span></button>`;
let queue=null;function practice(ws){queue=ws;go("ex/repaso/0")}
function reviewView(){const p=pending(),l=learnedAgain();
 app.innerHTML=`<h1>Repasar otra vez</h1>${p.length?`<p>${p.length===1?"Hay 1 que falló":`Hay ${p.length} que falló`} y todavía puede practicar. Cuando la conteste bien, sale de esta lista.</p><div class="row" style="justify-content:flex-start"><button class="btn main" id="go1">Practicar ${p.length>10?"10 ahora":"ahora"}</button></div>${p.map(w=>missCard(w)).join("")}`:`<p>${l.length?"No tiene nada pendiente. ¡Muy bien!":"Aquí se guarda lo que falle en los exámenes, para que lo practique cuando quiera."}</p>${l.length?"":`<div class="row" style="justify-content:flex-start"><button class="btn main" data-go="examenes">Hacer un examen</button></div>`}`}
 ${l.length?`<h2>Antes las falló y ya las sabe</h2><div class="row" style="justify-content:flex-start"><button class="btn" id="go2">Repasarlas otra vez</button></div>${l.map(w=>missCard(w)).join("")}`:""}`;
 saySetup();const a=$("#go1"),b=$("#go2");if(a)a.onclick=()=>practice(shuffle(p).slice(0,10));if(b)b.onclick=()=>practice(shuffle(l).slice(0,10))}
function progressView(){if(!hist.length){app.innerHTML=`<h1>Mi progreso</h1><p>Todavía no hay exámenes. Haga el primero y aquí verá cómo va mejorando.</p><div class="row" style="justify-content:flex-start"><button class="btn main" data-go="examenes">Hacer un examen</button></div>`;return}
 const g={};hist.filter(h=>h.lv!=null).forEach(h=>(g[h.tema+"|"+h.lv]=g[h.tema+"|"+h.lv]||[]).push(h));const rep=Object.values(g).filter(a=>a.length>1).sort((a,b)=>b[b.length-1].t-a[a.length-1].t);
 const last=hist.slice(-12),avg=Math.round(hist.reduce((s,h)=>s+pct(h),0)/hist.length);
 app.innerHTML=`<h1>Mi progreso</h1><p>${hist.length===1?"1 examen hecho":hist.length+" exámenes hechos"}. Promedio: <b>${avg} de 100</b>.</p>
 <h2>${last.length===1?"Su examen":`Sus últimos ${last.length} exámenes`}</h2><p>Del más viejo al más nuevo. Toque una barra para ver ese examen.</p>
 <div class="chart"><div class="plot">${last.map((h,i)=>`<button class="col" data-go="h/${h.t}" aria-label="${esc(temaName(h.tema))}, ${pct(h)} de 100, ${esc(when(h.t))}" title="${esc(temaName(h.tema))}${h.lv==null?"":", "+LV[h.lv].toLowerCase()}: ${pct(h)} de 100"><span>${pct(h)}</span><i style="height:${Math.max(2,pct(h)*1.4)}px"></i></button>`).join("")}</div></div>
 <h2>Cómo ha mejorado</h2>${rep.length?`<div class="phr">${rep.map(a=>{const f=pct(a[0]),l=pct(a[a.length-1]),d=l-f;return`<div class="line"><b>${esc(temaName(a[0].tema))}, ${LV[a[0].lv].toLowerCase()}</b><i>Primera vez ${f}, última vez ${l}. ${d>0?`▲ Subió ${d}`:d<0?`▼ Bajó ${-d}`:"Sigue igual"}. ${a.length} exámenes.</i></div>`}).join("")}</div>`:"<p>Repita un examen del mismo tema y nivel, y aquí verá cuánto subió.</p>"}
 <h2>Todos sus exámenes</h2><div class="phr">${[...hist].reverse().slice(0,60).map(h=>`<button class="line" data-go="h/${h.t}"><b>${pct(h)} de 100: ${esc(temaName(h.tema))}${h.lv==null?"":", "+LV[h.lv].toLowerCase()}</b><i>${esc(when(h.t))}. ${h.bad.length?(h.bad.length===1?"Falló 1":"Falló "+h.bad.length)+". Toque para repasar.":"No falló ninguna."}</i></button>`).join("")}</div>`}
