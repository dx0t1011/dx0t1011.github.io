"use strict";
(()=>{
  const get=id=>document.getElementById(id);
  const query=get("query"), button=get("run"), status=get("status"),output=get("output");
  let worker,timer,ready=false;
  const e=(tag,label)=>Object.assign(document.createElement(tag),{textContent:label??""});
  const addRow=(parent,cells,tag)=>{
    const row=parent.appendChild(e("tr"));
    for(const cell of cells){
      const value=row.appendChild(e(tag,cell===null?"NULL":String(cell)));
      if(tag==="th")value.scope="col";
    }
  };
  function draw(m){
    const table=e("table"), head=e("thead"),body=e("tbody");
    const warning=m.truncated?"Показаны первые 100 строк.":"Строк в результате: "+m.rows.length+".";
    table.append(e("caption",warning),head,body);
    addRow(head,m.columns,"th");
    for(const row of m.rows)addRow(body,row,"td");
    output.replaceChildren(table);status.textContent=warning;
  }
  function start(message){
    ready=false;button.disabled=true;
    status.textContent=message||"Загружаю SQLite…";
    const w=new Worker("worker.js");
    worker=w;
    w.onmessage=({data:m})=>{
      if(w!==worker)return;
      if(m.type==="ready"){ready=true;button.disabled=false;if(!message)status.textContent="Можно выполнять запрос.";return;}
      if(m.type==="startup"){status.textContent="Не удалось открыть набор. Обнови страницу. "+m.message;return;}
      clearTimeout(timer);button.disabled=false;
      if(m.type==="result")draw(m);
      else{output.replaceChildren();status.textContent=m.message;}
    };
    w.onerror=()=>{if(w!==worker)return;clearTimeout(timer);ready=false;button.disabled=true;status.textContent="SQLite не загрузился. Обнови страницу.";};
  }
  function run(source=query.value){
    if(!ready||button.disabled)return;
    button.disabled=true;status.textContent="Выполняю…";
    worker.postMessage({source});
    timer=setTimeout(()=>{worker.terminate();output.replaceChildren();start("Запрос остановлен по времени. Попробуй упростить его.");},6000);
  }
  button.addEventListener("click",()=>run());
  query.addEventListener("keydown",ev=>{if((ev.ctrlKey||ev.metaKey)&&ev.key==="Enter"){ev.preventDefault();run();}});
  get("presets").addEventListener("click",ev=>{
    const table=ev.target.closest("button")?.dataset.table;
    if(!["pharmacy","sale","drug"].includes(table))return;
    run("SELECT * FROM "+table+" ORDER BY id;");
  });
  start();
})();
