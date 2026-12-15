"use strict";
(()=>{
 const el=id=>document.getElementById(id),pick=el("exercise"),block=el("block"),input=el("sql"),status=el("status"),out=el("out");
 const draft=new Map();let worker,current,timer,busy=false;
 const E=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text??""});
 const params=new URLSearchParams(location.search);
 const labels={0:"0 · Порядок запроса",1:"1 · SELECT",2:"2 · JOIN",3:"3 · Группировки",4:"4 · Подзапросы",5:"5 · WITH",6:"6 · Окна",7:"7 · CASE и деление",8:"8 · Схема",9:"9 · Рекурсия",10:"10 · Индексы",11:"11 · Очистка",12:"12 · Связи таблиц",13:"13 · PostgreSQL"};
 const cut=[4,5,6,7,9,11,12];
 Object.entries(labels).forEach(([key,title])=>block.append(new Option(title,key)));
 block.append(new Option("Повтор перед срезами","cut"));
 const chosen=SKILLS.find(x=>x.id===params.get("focus"));
 block.value=chosen?String(chosen.block):Object.hasOwn(labels,params.get("block"))||params.get("block")==="cut"?params.get("block"):"5";
 const lock=b=>{busy=b;el("run").disabled=b;el("check").disabled=b;};
 function rows(result){
   out.replaceChildren();if(!result)return;
   const table=E("table"),head=E("thead"),body=E("tbody");
   const add=(parent,cells,tag)=>{const row=parent.appendChild(E("tr"));cells.forEach(v=>{const cell=E(tag,v===null?"NULL":String(v));if(tag==="th")cell.scope="col";row.append(cell);});};
   table.append(E("caption","Строк в результате: "+result.values.length),head,body);add(head,result.columns,"th");
   result.values.slice(0,100).forEach(r=>add(body,r,"td"));out.append(table);
 }
 function connect(){
   if(worker)worker.terminate();
   clearTimeout(timer);lock(false);
   worker=new Worker("engine.js");
   worker.onerror=()=>{clearTimeout(timer);lock(false);status.textContent="Не удалось запустить SQL. Обнови страницу."};
   worker.onmessage=({data:m})=>{
     clearTimeout(timer);lock(false);
     if(m.type==="info")return;
     if(m.type==="preview"){rows(m.result);status.textContent="Исходные данные. Твой запрос не изменён.";return;}
     status.textContent=m.message;
     if(m.type==="result")rows(m.result);
     if(m.type==="error")out.replaceChildren();
   };
 }
 function render(){
   const next=SKILLS.find(x=>x.id===pick.value);if(!next)return;
   if(current)draft.set(current.id,input.value);current=next;
   el("title").textContent=current.title;el("why").textContent=current.why;el("task").textContent=current.task;
   input.value=draft.get(current.id)||current.start;
   out.replaceChildren();status.textContent="";
   el("back").href=current.engine==="pg"?"../pg/#lesson-13":block.value==="cut"?"../":"../#lesson-"+current.block;
   el("tables").replaceChildren();
   const tables=() => {
     const all=current.engine==="pg"?["pg_stock","pg_logs","pg_records","study_pg_checks"]:
        current.id==="cross-pairs"||current.id==="cross-one"||current.id==="relationships"||current.id==="introspection"?["rooms","slots"]:
        current.id==="date-gap"?["span_days"]:current.id==="zero-div"?["rates"]:current.id==="clean-cast"?["messy"]:
        current.id==="clean-date"?["mixed_dates"]:["members","events"];
     all.forEach(table=>{const button=E("button",table);button.type="button";button.onclick=()=>submit("inspect",table);el("tables").append(button);});
   };
   tables();connect();
 }
 function update(id){
   const options=block.value==="cut"?SKILLS.filter(x=>cut.includes(x.block)):SKILLS.filter(x=>String(x.block)===block.value);
   pick.replaceChildren(...options.map(x=>new Option(x.title,x.id)));
   if(id&&options.some(x=>x.id===id))pick.value=id;
   render();
 }
 function submit(type,table){
   if(!current||busy)return;
   lock(true);status.textContent="Выполняю…";
   worker.postMessage({type,id:current.id,source:input.value,table});
   timer=setTimeout(()=>{connect();status.textContent="Запрос остановлен по времени. Упрости его и попробуй ещё раз.";},22000);
 }
 el("run").onclick=()=>submit("run");el("check").onclick=()=>submit("check");
 input.addEventListener("keydown",ev=>{if((ev.ctrlKey||ev.metaKey)&&ev.key==="Enter"){ev.preventDefault();submit("run");}});
 block.onchange=()=>update();pick.onchange=render;update(chosen?.id);
})();
