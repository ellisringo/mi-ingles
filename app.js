"use strict";
const $=s=>document.querySelector(s),app=$("#app");
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const norm=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z' ]/g," ").replace(/\s+/g," ").trim();
/* progreso, guardado solo en este aparato */
let prog={};try{prog=JSON.parse(localStorage.getItem("mi-ingles")||"{}")}catch(e){}
const save=()=>{try{localStorage.setItem("mi-ingles",JSON.stringify(prog))}catch(e){}};
const mark=(w,ok)=>{prog[w.id]=ok?"ok":"no";if(ok)delete miss[w.id];else miss[w.id]=2;save();saveH()};
/* voz */
let voice=null;const synth=window.speechSynthesis;
function pickVoice(){if(!synth)return;const v=synth.getVoices().filter(v=>/^en[-_]US/i.test(v.lang));
 voice=v.find(x=>/samantha|ava|allison|google us/i.test(x.name))||v.find(x=>x.default)||v[0]||null}
if(synth){pickVoice();synth.onvoiceschanged=pickVoice}
function say(t,rate=.85){if(!synth)return;synth.cancel();const u=new SpeechSynthesisUtterance(t);u.lang="en-US";if(voice)u.voice=voice;u.rate=rate;synth.speak(u)}
function spell(t){if(!synth)return;synth.cancel();for(const c of [...t.replace(/[^a-z]/gi,""),t]){const u=new SpeechSynthesisUtterance(c.length==1?c.toUpperCase():c);u.lang="en-US";if(voice)u.voice=voice;u.rate=.7;synth.speak(u)}}
/* fotos propias */
const db=new Promise((ok,no)=>{try{const r=indexedDB.open("mi-ingles",1);r.onupgradeneeded=()=>r.result.createObjectStore("fotos",{keyPath:"id"});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}});db.catch(()=>{});
const tx=(m,f)=>db.then(d=>new Promise((ok,no)=>{const t=d.transaction("fotos",m),r=f(t.objectStore("fotos"));t.oncomplete=()=>ok(r.result);t.onerror=()=>no(t.error)}));
let mine=[];const loadMine=()=>tx("readonly",s=>s.getAll()).then(r=>{mine=r.sort((a,b)=>a.t-b.t)}).catch(()=>{mine=[]});
/* paquetes */
const all=()=>DATA.packs.flatMap(p=>p.words);
function pack(id){
 if(id==="fotos")return{id,es:"Mis fotos",en:"My photos",words:mine};
 if(id==="repaso"){const bad=all().concat(mine).filter(w=>prog[w.id]==="no");return{id,es:"Repaso",en:"Review",words:bad.length?bad:shuffle(all()).slice(0,15)}}
 return DATA.packs.find(p=>p.id===id)}
const carta=(w,i,label,small="",cls="")=>`<button class="carta ${cls}" data-id="${esc(w.id)}"><span class="in"><img src="${esc(w.img)}" alt="" loading="lazy">${i==null?"":`<span class="n">${i}</span>`}${label?`<span class="t">${esc(label)}</span>`:""}</span>${small?`<small>${small}</small>`:""}</button>`;
const bigCarta=(w,i,label)=>carta(w,i,label,"","big").replace("<button","<div").replace("</button>","</div>").replace('alt=""',`alt="${esc(w.es)}"`);
const done=p=>p.words.filter(w=>prog[w.id]==="ok").length;

