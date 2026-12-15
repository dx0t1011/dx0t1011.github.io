"use strict";
let db;
async function initialize(){
  importScripts("../vendor/sql-wasm.js");
  const [SQL,res]=await Promise.all([
    initSqlJs({locateFile:name=>new URL("../vendor/"+name,self.location.href).href}),
    fetch("data.sql",{credentials:"same-origin"})
  ]);
  if(!res.ok)throw Error("Набор данных не загрузился.");
  db=new SQL.Database();
  db.run("PRAGMA foreign_keys=ON");
  db.run(await res.text());
  db.run("PRAGMA query_only=ON");
  self.postMessage({type:"ready"});
}
self.addEventListener("message",e=>{
  const src=e.data?.source;
  if(!db || typeof src!=="string" || src.length>20000 || !src.trim()){
    self.postMessage({type:"error",message:"Введи один запрос на чтение."});return;
  }
  let current, iterator;
  try{
    // The database itself is read-only; this guard also excludes configuration statements.
    const body=src.replace(/^(?:\s|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)+/g,"");
    if(!/^(?:SELECT|WITH)\b/i.test(body))throw Error("Песочница принимает SELECT и WITH.");
    iterator=db.iterateStatements(src);
    current=iterator.next().value;
    if(!current)throw Error("Введи один запрос на чтение.");
    const columns=current.getColumnNames();
    if(!columns.length)throw Error("Запрос должен возвращать таблицу.");
    const rows=[];
    let truncated=false;
    while(current.step()){
      if(rows.length===100){truncated=true;break;}
      rows.push(current.get().map(value=>value instanceof Uint8Array ? "[двоичные данные]" : value));
    }
    if(!iterator.next().done)throw Error("Запускай по одному запросу.");
    self.postMessage({type:"result",columns,rows,truncated});
  }catch(e){
    self.postMessage({type:"error",message:String(e.message||e)});
  }finally{
    if(iterator?.return)iterator.return();
  }
});
initialize().catch(e=>self.postMessage({type:"startup",message:String(e.message||e)}));
