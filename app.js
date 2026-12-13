const DEFAULT_CATS=["工作","健康","學習","財務","興趣","生活"];
const SHIFT={
 M:[["交通／準備","07:15","08:00"],["工作","08:00","16:20"],["交通／回家","16:20","17:30"]],
 "M-t4":[["交通／準備","08:15","09:00"],["工作","09:00","18:30"],["交通／回家","18:30","19:30"]],
 "M-t7":[["工作","09:00","18:50"]],
 MC:[["交通／準備","07:45","08:30"],["工作","08:30","16:30"],["交通／回家","16:30","17:30"]],
 "10–18m":[["工作","10:00","18:00"]],
 "澳門門診":[["工作","08:30","18:00"]],
 T:[["交通／準備","15:10","16:00"],["工作","16:00","23:59"],["夜間工作延續","00:00","00:20"],["交通／回家","00:20","01:20"]],
 N:[["工作","00:00","08:20"],["交通／回家","08:20","09:30"]],
 F:[], "(F)":[], C:[]
};
const $=id=>document.getElementById(id);
let db={tasks:[],days:{},months:{},categories:[...DEFAULT_CATS],settings:{}};
let currentDate=localDate(new Date()),pendingCollapsed=false,activeDrag=null;
let expandedTimelineDates=new Set();
let rosterMonth=localDate(new Date()).slice(0,7);
function localDate(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function minutes(t){if(t==='24:00')return 1440;let [h,m]=t.split(':').map(Number);return h*60+m}
function hm(n){n=(n+1440)%1440;return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`}
function endHm(n){return n===1440?'24:00':hm(n)}
function plusDate(s,n){let d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return localDate(d)}
function rosterShift(date){let ym=date.slice(0,7),dd=String(Number(date.slice(8,10)));return db.months?.[ym]?.[dd]||''}
function day(){if(!db.days[currentDate])db.days[currentDate]={blocks:[]};let d=db.days[currentDate],s=rosterShift(currentDate);if(s)d.shift=s;else delete d.shift;if(!Array.isArray(d.actualSleep))d.actualSleep=[];return d}
function dateTimeFor(date,time,next=false){return `${next?plusDate(date,1):date}T${time||'00:00'}`}
function applySleepTemplate(d,code,date){let t=db.settings?.sleepTemplates?.[code];if(!t)return;if(!d.plannedSleepStart&&t.start)d.plannedSleepStart=dateTimeFor(date,t.start);if(!d.plannedSleepEnd&&t.end)d.plannedSleepEnd=dateTimeFor(date,t.end,minutes(t.end)<=minutes(t.start))}
function shiftForSleep(date){return rosterShift(date)||''}
function renderSleep(){let d=day();$('plannedSleepStart').value=d.plannedSleepStart||'';$('plannedSleepEnd').value=d.plannedSleepEnd||'';let list=d.actualSleep||[];$('actualSleepList').innerHTML=list.length?list.map((x,i)=>`<div class="sleep-entry"><div><b>${new Date(x.start).toLocaleString()} – ${new Date(x.end).toLocaleString()}</b><span class="sleep-badge">${Math.round((new Date(x.end)-new Date(x.start))/60000)} 分鐘</span></div><button class="ghost" onclick="removeActualSleep(${i})">刪除</button></div>`).join(''):'<div class="empty">尚未記錄實際睡眠。</div>';let now=new Date(),end=new Date(now.getTime()+60*60000);$('actualSleepStart').value=localDateTimeInput(now);$('actualSleepEnd').value=localDateTimeInput(end)}
function localDateTimeInput(d){let z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`}
function savePlannedSleep(){let d=day(),a=$('plannedSleepStart').value,b=$('plannedSleepEnd').value;if((a&&!b)||(!a&&b))return toast('請同時填寫入睡及起床時間，或兩者留空');if(a&&new Date(b)<=new Date(a))return toast('起床時間必須晚於入睡時間');d.plannedSleepStart=a;d.plannedSleepEnd=b;save();toast('已儲存當日睡眠計劃');renderSchedule();renderHome()}
function addActualSleep(){let a=$('actualSleepStart').value,b=$('actualSleepEnd').value;if(!a||!b||new Date(b)<=new Date(a))return toast('請輸入正確的睡眠開始及結束時間');let d=day();d.actualSleep.push({id:uid(),start:a,end:b,source:'manual'});d.actualSleep.sort((x,y)=>new Date(x.start)-new Date(y.start));save();renderSleep();renderSchedule();renderHome();toast('已新增實際睡眠紀錄')}
function removeActualSleep(i){let d=day();d.actualSleep.splice(i,1);save();renderSleep();renderSchedule();renderHome()}
function saveSleepTemplates(){if(!db.settings.sleepTemplates)db.settings.sleepTemplates={};['M','FM','T','N','F','(F)','C','M-t4','MC'].forEach(c=>{let a=$(`tpl_${sleepKey(c)}_start`).value,b=$(`tpl_${sleepKey(c)}_end`).value;db.settings.sleepTemplates[c]=(a||b)?{start:a,end:b}:null});save();toast('已儲存各班次睡眠預設')}
function sleepKey(c){return c.replace(/[^A-Za-z0-9]/g,'_')}
function renderSleepTemplates(){let codes=['M','FM','T','N','F','(F)','C','M-t4','MC'];$('sleepTemplateSettings').innerHTML=codes.map(c=>{let t=db.settings?.sleepTemplates?.[c]||{};return `<div class="sleep-entry"><b>${esc(c)} 班</b><div class="inline"><div><label>預計入睡</label><input id="tpl_${sleepKey(c)}_start" type="time" value="${esc(t.start||'')}"></div><div><label>預計起床</label><input id="tpl_${sleepKey(c)}_end" type="time" value="${esc(t.end||'')}"></div></div></div>`}).join('')}
function uid(){return 't'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function save(){localStorage.setItem('mytime_v1',JSON.stringify(db))}
function toast(s){let t=$('toast');t.textContent=s;t.style.display='block';setTimeout(()=>t.style.display='none',2200)}
function go(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===p));document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.page===p));if(p==='home')renderHome();if(p==='tasks')renderTasks();if(p==='roster')renderRoster();if(p==='schedule')renderSchedule();if(p==='settings')renderSettings();window.scrollTo(0,0)}
function init(){
 try{let raw=localStorage.getItem('mytime_v1');if(raw){let x=JSON.parse(raw);db={...db,...x};if(!db.months)db.months={};if(!db.settings)db.settings={};if(!db.settings.shiftTypes)db.settings.shiftTypes={};if(!Array.isArray(db.categories)||!db.categories.length)db.categories=[...DEFAULT_CATS];db.tasks.forEach(t=>{if(!['must','should','could'].includes(t.priority))t.priority='should'})}}catch(e){console.warn(e)}
 updateDatePickerBounds(); if($('rosterMonth'))$('rosterMonth').value=rosterMonth;normalizeV2();renderHome();setTimeout(promptOverdueTasks,350);
 if('serviceWorker'in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
}

function normalizeV2(){
 db.settings=db.settings||{};db.settings.appVersion='2.0';
 // FM 與 M 相同，舊更表統一轉為 M；已不再提供班別睡眠預設。
 Object.values(db.months||{}).forEach(month=>Object.keys(month).forEach(k=>{if(month[k]==='FM')month[k]='M'}));if(db.settings.shiftTypes?.FM)delete db.settings.shiftTypes.FM;
 delete db.settings.sleepTemplates;
 db.tasks.forEach(t=>{if(!['must','should','could'].includes(t.priority))t.priority='should';if(t.duration===0)t.duration=null});
 save();
}
function promptOverdueTasks(){
 const today=localDate(new Date());
 const old=db.tasks.filter(t=>!t.done&&((t.date&&t.date<today)||(!t.date&&t.plannedDate&&t.plannedDate<today)));
 if(!old.length)return;
 old.forEach(t=>{
  const from=t.date||t.plannedDate;const action=prompt(`未完成任務：${t.name}（${from}）\n請選擇：1 移到今天；2 移到明天；3 保留原日期；4 刪除`, '1');
  if(action==='1'||action==='2'){const target=action==='1'?today:plusDate(today,1);if(t.date){Object.values(db.days).forEach(d=>d.blocks=(d.blocks||[]).filter(b=>b.taskId!==t.id));t.date=null;}t.plannedDate=target;}
  else if(action==='4'){db.tasks=db.tasks.filter(x=>x.id!==t.id);Object.values(db.days).forEach(d=>d.blocks=(d.blocks||[]).filter(b=>b.taskId!==t.id));}
 });save();refresh();
}

function shiftTypes(){return db.settings?.shiftTypes||{}}
function shiftBlocks(date){let s=rosterShift(date);if(SHIFT[s]){let arr=SHIFT[s].map((x,i)=>({id:'fixed'+i,title:x[0],start:x[1],end:x[2],fixed:true}));if(rosterShift(plusDate(date,1))==='N')arr.push({id:'fixed-n-before',title:'翌日夜更交通',start:'23:20',end:'24:00',fixed:true});if(rosterShift(plusDate(date,-1))==='T')arr.unshift({id:'fixed-t-return',title:'中更交通／回家',start:'00:20',end:'01:20',fixed:true});return arr;}let c=shiftTypes()[s];if(!c||c.off)return [];let a=minutes(c.workStart),b=minutes(c.workEnd);if(b<=a)return [];let before=Math.max(0,Number(c.before)||0),after=Math.max(0,Number(c.after)||0);return [{id:'fixed-before',title:'交通／準備',start:hm(Math.max(0,a-before)),end:c.workStart,fixed:true},{id:'fixed-work',title:c.name||'工作',start:c.workStart,end:c.workEnd,fixed:true},{id:'fixed-after',title:'交通／回家',start:c.workEnd,end:hm(Math.min(1439,b+after)),fixed:true}].filter(x=>minutes(x.start)<minutes(x.end))}
function allShiftCodes(){const first=["M","T","F","N","(F)"];const rest=[...new Set([...Object.keys(SHIFT),...Object.keys(shiftTypes())])].filter(x=>!first.includes(x)).sort((a,b)=>a.localeCompare(b,'zh-Hant'));return [...first,...rest]}
function allBlocks(date){
 let d=db.days[date]||{blocks:[]},arr=[...shiftBlocks(date),...(d.blocks||[])];
 const dayStart=new Date(date+'T00:00:00'),dayEnd=new Date(plusDate(date,1)+'T00:00:00');
 const sleepRanges=(d.actualSleep&&d.actualSleep.length)?d.actualSleep.map(x=>({start:x.start,end:x.end,title:'實際睡眠'})):(d.plannedSleepStart&&d.plannedSleepEnd?[{start:d.plannedSleepStart,end:d.plannedSleepEnd,title:'計劃睡眠'}]:[]);
 for(const r of sleepRanges){let a=new Date(r.start),b=new Date(r.end),x=new Date(Math.max(a.getTime(),dayStart.getTime())),y=new Date(Math.min(b.getTime(),dayEnd.getTime()));if(y>x){let tm=v=>`${String(v.getHours()).padStart(2,'0')}:${String(v.getMinutes()).padStart(2,'0')}`;arr.push({id:'sleep-'+r.title+'-'+x.getTime(),title:r.title,start:tm(x),end:y.getTime()===dayEnd.getTime()?'24:00':tm(y),fixed:true,sleep:true})}}
 return arr.sort((a,b)=>minutes(a.start)-minutes(b.start));
}
function taskById(id){return db.tasks.find(t=>t.id===id)}
function fmtDate(s){let d=new Date(s+'T12:00:00');return `${d.getMonth()+1}月${d.getDate()}日 星期${'日一二三四五六'[d.getDay()]}`}
function duration(b){let x=minutes(b.end)-minutes(b.start);return x>0?x:0}
function freeMinutes(date){let blocks=allBlocks(date),busy=blocks.reduce((s,b)=>s+duration(b),0);return Math.max(0,1440-busy)}
function dateLimits(){const today=localDate(new Date());return {min:plusDate(today,-1),today,max:plusDate(today,1)}}
function clampSelectableDate(date){const r=dateLimits();return date<r.min?r.min:(date>r.max?r.max:date)}
function updateDatePickerBounds(){const r=dateLimits(),el=$('scheduleDate');if(el){el.min=r.min;el.max=r.max;el.value=currentDate}}
function homeDayLabel(date){const r=dateLimits();if(date===r.today)return '今日規劃';if(date===r.min)return '昨天';if(date===r.max)return '明天';return '今日規劃'}
function moveHomeDay(n){const r=dateLimits(),next=plusDate(currentDate,n);if(next<r.min||next>r.max)return;currentDate=next;updateDatePickerBounds();renderHome()}
function homeToday(){currentDate=localDate(new Date());updateDatePickerBounds();renderHome()}

// 計算所選日期「現在至午夜」的可用時間。今日由當下分鐘開始；
// 昨天／明天則以該日完整 00:00–24:00 作為規劃窗口。
function calculateDayTimeStats(date,blocks){
 const today=localDate(new Date()),now=new Date();
 const windowStart=date===today?(now.getHours()*60+now.getMinutes()):0;
 const windowEnd=1440,windowMinutes=Math.max(0,windowEnd-windowStart);
 const clip=b=>({start:Math.max(windowStart,minutes(b.start)),end:Math.min(windowEnd,minutes(b.end))});
 const fixedIntervals=blocks.filter(b=>!b.taskId).map(clip).filter(x=>x.end>x.start).sort((a,b)=>a.start-b.start);
 // 固定時段如睡眠與更表有重疊時，只扣除一次，避免重複計算。
 let fixedBusy=0,merged=null;
 for(const x of fixedIntervals){
  if(!merged)merged={start:x.start,end:x.end};
  else if(x.start<=merged.end)merged.end=Math.max(merged.end,x.end);
  else{fixedBusy+=merged.end-merged.start;merged={start:x.start,end:x.end}}
 }
 if(merged)fixedBusy+=merged.end-merged.start;
 // 任務只計算仍在今日午夜前的部分；已完成的過去時段不再扣除。
 const assigned=blocks.filter(b=>!!b.taskId&&!taskById(b.taskId)?.done).reduce((sum,b)=>{const x=clip(b);return sum+Math.max(0,x.end-x.start)},0);
 const available=Math.max(0,windowMinutes-fixedBusy);
 return {available,assigned,remaining:Math.max(0,available-assigned),windowStart,fixedBusy};
}

function renderHome(){
 currentDate=clampSelectableDate(currentDate);updateDatePickerBounds();
 const d=day(),date=currentDate,shift=rosterShift(date),blocks=allBlocks(date),limits=dateLimits();
 $('homeDayCaption').textContent=homeDayLabel(date);const dateObj=new Date(date+'T12:00:00');$('todayTitle').querySelector('.date-value').textContent=`${dateObj.getMonth()+1}月${dateObj.getDate()}日`;$('todayTitle').querySelector('.date-weekday').textContent=`星期${'日一二三四五六'[dateObj.getDay()]}`;$('todayShift').textContent=shift?`${shift} 更`:'尚未設定';
 $('prevDayBtn').disabled=date===limits.min;$('nextDayBtn').disabled=date===limits.max;$('homeTodayBtn').hidden=date===limits.today;
 const stats=calculateDayTimeStats(date,blocks);
 const available=stats.available;
 const pendingForStats=db.tasks.filter(t=>!t.done&&(t.date===date||(!t.date&&t.plannedDate===date)));const estimated=pendingForStats.reduce((sum,t)=>sum+(Number(t.duration)||0),0);const remaining=available-estimated;
 $('available').textContent=(available/60).toFixed(1)+'h';$('planned').textContent=(estimated/60).toFixed(1)+'h';$('remaining').textContent=(Math.max(0,remaining)/60).toFixed(1)+'h';$('remaining').parentElement.querySelector('span').textContent=remaining<0?'超出時間':'未安排時間';
 const ts=db.tasks.filter(t=>t.date===date),done=ts.filter(t=>t.done).length;
 $('progressBar').style.width=(ts.length?done/ts.length*100:0)+'%';$('progressText').textContent=`完成 ${done} / ${ts.length} 項任務`;
 const pending=db.tasks.filter(t=>!t.done&&(t.date?t.date===date:t.plannedDate===date)).sort((a,b)=>priorityRank(a)-priorityRank(b)||(a.created||0)-(b.created||0));
 $('homePendingCount').textContent=`${pending.length} 項任務`;
 $('homePendingContent').innerHTML=pending.length?`<div class="pending-list">${pending.map(t=>{let b=(d.blocks||[]).find(x=>x.taskId===t.id);return `<div class="pending-task priority-${t.priority||'should'}" data-pending-id="${t.id}"><input aria-label="完成 ${esc(t.name)}" type="checkbox" ${t.done?'checked':''} onchange="toggleDone('${t.id}',this.checked)"><div class="pending-main"><strong>${esc(t.name)}</strong><div class="meta">${t.duration?`${t.duration} 分鐘`:'未估算'}${b?` · <b class=\"scheduled-label\">已安排</b>`:''}</div></div>${b?'':`<button class="drag-handle" type="button" data-drag-task="${t.id}" aria-label="安排 ${esc(t.name)}">⠿ 安排</button>`}</div>`}).join('')}</div>`:'<div class="empty">沒有待辦任務</div>';
 $('homeScheduleSummary').textContent=`${blocks.length} 個時段`;
 $('homeScheduleContent').innerHTML=dropTimelineHTML(date);
 document.querySelector('.completed-tasks')?.remove();const completed=db.tasks.filter(t=>t.done&&(t.date===date||t.plannedDate===date));$('homePendingContent').insertAdjacentHTML('afterend',`<details class=\"completed-tasks\"><summary>已完成 ${completed.length} 項</summary>${completed.map(t=>`<div class=\"completed-row\"><input type=\"checkbox\" checked onchange=\"toggleDone('${t.id}',this.checked)\"><span>${esc(t.name)}</span></div>`).join('')}</details>`);
 bindDragHandles();
}
function openDate(date){currentDate=clampSelectableDate(date);updateDatePickerBounds();renderHome();go('schedule')}
function taskHTML(t){const priority=t.priority||'should';return `<div class="task priority-${priority} ${t.done?'done':''}"><div class="row between"><div><strong class="taskname">${esc(t.name)}</strong><div class="small muted">${t.duration?`${t.duration} 分鐘`:'未估算'}${t.date?' · 已安排 '+esc(t.date):t.plannedDate?' · 只安排 '+esc(t.plannedDate):' · 任務池'}</div></div><input type="checkbox" style="width:22px;height:22px;flex:0 0 22px" ${t.done?'checked':''} onchange="toggleDone('${t.id}',this.checked)"></div>${t.note?`<div class="small muted">${esc(t.note)}</div>`:''}<div class="task-priority-row"><label for="priority-${t.id}">任務分類</label><select id="priority-${t.id}" class="priority-select" onchange="setTaskPriority('${t.id}',this.value)"><option value="must" ${priority==='must'?'selected':''}>必須做・粉紅色</option><option value="should" ${priority==='should'?'selected':''}>應該做・黃色</option><option value="could" ${priority==='could'?'selected':''}>可以做・綠色</option></select></div><div class="task-actions"><button class="secondary" onclick="editTask('${t.id}')">編輯</button><button class="secondary" onclick="setTaskDate('${t.id}')">安排日期</button><button class="secondary" onclick="moveTask('${t.id}')">${t.date?'改時間':'安排時間'}</button><button class="ghost" onclick="deleteTask('${t.id}')">刪除</button></div></div>`}
function priorityRank(t){return ({must:0,should:1,could:2}[t.priority||'should']??1)}
function renderTasks(){let f=$('taskDayFilter')?.value||'today',today=localDate(new Date()),tomorrow=plusDate(today,1);let arr=db.tasks.filter(t=>{if(f==='done')return t.done;if(t.done)return false;if(f==='all')return true;const d=t.date||t.plannedDate;return d===(f==='today'?today:tomorrow)}).sort((a,b)=>priorityRank(a)-priorityRank(b)||(a.created||0)-(b.created||0));$('taskCount').textContent=`${arr.length} 項`;$('taskList').innerHTML=arr.length?arr.map(taskHTML).join(''):'<div class="empty">沒有任務。</div>'}
$('taskForm').addEventListener('submit',e=>{e.preventDefault();const dateChoice=$('taskPlanDate').value,today=localDate(new Date()),plannedDate=dateChoice==='today'?today:dateChoice==='tomorrow'?plusDate(today,1):'';let t={id:uid(),name:$('taskName').value.trim(),duration:$('taskDuration').value?Math.max(5,Number($('taskDuration').value)):null,plannedDate,note:$('taskNote').value.trim(),priority:$('taskPriority').value||'should',date:null,done:false,created:Date.now()};db.tasks.push(t);save();e.target.reset();$('taskDuration').value='';$('taskPriority').value='should';$('taskPlanDate').value='today';toast(t.plannedDate?`已加入 ${t.plannedDate} 的待辦`:'已加入任務池（未指定日期）');renderTasks();renderHome()});
function toggleDone(id,v){
 let t=taskById(id);if(!t)return;
 if(v){t.done=true;t.doneAt=new Date().toISOString();Object.values(db.days).forEach(d=>{d.blocks=(d.blocks||[]).filter(b=>b.taskId!==id)});}
 else{t.done=false;delete t.doneAt;}
 save();refresh();toast(v?`已完成「${t.name}」`:`已取消「${t.name}」的完成狀態`)
}
function setTaskPriority(id,value){let t=taskById(id);if(!t)return;if(!['must','should','could'].includes(value))return;t.priority=value;save();renderTasks();renderHome()}
function editTask(id){let t=taskById(id);if(!t)return;let name=prompt('任務名稱',t.name);if(name===null)return;if(!name.trim())return toast('任務名稱不可空白');let dur=prompt('預計時間（分鐘，可留空）',t.duration||'');if(dur===null)return;t.name=name.trim();t.duration=dur.trim()?Math.max(5,Number(dur)||t.duration||30):null;let note=prompt('備註',t.note||'');if(note!==null)t.note=note;save();refresh()}
function deleteTask(id){if(!confirm('確定刪除此任務？'))return;db.tasks=db.tasks.filter(t=>t.id!==id);Object.values(db.days).forEach(d=>d.blocks=(d.blocks||[]).filter(b=>b.taskId!==id));save();refresh()}
function validISODate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return false;const d=new Date(value+'T12:00:00');return !Number.isNaN(d.getTime())&&localDate(d)===value}
function setTaskDate(id){
 const t=taskById(id);if(!t)return;
 const today=localDate(new Date()),tomorrow=plusDate(today,1);
 const current=t.plannedDate||t.date||'';
 const currentChoice=current===today?'1':current===tomorrow?'2':'0';
 const choice=prompt(`只安排日期：\n0 = 無日期（任務池）\n1 = 今日（${today}）\n2 = 明天（${tomorrow}）`,currentChoice);
 if(choice===null)return;
 const v=choice.trim();if(!['0','1','2'].includes(v))return toast('請輸入 0、1 或 2');
 const target=v==='1'?today:v==='2'?tomorrow:'';
 if(t.date){const oldDate=t.date;const oldBlock=(db.days[oldDate]?.blocks||[]).find(b=>b.taskId===t.id);if(oldBlock)db.days[oldDate].blocks=db.days[oldDate].blocks.filter(b=>b.id!==oldBlock.id);t.date=null;}
 t.plannedDate=target;save();refresh();
 toast(target?`已設定為${v==='1'?'今日':'明天'}待辦；尚未安排時間`:'已移回任務池');
}

function moveTask(id){
 const t=taskById(id);if(!t)return;
 const date=t.plannedDate||t.date||currentDate;
 if(!validISODate(date))return toast('請先設定有效的安排日期');
 const start=prompt(`安排開始時間（${date}，HH:MM）`,'10:00');if(start===null)return;
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(start))return toast('時間格式不正確');
 if(!t.duration)return toast('請先為任務填寫預計時間，才可以安排時間');const endM=minutes(start)+Number(t.duration);if(endM>1440)return toast('任務不能超過午夜；請改用較早的開始時間');
 const end=endHm(endM),oldBlocks=[];
 Object.entries(db.days||{}).forEach(([dayKey,d])=>(d.blocks||[]).forEach(b=>{if(b.taskId===id)oldBlocks.push({date:dayKey,block:b})}));
 if(allBlocks(date).some(b=>!oldBlocks.some(x=>x.block.id===b.id)&&!(b.taskId&&taskById(b.taskId)?.done)&&minutes(start)<minutes(b.end)&&minutes(end)>minutes(b.start)))return toast('此時段與現有工作、交通、睡眠或任務重疊');
 oldBlocks.forEach(x=>{db.days[x.date].blocks=db.days[x.date].blocks.filter(b=>b!==x.block)});
 const d=db.days[date]||(db.days[date]={blocks:[]});if(!Array.isArray(d.blocks))d.blocks=[];
 d.blocks.push({id:oldBlocks[0]?.block.id||uid(),taskId:id,title:t.name,start,end});t.date=date;t.plannedDate=date;
 save();currentDate=clampSelectableDate(date);updateDatePickerBounds();refresh();go('schedule');toast(`已安排至 ${date} ${start}–${end}`);
}
function overlap(date,start,end,ignore){return allBlocks(date).some(b=>b.id!==ignore&&!(b.taskId&&taskById(b.taskId)?.done)&&minutes(start)<minutes(b.end)&&minutes(end)>minutes(b.start))}