function home(){
 const bad=pending().length,last=hist[hist.length-1];
 app.innerHTML=`<h1>¿Qué quiere aprender hoy?</h1>
 <div class="modes top">
 <button class="mode hot" data-go="repasar"><b>Repasar otra vez</b><span>${bad?`${bad} ${bad===1?"pendiente":"pendientes"} de lo que falló`:"Vuelva a ver lo que ha fallado"}</span></button>
 <button class="mode" data-go="examenes"><b>Exámenes</b><span>Fácil, medio y difícil</span></button>
 <button class="mode" data-go="progreso"><b>Mi progreso</b><span>${last?`Último examen: ${pct(last)} de 100`:"Vea cómo van sus calificaciones"}</span></button>
 <button class="mode" data-go="situaciones"><b>Situaciones</b><span>Qué decir en la calle, la tienda, el doctor y más</span></button></div>
 <h2>Palabras</h2><p>Toque una carta para empezar.</p>
 <div class="deck">${DATA.packs.map((p,i)=>carta({id:p.id,img:p.words[p.cover||0].img},i+1,p.es,`${done(p)} de ${p.words.length} aprendidas`,done(p)===p.words.length?"done":"")).join("")}</div>
 <h2>También puede</h2><div class="modes">
 <button class="mode" data-go="fotos"><b>Mis fotos</b><span>${mine.length?mine.length+(mine.length===1?" foto guardada":" fotos guardadas"):"Ponga una foto suya y aprenda la palabra"}</span></button>
 <button class="mode" data-go="canciones"><b>Canciones</b><span>Escuche, lea y entienda la letra</span></button>
 <button class="mode" data-go="videos"><b>Videos</b><span>Clases cortas en YouTube</span></button></div>
 <p class="foot"><a href="#/creditos">Créditos de las fotos</a></p>`;
 app.querySelectorAll(".carta").forEach(b=>b.onclick=()=>go("p/"+b.dataset.id))}

const MODES=[["aprender","1. Aprender","Vea la foto y escuche la palabra"],["escoger","2. Escoger","Escuche y toque la foto correcta"],["ordenar","3. Ordenar letras","Ponga las letras en orden"],["escribir","4. Escribir","Vea la foto y escriba la palabra"]];
function packView(id){const p=pack(id);if(!p||!p.words.length)return go(id==="fotos"?"fotos":"");
 app.innerHTML=`<h1>${esc(p.es)}</h1><p>En inglés: <b>${esc(p.en)}</b></p>
 <h2>Practicar</h2><div class="modes">${MODES.map(m=>`<button class="mode" data-go="j/${id}/${m[0]}"><b>${m[1]}</b><span>${m[2]}</span></button>`).join("")}</div>
 ${id==="fotos"||id==="repaso"?"":`<h2>Examen</h2><p>Escoja el nivel.</p>${levels(id)}`}
 <h2>Todas las palabras</h2><p>Toque una para escucharla.</p><div class="deck">${p.words.map((w,i)=>carta(w,i+1,w.en,esc(w.es),prog[w.id]==="ok"?"done":"")).join("")}</div>`;
 app.querySelectorAll(".carta").forEach((b,i)=>b.onclick=()=>say(p.words[i].en))}

let run=null;
function play(id,mode){const p=pack(id);if(!p||!p.words.length)return go("");
 run={id,mode,words:mode==="aprender"?p.words:shuffle(p.words),i:0,ok:0};step()}
function step(){const r=run,w=r.words[r.i];window.scrollTo(0,0);if(!w)return finish();({aprender:learn,escoger:choose,ordenar:order,escribir:write})[r.mode](w)}
const count=()=>`<p class="count">Palabra ${run.i+1} de ${run.words.length}</p>`;
const next=()=>{run.i++;step()};
function finish(){const r=run,k=MODES.findIndex(m=>m[0]===r.mode),n=MODES[k+1];
 app.innerHTML=`<div class="play"><h1>¡Terminó!</h1><p class="es">${r.mode==="aprender"?`Vio ${r.words.length} palabras.`:`Tuvo ${r.ok} de ${r.words.length} bien a la primera.`}</p>
 <div class="row">${n?`<button class="btn main" data-go="j/${r.id}/${n[0]}">Seguir: ${n[1].slice(3)}</button>`:""}<button class="btn" id="again">Otra vez</button><button class="btn" data-go="">Inicio</button></div></div>`;
 $("#again").onclick=()=>play(r.id,r.mode)}

function learn(w){const f=run.i===0,l=run.i===run.words.length-1;
 app.innerHTML=`<div class="play">${count()}${bigCarta(w,run.i+1,w.en)}<p class="es">En español: <b>${esc(w.es)}</b></p>
 <div class="row"><button class="btn sun" id="s">Escuchar</button><button class="btn" id="sl">Más despacio</button><button class="btn" id="sp">Letra por letra</button></div>
 <div class="row"><button class="btn" id="pv" ${f?"disabled":""}>Anterior</button><button class="btn main" id="nx">${l?"Terminar":"Siguiente"}</button></div></div>`;
 $("#s").onclick=()=>say(w.en);$("#sl").onclick=()=>say(w.en,.45);$("#sp").onclick=()=>spell(w.en);
 $("#pv").onclick=()=>{run.i--;step()};$("#nx").onclick=next;say(w.en)}

