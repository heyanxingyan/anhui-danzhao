(function(){
  const key='anhui_danzhao_wishes_v2',x=v=>String(v??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  // Older drafts used a misleading qualifier for the 39 + 58 order-training seats.
  const oldLabel='机电一体化技术（高职专业学院）',newLabel='机电一体化技术（市域产教联合体定向委培）';
  window.currentMajor=m=>m?.name===oldLabel&&m.code==='460301'&&(m.id===undefined||m.id===37)?{...m,name:newLabel}:m;
  if(document.body?.dataset?.page==='major-detail'){
    const query=new URLSearchParams(location.search);
    if(query.get('name')===oldLabel&&(!query.has('code')||query.get('code')==='460301')){
      query.set('name',newLabel);history.replaceState(history.state,'',location.pathname+'?'+query+location.hash);
    }
  }
  const read=()=>{try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a.map(window.currentMajor).filter(r=>r&&typeof r.name==='string'):[]}catch{return []}};
  const match=(a,b)=>a.id===b.id&&a.name===b.name&&a.code===b.code;
  function find(w){
    const c=COLLEGES.find(c=>c.id===w.id&&!c.stoppedEnrollment);
    const m=c?.majors?.find(m=>m.name===w.name&&(m.code||'')===w.code);
    return m?{c,m}:null;
  }
  function store(rows){
    try{localStorage.setItem(key,JSON.stringify(rows));window.dispatchEvent(new Event('study-rows'));return true}
    catch{toast('浏览器未能保存，请检查本地存储设置');return false}
  }
  function buttonData(btn){
    const row={id:+btn.dataset.wish,name:btn.dataset.name,code:btn.dataset.code};
    if(["gz","zz","bk"].includes(btn.dataset.path))row.path=btn.dataset.path;
    if(btn.dataset.path==="zx"){
      const m=find(row)?.m;
      const paths=[['area',m?.plan2026RevolutionaryArea],['veteran',m?.plan2026RetiredMilitary],['rural',m?.plan2026RuralDoctor]].filter(t=>t[1]>0);
      if(paths.length===1)row.path=paths[0][0];
    }
    return row;
  }
  function sync(){
    const rows=read();
    document.querySelectorAll('[data-wish]').forEach(btn=>{
      const on=rows.some(w=>match(w,buttonData(btn)));
      btn.textContent=on?'已加入 · 查看清单':'＋ 加入志愿';
      btn.setAttribute('aria-pressed',String(on));
    });
  }
  window.wishButton=(c,m,track)=>`<button data-path="${x(track)}" data-wish="${c.id}" data-name="${x(m.name)}" data-code="${x(m.code)}" type="button">${read().some(w=>match(w,{id:c.id,name:m.name,code:m.code||''}))?'已加入 · 查看清单':'＋ 加入志愿'}</button>`;
  document.addEventListener('click',e=>{
    const btn=e.target.closest('[data-wish]');
    if(!btn)return;
    const item=buttonData(btn),rows=read();
    if(rows.some(w=>match(w,item))){location.href='favorites.html#plan';return}
    if(!find(item))return;
    if(store([...rows,item])){sync();toast('已添加，可在「我的」整理志愿')}
  });
  function dashboard(){
    const el=document.getElementById('plan');
    if(!el)return;
    const rows=read(),{alerts}=PlanReview.schedule(rows);
    el.innerHTML=`<div class="passport"><span>2027 备考 · 本机保存</span><h1>我的志愿清单 <small>${rows.length} 项</small></h1><p>仅供备忘，不会提交给招生系统。<a class="to-schemes" href="#schemes">切换方案 ↑</a></p><div id="plan-review" aria-live="polite">${PlanReview.panel(rows,find)}</div>${PlanReview.guide()}<a href="major-search.html">＋ 继续选专业</a> <a href="timeline.html">报考日历 ›</a></div>
    <div class="my-actions plan-tools">${rows.length?'<button type="button" id="print-plan">打印清单</button>':''}<button id="export-plan">导出备份</button><label class="file-choice">导入备份<input type="file" accept=".json,application/json" id="import-plan"></label></div><p class="plan-backup-note">此处只备份当前方案和院校收藏，可在<a href="#my-data">本机数据</a>中导出全部档案。</p>
    ${rows.length?'<p class="major-info">通道、学费和面试参考 2026 年计划。按准考证填写北京时间，填全后检查冲突。<a href="#schedule">查看校考日程 ›</a></p>':''}
    ${rows.map((w,i)=>{
      const pair=find(w);
      return `<article class="wish" tabindex="-1" id="wish-${i}" data-i="${i}"><small>意向 ${i+1}　${pair?.c.isDuikouBenke?'对口本科':'分类考试'}</small>
      <h3>${pair?`<a href="college-detail.html?id=${w.id}">${x(pair.c.name)} ›</a>`:'计划有变，请重新确认'}</h3>
      <b>${x(w.name)}</b>　${pair?annualFee(pair.m):''}
      <p>院校面试提示　${x(pair?.c.interview?.content||"请核对当年章程")}</p>${pair&&majorNotice(pair.m)?`<p class="offer-warn">${x(pair.m.note)}</p>`:''}
      ${PlanReview.selector(pair,w,i)}
      <div class="exam-dates">${['from','to'].map((k,n)=>`<label>${n?'结束':'开始'}时间<input type="datetime-local" data-time="${k}" value="${x(w[k])}"></label>`).join('')}</div>
      <p role="status" class="clash">${alerts[i]||''}</p>
      <div class="my-actions"><button aria-label="上移第 ${i+1} 项" data-move="-1" ${i?'':'disabled'}>上移</button><button aria-label="下移第 ${i+1} 项" data-move="1" ${i+1<rows.length?'':'disabled'}>下移</button><button aria-label="移除第 ${i+1} 项" data-drop>移除</button></div></article>`;
    }).join('')}<h2 class="section-title">我的收藏</h2>`;
    el.onchange=async e=>{
      const input=e.target;
      if(input.matches("select[data-path]")){
        const pos=+input.closest("article").dataset.i,w=rows[pos];
        if(!PlanReview.valid(find(w),input.value||undefined))return;
        const next=rows.slice(),n=next[pos]={...w};
        if(input.value)n.path=input.value;else delete n.path;
        if(!store(next)){dashboard();return}
        rows[pos]=n;
        document.getElementById("plan-review").innerHTML=PlanReview.panel(rows,find);
      }else if(input.dataset.time){
        const i=+input.closest('article').dataset.i;
        const old=rows[i][input.dataset.time];
        if(input.value&&!PlanReview.stamp(input.value)){input.value=old||'';toast('请填写完整的日期和时间');return}
        rows[i][input.dataset.time]=input.value;
        if(!store(rows)){rows[i][input.dataset.time]=old;input.value=old||'';return}
        const warn=PlanReview.schedule(rows).alerts;
        el.querySelectorAll('.clash').forEach((p,i)=>p.textContent=warn[i]||'');
      }else if(input.id==='import-plan'&&input.files.length){
        try{
          const f=input.files[0];input.value='';if(f.size>1000000)throw Error();
          const obj=JSON.parse(await f.text());
          if(obj.kind==='anhui-student-1'){toast('完整档案请在「本机数据」中恢复');location.hash='my-data';return}
          if(obj.kind!=='anhui-plan-v2'||!Array.isArray(obj.rows)||obj.rows.length>3000||!Array.isArray(obj.favs))throw Error();
          if(obj.favs.length>300||obj.favs.some(id=>!COLLEGES.some(c=>c.id===id)))throw Error();
          const next=rows.slice();
          for(const original of obj.rows){
            const w=window.currentMajor(original);
            const pair=find(w);
            if(!pair||!PlanReview.valid(pair,w.path)||[w.from,w.to].some(t=>t!==undefined&&t!==''&&!PlanReview.stamp(t)))throw Error();
            if(!next.some(a=>match(a,w)))next.push({id:w.id,name:w.name,code:w.code,from:w.from||'',to:w.to||'',...(w.path?{path:w.path}:{})});
          }
          const favs=[...new Set([...getFavs(),...obj.favs.filter(id=>COLLEGES.some(c=>c.id===id))])];
          if(!confirm(`合并导入 ${next.length-rows.length} 项志愿，保留本机已有记录和时间？`))return;
          const oldFavs=localStorage.getItem('anhui_danzhao_favs');
          localStorage.setItem('anhui_danzhao_favs',JSON.stringify(favs));
          if(store(next)){renderFavorites();dashboard();toast('已合并')}
          else if(oldFavs===null)localStorage.removeItem('anhui_danzhao_favs');
          else localStorage.setItem('anhui_danzhao_favs',oldFavs);
        }catch{toast('文件格式或专业信息不匹配，请检查备份')}
      }
    };
    el.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.id==='print-plan'){PlanReview.print(rows,find);return}
      if(b.id==='export-plan'){
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([JSON.stringify({kind:'anhui-plan-v2',rows,favs:getFavs()})],{type:'application/json'}));
        a.download='安徽单招志愿备份.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return;
      }
      const i=+b.closest('article').dataset.i;
      let pos=i;
      if(b.hasAttribute('data-drop')){
        if(!confirm('从本机志愿清单移除此项？'))return;
        rows.splice(i,1);pos=Math.min(i,rows.length-1);
      }else{
        pos=i+Number(b.dataset.move);
        if(!(pos>=0&&pos<rows.length))return;
        [rows[i],rows[pos]]=[rows[pos],rows[i]];
      }
      const saved=store(rows);dashboard();
      if(!saved)return;
      const item=document.getElementById('wish-'+pos);
      const again=item?.querySelector('[data-move="'+b.dataset.move+'"]:not(:disabled)');
      const target=again||item||el.querySelector('a');
      if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})}
    };
  }
  function cities(){
    const box=document.querySelector('#city-board');if(!box)return;
    const select=document.querySelector('[data-filter=city]');
    const layout=['','淮北','宿州','','亳州','','蚌埠','','阜阳','淮南','','滁州','六安','合肥','','马鞍山','','','芜湖','','安庆','铜陵','','宣城','','池州','黄山',''];
    box.innerHTML=layout.map(city=>city?`<button data-city="${city}">${city}<small>${COLLEGES.filter(c=>c.city===city&&!c.stoppedEnrollment).length} 条</small></button>`:'<i></i>').join('');
    box.onclick=e=>{
      const btn=e.target.closest('button');if(!btn)return;
      select.value=btn.dataset.city;select.dispatchEvent(new Event('input',{bubbles:true}));
      box.parentElement.open=false;document.getElementById('major-controls').scrollIntoView({block:'start'});
    };
    if(getQuery('map'))box.parentElement.open=true;
  }
  window.addEventListener('study-rows',()=>{sync();if(document.getElementById('plan'))queueMicrotask(()=>{if(document.querySelectorAll('#plan .wish').length!==read().length)dashboard()})});
  document.addEventListener('DOMContentLoaded',()=>{dashboard();cities()});
  window.addEventListener('pageshow',()=>{sync();dashboard()});
  window.addEventListener('storage',e=>{if(e.key===key||!e.key){sync();dashboard()}});
})();
