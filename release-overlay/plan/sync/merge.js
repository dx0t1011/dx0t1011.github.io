(() => {
  "use strict";
  const limits={bytes:500000};
  const KEY_LABELS = new Map([
    ["sql-training-progress-v2","Задачи и черновики SQLite"],["sql-training-progress-v1","Старые отметки SQLite"],
    ["sql-training-pg-v1","Задачи и черновики PostgreSQL"],["sql-trainer-journal-v1","Журнал SQL"],
    ["study-plan-v1","План на день"],["study-resume-choice-v1","Выбор раздела"],
    ["python-training-v1","Python 01"],["python-training-02-v1","Python 02"],
    ["analytics-training-01-v1","Аналитика 01"],["analytics-training-02-v1","Аналитика 02"],
    ["daily-course-f01-v1", "Фундамент 01"],
    ["daily-course-a03-v1", "Аналитика 03"],
    ["daily-course-b01-v1", "Бэкенд 01"],
    ["daily-course-b02-v1", "Релиз 01"],
    ["daily-course-d01-v1", "Инженерия данных"],
    ["daily-course-m01-v1", "Машинное обучение"],
    ["daily-course-n01-v1", "Нейросети · 01"],
    ["daily-course-l01-v1", "LLM · 01"],
    ["daily-course-g01-v1", "Агенты · 01"]
  ]);
  const PLAN="study-plan-v1", CHOICE="study-resume-choice-v1";
  const OLD="sql-training-progress-v1", LITE="sql-training-progress-v2";
  const PG="sql-training-pg-v1", JOURNAL="sql-trainer-journal-v1";
  const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
  const string=x=>typeof x==="string";
  const bool=x=>typeof x==="boolean";
  const count=x=>Number.isSafeInteger(x)&&x>=0;
  const safeKey=k=>!["__proto__","constructor","prototype"].includes(k);
  const ident=k=>string(k)&&safeKey(k)&&/^[a-zA-Z0-9._:-]{1,256}$/.test(k);
  const day=x=>string(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&
    !Number.isNaN(Date.parse(x))&&new Date(x).toISOString().startsWith(x);
  const dayOrNull=x=>x===null||day(x);
  const map=(x,p)=>plain(x)&&Object.entries(x).every(([k,v])=>ident(k)&&p(v));
  const opt=(v,p)=>v===undefined||p(v);
  const objects=(v,p)=>Array.isArray(v)&&v.every(x=>plain(x)&&ident(x.id)&&p(x))&&
    new Set(v.map(x=>x.id)).size===v.length;
  function equal(a,b) {
    if(a===b)return true;
    if(a===null||b===null||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false;
    const keys=Object.keys(a);
    return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
  }
  const entriesOf=m=>Array.from(m,([key,value])=>({key,value})).filter(x=>x.value!==null);
  function safeLink(s) {
    if(!string(s)||s.length>4096||/[\u0000-\u001f\\]/.test(s))return false;
    if(!s)return true;
    if(s.startsWith("https://"))try{return new URL(s).protocol==="https:"}catch{return false}
    return /^(?:\.\.\/)+[./#?&=a-zA-Z0-9_%+-]*$/.test(s);
  }
  function validTask(t) {
    return string(t.title)&&string(t.kind)&&Number.isInteger(t.min)&&t.min>0&&t.min<=180&&
      ["today","done","archived","queued"].includes(t.status)&&opt(t.link,safeLink)&&
      opt(t.links,ls=>Array.isArray(ls)&&ls.every(a=>Array.isArray(a)&&a.length===2&&string(a[0])&&safeLink(a[1])))&&
      opt(t.unit,ident)&&opt(t.reviewUnit,ident)&&opt(t.milestone,ident)&&opt(t.note,string)&&opt(t.deferDate,dayOrNull)&&
      opt(t.proofDraft,string)&&opt(t.step,ident)&&opt(t.previousMilestone,dayOrNull)&&
      ["started","video","review","rolled","personal"].every(k=>opt(t[k],bool));
  }
  function valid(k,x) {
    if(k===CHOICE)return ident(x);
    if(k===OLD)return map(x,bool);
    if(!plain(x))return false;
    if(k===LITE||k===PG)return map(x.passed,bool)&&map(x.queries,string)&&
      map(x.changed??{},count)&&map(x.seen??{},bool)&&map(x.verified??{},bool)&&
      map(x.conflicts??{},v=>Array.isArray(v)&&v.every(string));
    if(k===JOURNAL)return x.version===1&&objects(x.entries,e=>
      ["sqlite","pg"].includes(e.engine)&&ident(e.taskId)&&["open","closed"].includes(e.status)&&
      dayOrNull(e.dueAt)&&day(e.createdAt)&&day(e.updatedAt)&&count(e.intervalDays)&&opt(e.attempts,count)&&
      Array.isArray(e.reviews)&&e.reviews.every(r=>plain(r)&&day(r.at)&&bool(r.ok))&&
      ["query","failure","rule","cause","taskTitle"].every(k=>string(e[k])));
    if(k===PLAN)return x.version===7&&day(x.date)&&dayOrNull(x.lastClosed)&&count(x.streak)&&
      count(x.doneToday)&&[60,90,120,150,180].includes(x.budget)&&objects(x.tasks,validTask)&&
      opt(x.routeLayout,v=>v===1)&&opt(x.focus,ident)&&
      map(x.evidence??{},e=>plain(e)&&day(e.at)&&string(e.note)&&e.method==="self")&&
      map(x.reviews??{},e=>plain(e)&&dayOrNull(e.dueAt)&&count(e.level)&&opt(e.lastAt,dayOrNull))&&
      map(x.milestones??{},dayOrNull)&&opt(x.courseTracks,v=>Array.isArray(v)&&v.every(ident));
    return x.version===1&&map(x.passed,bool)&&map(x.draft,v=>count(v)&&v<=20)&&
      string(x.notes)&&x.notes.length<=5000&&ident(x.lesson)&&map(x.worksheet??{},string)&&map(x.evidence??{},string);
  }
  function decode(key,raw,where) {
    let value;
    try {
      if(!string(raw)||raw.length>limits.bytes)throw Error();
      value=key===CHOICE?raw:JSON.parse(raw,(k,v)=>{
        if(!safeKey(k)||typeof v==="number"&&!Number.isFinite(v))throw Error();
        return v;
      });
      if(!valid(key,value))throw Error();
    }catch{throw Error(where+" · "+KEY_LABELS.get(key)+": несовместимые данные. Ничего не записано.");}
    return value;
  }
  function parseFile(text) {
    let p;
    try{p=JSON.parse(text);}catch{throw Error("Не удалось прочитать JSON. Проверь файл.");}
    if(p?.format!=="daily-study-backup"||p.version!==1||!Array.isArray(p.entries)||
       p.entries.length>KEY_LABELS.size)throw Error("Это не поддерживаемая копия учебного сайта.");
    const entries=new Map();
    for(const e of p.entries){
      if(!KEY_LABELS.has(e?.key)||entries.has(e.key))throw Error("Неизвестный или повторный раздел. Ничего не записано.");
      const x=decode(e.key,e.value,"В файле");
      if(e.key===PLAN){
        const now=new Date();
        const today=new Date(now.valueOf()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
        if(x.date>today)throw Error("Дата плана в будущем. Проверь дату и часовой пояс устройства.");
      }
      entries.set(e.key,e.value);
    }
    return entries;
  }

  // Never replace a started, deferred, custom or closed day as an empty default.
  function pristine(s) {
    return !s.doneToday&&!s.lastClosed&&!s.streak&&s.budget===120&&(!s.focus||s.focus==="auto")&&
      !(s.courseTracks?.length)&&!Object.keys(s.evidence||{}).length&&!Object.keys(s.reviews||{}).length&&
      !Object.keys(s.milestones||{}).some(k=>k!=="started")&&
      s.tasks.every(t=>!t.started&&!t.rolled&&!t.deferDate&&!t.proofDraft&&["today","queued"].includes(t.status)&&
        /^(?:route-|review-|[cv]\d+$)/.test(t.id));
  }
  const asQueue=t=>t.status==="done"?{...t,status:"archived"}:t.status==="today"?{...t,status:"queued"}:t;
  function joinDays(local,file,pick) {
    if(pristine(local))return pristine(file)?local:file;
    if(pristine(file))return local;
    const describe=s=>[s.date+" · "+s.budget+" мин · серия: "+s.streak,
      ...s.tasks.filter(t=>t.status==="today"||t.status==="done").map(t=>(t.status==="done"?"✓ ":"• ")+t.title)].join("\n");
    // The chosen day sets budget, agenda and close state. An imported second
    // day's work cannot silently extend the active day or close it.
    function absorb(active,other) {
      const result={...other,...active,tasks:active.tasks.slice()};
      const index=new Map(result.tasks.map((t,i)=>[t.id,i]));
      for(const t of other.tasks){
        const i=index.get(t.id);
        if(i===undefined)result.tasks.push(asQueue(t));
        else if(result.tasks[i].status==="queued"&&!result.tasks[i].started&&
          ["done","archived"].includes(t.status))result.tasks[i]=asQueue(t);
      }
      // An absent preference in a legacy day must not inherit a differently
      // configured active day or pretend it has already been migrated.
      for(const k of ["focus","routeLayout"])if(!(k in active))delete result[k];
      if(local.courseTracks||file.courseTracks)result.courseTracks=[...new Set([...(local.courseTracks||[]),...(file.courseTracks||[])])];
      if(local.milestones||file.milestones){
        const m={...other.milestones,...active.milestones};
        for(const k of Object.keys(m)){
          const dates=[local.milestones?.[k],file.milestones?.[k]].filter(day).sort();
          if(dates.length)m[k]=k==="started"?dates[0]:dates.at(-1);
        }
        result.milestones=m;
      }
      return result;
    }
    const a=absorb(local,file), b=absorb(file,local);
    const current=s=>({date:s.date,budget:s.budget,focus:s.focus,lastClosed:s.lastClosed,streak:s.streak,
      tasks:s.tasks.filter(t=>["today","done"].includes(t.status))});
    const base=equal(current(a),current(b))?a:
      pick("Какой день оставить активным? Остальные уникальные дела перейдут в очередь или историю.",describe(local),describe(file))?b:a;
    // Same task ID with edited personal content is not two independent tasks.
    const incoming=new Map(file.tasks.map(t=>[t.id,t]));
    for(const old of local.tasks){
      const next=incoming.get(old.id);
      if(!next)continue;
      if(old.proofDraft||next.proofDraft){
        const i=base.tasks.findIndex(t=>t.id===old.id);
        const note=!old.proofDraft||next.proofDraft&&old.proofDraft!==next.proofDraft&&
          pick("Черновик самопроверки · "+old.title,old.proofDraft,next.proofDraft)?next.proofDraft:old.proofDraft;
        base.tasks[i]={...base.tasks[i],proofDraft:note};
      }
      if(!(old.kind==="своё"||old.id.startsWith("u"))||
        (next.title===old.title&&next.min===old.min))continue;
      const chosen=pick("Личное дело · "+old.id,old.title+" · "+old.min+" мин",next.title+" · "+next.min+" мин")?next:old;
      const i=base.tasks.findIndex(t=>t.id===old.id);
      base.tasks[i]={...base.tasks[i],title:chosen.title,min:chosen.min};
    }
    for(const k of ["evidence","reviews"])if(local[k]||file[k])
      base[k]=combineMap(local[k],file[k],pick,k==="evidence"?"Практика":"Повтор");
    return base;
  }
  function combineMap(a={},b={},pick,title) {
    const out={...a};
    for(const [id,value] of Object.entries(b)){
      if(!Object.hasOwn(a,id)||(!equal(a[id],value)&&pick(title+" · "+id,a[id],value)))out[id]=value;
    }
    return out;
  }
  function joinJournal(a,b,pick) {
    const entries=a.entries.slice(), byId=new Map(entries.map((e,i)=>[e.id,i]));
    for(const other of b.entries){
      const at=byId.get(other.id);
      if(at===undefined){entries.push(other);continue;}
      const here=entries[at];
      if(equal(here,other))continue;
      const newer=pick("Запись журнала · "+here.taskId,here,other)?other:here;
      const reviews=here.reviews.slice(), counts=new Map();
      for(const r of reviews){const k=r.at+"-"+r.ok;counts.set(k,(counts.get(k)||0)+1);}
      for(const r of other.reviews){
        const k=r.at+"-"+r.ok;
        if(counts.get(k))counts.set(k,counts.get(k)-1);else reviews.push(r);
      }
      entries[at]={...newer,reviews:reviews.sort((x,y)=>x.at.localeCompare(y.at))};
    }
    return {...b,...a,entries};
  }
  function join(key,a,b,pick) {
    if(equal(a,b))return a;
    if(key===PLAN)return joinDays(a,b,pick);
    if(key===JOURNAL)return joinJournal(a,b,pick);
    if(key===CHOICE)return pick("Выбранный раздел",a,b)?b:a;
    if(key===OLD)return combineMap(a,b,pick,"Отметка");
    const out={...b,...a,passed:combineMap(a.passed,b.passed,pick,"Зачёт")};
    if(key===LITE||key===PG){
      const flags=["verified","seen"];
      for(const k of flags)if(a[k]||b[k])out[k]=combineMap(a[k],b[k],pick,k==="verified"?"Проверено":"Открыт разбор");
      const changed={...b.changed,...a.changed}, conflicts={...b.conflicts,...a.conflicts};
      for(const id of Object.keys(conflicts))
        conflicts[id]=[...new Set([...(a.conflicts?.[id]||[]),...(b.conflicts?.[id]||[])])];
      out.queries=combineMap(a.queries,b.queries,pick,"Черновик");
      for(const [id,remote] of Object.entries(b.queries)){
        if(!Object.hasOwn(a.queries,id))continue;
        const local=a.queries[id];
        if(local===remote){
          const time=Math.max(a.changed?.[id]||0,b.changed?.[id]||0);
          if(time)changed[id]=time;
          continue;
        }
        const chosen=out.queries[id]===remote?b:a;
        if(chosen.changed?.[id]===undefined)delete changed[id];else changed[id]=chosen.changed[id];
        const versions=new Set([...(conflicts[id]||[]),local,remote]);
        versions.delete(out.queries[id]);
        conflicts[id]=[...versions];
      }
      if(a.changed||b.changed)out.changed=changed;
      if(a.conflicts||b.conflicts||Object.keys(conflicts).length)out.conflicts=conflicts;
    }else{
      out.draft=combineMap(a.draft,b.draft,pick,"Выбор ответа (ID варианта)");
      for(const k of ["worksheet","evidence"])if(a[k]||b[k])
        out[k]=combineMap(a[k],b[k],pick,k==="worksheet"?"Ручной лист":"Практика");
      if(!a.notes||b.notes&&a.notes!==b.notes&&pick("Заметка",a.notes,b.notes))out.notes=b.notes;
      const hasWork=x=>!!(x.notes||Object.keys(x.passed).length||Object.keys(x.draft).length||
        Object.keys(x.evidence||{}).length||Object.keys(x.worksheet||{}).length);
      if(a.lesson!==b.lesson&&hasWork(b)&&(!hasWork(a)||pick("Открытый урок",a.lesson,b.lesson)))out.lesson=b.lesson;
    }
    return out;
  }

  // Free-form notes, personal tasks and the journal are not part of cloud sync.
  const keys=Array.from(KEY_LABELS.keys()).filter(k=>k!==JOURNAL&&k!==CHOICE);
  const localTask=t=>t.personal||t.kind==="своё"||t.id.startsWith("u");
  const take=(x,fields)=>Object.fromEntries(fields.split(" ").filter(k=>Object.hasOwn(x,k)).map(k=>[k,x[k]]));
  function project(key,x){
    if(key===LITE||key===PG)return take(x,"passed queries changed conflicts seen verified");
    if(key===OLD)return x;
    if(key===PLAN){
      const tasks=x.tasks.filter(t=>!localTask(t)).map(t=>take(t,
        "id title kind min link links unit reviewUnit milestone note deferDate step previousMilestone started video review rolled focus status proofOnly previousReview"));
      const safeEvidence=Object.fromEntries(Object.entries(x.evidence||{}).map(([k,e])=>[k,{at:e.at,method:e.method,note:/[\p{L}\p{N}]+[^\p{L}\p{N}]+[\p{L}\p{N}]+/u.test(e.note.trim())?"Подтверждено на другом устройстве":""}]));
      const reviews=Object.fromEntries(Object.entries(x.reviews||{}).map(([k,e])=>[k,take(e,"dueAt level lastAt")]));
      return {...take(x,"version date lastClosed streak budget routeLayout focus courseTracks milestones"),
        tasks,evidence:safeEvidence,reviews,doneToday:tasks.filter(t=>t.status==="done").length};
    }
    return {...take(x,"version passed draft lesson"),notes:""};
  }
  function restore(key,safe,local){
    if(!local)return safe;
    if(key===LITE||key===PG||key===OLD)return safe;
    if(key===PLAN){
      const drafts=new Map(local.tasks.map(t=>[t.id,t.proofDraft]));
      const localEvidence=local.evidence||{};
      const evidence={...safe.evidence};
      for(const [k,e] of Object.entries(localEvidence))if(e.note)evidence[k]=e;
      const tasks=safe.tasks.map(t=>drafts.get(t.id)===undefined?t:{...t,proofDraft:drafts.get(t.id)});
      for(const t of local.tasks)if((localTask(t)||t.proofDraft)&&!tasks.some(x=>x.id===t.id)){
        tasks.push(safe.date===local.date?t:asQueue(t));
      }
      return {...safe,tasks,evidence,doneToday:tasks.filter(t=>t.status==="done").length};
    }
    return {...safe,notes:local.notes, ...(local.worksheet?{worksheet:local.worksheet}:{}),...(local.evidence?{evidence:local.evidence}:{})};
  }
  const eq=(a,b)=>a===undefined||b===undefined?a===b:equal(a,b);
  function inspectLocal(storage){
    const records=new Map(), blocked=new Map();
    for(const k of keys){
      const raw=storage.getItem(k);
      if(raw===null)continue;
      let decoded;
      try{decoded=decode(k,raw,"Локальный прогресс");}
      catch{blocked.set(k,KEY_LABELS.get(k));continue;}
      records.set(k,project(k,decoded));
    }
    return {records,blocked};
  }
  function capture(storage,blocked=new Map()){
    const out=new Map();
    for(const k of keys){
      if(blocked.has(k))continue;
      const raw=storage.getItem(k);
      if(raw===null)continue;
      out.set(k,project(k,decode(k,raw,"Локальный прогресс")));
    }
    return out;
  }
  function pack(map){
    const data=JSON.stringify({format:"daily-study-backup",version:1,entries:keys.filter(k=>map.has(k)).map(key=>({key,value:JSON.stringify(map.get(key))}))});
    if(new TextEncoder().encode(data).length>limits.bytes)throw Error("Прогресс превышает допустимый размер. Он сохранён на устройстве.");
    return data;
  }
  function unpack(raw){
    if(typeof raw!=="string"||new TextEncoder().encode(raw).length>limits.bytes)throw Error("Некорректный облачный файл.");
    const out=new Map();
    for(const [k,v] of parseFile(raw)){
      if(!keys.includes(k))throw Error("В облаке неизвестный раздел.");
      const value=decode(k,v,"Облачный прогресс");
      out.set(k,project(k,value));
    }
    return out;
  }
  function merge(local,remote,base,choose){
    const result=new Map(), conflicts=[];
    // One-way changes since the last shared version propagate. On the first
    // pairing the absence of a section is not a request to delete it.
    for(const k of keys){
      const a=local.get(k), b=remote.get(k), c=base.get(k);
      let value;
      if(a===undefined)value=b;
      else if(b===undefined)value=a;
      else if(eq(a,b)||eq(b,c))value=a;
      else if(eq(a,c))value=b;
      else {
        const pick=(title,left,right)=>{

        if(k===LITE||k===PG){
          if(title.startsWith("Черновик")){
            const id=title.slice("Черновик · ".length);
            const at=a.changed?.[id]||0, bt=b.changed?.[id]||0;
            return bt>at||(bt===at&&right<left);
          }
          if(typeof left==="boolean"&&typeof right==="boolean")return right===true;
        }
        if(title.startsWith("Зачёт")&&typeof right==="boolean")return right===true;
        conflicts.push({key:k,title,left,right});
        return choose?.(conflicts.at(-1),conflicts.length-1)===true;
        };
        if(k===PLAN&&c&&a.date===b.date&&a.date===c.date&&a.lastClosed===b.lastClosed&&a.focus===b.focus&&a.budget===b.budget){
          value=joinDays({...a,tasks:c.tasks},{...b,tasks:c.tasks},pick);
          const map=x=>new Map(x.tasks.map(t=>[t.id,t]));
          const aa=map(a),bb=map(b),cc=map(c);
          value.tasks=[];
          for(const id of new Set([...aa.keys(),...bb.keys(),...cc.keys()])){
            const x=aa.get(id),y=bb.get(id),z=cc.get(id);
            const t=eq(x,y)||eq(y,z)?x:eq(x,z)?y:!x?y:!y?x:pick("Шаг плана · "+(x.title||id),x,y)?y:x;
            if(t)value.tasks.push(t);
          }
          value.doneToday=value.tasks.filter(t=>t.status==="done").length;
        }else value=join(k,a,b,pick);
      }
      if(value!==undefined)result.set(k,value);
    }
    return {result,conflicts};
  }
  function apply(storage,map,expected,blocked=new Map()){
    const actual=capture(storage,blocked);
    if(!keys.every(k=>eq(actual.get(k),expected.get(k))))return false;
    const changes=[];
    for(const [k,v] of map){
      if(blocked.has(k)||eq(v,actual.get(k)))continue;
      const old=storage.getItem(k), before=old===null?null:decode(k,old,"Локальный прогресс");
      const next=JSON.stringify(restore(k,v,before));
      decode(k,next,"Проверка результата");
      changes.push([k,old,next]);
    }
    const applied=[];
    try{
      for(const [k,old,next] of changes){
        if(storage.getItem(k)!==old)throw Error("Локальная запись изменилась во время синхронизации.");
        storage.setItem(k,next);applied.push([k,old,next]);
      }
    }catch(e){
      for(const [k,old,next] of applied.reverse())if(storage.getItem(k)===next){
        if(old===null)storage.removeItem(k);else storage.setItem(k,old);
      }
      throw e;
    }
    return true;
  }
  globalThis.StudySyncMerge=Object.freeze({keys,inspectLocal,capture,pack,unpack,merge,apply,eq});
})();
