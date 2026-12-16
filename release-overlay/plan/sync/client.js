(async () => {
  "use strict";
  const config=globalThis.STUDY_FIREBASE_CONFIG;
  const sync=globalThis.StudySyncMerge;
  if(!config?.projectId||!sync)return;
  const store=window.localStorage, enabled="daily-cloud-sync-v1", prefix="daily-cloud-sync-base-";
  const make=(tag,label)=>{const x=document.createElement(tag);x.textContent=label;return x;};
  const box=make("details",""), title=make("summary","Синхронизация iPhone и Mac");
  const status=make("p","Включи на обоих устройствах и войди в один Google-аккаунт.");
  status.setAttribute("role","status");
  const button=(label,action)=>{const x=make("button",label);x.type="button";x.onclick=action;return x;};
  const enable=button("Подключить Google",()=>start(true));
  const stop=button("Отключить на этом устройстве",disconnect);stop.hidden=true;
  const now=button("Синхронизировать сейчас",()=>cycle(true));now.hidden=true;
  const decisions=make("div",""), repair=make("div","");
  const planKey="study-plan-v1", archivePrefix="daily-plan-archive-v1-";
  const onPlanner=/^\/plan\/day(?:\/index\.html)?\/?$/.test(location.pathname);
  box.append(title,status,enable,stop,now,decisions,repair);
  (document.querySelector("#study-settings")||document.querySelector("header")||document.body.firstElementChild).after(box);

  let auth,api,db,authAPI,authUser,working=false,timer,choiceStamp,choiceList;
  let generation=0, debounce, touched=false;
  const booted=Date.now();
  let ready;
  function initialize(){
    const base="https://www.gstatic.com/firebasejs/12.1.0/";
    if(ready)return ready;
    return ready=Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-firestore.js")])
      .then(async ([appAPI,a,f])=>{
        const app=appAPI.initializeApp(config,"daily-study-sync");
        auth=a.getAuth(app); api=f; authAPI=a; db=f.getFirestore(app);
        await a.setPersistence(auth,a.browserLocalPersistence);
        a.onAuthStateChanged(auth,u=>{
          authUser=u;clearInterval(timer);show();
          if(u&&store.getItem(enabled)==="1"){
            cycle();timer=setInterval(cycle,25000);
          }
        });
        await auth.authStateReady();
      }).catch(e=>{ready=null;throw e;});
  }
  function show(){
    const connected=store.getItem(enabled)==="1";
    enable.hidden=connected&&!!authUser;stop.hidden=!connected;now.hidden=!connected||!authUser;
  }
  async function start(interactive){
    if(interactive)store.setItem(enabled,"1");
    show();status.textContent="Подключаю синхронизацию…";
    try{
      // First click prepares the SDK. Then a live click opens the Google popup
      // directly rather than risking Safari denying a popup after a slow import.
      const wasReady=!!authAPI;
      await initialize();
      if(auth.currentUser)return cycle(true);
      if(interactive&&wasReady){
        const provider=new authAPI.GoogleAuthProvider();
        provider.setCustomParameters({prompt:"select_account"});
        await authAPI.signInWithPopup(auth,provider);
      }else{
        enable.textContent="Войти через Google";
        status.textContent="Нажми «Войти через Google», чтобы выбрать аккаунт.";
      }
    }catch(e){status.textContent=e.code==="auth/popup-blocked"?"Браузер заблокировал вход. Открой сайт в Safari или Chrome и попробуй снова.":"Не получилось подключиться. Твой прогресс остался здесь.";}
    finally{show();}
  }
  async function disconnect(){
    generation++;clearInterval(timer);clearTimeout(debounce);store.removeItem(enabled);
    decisions.replaceChildren();repair.replaceChildren();choiceStamp=null;choiceList=null;
    try{if(auth)await authAPI.signOut(auth);}catch{}
    status.textContent="Синхронизация выключена. Местный прогресс сохранён.";
    show();
  }
  function editing(){return /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||"")||document.activeElement?.isContentEditable;}
  function showConflicts(conflicts,stamp){
    if(choiceStamp===stamp&&decisions.childNodes.length)return;
    const selects=[];
    decisions.replaceChildren(make("p","На обоих устройствах есть разные изменения. Выбери активные варианты. До этого записи не меняются."));
    for(const c of conflicts){
      const d=make("details","");d.append(make("summary",c.title),
        make("strong","Это устройство"),make("pre",JSON.stringify(c.left,null,2)),
        make("strong","Облако"),make("pre",JSON.stringify(c.right,null,2)));
      const s=make("select","");s.setAttribute("aria-label",c.title);
      s.add(new Option("Выбрать версию…",""));s.add(new Option("Это устройство","local"));s.add(new Option("Облако","cloud"));
      d.append(s);decisions.append(d);selects.push(s);
    }
    const resolve=button("Применить выбранное",()=>{
      if(selects.some(s=>!s.value)){status.textContent="Сначала выбери вариант для каждого различия.";return;}
      choiceList=selects.map(s=>s.value==="cloud");choiceStamp=stamp;cycle(true);
    });
    decisions.append(resolve);choiceStamp=stamp;choiceList=null;
  }
  function syncError(error,stage){
    const code=String(error?.code||"").replace(/^firestore\//,"");
    const saved=" Локальный прогресс сохранён.";
    if(code==="permission-denied")return "Нет доступа для этого аккаунта."+saved+" [доступ]";
    if(code==="unauthenticated")return "Не удалось подтвердить вход в Google."+saved+" [вход]";
    if(["unavailable","deadline-exceeded"].includes(code))
      return "Нет связи с облаком. Попробуй другую сеть или повтори позже."+saved+" ["+code+"]";
    if(code==="aborted")return "Облачный прогресс изменился во время обмена. Попробуй ещё раз."+saved+" [aborted]";
    if(error?.name==="QuotaExceededError")return "Браузер не смог сохранить изменения: не хватает места."+saved+" [место]";
    return "Не удалось синхронизировать."+saved+" ["+stage+(code&&/^[a-z-]{1,35}$/.test(code)?": "+code:"")+"]";
  }
  function savedCopies(){
    if(!onPlanner)return [];
    const result=[];
    for(let i=0;i<store.length;i++){
      const key=store.key(i); if(key?.startsWith(archivePrefix))result.push(key);
    }
    return result.sort().reverse();
  }
  function showRepair(cloud=null,raw=null){
    repair.replaceChildren();
    if(!onPlanner)return;
    const copies=savedCopies();
    if(copies.length){
      const backup=make("details","");
      backup.append(make("summary","Резервные копии прежнего плана на этом устройстве"));
      for(const key of copies)backup.append(button("Скачать копию от "+new Date(Number(key.slice(archivePrefix.length).split("-")[0])).toLocaleString("ru-RU"),()=>{
        const saved=store.getItem(key); if(saved===null)return;
        const url=URL.createObjectURL(new Blob([saved],{type:"text/plain;charset=utf-8"}));
        const link=make("a","");link.href=url;link.download="plan-before-recovery-"+key.slice(archivePrefix.length)+".txt";
        link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
      }));
      repair.append(backup);
    }
    if(!cloud||raw===null)return;
    const next=cloud.tasks.find(t=>t.status==="today");
    const detail=make("details","");
    detail.append(make("summary","Восстановить план из облака"),
      make("p","В облаке: "+cloud.date+(next?" · "+next.title:"")+". Прежняя локальная копия останется доступна для скачивания. Другие разделы не изменятся."),
      button("Сохранить прежнюю копию и открыть план из облака",()=>restorePlan(raw,cloud)));
    repair.append(detail);
  }
  async function restorePlan(old,preview){
    if(working||!authUser||store.getItem(enabled)!=="1")return;
    if(store.getItem(planKey)!==old){status.textContent="Локальный план изменился. Нажми «Синхронизировать сейчас».";return;}
    const user=authUser, gen=generation;
    working=true;
    try{
      const ref=api.doc(db,"users",user.uid,"study","snapshot");
      const snap=await api.runTransaction(db,tx=>tx.get(ref));
      if(generation!==gen||authUser?.uid!==user.uid||store.getItem(enabled)!=="1")return;
      const row=snap.exists()?snap.data():null;
      const cloud=row?.version===1?sync.unpack(row.data).get(planKey):null;
      if(!cloud||!sync.eq(cloud,preview)||store.getItem(planKey)!==old){
        status.textContent="План изменился. Нажми «Синхронизировать сейчас», чтобы проверить актуальную копию.";
        showRepair();return;
      }
      const key=archivePrefix+Date.now()+"-"+crypto.randomUUID();
      store.setItem(key,old);
      if(store.getItem(key)!==old||store.getItem(planKey)!==old)
        throw Error("local changed before recovery");
      store.setItem(planKey,JSON.stringify(cloud));
      location.reload();
    }catch(error){status.textContent=syncError(error,"восстановление плана");}
    finally{working=false;}
  }
  async function cycle(manual=false){
    if(working||!authUser||store.getItem(enabled)!=="1"||document.hidden)return;
    if(!navigator.onLine){status.textContent="Нет сети. Изменения сохранены здесь.";return;}
    const user=authUser, gen=generation;
    const current=()=>gen===generation&&user.uid===authUser?.uid&&store.getItem(enabled)==="1";
    working=true;
    let stage="чтение на устройстве";
    try{
      const baseline=store.getItem(prefix+user.uid);
      // The baseline is only a comparison cache; never clear study data when it is old.
      let base=new Map();
      if(baseline)try{base=sync.unpack(baseline);}catch{}
      const {records:local,blocked}=sync.inspectLocal(store);
      const oldPlan=blocked.has(planKey)?store.getItem(planKey):null;
      stage="размер локальной копии";
      const localText=sync.pack(local);
      const ref=api.doc(db,"users",user.uid,"study","snapshot");
      stage="связь с облаком";
      const found=await api.runTransaction(db,async tx=>{
        stage="чтение из облака";
        const snap=await tx.get(ref);
        if(!current())return null;
        const row=snap.exists()?snap.data():null;
        if(row&&row.version!==1)throw Error("Неподдерживаемая версия облачного прогресса.");
        stage="проверка облачной копии";
        const remote=row?sync.unpack(row.data):new Map();
        const stamp=JSON.stringify([localText,row?.data]);
        stage="объединение";
        const {result,conflicts}=sync.merge(local,remote,base,choiceStamp===stamp&&choiceList?(_,i)=>choiceList[i]:undefined);
        if(conflicts.length&&!(choiceStamp===stamp&&choiceList?.length===conflicts.length))return {stamp,conflicts};
        // Preserve the cloud copy of any section this device cannot read.
        const data=sync.pack(result);
        const here=new Map([...result].filter(([key])=>!blocked.has(key)));

        stage=data!==row?.data?"запись в облако":"подтверждение облака";
        if(data!==row?.data)tx.set(ref,{version:1,data});
        return {here,nextBase:sync.pack(here),changed:sync.pack(here)!==localText,cloudPlan:oldPlan===null?null:remote.get(planKey)};
      });
      if(!found||!current())return;
      if(found.conflicts){showConflicts(found.conflicts,found.stamp);status.textContent="Нужно выбрать версии.";return;}
      if(found.changed&&editing()){
        status.textContent="Изменения с другого устройства готовы. Закончи ввод, чтобы применить.";
        return;
      }
      stage="запись на устройстве";
      if(!sync.apply(store,found.here,local,blocked))return;
      store.setItem(prefix+user.uid,found.nextBase);
      decisions.replaceChildren();choiceStamp=null;choiceList=null;
      status.textContent=blocked.size
        ?"Синхронизировано частично. Не удалось прочитать на этом устройстве: "+[...blocked.values()].join(", ")+". Эти разделы оставлены без изменений."
        :"Синхронизировано · "+new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});
      showRepair(found.cloudPlan,oldPlan);
      if(found.changed&&!location.pathname.includes("/progress")){
        if(!touched&&Date.now()-booted<3000){location.reload();return;}
        status.textContent+=". Обнови страницу, чтобы увидеть изменения с другого устройства.";
        if(!box.querySelector("[data-sync-reload]")){
          const reload=button("Обновить страницу",()=>location.reload());
          reload.dataset.syncReload="1";box.append(reload);
        }
      }
    }catch(e){
      if(current())status.textContent=syncError(e,stage);
    }finally{working=false;}
  }
  function soon(e){
    if(e.target instanceof Node&&box.contains(e.target))return;
    if(e.type==="input"||e.type==="change"||e.type==="click")touched=true;
    if(store.getItem(enabled)!=="1"||!authUser)return;
    clearTimeout(debounce);
    status.textContent="Проверяю локальные изменения…";
    debounce=setTimeout(()=>cycle(),800);
  }
  for(const name of ["input","change","click","focusout"])document.addEventListener(name,soon);
  window.addEventListener("storage",e=>{if(sync.keys.includes(e.key))soon(e);});
  window.addEventListener("focus",()=>cycle());
  window.addEventListener("online",()=>cycle());
  window.addEventListener("pageshow",()=>cycle());
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)cycle();});
  show();
  try{showRepair();}catch{}
  if(store.getItem(enabled)==="1")start(false);
})();
