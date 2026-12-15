"use strict";
importScripts("bank.js");
const schema = `
CREATE TABLE members(id INTEGER PRIMARY KEY, team TEXT, label TEXT);
CREATE TABLE events(id INTEGER PRIMARY KEY, member_id INTEGER, day TEXT, minutes INTEGER);
CREATE TABLE rooms(room TEXT PRIMARY KEY, capacity INTEGER);
CREATE TABLE slots(slot TEXT PRIMARY KEY);
CREATE TABLE span_days(id INTEGER PRIMARY KEY, started TEXT, ended TEXT);
CREATE TABLE rates(id INTEGER PRIMARY KEY, watched INTEGER, total INTEGER);
CREATE TABLE messy(id INTEGER PRIMARY KEY, label TEXT, price TEXT);
CREATE TABLE mixed_dates(id INTEGER PRIMARY KEY, raw TEXT);
`;
const sets = [
`INSERT INTO members VALUES(1,'A','Ira'),(2,'A','Max'),(3,'B','Eva'),(4,'B','Noa'),(5,'C','Uma');
INSERT INTO events VALUES (1,1,'2027-01-03',1),(2,1,'2027-01-03',6),(3,1,'2027-01-05',4),(4,2,'2027-01-03',6),(5,3,'2027-01-05',3),(6,3,'2027-01-05',2),(7,NULL,'2027-01-06',5),(8,1,'2027-01-06',2);
INSERT INTO rooms VALUES('A',2),('B',4);
INSERT INTO slots VALUES('09:30'),('11:00'),('13:00');
INSERT INTO span_days VALUES(1,'2027-01-31','2027-02-03'),(2,'2028-02-28','2028-03-01');
INSERT INTO rates VALUES(1,2,3),(2,0,0),(3,0,8);
INSERT INTO messy VALUES(1,' North ','1 200'),(2,'West  ',' 48 '),(3,' East',' ');
INSERT INTO mixed_dates VALUES(1,'2027-03-01'),(2,'09.02.2027');`,
`INSERT INTO members VALUES(1,'Z','Ari'),(2,'Z','Bo'),(3,'Z','Nia'),(4,'X','Jan'),(5,'X','Ren'),(6,'W','Kay');
INSERT INTO events VALUES (1,2,'2027-03-01',3),(2,2,'2027-03-01',7),(3,2,'2027-03-02',7),(4,3,'2027-03-02',7),(5,3,'2027-03-02',2),(6,1,'2027-03-03',4),(7,NULL,'2027-03-01',9),(8,2,'2027-03-04',1);
INSERT INTO rooms VALUES('D',5),('E',3),('F',1);
INSERT INTO slots VALUES('08:00'),('17:00');
INSERT INTO span_days VALUES(1,'2027-03-04','2027-03-04'),(2,'2027-03-05','2027-03-20'),(3,'2027-12-31','2028-01-01');
INSERT INTO rates VALUES(1,5,6),(2,0,0),(3,4,4),(4,2,8);
INSERT INTO messy VALUES(1,'  South ','2 406'),(2,' Port','99'),(3,'North ',' ');
INSERT INTO mixed_dates VALUES(1,'15.07.2027'),(2,'2027-02-05'),(3,'02.01.2028');`];
const pgSchema=`
CREATE TABLE pg_stock(code text PRIMARY KEY,amount integer);
CREATE TABLE study_pg_checks(code text NOT NULL,label text NOT NULL);
CREATE TABLE pg_logs(id integer PRIMARY KEY,kind text,happened timestamptz);
CREATE TABLE pg_records(id integer PRIMARY KEY,payload jsonb);
`;
const pgSets=[
`INSERT INTO pg_stock VALUES('box',2),('bag',6);
INSERT INTO pg_logs VALUES (1,'ok','2027-02-01T20:59:00Z'),(2,'ok','2027-02-01T21:00:00Z'),(3,'stop','2027-02-02T09:00:00Z'),(4,'ok','2027-02-01T21:00:00Z');
INSERT INTO pg_records VALUES (1,'{"nested":{"channel":"mail"},"labels":["a","b"]}'),(2,'{"nested":{"channel":"chat"}}');`,
`INSERT INTO pg_stock VALUES('bag',3);
INSERT INTO pg_logs VALUES(1,'stop','2027-03-07T21:29:00Z'),(2,'stop','2027-03-07T21:29:00Z'),(3,'ok','2027-03-07T01:02:00Z');
INSERT INTO pg_records VALUES(1,'{"nested":{"channel":"web"},"labels":[]}'),(2,'{"nested":{"channel":"chat"},"labels":["x","y","z"]}'),(3,'{}');`];
const mainTables=["members","events","rooms","slots","span_days","rates","messy","mixed_dates"];
const pgTables=["pg_stock","pg_logs","pg_records","study_pg_checks"];
let sqlite,pg;
function norm(v){if(v===null||v===undefined)return null;if(v instanceof Date)return v.toISOString().slice(0,10);if(typeof v==="bigint")return String(v);if(typeof v==="object")return JSON.stringify(v);return v;}
function match(a,b){
 if(a.values.length!==b.values.length||a.columns.length!==b.columns.length)return false;
 return a.values.every((row,i)=>row.every((v,j)=>{
   const k=b.values[i][j];
   return v===k||(typeof v==="number"&&typeof k==="number"&&Math.abs(v-k)<0.0000001);
 }));
}
async function session(engine,n,fn){
 if(engine==="pg"){
   if(!pg)pg=import("../pg/vendor/index.js");
   const {PGlite}=await pg;
   const db=await PGlite.create();
   try{
     await db.exec(pgSchema+pgSets[n]);
     return await fn(async sql=>{
       const res=await db.exec(sql); const out=res.at(-1);
       if(!out?.fields?.length)return null;
       return {columns:out.fields.map(f=>f.name),values:out.rows.map(row=>out.fields.map(f=>norm(row[f.name])))};
     });
   }finally{await db.close();}
 }
 if(!sqlite){importScripts("../vendor/sql-wasm.js");sqlite=initSqlJs({locateFile:name=>new URL("../vendor/"+name,self.location.href).href});}
 const SQL=await sqlite,db=new SQL.Database();
 try{
   db.run("PRAGMA foreign_keys=ON");db.run(schema+sets[n]);
   return await fn(async sql=>{
      let out=null;
      for(const statement of db.iterateStatements(sql)){
        const columns=statement.getColumnNames();
        const values=[];
        while(statement.step()){
          if(values.length===1000)throw Error("Слишком много строк для мини-практики.");
          if(columns.length)values.push(statement.get().map(norm));
        }
        out=columns.length?{columns,values}:null;
      }
      return out;
   });
 }finally{db.close();}
}
async function sideEffect(extra,run){
 if(extra==="schema"){
   for(const stmt of ["INSERT INTO work_scores(id,score) VALUES(901,11)","INSERT INTO work_scores(id,score) VALUES(902,NULL)"]){
     let blocked=false;try{await run(stmt);}catch{blocked=true;}
     if(!blocked)return false;
   }
   const r=await run("SELECT score FROM work_scores WHERE id=9");return r?.values?.[0]?.[0]===3;
 }
 if(extra==="view"){
   const r=await run("SELECT room,capacity FROM work_rooms ORDER BY room");const k=await run("SELECT room,capacity FROM rooms WHERE capacity>=3 ORDER BY room");
   return !!r&&!!k&&match(r,k);
 }
 return true;
}
self.onmessage=async({data:m})=>{
 try{
   const exercise=SKILLS.find(x=>x.id===m.id);
   if(!exercise)throw Error("Упражнение не найдено.");
   const tables=exercise.engine==="pg"?pgTables:mainTables;
   if(m.type==="inspect"){
     if(!tables.includes(m.table))throw Error("Таблица не найдена.");
     const result=await session(exercise.engine,0,run=>run("SELECT * FROM "+m.table));
     self.postMessage({type:"preview",result});return;
   }
   if(m.type==="init"){self.postMessage({type:"info",tables});return;}
   if(!["run","check"].includes(m.type)||typeof m.source!=="string"||!m.source.trim()||m.source.length>12000)
       throw Error("Введи SQL-запрос длиной до 12 000 знаков.");
   if(m.type==="check"&& !new RegExp(exercise.uses,"is").test(m.source.replace(/--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'/g," "))){
     self.postMessage({type:"hint",message:"Попробуй именно приём из заголовка. Можешь сначала проверить, как выглядит результат, кнопкой «Выполнить»."});return;
   }
   if(exercise.extra==="pg-null"){
     const matched = await session("pg",0,async run=>{
       try{await run(m.source);return false;}
       catch(e){if(m.type==="run")throw e;return e.code==="23502" && e.table==="study_pg_checks" && e.column==="label";}
     });
     self.postMessage({type:"result",result:null,message:matched?"Верно: 23502 именно для study_pg_checks.label.":"Получена не та ошибка. Проверь, что нарушается нужная колонка и что схема не меняется."});
     return;
   }
   let preview=null;
   for(let n=0;n<(m.type==="check"?2:1);n++){
     const check=await session(exercise.engine,n,async run=>{
       const result=await run(m.source);
       const intact=m.type!=="check"||await sideEffect(exercise.extra,run);
       return {result,intact};
     });
     if(n===0)preview=check.result;
     if(m.type==="check"){
       const expected=await session(exercise.engine,n,run=>run(exercise.ref));
       if(!check.intact||!check.result||!expected||!match(check.result,expected)){
         self.postMessage({type:"result",result:preview,ok:false,message:!check.intact?"Итог похож, но ограничение или представление не выдержало дополнительную проверку.":n?"На исходных данных совпало, на втором наборе нет. Проверь, не зависит ли запрос от конкретных строк.":"Результат пока не совпадает. Проверь порядок, количество строк и смысл значений."});return;
       }
     }
   }
   self.postMessage({type:"result",result:preview,ok:m.type==="check"?true:null,message:m.type==="check"?"Верно на двух наборах. Теперь проговори, почему запрос сохраняет нужные строки.":preview?"Получен результат.":"Запрос выполнен; итоговой таблицы нет."});
 }catch(err){self.postMessage({type:"error",message:String(err?.message??err)});}
};
