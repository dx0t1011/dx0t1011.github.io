(() => {
  "use strict";
  const {modules,sql} = window.DAY_CATALOG;
  const y = (id,t) => "https://www.youtube.com/watch?v=" + id + (t ? "&t=" + t + "s" : "");
  const sqlite = "https://sqlite.org/";
  const pg = "https://www.postgresql.org/docs/current/";
  // Film segments from the course pages and existing lessons, never channel homepages.
  const resources = {
    0: [sqlite+"lang_select.html#simple_select_processing","Первый запрос",y("vHYeChEf2lA",844)],
    1: [sqlite+"lang_select.html","Фильтр WHERE",y("vHYeChEf2lA",1305)],
    2: [sqlite+"lang_select.html#fromclause","Как соединяются таблицы",y("_2t18Hy9Z0Y",3354)],
    3: [sqlite+"lang_select.html#resultset","GROUP BY и HAVING",y("_2t18Hy9Z0Y",5591)],
    4: [sqlite+"lang_expr.html#subquery_expressions","Подзапросы",y("_2t18Hy9Z0Y",1620)],
    5: [sqlite+"lang_with.html#ordinary_common_table_expressions","Именованные шаги (CTE) · 38:49–44:28",y("jZwGVuA8PMI",2329)],
    6: [sqlite+"windowfunctions.html","ROW_NUMBER и RANK",y("cHIb_XoF_T8",86),"Microsoft SQL"],
    7: [sqlite+"lang_expr.html#the_case_expression","Работа с NULL",y("vHYeChEf2lA",1945)],
    8: [sqlite+"lang_createtable.html","Изменение схемы (ALTER TABLE)",y("QzRW6bfv3Fo",3909)],
    9: [sqlite+"lang_with.html#recursive_common_table_expressions","Обычный CTE для сравнения с рекурсивным · 38:49–44:28",y("jZwGVuA8PMI",2329)],
    10: [sqlite+"eqp.html","Индексы и EXPLAIN QUERY PLAN",y("qa5-mKVSQHQ",1021)],
    11: [sqlite+"lang_corefunc.html","Очистка текста (TRIM)",y("BD08USRd2M8",4266)],
    12: [sqlite+"foreignkeys.html","Ограничения схемы",y("QzRW6bfv3Fo",3240)],
    13: [pg+"sql-insert.html","Отличия SQLite и PostgreSQL",y("jXbXGkgT2Xg",138)],
    14: [sqlite+"lang.html","Повторение: как читать табличную схему",y("QzRW6bfv3Fo",3240)],
    15: [sqlite+"lang.html","Повторение: порядок группировок",y("_2t18Hy9Z0Y",5591)]
  };
  const tracks = [
    {id:"auto",label:"По маршруту"},
    {id:"lite",label:"SQLite · тренажёр и срезы"},
    {id:"pg",label:"PostgreSQL · тренажёр"},
    ...modules.map(({id,label})=>({id,label})),
    {id:"cap",label:"Итоговый проект · Checkout Lens"}
  ];
  const sources = new Set([...modules.map(m=>m.key),"sql-training-progress-v2","sql-training-progress-v1","sql-training-pg-v1","sql-trainer-journal-v1"]);
  const prefix = "route-";
  const capstone = [
    ["metric","Паспорт метрик","Вручную посчитай обе конверсии на трёх визитах, один без покупки. Запиши, какой набор визитов входит в каждый знаменатель."],
    ["data","Загрузка и независимая сверка","Загрузи CSV и сравни итог Python с итогом SQL. Включи повтор доставки и визит без событий."],
    ["report","Отчёт и состав трафика","Сравни устройства внутри каналов и в целом. Для одинаковых весов проверь, есть ли данные у каждой группы. Где основания нет, так и напиши; пересчитай на полном наборе."],
    ["api","Локальный API","Отдай проверенную таблицу через один эндпоинт. Проверь пустой период и повтор запроса."],
    ["release","Тесты и воспроизводимость","Проведи чистый запуск, запиши сигнал сбоя и проверь восстановление на учебных данных."],
    ["review","Ревью изменения","Выбери одно изменение. Покажи diff, контрпример и тест; объясни, по каким основаниям примешь изменение."]
  ];
  function read(key, legacy) {
    try {
      const raw=localStorage.getItem(key);
      const x=raw===null && legacy ? JSON.parse(localStorage.getItem(legacy)) : JSON.parse(raw)?.passed;
      return x && typeof x==="object" && !Array.isArray(x) ? x : {};
    } catch { return {}; }
  }
  const passed=(map,id)=>Object.hasOwn(map,id) && map[id]===true;
  const recognized=(x)=>tracks.some(t=>t.id===x);
  const isRoute=(t)=>t.id.startsWith(prefix);
  const current=(t)=>["today","done"].includes(t.status);
  const legacy=(t)=>/^[cv]\d+$/.test(t.id);
  function record(key){
    try { const x=JSON.parse(localStorage.getItem(key)); return x && typeof x==="object"?x:{}; }
    catch{return {};}
  }
  // The public number and the saved ID are not an ordering mechanism.
  // Reorder inside a fixed original triple only; never rename old sessions.
  function sqlUnits(index) {
    const lite=!index, track=lite?"lite":"pg", label=lite?"SQLite":"PostgreSQL", path=lite?"../../sql/":"../../sql/pg/";
    const key=lite?"sql-training-progress-v2":"sql-training-pg-v1";
    const progress=read(key,lite?"sql-training-progress-v1":null);
    const {queries={},changed={}}=record(key),{blocks,tasks}=sql[index];
    const units=[];
    for(const block of blocks){
      const ts=tasks.filter(t=>t.block===block.n);
      const checkpoint=block.n>=14;
      const left=ts.filter(t=>!passed(progress,t.id));
      for(let i=0;i<ts.length;i+=3){
        const checks=ts.slice(i,i+3), id=track+"-b"+block.n+"-"+checks[0].id;
        const missing=checks.filter(t=>!passed(progress,t.id));
        const draft=t=>typeof queries?.[t.id]==="string" && queries[t.id].trim();
        const stamp=t=>draft(t)&&Number.isSafeInteger(changed?.[t.id])?changed[t.id]:0;
        // Legacy text has no reliable timestamp. Preserve it within the assigned session.
        const rank=t=>block.n===5 && t.id==="b5-t1" ? -1 : 0;
        missing.sort((a,b)=>stamp(b)-stamp(a)||Number(!!draft(b))-Number(!!draft(a))||rank(a)-rank(b));
        const [url,videoTitle,videoUrl,videoProvider="CS50 SQL"]=resources[block.n];
        const queue=encodeURIComponent(missing.map(t=>t.id).join(","));
        const at=path+"?day=1&queue="+queue;
        const step=at+"#task-"+(missing[0]||checks[0]).id;
        const link=checkpoint?step:at+"#lesson-"+block.n;
        const bridgeSource=window.SQLSkillBridges;
        const bridges=checkpoint||!bridgeSource?[]:[...new Map(missing.flatMap(t=>bridgeSource.items(t.id)).map(x=>[x.key,x])).values()];
        const prepare=bridges.length?bridges.map(x=>["Мини-практика · "+x.label,bridgeSource.href("../../sql/skills/",block.n,x.key)]):i===0&&bridgeSource&&!checkpoint?[["Мини-практика блока",bridgeSource.href("../../sql/skills/",block.n)]]:[];
        const neutral=modules.find(m=>m.id==="F01").ls[2].video;
        const explanation=block.n===5&&i===0?"Дай имя одному промежуточному результату. Проверь, что обозначает одна строка. Сначала простой пример, затем №59, №57 и №58. Если уже есть черновик, начни с него.":null;
        const goal=checkpoint?"Пройди срез без разбора: предскажи число строк и колонки. Разбор только после последнего задания всего среза.":explanation || "Тема: "+block.know+".";
        units.push({id,track,label,block:block.n,title:block.title,complete:!missing.length,
          count:checks.length,remaining:missing.length,checkpoint,checkIds:checks.map(t=>t.id),
          prepare, started:missing.length>0&&missing.length<checks.length, draftAt:missing.length?stamp(missing[0]):0,
          hasDraft:missing.length>0&&!!draft(missing[0]),goal,link,
          source:[lite?"Документация SQLite":"Документация PostgreSQL",url],
          video:checkpoint?["Без подсказок к срезу · "+neutral[0],neutral[1]]:[videoProvider+" · "+videoTitle,videoUrl],
          videoNote:checkpoint?"После попытки. Повтори, как проверить изменения перед коммитом. К SQL-разбору вернись после всех 15 задач среза.":block.n===5?"Остановись на 44:28. Остаток времени: запиши, что представляет одна строка до и после именованного шага.":null,
          summary:checkpoint?left.length+" из "+ts.length+" задач среза осталось.":null,
          practice:missing.map(t=>[t.title,at+"#task-"+t.id]),
          test:"Назови число строк до и после преобразования. На каком новом примере ошибочный запрос даст другой ответ?"
        });
      }
    }
    return units;
  }
  const validProof=value=>typeof value==="string" && /[\p{L}\p{N}]+[^\p{L}\p{N}]+[\p{L}\p{N}]+/u.test(value.trim());
  const hasProof=(s,id)=>validProof(s.evidence?.[id]?.note);
  const satisfied=(s,u)=>u.practice?u.complete:!!((u.complete || u.lab) && hasProof(s,u.id));
  function stages(u){
    const ls=window.StudyLabStages?.[u.id];
    if(!Array.isArray(ls)||!ls.length)return [u];
    return ls.map((a,i)=>({
      ...u,id:a.id,parent:u.id,stage:i+1,title:/\d+\/\d+/.test(a.title)?a.title:(i+1)+"/"+ls.length+" · "+a.title,
      output:a.output,goal:[a.practice,a.output].filter(Boolean).join(" "),test:a.check||u.test,
      link:a.href||u.link,video:a.video||u.video,related:a.related||[],
      lastCap:u.id==="cap-review"&&i===ls.length-1
    }));
  }
  function units(s) {
    const pack=modules.map(m=>{
      const progress=read(m.key), local=record(m.key);
      const ls=m.ls.map(l=>({id:m.id+"-"+l.id,track:m.id,label:m.label,title:l.title,goal:l.goal,output:l.output,source:l.source,video:l.video,
        link:"../"+m.path+"#lesson-"+l.id,complete:l.checks.every(id=>passed(progress,id)),count:l.checks.length,
        remaining:l.checks.filter(id=>!passed(progress,id)).length,
        transfer:typeof local.evidence?.[l.id]==="string"?local.evidence[l.id]:"",
        test:"Объясни правило своими словами. Измени один вход, предскажи результат и проверь его."}));
      const lab={id:m.id+"-lab",track:m.id,label:m.label,title:"Самостоятельная работа",goal:m.lab,
        video:m.ls.at(-1).video,link:"../"+m.path+"#practice",test:"Сохрани результат и контрпример. Какие данные опровергнут ошибочное решение?",lab:true};
      if(["A01","A02"].includes(m.id)){
        lab.goal="Начни с ручного листа, затем выполни работу с CSV. "+lab.goal;
        lab.related=[["Затем · практика с CSV",lab.link]];
        lab.link="../"+m.path+"#worksheet";
      }
      return {id:m.id,units:[...ls,lab]};
    });
    const capVideos=[["A01",1],["D01",2],["A02",2],["B01",1],["B02",3],["G01",4]];
    const cap=capstone.map(([id,title,goal],i)=>({id:"cap-"+id,track:"cap",label:"Checkout Lens",title,goal,link:"../capstone/#step-"+id,lab:true,video:modules.find(m=>m.id===capVideos[i][0]).ls[capVideos[i][1]].video,
      test:"Запиши критерий приёмки, фактический результат и пример, где твой подход не сработает.",lastCap:id==="review"}));
    const lite=sqlUnits(0),pgUnits=sqlUnits(1);
    const sqlSection=(min,max)=>lite.filter(u=>u.block>=min&&u.block<=max);
    const section=id=>pack.find(m=>m.id===id).units;
    const f=section("F01");
    const order=[...f.slice(0,3),...section("01"),...f.slice(3),...sqlSection(0,4),...section("A01"),
      ...sqlSection(5,7),...section("02"),...section("A02"),...section("A03"),...sqlSection(8,12),
      ...pgUnits,...sqlSection(14,15),...["B01","B02","D01","M01","N01","L01","G01"].flatMap(section),...cap];
    // In-progress legacy lab cards remain readable even when a lab has since been split.
    const linked=window.StudyCourses?.integrate?.(order,s) || order;
    const staged=linked.flatMap(stages);
    return {order:staged,index:new Map([...linked,...staged].map(u=>[u.id,u]))};
  }
  function candidates(s,registry=units(s)) {
    const pick=recognized(s.focus)?s.focus:"auto";
    const active=new Set(s.tasks.filter(t=>isRoute(t)&&current(t)&&!t.video&&!t.extra).map(t=>t.unit));
    const order=registry.order.filter(u=>(pick==="auto"||u.track===pick&&!u.courseId)&&!active.has(u.id)&&!satisfied(s,u));
    // A specific recent draft is an explicit resume point. One answered question
    // must never move an entire subject (or a cut) before its prerequisites.
    const drafts=order.filter(u=>u.hasDraft&&!u.checkpoint);
    // A single legacy unfinished #57 is unambiguous. Do not infer recency
    // from object key order when several different old drafts exist.
    const legacy57=drafts.length===1&&drafts[0].id==="lite-b5-t8"&&drafts[0].practice[0]?.[1].endsWith("#task-t8")?drafts[0]:null;
    const resume=drafts.filter(u=>u.draftAt>0).sort((a,b)=>b.draftAt-a.draftAt)[0]||legacy57;
    if(resume && !s.tasks.some(t=>t.unit===resume.id && (t.started||t.status==="archived"))) return [resume,...order.filter(u=>u!==resume)];
    return order;
  }
  function dueFor(date) {
    try {
      const j=JSON.parse(localStorage.getItem("sql-trainer-journal-v1"));
      if(j?.version!==1||!Array.isArray(j.entries))return null;
      const due=j.entries.filter(e=>e?.status==="open" && typeof e.dueAt==="string" && /^\d{4}-\d{2}-\d{2}$/.test(e.dueAt) && e.dueAt<=date);
      if(!due.length)return null;
      const paths=[];
      if(due.some(e=>e.engine==="sqlite"))paths.push(["Журнал SQLite","../../sql/#journal-root"]);
      if(due.some(e=>e.engine==="pg"))paths.push(["Журнал PostgreSQL","../../sql/pg/#journal-root"]);
      return paths.length ? {count:due.length,paths} : null;
    }catch{return null;}
  }
  function cards(u,minutes,videoAllowed=true) {
    const video=u.video&&videoAllowed ? Math.min(15,Math.max(5,minutes-20)) : 0;
    const preview=u.lab||u.checkpoint||u.complete||u.hasDraft||u.started||minutes-video<35;
    const theory=preview?0:minutes>=100?25:minutes>=85?20:15;
    const pilot=u.id==="lite-b5-t8"&&minutes===120&&!preview&&video===15;
    const check=pilot?20:minutes>=100?15:10;
    const prep=u.prepare?.length&&!preview&&minutes>=75?10:0;
    const practice=minutes-theory-check-video-(pilot?10:0)-prep;
    const put=(step,title,kind,min,link,note,links=[])=>({id:prefix+u.id+"-"+step,unit:u.id,topic:u.label+" · "+u.title,
      title,kind,min,link,links,note,status:"today",rolled:false,video:step==="video",step,proofOnly:!!(u.complete&&!u.practice)});
    const result=[];
    if(theory)result.push(put("read","Теория · "+u.title,"теория",theory,u.link,u.goal,u.source?[u.source]:[]));
    const clip=video?put("video",u.video[0],"видео",video,u.video[1],u.videoNote||"Посмотри только указанный фрагмент или первые "+video+" мин от метки, если ролик длиннее. Оставшееся время: запиши, что проверишь в практике."):null;
    if(clip&&!u.checkpoint&&!u.hasDraft)result.push(clip);
    if(prep)result.push(put("bridge","Мини-практика перед задачами","практика",prep,u.prepare[0][1],"Открой короткое упражнение на нужный приём. Не надо решать все задачи раздела.",u.prepare));
    const take=u.practice?"Реши "+u.practice.length+" "+(u.practice.length===1?"задачу":"задачи")+" · "+u.title:u.lab?u.title:u.complete?"Новый пример · "+u.title:"Практика · "+u.title;
    const note=u.practice?(u.hasDraft?"Продолжи свой незавершённый запрос. ":"Сначала предскажи результат. ")+(u.summary||"Зачтённое не повторяем."):
      u.lab?u.goal:(u.complete?"Вопросы уже зачтены. Проверь себя на другом примере. ":"Ответь на оставшиеся вопросы. ")+u.output;
    const links=u.practice?[...u.practice,...(u.prepare||[])]:[...(u.source&&u.source[1]!==u.link?[u.source]:[]),...(u.related||[])];
    if(practice>0)result.push(put("practice",take,"практика",Math.min(85,practice),u.practice?.[0]?.[1]||u.link,note,links));
    if(clip&&u.hasDraft&&!u.checkpoint)result.push(clip);
    if(practice>85)result.push(put("extra","Проверь крайний случай","практика",practice-85,"","Возьми другой вход или убери одну строку. Предскажи изменение, проверь и разбери причину расхождения."));
    result.push(put("check","Проверка понимания · "+u.title,"самопроверка",check,u.link,u.test));
    if(pilot)result.push(put("journal","Закрепи разницу между шагами","практика",10,"","В журнале или заметке опиши, что меняет число строк и что лишь даёт результату имя. Если не успел решить все задачи, оставь практику открытой и закрой день с переносом."));
    if(clip&&u.checkpoint)result.push(clip);
    return result;
  }
  window.DAY_ROUTE={tracks,recognized,isRoute,legacy,candidates,cards,dueFor,sources,units,satisfied,hasProof,validProof};
})();