function choose(w){let pool=pack(run.id).words.filter(x=>x.id!==w.id&&x.en!==w.en);if(pool.length<3)pool=pool.concat(shuffle(all().filter(x=>x.en!==w.en)));
 const o=shuffle([w,...(pool.length>3&&run.id!=="fotos"?shuffle(pool):pool).slice(0,3)]);let first=true;
 app.innerHTML=`<div class="play">${count()}<h1>${esc(w.en)}</h1><p>Toque la foto correcta.</p><div class="row"><button class="btn sun" id="s">Escuchar</button></div>
 <div class="deck" style="grid-template-columns:1fr 1fr">${o.map(x=>carta(x,null,"")).join("")}</div><p class="msg" id="m"></p>
 <div class="row"><button class="btn" id="a">Ver respuesta</button><button class="btn main" id="nx" hidden>Siguiente</button></div></div>`;
 const bs=[...app.querySelectorAll(".carta")];bs.forEach((b,i)=>b.setAttribute("aria-label","Foto "+(i+1)));$("#s").onclick=()=>say(w.en);$("#nx").onclick=next;say(w.en);
 const end=t=>{bs.forEach((b,i)=>{b.disabled=true;b.classList.add(o[i]===w?"good":"bad")});$("#m").textContent=t;$("#a").hidden=true;$("#nx").hidden=false;$("#nx").focus()};
 bs.forEach((b,i)=>b.onclick=()=>{if(o[i]===w){if(first)run.ok++;$("#m").className="msg ok";end(`¡Muy bien! ${w.en} = ${w.es}`);say(w.en)}
  else{first=false;b.classList.add("bad");b.disabled=true;$("#m").className="msg no";$("#m").textContent=`Esa es "${o[i].en}" (${o[i].es}). Intente otra vez.`}});
 $("#a").onclick=()=>{first=false;$("#m").className="msg";end(`${w.en} = ${w.es}`);say(w.en)}}

function order(w){const L=[...w.en];let mix=L.map((c,i)=>i).filter(i=>L[i]!==" "),used=[],miss=false;
 if(mix.length>1)do mix=shuffle(mix);while(mix.map(i=>L[i]).join("")===L.filter(c=>c!==" ").join("")&&new Set(L).size>1);
 app.innerHTML=`<div class="play">${count()}${bigCarta(w,null,"")}<p class="es">En español: <b>${esc(w.es)}</b></p><div class="tiles" id="slots"></div>
 <p class="msg" id="m"></p><div class="tiles" id="bank">${mix.map(i=>`<button class="tile" data-i="${i}">${esc(L[i])}</button>`).join("")}</div>
 <div class="row"><button class="btn sun" id="s">Escuchar</button><button class="btn" id="u">Borrar</button><button class="btn" id="a">Ver respuesta</button><button class="btn main" id="nx" hidden>Siguiente</button></div></div>`;
 const goal=L.filter(c=>c!==" ");
 const draw=()=>{let k=0;$("#slots").innerHTML='<span class="word">'+L.map(c=>{if(c===" ")return'</span><span class="word">';const u=used[k++];return`<span class="tile ${u==null?"":"ok"}">${u==null?"":esc(L[u])}</span>`}).join("")+"</span>"};draw();
 const end=t=>{$("#m").textContent=t;["#a","#u","#bank"].forEach(q=>$(q).hidden=true);$("#bank").style.display="none";$("#nx").hidden=false;$("#nx").focus();say(w.en)};
 app.querySelectorAll("#bank button").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;
  if(L[i]!==goal[used.length]){miss=true;$("#m").className="msg no";$("#m").textContent=`La ${L[i].toUpperCase()} no va ahí. Pruebe otra letra.`;return}
  used.push(i);b.disabled=true;$("#m").textContent="";draw();if(used.length===goal.length){if(!miss)run.ok++;$("#m").className="msg ok";end(miss?"¡Eso es!":"¡Muy bien!")}});
 $("#u").onclick=()=>{const i=used.pop();if(i!=null)app.querySelector(`#bank [data-i="${i}"]`).disabled=false;draw()};
 $("#s").onclick=()=>say(w.en);$("#nx").onclick=next;
 $("#a").onclick=()=>{used=L.map((c,i)=>i).filter(i=>L[i]!==" ");draw();$("#m").className="msg";end(`Se escribe: ${w.en}`)}}

