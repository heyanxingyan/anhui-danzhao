/* 本机档案。仅在当前站点内读写。不把选择、预算和记录放入分享地址。 */
(()=>{
  'use strict';
  const page=document.body.dataset.page;
  const storeKeys={
    state:'anhui_danzhao_student_v1',rows:'anhui_danzhao_wishes_v2',
    favs:'anhui_danzhao_favs',compare:'anhui_danzhao_compare',prep:'anhui_danzhao_prep_open'
  };
  const tracks={gz:'普高',zz:'中职高职',bk:'对口本科',zx:'专项'};
  const route={gz:'gaozhong',zz:'zhongzhi',bk:'duikou',zx:'zhuanxiang'};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ids=()=>new Set(COLLEGES.map(c=>c.id));
  const get=(k,def)=>{try{return JSON.parse(localStorage.getItem(storeKeys[k])||'null')??def}catch{return def}};
  const savedMajors=a=>window.currentSavedMajors?window.currentSavedMajors(a):a;
  const current=m=>window.currentMajor?window.currentMajor(m):m;
  const list=k=>{
    if(k==='favs'&&typeof getFavs==='function')return getFavs();
    if(k==='compare'&&typeof getCompareList==='function')return getCompareList();
    const v=get(k,[]);return Array.isArray(v)?(k==='rows'?v.map(current).filter(r=>r&&typeof r.name==='string'):v):[]
  };
  const base=()=>({track:'',city:'',interest:'',budget:'',nature:'',preferredExam:'',recent:[],compareHistory:[],majors:[],checked:[],schemes:[],active:'默认方案',remember:true,living:'',housing:'',months:10});
  function state(){
    const s={...base(),...get('state',{})};
    for(const k of ['recent','majors','checked','schemes'])if(!Array.isArray(s[k]))s[k]=[];
    s.compareHistory=s.remember&&Array.isArray(s.compareHistory)?s.compareHistory.filter(g=>Array.isArray(g)&&g.length>=2&&g.length<=4&&g.every(id=>Number.isInteger(id)&&school(id))).slice(0,5):[];
    s.majors=savedMajors(s.majors).filter(m=>typeof m?.name==='string'&&typeof m.code==='string');
    s.schemes=s.schemes.filter(p=>typeof p?.name==='string'&&Array.isArray(p.rows)).map(p=>({...p,rows:p.rows.map(current)}));
    for(const k of ['city','interest','budget','nature','track','preferredExam','active','living','housing'])if(typeof s[k]!=='string')s[k]=base()[k];
    return s;
  }
  const notify=msg=>typeof toast==='function'?toast(msg):alert(msg);
  function commit(changes){
    const backup=new Map();
    try{
      for(const [k,v] of Object.entries(changes)){
        const key=storeKeys[k];if(!key)throw Error();
        backup.set(key,localStorage.getItem(key));
        if(v===null)localStorage.removeItem(key);
        else localStorage.setItem(key,JSON.stringify(v));
      }
      return true;
    }catch{
      try{for(const [k,v] of backup){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}}catch{}
      notify('本机未能保存，请检查浏览器存储权限或剩余空间');return false;
    }
  }
  function update(patch){return commit({state:{...state(),...patch}})}
  function school(id){return COLLEGES.find(c=>c.id===id)}
  function schoolLabel(id){
    const c=school(id);
    return c?esc(c.name)+(c.isDuikouBenke?' · 对口本科':''):'院校记录已调整';
  }
  const majorLink=m=>'major-detail.html?name='+encodeURIComponent(m.name)+'&code='+encodeURIComponent(m.code);
  const eqMajor=(a,b)=>a.name===b.name&&a.code===b.code;
  function rememberSchool(){
    // This page only knows one data shard. Preserve the rest of the profile verbatim.
    const id=Number(new URLSearchParams(location.search).get('id'));
    if(!COLLEGES.some(c=>c.id===id))return;
    const key='anhui_danzhao_student_v1';
    try{
      const s=JSON.parse(localStorage.getItem(key)??'{}');
      if(!s||typeof s!=='object'||Array.isArray(s)||s.remember===false)return;
      const recent=Array.isArray(s.recent)?s.recent:[];
      if(recent[0]===id)return;
      s.recent=[id,...recent.filter(n=>Number.isSafeInteger(n)&&n>0&&n!==id)].slice(0,12);
      localStorage.setItem(key,JSON.stringify(s));
    }catch{/* Leave unavailable or malformed storage untouched. */}
  }
  function bindMajor(){
    const box=document.querySelector('#major-detail-body');
    const params=new URLSearchParams(location.search);
    const matches=majorGroups().filter(g=>g.name===params.get('name')&&(!params.has('code')||g.code===params.get('code')||(params.get('code')===''&&g.name==='电子商务'&&['120801','330701'].includes(g.code))));
    const group=matches.length===1?matches[0]:null;
    if(!box||!group)return;
    const m={name:group.name,code:group.code};
    const el=document.createElement('div');el.className='study-actions';
    el.innerHTML='<button type="button" class="study-button" id="save-major"></button><a href="favorites.html#saved-majors">我的专业 ›</a>';
    box.before(el);const button=el.querySelector('button');
    const sync=()=>{let on=state().majors.some(item=>eqMajor(item,m));button.textContent=on?'已收藏专业':'收藏这个专业';button.setAttribute('aria-pressed',String(on))};
    button.onclick=()=>{
      const saved=state().majors,adding=!saved.some(item=>eqMajor(item,m));
      if(update({majors:adding?[m,...saved]:saved.filter(a=>!eqMajor(a,m))}))sync()
    };
    sync();window.addEventListener('pageshow',sync);window.addEventListener('storage',sync)
  }
  function pathButtons(track){
    return Object.entries(tracks).map(([k,v])=>'<button type="button" data-study-track="'+k+'" aria-pressed="'+(k===track)+'">'+v+'</button>').join('');
  }
  function home(){
    const el=document.getElementById('student-home');if(!el)return;
    const s=state(),t=Object.hasOwn(tracks,s.track)?s.track:'',rows=list('rows'),favs=list('favs');
    const last=s.recent.find(id=>school(id)),cur=rows.filter(r=>r?.from&&r.to>r.from).length;
    const isReturning=t||last||favs.length||rows.length||s.majors.length||s.city||s.interest;
    const sel=el.querySelector(':focus')?.dataset.studyTrack;
    el.innerHTML='<div class="study-row"><h2>'+(isReturning?'我的备考':'按报考通道选校')+'</h2><a href="favorites.html#profile">选校偏好 ›</a></div>'+
      (isReturning?'':'<p class="track-tip">可跳过，选中后再次点击即可取消。</p>')+
      '<div class="study-choices" role="group" aria-label="报考通道，选中后再次点击可取消">'+pathButtons(t)+'</div>'+
      '<div class="study-shortcuts"><a href="college-list.html'+(t?'?category='+route[t]:'')+'">'+(t?tracks[t]+'院校':'全部院校')+' ›</a>'+
      '<a href="major-search.html'+(t?'?track='+t:'')+'">'+(t?tracks[t]+'专业':'全部专业')+' ›</a><a href="favorites.html#matches">匹配推荐 ›</a></div>'+
      (isReturning?'<div class="study-counts"><a href="favorites.html#fav-body">收藏院校 <b>'+favs.length+'</b></a><a href="favorites.html#plan">志愿 <b>'+rows.length+'</b></a><a href="favorites.html#schedule">已排期 <b>'+cur+'/'+rows.length+'</b></a></div>':'')+
      (last?'<a class="study-recent" href="college-detail.html?id='+last+'">上次浏览　'+schoolLabel(last)+' ›</a>':'');
    if(sel)el.querySelector('[data-study-track="'+sel+'"]')?.focus({preventScroll:true});
    el.onclick=e=>{const btn=e.target.closest('[data-study-track]');if(!btn)return;const next=btn.dataset.studyTrack;if(update({track:t===next?'':next}))home()};
  }
  function init(){
    if(typeof COLLEGES==='undefined')return;
    if(page==='college-detail')rememberSchool();
    if(page==='major-detail'&&typeof majorGroups==='function')bindMajor();
    if(page==='index'){home();window.addEventListener('pageshow',home);window.addEventListener('storage',home)}
    if(page==='favorites')personal();
  }
  if(page==='college-detail'&&window.schoolDataReady)window.addEventListener('school-rendered',rememberSchool,{once:true});
  else document.addEventListener('DOMContentLoaded',init);
  // PERSONAL
  const checklist=['核对报名资格、考生号和证件有效期','核对报名信息、缴费状态并留存凭证','查阅目标院校当年章程和报考限制','确认志愿提交结果和校考安排','准备准考证、身份证及学校要求的材料','核对预录取结果和本通道确认规则'];
  const ok=(v)=>{if(!v)throw new Error('invalid archive')};
  function cleanRows(a){
    ok(Array.isArray(a)&&a.length<=3000);
    const seen=new Set();
    return a.map(current).map(w=>{
      const c=school(w.id);
      ok(c&&typeof w.name==='string'&&typeof w.code==='string'&&(c.majors||[]).some(m=>m.name===w.name&&(m.code||'')===w.code));
      const key=JSON.stringify([w.id,w.name,w.code]);ok(!seen.has(key));seen.add(key);
      const result={id:w.id,name:w.name,code:w.code};
      const pair={c,m:c.majors.find(m=>m.name===w.name&&(m.code||'')===w.code)};
      ok(PlanReview.valid(pair,w.path));if(w.path)result.path=w.path;
      for(const key of ['from','to']){
        const v=w[key]??'';
        if(v!==''){
          ok(PlanReview.stamp(v));
          result[key]=v;
        }
      }
      return result
    });
  }
  function cleanArchive(obj){
    const choices=(v,set)=>{ok(set.includes(v));return v};
    function str(s,n){ok(typeof s==='string'&&s.length<=n);return s.trim()}
    function money(v){ok(typeof v==='string'&&/^(?:\d{1,7})?$/.test(v));return v}
    function idList(a,max){ok(Array.isArray(a)&&a.length<=max&&a.every(id=>ids().has(id)));return [...new Set(a)]}
    function label(t){const v=str(t,18);ok(v);return v}
    ok(obj?.kind==='anhui-student-1');
    const p=obj.state,s=base();
    s.active=label(p.active);
    s.remember=choices(p.remember,[true,false]);
    s.track=choices(p.track,['',...Object.keys(tracks)]);
    s.nature=choices(p.nature,['','公办','民办']);
    s.city=choices(p.city,['',...COLLEGES.map(c=>c.city)]);
    s.interest=str(p.interest,32);
    s.preferredExam=choices(p.preferredExam,['','none','yes']);
    s.living=money(p.living);s.housing=money(p.housing);s.budget=money(p.budget);
    ok(Number.isInteger(p.months)&&p.months>=1&&p.months<=12);s.months=p.months;
    s.recent=s.remember?idList(p.recent,12):[];
    if(s.remember&&p.compareHistory!==undefined){
      ok(Array.isArray(p.compareHistory)&&p.compareHistory.length<=5);
      s.compareHistory=p.compareHistory.map(g=>{const group=idList(g,4);ok(group.length>=2);return group});
    }
    ok(Array.isArray(p.checked)&&p.checked.every(n=>Number.isInteger(n)&&n>=0&&n<checklist.length));s.checked=[...new Set(p.checked)];
    const pool=new Set(majorGroups().map(m=>JSON.stringify([m.name,m.code])));
    ok(Array.isArray(p.majors)&&p.majors.length<=3000);
    s.majors=savedMajors(p.majors).map(m=>{ok(pool.has(JSON.stringify([m.name,m.code])));return {name:m.name,code:m.code}});
    ok(Array.isArray(p.schemes)&&p.schemes.length<12);
    const names=new Set([s.active]);
    s.schemes=p.schemes.map(plan=>{const name=label(plan.name);ok(!names.has(name));names.add(name);return {name,rows:cleanRows(plan.rows)}});
    return {state:s,rows:cleanRows(obj.rows),favs:idList(obj.favs,300),compare:idList(obj.compare,4)};
  }
  function download(name,obj){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}));a.download=name;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
  function personal(){
    const pane=document.getElementById('student-space');if(!pane)return;
    const q=id=>document.getElementById(id);
    const cityList=[...new Set(COLLEGES.map(c=>c.city).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-CN'));
    const form=q('study-profile');
    const currentCity=form.elements.city.value;
    if(Array.from(form.elements.city.options||[]).slice(1).map(o=>o.value).join()!==cityList.join()){
      form.elements.city.length=1;
      for(const name of cityList)form.elements.city.add(new Option(name,name));
      form.elements.city.value=currentCity;
    }
    function restore(input,value){
      if(!input.dataset.pendingEdit)input.value=value;
    }
    function saved(panel){
      for(const el of panel.elements)delete el.dataset.pendingEdit;
    }
    for(const panel of [form,q('cost-form')])panel.addEventListener('input',e=>{
      e.target.dataset.pendingEdit='1';
      if(panel.id==='cost-form')budget();
    });
    let compare,peer,out;
    function schemePanel(s,rows){
      q('scheme-tip').textContent=s.schemes.length?'切换后，新加入的志愿保存在当前方案。各方案共用选校偏好和收藏。':'新志愿会加入当前方案。复制一套，调整志愿后即可对比。各方案共用选校偏好和收藏。';
      if(!s.schemes.length){
        compare?.remove();compare=peer=out=null;return;
      }
      if(!compare){
        compare=document.createElement('details');compare.id='scheme-compare';
        compare.innerHTML='<summary>对比两套方案</summary><label>与当前方案对比<select aria-label="选择对比方案"></select></label><div class="sc-result"></div>';
        peer=compare.querySelector('select');out=compare.querySelector('.sc-result');
        q('schemes').append(compare);
        compare.ontoggle=peer.onchange=()=>renderComparison();
      }
      const before=peer.value;
      peer.replaceChildren(...s.schemes.map(p=>new Option(p.name,p.name)));
      if(s.schemes.some(p=>p.name===before))peer.value=before;
      if(compare.open)renderComparison(s,rows);
    }
    function renderComparison(s=state(),rows=list('rows')){
      if(!compare?.open)return;
      const other=s.schemes.find(p=>p.name===peer.value);
      if(!other){out.textContent='方案有变，请重新选择。';return}
      if(!rows.length&&!other.rows.length){out.textContent='两套方案都是空的，先加入感兴趣的专业。';return}
      if(other.rows.some(x=>!x||typeof x.name!=='string')){out.textContent='这套方案的记录不完整，请检查本机备份。';return}
      const {l,r,groups}=PlanReview.comparePlans(rows,other.rows,s.budget);
      const metric=(title,value,warning=()=>false)=>'<tr><th scope="row">'+title+'</th>'+[l,r].map(v=>'<td'+(warning(v)?' class="sc-warn"':'')+'>'+value(v)+'</td>').join('')+'</tr>';
      const optional=(name,fn,warn)=>fn(l)||fn(r)?metric(name,fn,warn):'';
      const capped=s.budget!=='';
      const common=groups[0].length+groups[3].length;
      out.innerHTML='<table><caption>两套方案共有 '+common+' 项志愿</caption><thead><tr><th scope="col">核对项</th><th scope="col">当前<b>'+esc(s.active)+'</b></th><th scope="col">对比<b>'+esc(other.name)+'</b></th></tr></thead><tbody>'+
        metric('志愿数',v=>v.items.length)+metric('普通高职',v=>v.a.regular+' 所',v=>v.a.regular>3)+
        optional('对口本科',v=>v.a.b,v=>v.a.b>1)+(l.a.area||r.a.area?metric('老区专项',v=>v.a.area+' 所',v=>v.a.area>3):'')+
        optional('通道待核',v=>v.a.unknown.length,n=>n.a.unknown.length)+
        metric('时间重叠',v=>v.clashes,v=>v.clashes)+metric('时间未排妥',v=>v.missing)+
        (capped?metric('学费超限',v=>v.over,v=>v.over):'')+optional('金额待核',v=>v.pending)+optional('有条件免学费',v=>v.waiver)+
        '</tbody></table><p>时间重叠按涉及的志愿数统计，同场考试请自行核对。'+
        (capped?'按每年 '+esc(s.budget)+' 元上限逐项比较。':'可在<a href="#profile">选校偏好</a>设置学费上限。')+
        '通道和学费参考 2026 年计划。</p>';
      const warnings=[l,r].map((v,i)=>v.a.warn.length?'<b>'+(i?'对比':'当前')+'方案</b>'+v.a.warn.map(t=>'<p>'+esc(t)+'</p>').join(''):'').join('');
      if(warnings)out.insertAdjacentHTML('beforeend','<details><summary>查看填报提醒 · '+(l.a.warn.length+r.a.warn.length)+' 条</summary>'+warnings+'</details>');
      const entry=(z,title)=>{
        const time=t=>t?esc(String(t).replace('T',' ')):'待填';
        const {from,to}=z.w;
        const span=from||to?time(from)+' 至 '+(from&&to&&from.slice(0,10)===to.slice(0,10)?time(to.slice(11)):time(to)):'时间未填';
        return '<div><b>'+title+' · 第 '+(z.i+1)+' 项</b>　'+esc(z.path)+'<br>'+span+(z.alert?'<br><span class="sc-warn">'+esc(z.alert)+'</span>':'')+'</div>';
      };
      const card=({x,y,diff})=>{
        const z=x||y;
        return '<article><strong>'+esc(z.school)+' · '+esc(z.w.name)+'</strong><div>'+esc(z.fee)+(z.cost==='over'?' <span class="sc-warn">超出上限</span>':'')+'</div>'+
          (diff?.length?'<em>'+diff.join('、')+'不同</em>':'')+
          (x?entry(x,y&&!diff.length?'两套':'当前'):'')+(y&&(!x||diff.length)?entry(y,'对比'):'')+
          (x?'<a href="#wish-'+x.i+'">查看当前志愿 ›</a>':'')+'</article>';
      };
      const headings=['两套都有，安排不同','仅当前方案','仅对比方案','两套安排一致'];
      let first=true;
      groups.forEach((group,i)=>{
        if(!group.length)return;
        const block=document.createElement('details');
        block.innerHTML='<summary>'+headings[i]+' · '+group.length+' 项</summary><div></div>';
        const list=block.lastChild;let shown=0;
        const more=document.createElement('button');more.type='button';more.textContent='继续查看';
        const append=()=>{
          list.insertAdjacentHTML('beforeend',group.slice(shown,shown+8).map(card).join(''));
          shown+=8;if(shown<group.length)block.append(more);else more.remove();
        };
        more.onclick=append;block.ontoggle=()=>{if(block.open&&!shown)append()};
        if(first){block.open=true;first=false;append()}
        out.append(block);
      });
    }


    function refresh(){
      const s=state(),rows=list('rows');
      for(const key of ['city','interest','budget','nature','track','preferredExam'])restore(form.elements[key],s[key]);
      q('plan-selector').innerHTML=[s.active,...s.schemes.map(p=>p.name)].map((label,i)=>'<option value="'+i+'">'+esc(label)+'</option>').join('');
      q('plan-remove').disabled=!s.schemes.length;
      schemePanel(s,rows);
      q('remember-history').checked=s.remember;
      q('recent-schools').innerHTML=s.recent.map(id=>'<a href="college-detail.html?id='+Number(id)+'">'+schoolLabel(id)+' ›</a>').join('')||'<p>还没有最近浏览的院校。</p>';
      q('saved-major-links').innerHTML=s.majors.map((m,i)=>'<div class="study-row"><a href="'+majorLink(m)+'">'+esc(m.name)+' · '+esc(m.code)+' ›</a><button type="button" data-unstar="'+i+'">移除</button></div>').join('')||'<a href="major-search.html">在专业详情中收藏感兴趣的专业 ›</a>';
      q('steps').innerHTML=checklist.map((t,i)=>'<label><input type="checkbox" data-step="'+i+'" '+(s.checked.includes(i)?'checked':'')+'>'+t+'</label>').join('');
      q('done-count').textContent=s.checked.length+' / '+checklist.length;
      q('personal-track').textContent=(tracks[s.track]||'选择报考通道')+' ›';
      q('personal-count').textContent=rows.length+' 项志愿 · '+list('favs').length+' 个院校收藏';
      q('recent-compare').innerHTML=list('compare').length?'<a href="compare.html">正在对比　'+list('compare').map(schoolLabel).join('、')+' ›</a>':'<a href="compare.html">选择院校对比 ›</a>';
      if(s.compareHistory.length){
        const box=q('recent-compare');
        box.insertAdjacentHTML('beforeend','<p>最近查看的对比</p>'+s.compareHistory.map(g=>'<a href="compare.html?ids='+g.join(',')+'">'+g.map(schoolLabel).join('、')+' ›</a>').join(''));
      }
      for(const k of ['living','housing','months'])restore(q('cost-'+k),s[k]);
      schedule();matches();budget();
    }
    function schedule(){
      const rows=list('rows'),{dates,alerts}=PlanReview.schedule(rows);
      const missing=rows.length-dates.length;
      const link=q('personal-next'),s=state();
      const flagged=alerts.filter(Boolean).length;
      const now=new Date(Date.now()+8*3600000).toISOString().slice(0,16);
      const upcoming=dates.find(w=>w.to>now);
      const next=(href,text)=>{link.href=href;link.textContent=text+' ›'};
      if(flagged)next('#schedule',flagged+' 项校考时间需核对');
      else if(upcoming)next('#schedule',(upcoming.from<=now?'进行中':'下一场')+' · '+upcoming.from.slice(5).replace('T',' ')+' '+(school(upcoming.id)?.name||'校考'));
      else if(rows.length)next('#plan',s.active+' · '+(missing?missing+' 项校考待排期':'查看志愿清单'));
      else if(s.track||s.interest||s.budget||s.city||s.nature||s.preferredExam)next('#matches','按已选条件查看匹配专业');
      else next('major-search.html','从专业库添加第一项志愿');
      q('calendar-save').disabled=!dates.length;
      q('my-exams').innerHTML=dates.map(w=>{
        return '<a href="#wish-'+w.i+'"><b>'+PlanReview.dateLabel(w)+'</b><br>'+schoolLabel(w.id)+' · '+esc(w.name)+(alerts[w.i]?'<strong class="study-alert"> '+esc(alerts[w.i])+'</strong>':'')+'</a>'
      }).join('')+rows.map((w,i)=>alerts[i]&&(!w.from||!w.to||w.from>=w.to||!PlanReview.stamp(w.from)||!PlanReview.stamp(w.to))?'<a href="#wish-'+i+'">第 '+(i+1)+' 项 · '+esc(w.name)+'<strong class="study-alert">'+esc(alerts[i])+' ›</strong></a>':'').join('')+(missing?'<a href="#plan">'+missing+' 项时间待补全或需更正 ›</a>':'')+(!rows.length?'<p>加入志愿并填写校考时间后，按时间顺序显示。</p>':'');
    }
    q('calendar-save').onclick=()=>{
      const rows=list('rows'),{dates,alerts}=PlanReview.schedule(rows);
      const find=w=>{const c=school(w.id);return c&&!c.stoppedEnrollment&&c.majors.some(m=>m.name===w.name&&(m.code||'')===w.code)?{c}:null};
      const valid=dates.filter(find);
      if(!valid.length)return notify('请先核对专业和考试起止时间');
      const warnings=valid.filter(t=>alerts[t.i]).length;
      const skipped=rows.length-valid.length;
      if((warnings||skipped)&&!confirm('导出 '+valid.length+' 项校考，其中 '+warnings+' 项存在日期或时间冲突提醒，另有 '+skipped+' 项资料不全将跳过。继续导出？'))return;
      const link=document.createElement('a');link.download='安徽单招-校考安排.ics';
      link.href=URL.createObjectURL(new Blob([PlanReview.calendar(valid,find)],{type:'text/calendar;charset=utf-8'}));
      document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
    };
    function budget(){
      if(q('cost-form').querySelector('[data-pending-edit]')){q('cost-output').textContent='费用已修改，请计算并保存。';return}
      const s=state(),rows=list('rows'),fixed=Number(s.housing)+Number(s.living)*s.months;
      q('cost-output').innerHTML=s.living===''||s.housing===''?'<p>填入生活费和住宿费后计算。没有该项支出请填 0。</p>':
        '<b>不含学费约 '+fixed.toLocaleString('zh-CN')+' 元/学年</b>'+rows.map(w=>{
          const m=school(w.id)?.majors?.find(m=>eqMajor({name:m.name,code:m.code||''},w));
          return '<p>'+schoolLabel(w.id)+' · '+esc(w.name)+'<br>'+(waivedTuition(m)?'符合免学费条件时约 '+fixed.toLocaleString('zh-CN')+' 元':Number.isFinite(m?.fee)&&m.fee>0?'计入参考学费后约 '+(fixed+m.fee).toLocaleString('zh-CN')+' 元':'学费待核，暂不估算合计')+'</p>'
        }).join('')
    }
    const admissionCheck=PlanReview.admissionCheck;
    function reason(s,c,m,count,path=''){
      const why=[];
      if(s.track)why.push(tracks[s.track]+'有 '+count+' 个计划名额');
      if(s.city)why.push('院校所在市为'+c.city);
      if(s.nature)why.push(c.nature+'院校');
      if(s.interest){
        const kw=s.interest.trim().toLowerCase();
        const field=[[m.name,'专业名'],[m.code,'专业代码'],[m.categoryText,'专业类别'],[getMajorCategoryName(m.category),'专业大类'],[c.name,'校名']].find(([v])=>String(v||'').toLowerCase().includes(kw));
        if(field)why.push(field[1]+'匹配“'+s.interest+'”');
      }
      if(s.budget)why.push('参考学费在 '+s.budget+' 元以内');
      if(s.preferredExam&&!why.length)why.push(admissionCheck(c,m,s.track,path).exam);
      const urls=[c.interview?.source,c.id===21&&c.interview?.extra].filter(u=>u&&/^https:\/\//.test(u));
      const links=urls.map((u,i)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(u)+'">'+(urls.length>1?(i?'原商贸':'原机电'):'')+'2026 年章程 ↗</a>').join('　');
      return '<p><b>匹配理由</b>　'+esc(why.join('，'))+'。</p><p>'+links+'</p>';
    }
    const panel=q('matches'),reportHost=q('suggested');
    const files=window.studyFiles;
    let pending=false,failed=false,undo=null;
    function enableReport(){
      if(!files||pending||!panel.open||files.ready)return;
      pending=true;failed=false;
      files.load().then(ok=>{pending=false;failed=!ok;matches()});
    }
    const keys=['track','city','nature','budget','preferredExam','interest'];
    const samePreferences=(a,b)=>keys.every(k=>a[k]===b[k]);
    function edit(field,value,previous,title){
      if(!samePreferences(previous,state())||form.querySelector('[data-pending-edit]')){
        notify('偏好已有修改，请先确认当前条件');return;
      }
      if(!update({[field]:value}))return;
      clearTimeout(refreshTimer);
      undo=title?{field,old:previous[field],now:state(),title}:null;
      refresh();
      panel.scrollIntoView({block:'start'});
      const next=undo?q('mr-undo')?.querySelector('button'):panel.querySelector('summary');
      next?.focus({preventScroll:true});
    }
    function undoMessage(s){
      q('mr-undo')?.remove();
      if(!undo)return;
      if(!samePreferences(undo.now,s)){undo=null;return}
      const {field,old,now,title}=undo;
      const box=document.createElement('div'),btn=document.createElement('button');
      box.id='mr-undo';box.setAttribute('role','status');
      box.append('偏好已保存 · '+title);
      btn.type='button';btn.textContent='撤销';btn.onclick=()=>edit(field,old,now);
      box.append(btn);reportHost.before(box);
    }
    panel.addEventListener('toggle',()=>{if(panel.open)matches()});
    function matches(){
      const s=state(),host=q('suggested'),track=tracks[s.track],opts={kw:s.interest,track:s.track,city:s.city,nature:s.nature,fee:s.budget,exam:s.preferredExam};
      undoMessage(s);
      const filters=Object.entries(opts).filter(([,v])=>v);
      const url='major-search.html#my-preferences';
      const terms=[track,s.city,s.nature,s.interest,s.budget?'学费上限 '+s.budget+' 元':'',s.preferredExam==='none'?'普通报考无面试':s.preferredExam==='yes'?'有面试安排':''].filter(Boolean);
      panel.classList.remove('has-report');
      window.MatchReport?.resetTrack(s.track);
      if(!filters.length){host.innerHTML='<p>选择报考通道或想读的专业，查看匹配理由。</p><a href="#profile">设置选校偏好 ›</a>';return}
      const groups=majorGroups(opts);
      if(files?.ready&&window.MatchReport&&!failed&&!pending){
        if(!groups.length&&panel.open){
          panel.classList.add('has-report');
          window.MatchReport.alternatives({host,s,terms,opts,esc,admissionCheck,majorGroups,annualFee,budgetTuition,waivedTuition,schoolLabel,track,apply:(field,value,title)=>edit(field,value,s,title)});
          return;
        }
      }
      if(groups.length&&files?.ready&&window.MatchReport&&!failed&&!pending){
        panel.classList.add('has-report');
        window.MatchReport.show({host,s,track,terms,groups,reason,admissionCheck,esc,schoolLabel,majorLink,specialBreakdown,wishButton,annualFee,waivedTuition,budgetTuition,asset:files.asset,favs:list('favs'),url});
        return;
      }
      const records=groups.flatMap(g=>g.schools).sort((a,b)=>Number(b.m.name===s.interest)-Number(a.m.name===s.interest)||b.count-a.count||budgetTuition(a.m)-budgetTuition(b.m)||a.c.id-b.c.id);
      const seen=new Set(),picks=records.filter(({c})=>!seen.has(c.id)&&seen.add(c.id)).slice(0,6);
      host.innerHTML='<p>'+esc(terms.join(' · '))+'</p>'+
        (groups.length?'<b>'+groups.length+' 个专业 · '+seen.size+' 条院校记录</b>':'<p>没有匹配项，请放宽条件或换个关键词。不会自动放宽你的要求。</p>')+
        picks.map(({m,c,count})=>'<article><a href="college-detail.html?id='+c.id+'">'+schoolLabel(c.id)+' ›</a><p>'+esc(c.city)+' · '+esc(c.nature)+' · '+(c.isDuikouBenke?'对口本科':'分类考试')+'</p><a href="'+majorLink({name:m.name,code:m.code||''})+'">'+esc(m.name)+' ›</a><p>'+(track||'该专业合计')+' '+count+' 人 · '+(waivedTuition(m)?annualFee(m)+'（限条件）':m.fee>0?'参考学费 '+m.fee+' 元/年':'学费待核')+'</p>'+(s.track==='zx'?specialBreakdown(m):'')+'<p>'+esc(admissionCheck(c,m,s.track).summary).replaceAll('\n','<br>')+'</p>'+reason(s,c,m,count)+wishButton(c,m,s.track)+'</article>').join('')+
        '<a href="'+esc(url)+'">查看全部匹配与报考限制 ›</a>';
      if(failed){const btn=document.createElement('button');btn.type='button';btn.textContent='高级报告加载失败，重试';btn.onclick=()=>{btn.remove();files.retry();enableReport()};host.prepend(btn)}
      else enableReport();
    }
    function switchPlan(kind,index){
      const s=state(),rows=list('rows');
      if(kind==='add'||kind==='duplicate'||kind==='rename'){
        if(kind!=='rename'&&s.schemes.length>=11)return notify('最多保存 12 套方案，请先整理已有方案');
        const label=prompt('输入方案名称，最多 18 个字',kind==='rename'?s.active:'')?.trim();
        if(!label)return;
        if(label.length>18||s.schemes.some(p=>p.name===label)||(kind!=='rename'&&s.active===label))return notify('名称过长或重复');
        if(kind!=='rename')s.schemes.unshift({name:s.active,rows});
        s.active=label;
        if(commit({state:s,rows:kind==='add'?[]:rows}))location.reload();return;
      }
      const plan=s.schemes[index];if(!plan)return;
      if(kind==='delete'&&!confirm('确认删除「'+s.active+'」及其中 '+rows.length+' 项志愿？'))return;
      s.schemes.splice(index,1);
      if(kind!=='delete')s.schemes.unshift({name:s.active,rows});
      s.active=plan.name;
      if(commit({state:s,rows:plan.rows}))location.reload();
    }
    const note=q('preference-note');
    let refreshTimer;
    function autoSave(control){
      if(!control.name||!control.validity.valid){
        note.textContent='请检查输入格式，未保存此次修改。';return;
      }
      const value=control.value.trim();
      if(update({[control.name]:value})){
        delete control.dataset.pendingEdit;
        if(control.name==='budget'&&compare?.open)renderComparison();
        note.textContent='选校偏好已自动保存在本机。';
        undo=null;q('mr-undo')?.remove();clearTimeout(refreshTimer);refreshTimer=setTimeout(matches,200);
      }else note.textContent='无法自动保存，请检查浏览器存储权限。';
    }
    form.addEventListener('input',e=>{if(!e.isComposing)autoSave(e.target)});
    form.addEventListener('compositionend',e=>autoSave(e.target));
    form.onsubmit=e=>{
      e.preventDefault();const patch=Object.fromEntries(new FormData(form));
      patch.interest=patch.interest.trim();
      if(update(patch)){clearTimeout(refreshTimer);saved(form);refresh();q('matches').open=true;location.hash='matches';q('matches').scrollIntoView({block:'start'});notify('选校偏好已保存在本机')}
    };
    q('forget-preferences').onclick=()=>{if(update({city:'',interest:'',budget:'',track:'',nature:'',preferredExam:''})){saved(form);note.textContent='已清除选校偏好。';refresh()}};
    q('plan-selector').onchange=e=>switchPlan('select',Number(e.target.value)-1);
    pane.addEventListener('click',e=>{
      const btn=e.target.closest('button');if(!btn)return;
      if(btn.dataset.scheme)switchPlan(btn.dataset.scheme,0);
      if(btn.dataset.unstar!==undefined){const s=state();s.majors.splice(Number(btn.dataset.unstar),1);if(update({majors:s.majors}))refresh()}
    });
    q('steps').onchange=()=>{const checked=[...q('steps').querySelectorAll(':checked')].map(el=>+el.dataset.step);if(update({checked}))q('done-count').textContent=checked.length+' / '+checklist.length};
    q('remember-history').onchange=e=>{if(update({remember:e.target.checked,recent:e.target.checked?state().recent:[],compareHistory:e.target.checked?state().compareHistory:[]}))refresh()};
    q('clear-history').onclick=()=>{if(update({recent:[],compareHistory:[]}))refresh()};
    q('remove-personal').onclick=()=>{
      if(!confirm('删除本站保存在这个浏览器中的全部方案、收藏、对比、偏好和浏览记录？建议先导出完整备份。'))return;
      if(commit(Object.fromEntries(Object.keys(storeKeys).map(k=>[k,null]))))location.reload()
    };
    q('full-export').onclick=()=>download('安徽单招-个人档案.json',{kind:'anhui-student-1',state:state(),rows:list('rows'),favs:list('favs'),compare:list('compare')});
    q('full-import').onchange=async e=>{
      const input=e.target,file=input.files[0];input.value='';if(!file)return;
      try{
        ok(file.size<=8*1024*1024);const obj=JSON.parse(await file.text());
        if(obj.kind==='anhui-plan-v2'){notify('旧版清单请在下方「导入备份」合并');location.hash='plan';return}
        const data=cleanArchive(obj);
        if(confirm('恢复 '+(1+data.state.schemes.length)+' 套方案和 '+data.favs.length+' 条院校收藏？将覆盖本机档案，请先备份。')&&commit(data))location.reload();
      }catch{notify('备份无效或院校资料已变更，本机档案未改动')}
    };
    q('cost-form').onsubmit=e=>{
      e.preventDefault();const patch=Object.fromEntries(new FormData(e.target));patch.months=Number(patch.months);if(update(patch)){saved(e.target);budget()}
    };
    q('report-print').onclick=()=>{
      document.body.classList.add('printing-matches');
      window.print();
    };
    window.addEventListener('afterprint',()=>document.body.classList.remove('printing-matches'));
    function counts(){q('personal-count').textContent=list('rows').length+' 项志愿 · '+list('favs').length+' 个院校收藏'}
    window.addEventListener('study-favs',counts);
    window.addEventListener('storage',e=>{if(e.key===storeKeys.favs||!e.key)renderFavorites();if(Object.values(storeKeys).includes(e.key)||!e.key)refresh()});
    function reveal(){
      const target=document.getElementById(location.hash.slice(1));
      if(target&&target.matches('details.study-panel')){
        target.open=true;requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
      }
    }
    pane.addEventListener('click',e=>{const a=e.target.closest('a');if(a?.hash&&a.hash===location.hash)reveal()});
    window.addEventListener('hashchange',reveal);reveal();
    window.addEventListener('pageshow',e=>{if(e.persisted){renderFavorites();refresh()}});
    window.addEventListener('study-rows',()=>{schedule();budget();counts();if(compare?.open)renderComparison()});
    refresh();
    window.studyReady?.();
    for(const el of form.querySelectorAll('[data-pending-edit]'))autoSave(el);
  }
})();

