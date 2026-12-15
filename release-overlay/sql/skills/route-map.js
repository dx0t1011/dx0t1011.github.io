/* Bridges before the existing targets. Do not change task numbering or bank content. */
(function(root){
  "use strict";
  const focus={
    'b0-t10':['rows'],'b0-t11':['rows'],
    'b1-t4':['distinct'],'b1-t5':['top'],'b1-t7':['top'],'b1-t8':['distinct'],
    't3':['having-total'],'b2-t4':['zero-left'],'b2-t6':['pairs'],'b2-t8':['having-total'],'b2-t9':['having-total'],'b2-t10':['zero-left'],'b2-t11':['zero-left'],
    't4':['rounding'],'b3-t4':['zero-left'],'b3-t8':['distinct'],'b3-t9':['distinct'],
    'b4-t2':['in-list'],'b4-t3':['anti','in-list'],'b4-t6':['rows'],
    't8':['cross-pairs','cross-one','fraction'],'t15':['cross-pairs','cross-one'],'b5-t2':['cross-pairs','cross-one'],'b5-t3':['fraction'],
    'b5-t5':['cross-pairs','fill'],'b5-t6':['conditional'],'b5-t7':['conditional'],'b5-t8':['fill'],
    'b6-t2':['ties'],'b6-t3':['neighbors'],'b6-t5':['neighbors','date-gap'],'b6-t6':['fraction'],'b6-t8':['frame'],
    't11':['conditional','fraction'],'b7-t3':['fraction'],'b7-t4':['fraction'],'b7-t5':['fill'],'b7-t7':['zero-div'],'b7-t8':['rounding'],
    'b8-t1':['introspection'],'b8-t2':['schema'],'b8-t3':['ignore-duplicates'],'b8-t7':['introspection'],'b8-t8':['ignore-duplicates'],'b8-t9':['schema'],
    't12':['recursive-state'],'t13':['recursive-state','fill'],'t14':['frame'],'b9-t3':['recursive-state'],'b9-t4':['cross-pairs'],
    'b10-t2':['index-catalog'],'b10-t5':['index-catalog'],'b10-t6':['index-prefix'],'b10-t7':['index-catalog'],'b10-t9':['date-format'],'b10-t11':['index-prefix'],
    'b11-t4':['clean-cast'],'b11-t5':['clean-cast'],'b11-t6':['clean-cast'],'b11-t7':['clean-date'],'b11-t8':['clean-date'],'b11-t9':['clean-cast'],'b11-t11':['anti'],
    'b12-t1':['schema','introspection'],'b12-t2':['relationships'],'b12-t3':['relationships','normalize'],'b12-t5':['index-prefix'],'b12-t6':['introspection'],'b12-t7':['ignore-duplicates'],'b12-t8':['schema'],'b12-t10':['normalize'],
    'p1':['pg-upsert'],'p2':['pg-upsert'],'p3':['pg-json'],'p4':['pg-json'],'p5':['pg-json'],'p6':['pg-month'],'p7':['pg-time'],'p8':['pg-filter'],'p9':['pg-distinct'],'p10':['pg-series'],'p11':['pg-json'],'p12':['pg-null']
  };
  const labels={
    rows:"Строки, группы и HAVING",distinct:"DISTINCT и COUNT",top:"Сортировка и LIMIT",pairs:"JOIN таблицы с самой собой",
    "zero-left":"LEFT JOIN: ON или WHERE","having-total":"Сначала сгруппировать, затем фильтровать",rounding:"Округление и точность",anti:"NOT EXISTS и NULL","in-list":"IN с подзапросом",
    "cross-pairs":"CROSS JOIN: все пары","cross-one":"CROSS JOIN: один общий итог",fraction:"Дробное деление",conditional:"CASE внутри суммы",fill:"COALESCE: пропуск и ноль",
    neighbors:"Предыдущая и следующая строки","date-gap":"Разница календарных дат",frame:"Рамка окна",ties:"Ранги и ничьи","zero-div":"NULLIF и нулевой знаменатель",
    schema:"Проверка ограничений",introspection:"VIEW и состав колонок","ignore-duplicates":"UNIQUE и повторные записи","recursive-state":"Состояние рекурсивного шага",
    "index-catalog":"Каталог индекса","index-prefix":"Префикс и удаление индекса","date-format":"STRFTIME и даты","clean-cast":"Очистить текст перед CAST","clean-date":"Два формата даты",
    relationships:"Внешний ключ",normalize:"Разделение справочника и связей","pg-upsert":"ON CONFLICT и RETURNING","pg-json":"JSON и массивы",
    "pg-time":"Часовой пояс и локальная дата","pg-filter":"FILTER для двух итогов","pg-distinct":"DISTINCT ON","pg-series":"generate_series","pg-month":"DATE_TRUNC","pg-null":"NOT NULL и код ошибки"
  };
  function items(id){return (focus[id]||[]).map(key=>({key,label:labels[key]}));}
  function href(prefix,block,key){return prefix+"?"+(key?"focus="+encodeURIComponent(key):"block="+(block>=14?"cut":block));}
  root.SQLSkillBridges={items,href};
})(typeof window==="undefined"?globalThis:window);