/* compara letra por letra: bien, sobra o falta */
function diff(a,b){const n=a.length,m=b.length,d=Array.from({length:n+1},()=>Array(m+1).fill(0));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)d[i][j]=a[i]===b[j]?d[i+1][j+1]+1:Math.max(d[i+1][j],d[i][j+1]);
 const o=[];let i=0,j=0;while(i<n||j<m){if(i<n&&j<m&&a[i]===b[j]){o.push(["ok",a[i]]);i++;j++}else if(i<n&&(j>=m||d[i+1][j]>=d[i][j+1])){o.push(["no",a[i]]);i++}else{o.push(["miss","?"]);j++}}return o}
const tiles=o=>o.map(([c,t],i)=>t===" "&&c==="ok"?'<span class="tile sp"></span>':`<span class="tile ${c}" style="--i:${i}">${t===" "?"␣":esc(t)}</span>`).join("");
function feedback(typed,goal){const o=diff(typed,goal),no=o.filter(x=>x[0]==="no").length,mi=o.filter(x=>x[0]==="miss").length,okc=o.length-no-mi;let t;
 if(okc<goal.length/2)t="Todavía no. Escuche la palabra y pruebe otra vez.";
 else if([...typed].sort().join("")===[...goal].sort().join(""))t="¡Casi! Tiene todas las letras, pero en otro orden.";
 else if(no&&mi)t=no===1&&mi===1?"¡Casi! Hay una letra equivocada.":"¡Casi! Revise las letras rojas.";
 else if(mi)t=mi===1?"¡Casi! Falta una letra.":`¡Casi! Faltan ${mi} letras.`;
 else t=no===1?"¡Casi! Sobra una letra.":`¡Casi! Sobran ${no} letras.`;
 return[t,o]}
function write(w){let first=true,hint=0,over=false;const goal=norm(w.en),alt=(w.alt||[]).map(norm);
 app.innerHTML=`<div class="play">${count()}${bigCarta(w,null,"")}<p class="es">En español: <b>${esc(w.es)}</b></p>
 <form id="f"><label for="q">Escriba la palabra en inglés</label><input type="text" id="q" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" lang="en" enterkeyhint="done">
 <div class="tiles" id="t"></div><p class="msg" id="m"></p><div class="row"><button class="btn main" id="c">Revisar</button></div></form>
 <div class="row" id="help"><button class="btn sun" id="s">Escuchar</button><button class="btn" id="h">Una pista</button><button class="btn" id="a">Ver respuesta</button></div></div>`;
 const q=$("#q"),m=$("#m"),t=$("#t");
 const end=(txt,cls)=>{over=true;t.innerHTML=tiles([...w.en.toLowerCase()].map(c=>["ok",c]));m.className="msg "+cls;m.textContent=txt;q.readOnly=true;q.blur();$("#c").textContent="Siguiente";$("#h").hidden=$("#a").hidden=true;$("#c").focus({preventScroll:true})};
 $("#f").onsubmit=e=>{e.preventDefault();if(over)return next();const v=norm(q.value);if(!v){m.className="msg";m.textContent="Escriba la palabra primero.";return}
  if(v===goal||alt.includes(v)){if(first)run.ok++;mark(w,first);end(v===goal?"¡Muy bien!":`¡Muy bien! "${v}" también se dice. Aquí usamos "${w.en}".`,"ok");say(w.en)}
  else{first=false;mark(w,false);const[x,o]=feedback(v,goal);t.innerHTML=tiles(o);m.className="msg no";m.textContent=x;q.focus()}};
 $("#s").onclick=()=>say(w.en);
 $("#h").onclick=()=>{first=false;hint=Math.min(hint+1,goal.length);t.innerHTML=[...goal].map((c,i)=>c===" "?'<span class="tile sp"></span>':`<span class="tile ${i<hint?"ok":""}">${i<hint?esc(c):""}</span>`).join("");m.className="msg";m.textContent=`Tiene ${goal.replace(/ /g,"").length} letras.`;q.focus()};
 $("#a").onclick=()=>{first=false;mark(w,false);end("Así se escribe. La practicamos otra vez en Repaso.","");spell(w.en)}}