function addBlock(){let title=prompt('時段名稱（例如：午餐／休息）');if(!title)return;let start=prompt('開始時間（HH:MM）','12:00'),end=prompt('結束時間（HH:MM）','13:00');if(!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(start||'')||!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(end||'')||minutes(end)<=minutes(start)){toast('時間格式不正確');return}if(overlap(currentDate,start,end)){toast('此時段與現有安排重疊');return}day().blocks.push({id:uid(),title,start,end,manual:true});save();renderSchedule()}
function changeDate(){currentDate=clampSelectableDate($('scheduleDate').value||localDate(new Date()));updateDatePickerBounds();day();renderSchedule();renderHome()}
function saveDayShift(){toast('請到「更表」頁面修改班次');}
function timelineHTML(date,compact=false){let blocks=allBlocks(date);if(!blocks.length)return '<div class="empty">尚未設定時段。</div>';return `<div class="timeline">${blocks.map(b=>`<div class="event ${b.fixed?'fixed':'taskevent'}"><div class="time">${b.start} – ${b.end} · ${duration(b)} 分鐘</div><strong>${esc(b.title||taskById(b.taskId)?.name||'任務')}</strong>${b.fixed?'<span class="small muted">固定班次／交通</span>':`<div class="task-actions"><button class="secondary" onclick="editBlock('${date}','${b.id}')">修改時間</button><button class="ghost" onclick="removeBlock('${date}','${b.id}')">移除時段</button></div>`}</div>`).join('')}</div>`}
function renderSchedule(){let d=day();$('scheduleDate').value=currentDate;renderSleep();$('scheduleShift').textContent=d.shift?`${d.shift} 更`:'尚未設定';$('scheduleSummary').textContent=`${d.blocks.length} 個已排時段`;renderPending();$('scheduleContent').innerHTML=dropTimelineHTML(currentDate);bindDragHandles();$('shiftInfo').innerHTML=(shiftBlocks(currentDate)||[]).map(x=>`<div class="row between small" style="padding:7px 0;border-bottom:1px solid var(--line)"><span>${esc(x.title)}</span><b>${x.start}–${x.end}</b></div>`).join('')||'<div class="empty">沒有預設固定時段。</div>'}
function pendingTasks(){return db.tasks.filter(t=>!t.done&&!t.date&&t.plannedDate===currentDate).sort((a,b)=>(a.created||0)-(b.created||0))}
function renderPending(){let arr=pendingTasks();$('pendingCount').textContent=`${arr.length} 項未安排`;$('pendingToggle').textContent=pendingCollapsed?'展開':'收合';$('pendingContent').classList.toggle('pending-collapsed',pendingCollapsed);$('pendingContent').innerHTML=arr.length?`<div class="pending-list">${arr.map(t=>`<div class="pending-task priority-${t.priority||'should'}" data-pending-id="${t.id}"><div class="pending-main"><strong>${esc(t.name)}</strong><div class="meta">${t.duration?`${t.duration} 分鐘`:'未估算'}${t.plannedDate?' · 安排日期 '+esc(t.plannedDate):''}</div></div><button class="drag-handle" type="button" data-drag-task="${t.id}" aria-label="拖曳 ${esc(t.name)}">⠿ 拖曳</button></div>`).join('')}</div>`:'<div class="empty">目前沒有待安排任務。可到「任務」新增 To-do。</div>';bindDragHandles()}
function togglePending(){pendingCollapsed=!pendingCollapsed;renderPending()}
function dropTimelineHTML(date){
 const blocks=allBlocks(date),today=date===localDate(new Date()),now=new Date(),nowM=now.getHours()*60+now.getMinutes();
 const hourHeight=82,unfinishedTaskBlocks=blocks.filter(b=>b.taskId&&!taskById(b.taskId)?.done);
 const earliestUnfinishedStart=unfinishedTaskBlocks.length?Math.min(...unfinishedTaskBlocks.map(b=>minutes(b.start))):nowM;
 const baseHour=today?Math.min(Math.floor(nowM/60),Math.floor(earliestUnfinishedStart/60)):0;
 const firstMinute=today&&baseHour===Math.floor(nowM/60)?nowM%60:0;
 const firstHeight=today&&baseHour===Math.floor(nowM/60)?Math.max(22,Math.round(hourHeight*(60-firstMinute)/60)):hourHeight;
 const latestEnd=blocks.reduce((m,b)=>Math.max(m,minutes(b.end)),today?nowM:0);
 const naturalEndHour=Math.min(24,Math.max(baseHour+3,Math.ceil(latestEnd/60)+1));
 const expanded=expandedTimelineDates.has(date),endHour=expanded?24:naturalEndHour,rowCount=Math.max(1,endHour-baseHour);
 let html='<div class="available-heading">每小時</div><p class="available-note">未完成任務會保留完整時間區塊；可在小時內按 15 分鐘移動。</p>';
 const pastFixed=blocks.filter(b=>!b.taskId&&minutes(b.end)<=nowM&&today),doneBlocks=blocks.filter(b=>b.taskId&&taskById(b.taskId)?.done);
 if(pastFixed.length||doneBlocks.length){html+='<div class="elapsed-summary"><span>已過時段／完成紀錄</span>';html+=pastFixed.map(b=>`<span>${esc(b.title||'固定時段')} ${b.start}–${b.end}</span>`).join('');html+=doneBlocks.map(b=>`<span>✓ ${esc(b.title||taskById(b.taskId)?.name||'任務')}（原定 ${b.start}–${b.end}）已完成</span>`).join('');html+='</div>'}
 html+=`<div class="drop-timeline continuous-timeline" style="--hour-height:${hourHeight}px;--first-height:${firstHeight}px;--row-count:${rowCount};grid-template-rows:${firstHeight}px repeat(${Math.max(0,rowCount-1)},${hourHeight}px)">`;
 for(let h=baseHour;h<endHour;h++){
  const m=h*60,slotStart=(today&&h===Math.floor(nowM/60))?nowM:m,row=h-baseHour+1,label=(today&&h===Math.floor(nowM/60))?hm(nowM):hm(m);
  html+=`<div class="drop-slot" data-hour="${h}" data-slot-start="${slotStart}" data-time="${hm(m)}" style="grid-row:${row};grid-column:1/-1"><div class="drop-time">${label}</div><div class="drop-target">＋ 拖到這格</div></div>`;
 }
 for(const b of blocks){
  const rawStart=minutes(b.start),rawEnd=minutes(b.end),dur=Math.max(1,rawEnd-rawStart);if(rawEnd<=0||rawStart>=endHour*60)continue;
  const task=b.taskId?taskById(b.taskId):null;if(task?.done)continue;if(today&&!b.taskId&&rawEnd<=nowM)continue;
  const visibleStart=(today&&!b.taskId)?Math.max(rawStart,nowM):rawStart,visibleEnd=Math.min(rawEnd,endHour*60);
  if(visibleEnd<=visibleStart)continue;
  const hour=Math.floor(visibleStart/60),offset=visibleStart%60,row=hour-baseHour+1;if(row<1||row>rowCount)continue;
  const span=Math.max(1,Math.ceil((offset+(visibleEnd-visibleStart))/60)),title=esc(b.title||task?.name||'任務'),movable=!!b.taskId;
  const eventOffset=(today&&!b.taskId&&hour===Math.floor(nowM/60))?Math.max(0,(visibleStart-nowM)/60*hourHeight):(offset/60*hourHeight);
  const eventHeight=Math.max(32,((visibleEnd-visibleStart)/60*hourHeight)-6),priority=task?.priority||'should';
  const card=`<div class="continuous-event ${movable?'movable-event priority-'+priority:''} ${b.fixed?'fixed-event':''}" style="grid-column:2;grid-row:${row}/span ${span};--event-offset:${eventOffset.toFixed(2)}px;--event-height:${eventHeight.toFixed(2)}px" data-event-block="${b.id}"><div class="drop-event-title">${title}</div><div class="drop-event-meta">${b.start}–${b.end} · ${dur} 分鐘${b.fixed?' · 固定／睡眠':''}</div>${movable?`<div class="event-actions"><button type="button" class="move-handle" data-move-block="${b.id}" aria-label="拖動調整 ${title} 時間">⠿ 移動</button><button type="button" class="unschedule-button" onclick="unscheduleTask('${b.id}','${date}')">取消安排</button></div>`:(!b.fixed?`<div class="task-actions"><button class="secondary" onclick="editBlock('${date}','${b.id}')">修改</button><button class="ghost" onclick="removeBlock('${date}','${b.id}')">移除</button></div>`:'')}</div>`;
  html+=card;
 }
 html+='</div>';
 html+=`<button type="button" class="secondary timeline-expand" onclick="toggleTimelineAll('${date}')">${expanded?'收起多餘時段':'查看全部 24 小時'}</button>`;
 return html;
}
function toggleTimelineAll(date){if(expandedTimelineDates.has(date))expandedTimelineDates.delete(date);else expandedTimelineDates.add(date);if(date===currentDate){renderHome();if($('schedule')?.classList.contains('active'))renderSchedule()}}

