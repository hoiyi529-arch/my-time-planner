const DEFAULT_CATS=["工作","健康","學習","財務","興趣","生活"];
const SHIFT={
 M:[["工作", "08:00","16:20"],["交通／準備","07:15","08:00"],["交通／回家","16:20","17:30"]],
 T:[["交通／準備","15:10","16:00"],["工作","16:00","23:59"],["夜間工作延續","00:00","00:20"],["交通／回家","00:20","01:20"]],
 N:[["工作","00:00","08:20"],["交通／回家","08:20","09:30"]],
 F:[]
};
const $=id=>document.getElementById(id);
let db={tasks:[],days:{},categories:[...DEFAULT_CATS],settings:{}};
let currentDate=localDate(new Date()),weekOffset=0;
function localDate(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function minutes(t){let [h,m]=t.split(':').map(Number);return h*60+m}
function hm(n){n=(n+1440)%1440;return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`}
function plusDate(s,n){let d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return localDate(d)}
function day(){if(!db.days[currentDate])db.days[currentDate]={shift:'F',blocks:[],sleepStart:'23:00',sleepEnd:'07:00'};return db.days[currentDate]}
function uid(){return 't'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function save(){localStorage.setItem('mytime_v1',JSON.stringify(db))}
function toast(s){let t=$('toast');t.textContent=s;t.style.display='block';setTimeout(()=>t.style.display='none',2200)}
function go(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===p));document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.page===p));if(p==='home')renderHome();if(p==='tasks')renderTasks();if(p==='schedule')renderSchedule();if(p==='stats')renderStats();if(p==='settings')renderSettings();window.scrollTo(0,0)}
function init(){
 try{let raw=localStorage.getItem('mytime_v1');if(raw){let x=JSON.parse(raw);db={...db,...x};if(!Array.isArray(db.categories)||!db.categories.length)db.categories=[...DEFAULT_CATS]}}catch(e){console.warn(e)}
 $('scheduleDate').value=currentDate;fillCategories();$('taskDue').min=localDate(new Date());renderHome();
 if('serviceWorker'in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
function fillCategories(){['taskCategory','taskFilter'].forEach(id=>{let el=$(id),v=el.value;el.innerHTML=id==='taskFilter'?'<option value="全部">全部分類</option>':'';db.categories.forEach(c=>el.add(new Option(c,c)));if(id==='taskFilter')el.value=v||'全部'})}
function shiftBlocks(date){let d=db.days[date]||{shift:'F'};return (SHIFT[d.shift]||[]).map((x,i)=>({id:'fixed'+i,title:x[0],start:x[1],end:x[2],fixed:true}))}
function allBlocks(date){let d=db.days[date]||{blocks:[]};return [...shiftBlocks(date),...(d.blocks||[])].sort((a,b)=>minutes(a.start)-minutes(b.start))}
function taskById(id){return db.tasks.find(t=>t.id===id)}
function fmtDate(s){let d=new Date(s+'T12:00:00');return `${d.getMonth()+1}月${d.getDate()}日 星期${'日一二三四五六'[d.getDay()]}`}
function duration(b){let x=minutes(b.end)-minutes(b.start);return x>0?x:0}
function freeMinutes(date){let blocks=allBlocks(date),busy=blocks.reduce((s,b)=>s+duration(b),0);return Math.max(0,1440-busy)}
function renderHome(){
 $('todayTitle').textContent=fmtDate(currentDate);$('todayShift').value=day().shift;
 let assigned=day().blocks.filter(b=>b.taskId).reduce((s,b)=>s+duration(b),0),fixed=shiftBlocks(currentDate).reduce((s,b)=>s+duration(b),0),available=Math.max(0,1440-fixed);
 $('available').textContent=(available/60).toFixed(1)+'h';$('planned').textContent=(assigned/60).toFixed(1)+'h';$('remaining').textContent=(Math.max(0,available-assigned)/60).toFixed(1)+'h';
 let ts=db.tasks.filter(t=>t.date===currentDate),done=ts.filter(t=>t.done).length;$('progressBar').style.width=(ts.length?done/ts.length*100:0)+'%';$('progressText').textContent=`完成 ${done} / ${ts.length} 項任務`;
 let tasks=ts.length?ts.map(taskHTML).join(''):'<div class="empty">今天還沒有安排任務。</div>';$('homeTasks').innerHTML=tasks;
 $('homeTimeline').innerHTML=timelineHTML(currentDate,true);
}
function taskHTML(t){return `<div class="task ${t.done?'done':''}"><div class="row between"><div><strong class="taskname">${esc(t.name)}</strong><div class="small muted">${esc(t.category)} · ${t.duration} 分鐘 · 優先${t.priority}</div></div><input type="checkbox" style="width:22px;height:22px;flex:0 0 22px" ${t.done?'checked':''} onchange="toggleDone('${t.id}',this.checked)"></div>${t.note?`<div class="small muted">${esc(t.note)}</div>`:''}<div class="task-actions"><button class="secondary" onclick="editTask('${t.id}')">編輯</button><button class="secondary" onclick="moveTask('${t.id}')">安排／改時間</button><button class="ghost" onclick="deleteTask('${t.id}')">刪除</button></div></div>`}
function renderTasks(){fillCategories();let f=$('taskFilter').value||'全部',s=$('statusFilter').value||'未完成';let arr=db.tasks.filter(t=>(f==='全部'||t.category===f)&&(s==='全部'||(s==='已完成'?t.done:!t.done))).sort((a,b)=>(a.done-b.done)||({'高':0,'中':1,'低':2}[a.priority]-{'高':0,'中':1,'低':2}[b.priority]));$('taskCount').textContent=`${arr.length} 項`; $('taskList').innerHTML=arr.length?arr.map(taskHTML).join(''):'<div class="empty">沒有符合條件的任務。</div>'}
$('taskForm').addEventListener('submit',e=>{e.preventDefault();let t={id:uid(),name:$('taskName').value.trim(),category:$('taskCategory').value,priority:$('taskPriority').value,duration:Math.max(5,Number($('taskDuration').value)),due:$('taskDue').value,note:$('taskNote').value.trim(),date:null,done:false,created:Date.now()};db.tasks.push(t);save();e.target.reset();$('taskDuration').value=30;toast('已加入任務池');renderTasks()});
function toggleDone(id,v){let t=taskById(id);if(t){t.done=v;save();refresh()}}
function editTask(id){let t=taskById(id);if(!t)return;let name=prompt('任務名稱',t.name);if(name===null)return;if(!name.trim())return toast('任務名稱不可空白');let dur=prompt('預計時間（分鐘）',t.duration);if(dur===null)return;t.name=name.trim();t.duration=Math.max(5,Number(dur)||t.duration);let note=prompt('備註',t.note||'');if(note!==null)t.note=note;save();refresh()}
function deleteTask(id){if(!confirm('確定刪除此任務？'))return;db.tasks=db.tasks.filter(t=>t.id!==id);Object.values(db.days).forEach(d=>d.blocks=(d.blocks||[]).filter(b=>b.taskId!==id));save();refresh()}
function moveTask(id){let t=taskById(id);if(!t)return;let date=prompt('安排日期（YYYY-MM-DD）',t.date||currentDate);if(!date||!/^\\d{4}-\\d\\d-\\d\\d$/.test(date))return;let start=prompt('開始時間（HH:MM）', '10:00');if(!start||!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(start))return;let end=hm(minutes(start)+t.duration);let d=db.days[date]||(db.days[date]={shift:'F',blocks:[]});if(!d.blocks)d.blocks=[];if(overlap(date,start,end)){toast('此時段與現有安排重疊');return}d.blocks.push({id:uid(),taskId:id,title:t.name,start,end});t.date=date;save();currentDate=date;$('scheduleDate').value=date;refresh();go('schedule')}
function overlap(date,start,end,ignore){return allBlocks(date).some(b=>b.id!==ignore&&minutes(start)<minutes(b.end)&&minutes(end)>minutes(b.start))}
function autoSchedule(){
 let pending=db.tasks.filter(t=>!t.done&&!t.date).sort((a,b)=>({'高':0,'中':1,'低':2}[a.priority]-{'高':0,'中':1,'低':2}[b.priority])||(a.due||'9999').localeCompare(b.due||'9999'));
 if(!pending.length){toast('沒有尚未安排的任務');return}
 let d=day(),occupied=allBlocks(currentDate).map(b=>[minutes(b.start),minutes(b.end)]).sort((a,b)=>a[0]-b[0]);
 let cursor=8*60,placed=0;
 for(let t of pending){let need=t.duration,slot=null;for(let i=0;i<=occupied.length;i++){let next=occupied[i]||[1440,1440],gap=next[0]-cursor;if(gap>=need){slot=[cursor,cursor+need];break}if(next[1]>cursor)cursor=next[1]}if(!slot){cursor=8*60;continue}let start=hm(slot[0]),end=hm(slot[1]);d.blocks.push({id:uid(),taskId:t.id,title:t.name,start,end});t.date=currentDate;occupied.push(slot);occupied.sort((a,b)=>a[0]-b[0]);cursor=slot[1];placed++}
 save();renderSchedule();toast(`已安排 ${placed} 項；其餘任務保留在任務池`)
}
function addBlock(){let title=prompt('時段名稱（例如：午餐／休息）');if(!title)return;let start=prompt('開始時間（HH:MM）','12:00'),end=prompt('結束時間（HH:MM）','13:00');if(!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(start||'')||!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(end||'')||minutes(end)<=minutes(start)){toast('時間格式不正確');return}if(overlap(currentDate,start,end)){toast('此時段與現有安排重疊');return}day().blocks.push({id:uid(),title,start,end,manual:true});save();renderSchedule()}
function changeDate(){currentDate=$('scheduleDate').value||localDate(new Date());renderSchedule();renderHome()}
function saveDayShift(source){let s=source==='home'?$('todayShift').value:$('scheduleShift').value;day().shift=s;$('todayShift').value=s;$('scheduleShift').value=s;save();renderHome();renderSchedule()}
function timelineHTML(date,compact=false){let blocks=allBlocks(date);if(!blocks.length)return '<div class="empty">尚未設定時段。</div>';return `<div class="timeline">${blocks.map(b=>`<div class="event ${b.fixed?'fixed':'taskevent'}"><div class="time">${b.start} – ${b.end} · ${duration(b)} 分鐘</div><strong>${esc(b.title||taskById(b.taskId)?.name||'任務')}</strong>${b.fixed?'<span class="small muted">固定班次／交通</span>':`<div class="task-actions"><button class="secondary" onclick="editBlock('${date}','${b.id}')">修改時間</button><button class="ghost" onclick="removeBlock('${date}','${b.id}')">移除時段</button></div>`}</div>`).join('')}</div>`}
function renderSchedule(){let d=day();$('scheduleDate').value=currentDate;$('scheduleShift').value=d.shift;$('scheduleSummary').textContent=`${d.blocks.length} 個已排時段`;let mode=$('viewMode').value;if(mode==='timeline')$('scheduleContent').innerHTML=timelineHTML(currentDate);else $('scheduleContent').innerHTML=blockView(currentDate);$('shiftInfo').innerHTML=(SHIFT[d.shift]||[]).map(x=>`<div class="row between small" style="padding:7px 0;border-bottom:1px solid var(--line)"><span>${x[0]}</span><b>${x[1]}–${x[2]}</b></div>`).join('')||'<div class="empty">休息日：沒有預設工作時段。</div>'}
function blockView(date){let blocks=allBlocks(date);let html='<div class="blockgrid">';for(let h=0;h<24;h++){let hh=String(h).padStart(2,'0')+':00',items=blocks.filter(b=>minutes(b.start)<(h+1)*60&&minutes(b.end)>h*60);html+=`<div class="hour">${hh}</div><div class="hourcontent">${items.map(b=>`<span class="block ${b.fixed?'fixed':''}">${esc(b.title||taskById(b.taskId)?.name||'任務')} ${b.start}-${b.end}</span>`).join('')}</div>`}return html+'</div>'}
function editBlock(date,id){let b=(db.days[date]?.blocks||[]).find(x=>x.id===id);if(!b)return;let start=prompt('開始時間（HH:MM）',b.start),end=prompt('結束時間（HH:MM）',b.end);if(!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(start||'')||!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(end||'')||minutes(end)<=minutes(start)){toast('時間格式不正確');return}if(overlap(date,start,end,id)){toast('與其他時段重疊');return}b.start=start;b.end=end;save();renderSchedule()}
function removeBlock(date,id){if(!confirm('移除此時間安排？任務會回到未安排狀態。'))return;let d=db.days[date];let b=d.blocks.find(x=>x.id===id);if(b?.taskId){let t=taskById(b.taskId);if(t)t.date=null}d.blocks=d.blocks.filter(x=>x.id!==id);save();renderSchedule();renderTasks()}
function weekMove(n){weekOffset+=n;renderStats()}
function renderStats(){let now=new Date();now.setDate(now.getDate()+weekOffset*7);let monday=new Date(now);monday.setDate(now.getDate()-(now.getDay()+6)%7);let dates=Array.from({length:7},(_,i)=>localDate(new Date(monday.getFullYear(),monday.getMonth(),monday.getDate()+i)));$('weekLabel').textContent=`${fmtDate(dates[0])} – ${fmtDate(dates[6])}`;let ts=db.tasks.filter(t=>t.date&&dates.includes(t.date)),done=ts.filter(t=>t.done);$('weekDone').textContent=done.length;$('weekMinutes').textContent=ts.reduce((s,t)=>s+(t.duration||0),0);$('weekRate').textContent=(ts.length?Math.round(done.length/ts.length*100):0)+'%';$('categoryStats').innerHTML=db.categories.map(c=>{let m=ts.filter(t=>t.category===c).reduce((s,t)=>s+t.duration,0);return `<div class="row between" style="padding:7px 0;border-bottom:1px solid var(--line)"><span>${esc(c)}</span><b>${(m/60).toFixed(1)} 小時</b></div>`}).join('')}
function renderSettings(){$('categorySettings').innerHTML=db.categories.map(c=>`<div class="row between" style="padding:6px 0"><span>${esc(c)}</span><button class="ghost" onclick="removeCategory('${esc(c)}')">移除</button></div>`).join('')}
function addCategory(){let c=$('newCategory').value.trim();if(!c||db.categories.includes(c))return toast('請輸入新的分類名稱');db.categories.push(c);$('newCategory').value='';save();fillCategories();renderSettings()}
function removeCategory(c){if(db.categories.length<=1)return toast('至少保留一個分類');if(db.tasks.some(t=>t.category===c))return toast('此分類仍有任務，請先修改任務分類');db.categories=db.categories.filter(x=>x!==c);save();renderSettings();fillCategories()}
function exportData(){let blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`my-time-backup-${localDate(new Date())}.json`;a.click();URL.revokeObjectURL(a.href);toast('備份檔已匯出')}
function importData(e){let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=()=>{try{let x=JSON.parse(r.result);if(!Array.isArray(x.tasks)||!x.days||!Array.isArray(x.categories))throw Error();if(!confirm('匯入會覆蓋目前資料，確定繼續？'))return;db=x;save();fillCategories();refresh();toast('資料已還原')}catch(err){toast('備份檔格式不正確')}};r.readAsText(f);e.target.value=''}
function resetData(){if(!confirm('這會永久清除所有任務及設定，建議先匯出備份。確定清除？'))return;localStorage.removeItem('mytime_v1');db={tasks:[],days:{},categories:[...DEFAULT_CATS],settings:{}};save();fillCategories();refresh();toast('本機資料已清除')}
function refresh(){renderHome();renderTasks();renderSchedule();renderStats()}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
init();