function photos(){app.innerHTML=`<h1>Mis fotos</h1><p>Tome una foto de algo de su casa, escriba cómo se dice y practique con ella.</p>
 ${mine.length?`<div class="row" style="justify-content:flex-start"><button class="btn main" data-go="p/fotos">Practicar con mis fotos</button></div>`:""}
 <form id="f"><label for="file">1. Escoja o tome la foto</label><input type="file" id="file" accept="image/*" style="font-size:18px;max-width:100%"><img class="preview" id="pv" alt="Su foto" hidden>
 <label for="es">2. ¿Qué es, en español?</label><input type="text" id="es" autocomplete="off" maxlength="40">
 <label for="en">3. ¿Cómo se dice en inglés?</label><input type="text" id="en" autocomplete="off" autocapitalize="none" maxlength="40" lang="en">
 <p class="note" style="margin-top:10px"><a id="tr" href="https://translate.google.com/?sl=es&tl=en" target="_blank" rel="noopener">No sé cómo se dice, buscar en Google</a></p>
 <p class="msg" id="m"></p><button class="btn main">Guardar</button></form>
 ${mine.length?`<h2>Guardadas</h2><div class="deck">${mine.map((w,i)=>`<div>${carta(w,i+1,w.en,esc(w.es))}<div class="row"><button class="btn" data-del="${i}">Quitar</button></div></div>`).join("")}</div>`:""}
 <p class="foot">Sus fotos se quedan solo en este aparato. Nadie más las ve.</p>`;
 let img="";const m=$("#m");
 $("#es").oninput=e=>$("#tr").href="https://translate.google.com/?sl=es&tl=en&op=translate&text="+encodeURIComponent(e.target.value);
 $("#file").onchange=e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f),i=new Image;i.onload=()=>{const k=Math.min(1,700/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=i.width*k;c.height=i.height*k;c.getContext("2d").drawImage(i,0,0,c.width,c.height);img=c.toDataURL("image/jpeg",.82);URL.revokeObjectURL(u);$("#pv").src=img;$("#pv").hidden=false;m.textContent=""};i.onerror=()=>{m.className="msg no";m.textContent="No pude abrir esa foto. Pruebe con otra."};i.src=u};
 $("#f").onsubmit=async e=>{e.preventDefault();const en=$("#en").value.trim(),es=$("#es").value.trim();m.className="msg no";
  if(!img)return m.textContent="Falta escoger la foto.";if(!es)return m.textContent="Falta la palabra en español.";if(!norm(en))return m.textContent="Falta la palabra en inglés.";
  try{await tx("readwrite",s=>s.put({id:"foto-"+Date.now(),t:Date.now(),en:norm(en),es,img}));await loadMine();photos();$("#m").className="msg ok";$("#m").textContent="Guardada.";say(en)}catch(x){m.textContent="No se pudo guardar. Quizá el navegador está en modo privado."}};
 app.querySelectorAll(".carta").forEach((b,i)=>b.onclick=()=>say(mine[i].en));
 app.querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{const w=mine[b.dataset.del];if(!confirm(`¿Quitar "${w.en}"?`))return;await tx("readwrite",s=>s.delete(w.id));await loadMine();photos()})}

const thumb=y=>`https://i.ytimg.com/vi/${y}/mqdefault.jpg`;
const frame=y=>`<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${y}?rel=0" title="Video" allow="encrypted-media;picture-in-picture;fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p class="note"><a href="https://www.youtube.com/watch?v=${y}" target="_blank" rel="noopener">Abrir en YouTube</a></p>`;
function videos(k){if(k!=null){const v=DATA.videos[k];if(!v)return go("videos");app.innerHTML=`<h1>${esc(v.t)}</h1><p>${esc(v.by)}, ${esc(v.len)} minutos</p>${frame(v.y)}`;return}
 app.innerHTML=`<h1>Videos</h1><p>Clases explicadas para quien habla español.</p><div class="list">${DATA.videos.map((v,i)=>`<button class="item" data-go="videos/${i}"><img src="${thumb(v.y)}" alt="" loading="lazy"><span><b>${esc(v.t)}</b>${esc(v.by)}, ${esc(v.len)} min</span></button>`).join("")}</div>`}