function bindDragHandles(){
 document.querySelectorAll('[data-drag-task]').forEach(el=>{el.onpointerdown=startTaskDrag;el.oncontextmenu=e=>e.preventDefault()});
 document.querySelectorAll('[data-move-block]').forEach(el=>{el.onpointerdown=startBlockDrag;el.oncontextmenu=e=>e.preventDefault()});
}
function startTaskDrag(e){if(e.button!==undefined&&e.button!==0)return;let id=e.currentTarget.dataset.dragTask,t=taskById(id);if(!t)return;if(!t.duration){toast('請先填寫預計時間才可安排');return;}if(!t.duration){toast('請先填寫預計時間才可安排');return;}beginTimelineDrag(e,{kind:'new',id,el:e.currentTarget.closest('.pending-task'),label:t.name,duration:t.duration})}
function startBlockDrag(e){if(e.button!==undefined&&e.button!==0)return;let blockId=e.currentTarget.dataset.moveBlock,b=(db.days[currentDate]?.blocks||[]).find(x=>x.id===blockId);if(!b||!b.taskId)return;let t=taskById(b.taskId);if(!t)return;beginTimelineDrag(e,{kind:'move',id:b.taskId,blockId:b.id,el:e.currentTarget.closest('.continuous-event'),label:t.name,duration:duration(b),originalStart:b.start})}
function beginTimelineDrag(e,state){e.preventDefault();activeDrag={...state,pointerId:e.pointerId,started:true};activeDrag.el?.classList.add('is-dragging');let ghost=document.createElement('div');ghost.className='drag-ghost';ghost.id='dragGhost';ghost.textContent=`${state.label} · ${state.duration} 分鐘`;document.body.appendChild(ghost);moveTaskGhost(e.clientX,e.clientY);document.addEventListener('pointermove',moveTaskDrag);document.addEventListener('pointerup',endTaskDrag,{once:true});document.addEventListener('pointercancel',cancelTaskDrag,{once:true})}
function moveTaskGhost(x,y){let g=$('dragGhost');if(g){g.style.left=x+'px';g.style.top=y+'px'}}
function moveTaskDrag(e){if(!activeDrag||e.pointerId!==activeDrag.pointerId)return;e.preventDefault();moveTaskGhost(e.clientX,e.clientY);if(e.clientY>window.innerHeight-76)window.scrollBy(0,18);else if(e.clientY<64)window.scrollBy(0,-18);document.querySelectorAll('.drop-slot.drop-hover').forEach(x=>x.classList.remove('drop-hover'));let target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.drop-slot');if(target)target.classList.add('drop-hover')}
function endTaskDrag(e){if(!activeDrag)return;let state=activeDrag,target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.drop-slot');let left=document.elementFromPoint(e.clientX,e.clientY)?.closest('#homePendingContent');let start=target?dropTimeFromPointer(target,e.clientY):null;cleanupTaskDrag();if(left&&state.kind==='move'){unscheduleTask(state.blockId);return}if(!target||!start){toast('請把任務放到右邊時間軸，或把已安排任務拖回左邊取消安排');return}if(state.kind==='move')moveScheduledTask(state.blockId,start);else scheduleTaskAt(state.id,start)}
function dateIsToday(date){return date===localDate(new Date())}
function dropTimeFromPointer(slot,clientY){let hour=Number(slot.dataset.hour);if(!Number.isFinite(hour))return slot.dataset.time||null;let r=slot.getBoundingClientRect(),fraction=Math.max(0,Math.min(.999,(clientY-r.top)/Math.max(1,r.height)));let slotStart=Number(slot.dataset.slotStart||hour*60),available=60-(slotStart%60),offset=Math.floor(fraction*available/15)*15,mins=slotStart+offset;if(dateIsToday(currentDate)){let now=new Date(),floor=Math.ceil((now.getHours()*60+now.getMinutes())/15)*15;mins=Math.max(mins,floor)}return hm(Math.min(1439,mins))}
function placeWithReflow(date,block,start,ignoreId){
 const all=allBlocks(date),fixed=all.filter(x=>x.id!==ignoreId&&!x.taskId),tasks=all.filter(x=>x.taskId&&x.id!==ignoreId&&!taskById(x.taskId)?.done).sort((a,b)=>minutes(a.start)-minutes(b.start));
 let requested=minutes(start),blockDuration=duration(block);
 if(requested+blockDuration>1440)return false;
 // The requested start must be written before sorting. Otherwise the moved task
 // is sorted using its old start and appears to snap back after the first drag.
 block.start=hm(requested);block.end=endHm(requested+blockDuration);
 const moving=[...tasks,block].sort((a,b)=>minutes(a.start)-minutes(b.start));
 const originalTimes=moving.map(x=>({x,start:x.start,end:x.end}));
 let previousEnd=0;
 for(const task of moving){
  const len=duration(task);let st=Math.max(minutes(task.start),previousEnd),en=st+len;
  // Keep fixed shifts, commute and sleep blocks fixed; move ordinary tasks past them.
  let changed=true,guard=0;
  while(changed&&guard++<fixed.length+2){changed=false;for(const f of fixed){if(st<minutes(f.end)&&en>minutes(f.start)){st=minutes(f.end);en=st+len;changed=true;break}}}
  if(en>1440){originalTimes.forEach(v=>{v.x.start=v.start;v.x.end=v.end});return false;}
  task.start=hm(st);task.end=endHm(en);previousEnd=en;
 }
 return true;
}
function moveScheduledTask(blockId,start){let b=(db.days[currentDate]?.blocks||[]).find(x=>x.id===blockId);if(!b)return;let end=endHm(minutes(start)+duration(b));if(minutes(end)>1440||overlap(currentDate,start,end,blockId)){toast('此時段已有安排，請選擇空白位置');return}b.start=start;b.end=end;save();renderSchedule();renderHome();toast(`已移動至 ${b.start}`)}
function unscheduleTask(blockId,date=currentDate){let d=db.days[date];if(!d)return;let b=d.blocks.find(x=>x.id===blockId);if(!b)return;d.blocks=d.blocks.filter(x=>x.id!==blockId);let t=taskById(b.taskId);if(t){t.date=null;t.plannedDate=date}save();renderSchedule();renderTasks();renderHome();toast('已取消時間安排，任務已返回左邊 To-do List')}

function cancelTaskDrag(){cleanupTaskDrag()}
function cleanupTaskDrag(){if(activeDrag?.el)activeDrag.el.classList.remove('is-dragging');$('dragGhost')?.remove();document.querySelectorAll('.drop-slot.drop-hover').forEach(x=>x.classList.remove('drop-hover'));document.removeEventListener('pointermove',moveTaskDrag);document.removeEventListener('pointerup',endTaskDrag);document.removeEventListener('pointercancel',cancelTaskDrag);activeDrag=null}
function scheduleTaskAt(id,start){let t=taskById(id);if(!t)return;if(!t.duration)return toast('請先填寫預計時間才可安排');if(minutes(start)+Number(t.duration)>1440)return toast('任務時間不能超過午夜，請選擇較早的時段');let b={id:uid(),taskId:id,title:t.name,start,end:endHm(minutes(start)+Number(t.duration))};day().blocks.push(b);if(overlap(currentDate,start,b.end,b.id)){day().blocks=day().blocks.filter(x=>x.id!==b.id);toast('這個時段已有其他安排，請選擇空白時段');return}t.date=currentDate;save();renderSchedule();renderHome();toast(`已安排「${t.name}」：${b.start}–${b.end}，沒有移動其他任務`)}
function blockView(date){let blocks=allBlocks(date);let html='<div class="blockgrid">';for(let h=0;h<24;h++){let hh=String(h).padStart(2,'0')+':00',items=blocks.filter(b=>minutes(b.start)<(h+1)*60&&minutes(b.end)>h*60);html+=`<div class="hour">${hh}</div><div class="hourcontent">${items.map(b=>`<span class="block ${b.fixed?'fixed':''}">${esc(b.title||taskById(b.taskId)?.name||'任務')} ${b.start}-${b.end}</span>`).join('')}</div>`}return html+'</div>'}
function editBlock(date,id){let b=(db.days[date]?.blocks||[]).find(x=>x.id===id);if(!b)return;let start=prompt('開始時間（HH:MM）',b.start),end=prompt('結束時間（HH:MM）',b.end);if(!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(start||'')||!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(end||'')||minutes(end)<=minutes(start)){toast('時間格式不正確');return}if(overlap(date,start,end,id)){toast('與其他時段重疊');return}b.start=start;b.end=end;save();renderSchedule()}
function removeBlock(date,id){if(!confirm('移除此時間安排？任務會回到未安排狀態。'))return;let d=db.days[date];let b=d.blocks.find(x=>x.id===id);if(b?.taskId){let t=taskById(b.taskId);if(t)t.date=null}d.blocks=d.blocks.filter(x=>x.id!==id);save();renderSchedule();renderTasks();renderHome();toast('任務已返回待安排清單')}
const ROSTER_CODES=["M","T","F","N","(F)","10–18m","M-t4","M-t7","MC","澳門門診","C"];
function monthDays(ym){let [y,m]=ym.split('-').map(Number);return new Date(y,m,0).getDate()}
function moveRosterMonth(n){let [y,m]=rosterMonth.split('-').map(Number);let d=new Date(y,m-1+n,1);rosterMonth=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;$('rosterMonth').value=rosterMonth;renderRoster()}
function renderRoster(){if(!$('rosterCalendar'))return;rosterMonth=$('rosterMonth').value||rosterMonth;$('rosterMonth').value=rosterMonth;let [y,m]=rosterMonth.split('-').map(Number),first=new Date(y,m-1,1).getDay(),days=monthDays(rosterMonth),html='';const names=['日','一','二','三','四','五','六'];names.forEach(n=>html+=`<div class="small muted" style="text-align:center;font-weight:700">${n}</div>`);for(let i=0;i<first;i++)html+='<div class="roster-day emptyday"></div>';for(let n=1;n<=days;n++){let date=`${y}-${String(m).padStart(2,'0')}-${String(n).padStart(2,'0')}`,code=db.months?.[rosterMonth]?.[String(n)]||'',today=date===localDate(new Date());html+=`<button class="roster-day ${today?'today':''}" onclick="setRosterDay('${date}')"><span class="daynum">${n}</span><span class="shiftcode">${esc(code||'＋')}</span></button>`}$('rosterCalendar').innerHTML=html}
let editingRosterDate='';
function setRosterDay(date){editingRosterDate=date;$('rosterEditDate').textContent=`設定 ${date} 班次`;let el=$('rosterShiftChoice'),v=rosterShift(date);el.innerHTML='<option value="">尚未設定／清除班次</option>'+allShiftCodes().map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');el.value=v; $('rosterEditor').classList.add('show')}
function closeRosterEditor(){$('rosterEditor').classList.remove('show');editingRosterDate=''}
function saveRosterChoice(){if(!editingRosterDate)return;let choice=$('rosterShiftChoice').value,ym=editingRosterDate.slice(0,7),dd=String(Number(editingRosterDate.slice(8,10)));if(!db.months)db.months={};if(!db.months[ym])db.months[ym]={};if(choice)db.months[ym][dd]=choice;else delete db.months[ym][dd];if(!Object.keys(db.months[ym]).length)delete db.months[ym];let d=db.days[editingRosterDate];if(d){if(choice)d.shift=choice;else delete d.shift}save();let changed=editingRosterDate;closeRosterEditor();renderRoster();if(changed===currentDate){renderHome();renderSchedule()}toast(choice?`${changed} 已設定 ${choice}`:`已清除 ${changed} 班次`)}
function weekMove(n){weekOffset+=n;renderStats()}
function renderStats(){let now=new Date();now.setDate(now.getDate()+weekOffset*7);let monday=new Date(now);monday.setDate(now.getDate()-(now.getDay()+6)%7);let dates=Array.from({length:7},(_,i)=>localDate(new Date(monday.getFullYear(),monday.getMonth(),monday.getDate()+i)));$('weekLabel').textContent=`${fmtDate(dates[0])} – ${fmtDate(dates[6])}`;let ts=db.tasks.filter(t=>t.date&&dates.includes(t.date)),done=ts.filter(t=>t.done);$('weekDone').textContent=done.length;$('weekMinutes').textContent=ts.reduce((s,t)=>s+(t.duration||0),0);$('weekRate').textContent=(ts.length?Math.round(done.length/ts.length*100):0)+'%';$('categoryStats').innerHTML=db.categories.map(c=>{let m=ts.filter(t=>t.category===c).reduce((s,t)=>s+t.duration,0);return `<div class="row between" style="padding:7px 0;border-bottom:1px solid var(--line)"><span>${esc(c)}</span><b>${(m/60).toFixed(1)} 小時</b></div>`}).join('')}
function renderSettings(){$('shiftTypeSettings').innerHTML=Object.entries(shiftTypes()).map(([code,c])=>`<div class="row between" style="padding:6px 0"><span><b>${esc(code)}</b> · ${esc(c.name||'自訂班次')}<div class="small muted">${c.workStart}–${c.workEnd}</div></span><button class="ghost" onclick="removeShiftType('${esc(code)}')">移除</button></div>`).join('')||'<div class="empty">尚未新增自訂班次。</div>'}
function addShiftType(){let code=$('newShiftCode').value.trim(),name=$('newShiftName').value.trim(),start=$('newShiftStart').value,end=$('newShiftEnd').value,before=Number($('newShiftBefore').value)||0,after=Number($('newShiftAfter').value)||0;if(!code||!start||!end)return toast('請填寫班次代碼及工作時間');if(allShiftCodes().includes(code))return toast('這個班次代碼已存在');if(minutes(end)<=minutes(start))return toast('下班時間必須晚於上班時間；跨午夜班次暫請使用既有 T／N 班設定');if(!db.settings.shiftTypes)db.settings.shiftTypes={};db.settings.shiftTypes[code]={name:name||code,workStart:start,workEnd:end,before,after};$('newShiftCode').value='';$('newShiftName').value='';save();renderSettings();toast(`已新增班次 ${code}；現在可在每月更表選用`)}
function removeShiftType(code){if(Object.values(db.months||{}).some(month=>Object.values(month).includes(code)))return toast('已有更表使用此班次，請先修改相關日期');if(!confirm(`確定移除自訂班次 ${code}？`))return;delete db.settings.shiftTypes[code];save();renderSettings();toast('已移除班次')}
function exportData(){let blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`my-time-backup-${localDate(new Date())}.json`;a.click();URL.revokeObjectURL(a.href);toast('備份檔已匯出')}
function importData(e){let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=()=>{try{let x=JSON.parse(r.result);if(!Array.isArray(x.tasks)||!x.days||!x.months)throw Error();if(!Array.isArray(x.categories))x.categories=[];if(!x.settings)x.settings={};x.tasks.forEach(t=>{if(!['must','should','could'].includes(t.priority))t.priority='should'});if(!confirm('匯入會覆蓋目前資料，確定繼續？'))return;db=x;save();refresh();toast('資料已還原')}catch(err){toast('備份檔格式不正確')}};r.readAsText(f);e.target.value=''}
function resetData(){if(!confirm('這會永久清除所有任務及設定，建議先匯出備份。確定清除？'))return;localStorage.removeItem('mytime_v1');db={tasks:[],days:{},months:{},categories:[...DEFAULT_CATS],settings:{}};save();refresh();toast('本機資料已清除')}
function refresh(){renderHome();renderTasks();renderSchedule();renderRoster();renderSettings()}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
init();
setInterval(()=>{if(currentDate===localDate(new Date())){renderHome();if($('schedule').classList.contains('active'))renderSchedule()}},60000)