function songs(k){if(k!=null){const s=DATA.songs[k];if(!s)return go("canciones");
 app.innerHTML=`<h1>${esc(s.t)}</h1><p>${esc(s.es)}. ${esc(s.by)}</p>${frame(s.y)}${s.about?`<p>${esc(s.about)}</p>`:""}
 ${s.verses?`<h2>La letra</h2><p>Toque una línea para escucharla despacio. En el video puede cambiar alguna parte.</p>${s.verses.map(v=>`<div class="verse">${v.map(l=>`<button class="line" data-say="${esc(l[0])}"><b>${esc(l[0])}</b><i>${esc(l[1])}</i></button>`).join("")}</div>`).join("")}`:""}
 <h2>Palabras de la canción</h2><div class="words">${s.words.map(l=>`<button class="line" data-say="${esc(l[0])}"><b>${esc(l[0])}</b><i>${esc(l[1])}</i></button>`).join("")}</div>
 ${s.verses?"":`<p class="row" style="margin-top:20px"><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(s.t+" "+s.by+" letra traducida al español")}">Ver la letra completa traducida</a></p>`}`;
 app.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>say(b.dataset.say,.7));return}
 app.innerHTML=`<h1>Canciones</h1><p>Primero escuche. Luego lea la letra y toque lo que no entienda.</p><div class="row" style="justify-content:flex-start"><a class="btn main" target="_blank" rel="noopener" href="https://www.youtube.com/playlist?list=${DATA.list}">Escuchar toda su música</a></div><div class="list">${DATA.songs.map((v,i)=>`<button class="item" data-go="canciones/${i}"><img src="${thumb(v.y)}" alt="" loading="lazy"><span><b>${esc(v.t)}</b>${esc(v.es)}</span></button>`).join("")}</div>`}
function credits(){app.innerHTML=`<h1>Créditos de las fotos</h1><p>Fotos de Wikimedia Commons, con licencia libre. Algunas se redujeron de tamaño y se ven recortadas.</p><ul class="cred">${DATA.credits.map(c=>`<li>${esc(c.w)}: <a href="${esc(c.u)}" target="_blank" rel="noopener">${esc(c.a)}</a>, ${esc(c.l)}</li>`).join("")}</ul>`}

const go=h=>{const n="#/"+h;if(location.hash===n)route();else location.hash=n};
const up={p:()=>"",j:a=>"p/"+a[1],videos:a=>a[1]?"videos":"",canciones:a=>a[1]?"canciones":"",s:()=>"situaciones",e:()=>"examenes",ex:a=>a[1]==="repaso"?"repasar":a[1]==="todo"?"examenes":(a[1].startsWith("s-")?"s/":"p/")+a[1],h:()=>"progreso"};
function route(){if(synth)synth.cancel();const a=location.hash.replace(/^#\/?/,"").split("/");$("#back").hidden=!a[0];$("#back").onclick=()=>go(up[a[0]]?up[a[0]](a):"");window.scrollTo(0,0);
 switch(a[0]){case"situaciones":return sitsView();case"s":return sitView(a[1]);case"examenes":return examsView();case"e":return examTema(a[1]);case"ex":{const q=queue;queue=null;return exam(a[1],a[2],a[1]==="repaso"?q:null)}case"repasar":return reviewView();case"progreso":return progressView();case"h":return examDetail(hist.find(h=>h.t===+a[1]));case"p":return packView(a[1]);case"j":return MODES.some(m=>m[0]===a[2])?play(a[1],a[2]):go("p/"+a[1]);case"fotos":return photos();case"videos":return videos(a[1]);case"canciones":return songs(a[1]);case"creditos":return credits();default:return home()}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)go(b.dataset.go)});
addEventListener("hashchange",route);loadMine().then(route);
