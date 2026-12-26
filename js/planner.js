(function(){
  const key='anhui_danzhao_wishes_v2',x=v=>String(v??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const read=()=>{try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a:[]}catch{return []}};
  const match=(a,b)=>a.id===b.id&&a.name===b.name&&a.code===b.code;
  function find(w){
    const c=COLLEGES.find(c=>c.id===w.id&&!c.stoppedEnrollment);
    const m=c?.majors.find(m=>m.name===w.name&&(m.code||'')===w.code);
    return m?{c,m}:null;
  }
  function store(rows){
    try{localStorage.setItem(key,JSON.stringify(rows));return true}
    catch{toast('浏览器未能保存，请检查本地存储设置');return false}
  }
  function buttonData(btn){return {id:+btn.dataset.wish,name:btn.dataset.name,code:btn.dataset.code}}
  function sync(){
    const rows=read();
    document.querySelectorAll('[data-wish]').forEach(btn=>{
      const on=rows.some(w=>match(w,buttonData(btn)));
      btn.textContent=on?'已加入 · 查看清单':'＋ 加入志愿';
      btn.setAttribute('aria-pressed',String(on));
    });
  }
  window.wishButton=(c,m)=>`<button data-wish="${c.id}" data-name="${x(m.name)}" data-code="${x(m.code)}" type="button">${read().some(w=>match(w,{id:c.id,name:m.name,code:m.code||''}))?'已加入 · 查看清单':'＋ 加入志愿'}</button>`;
  document.addEventListener('click',e=>{
    const btn=e.target.closest('[data-wish]');
    if(!btn)return;
    const item=buttonData(btn),rows=read();
    if(rows.some(w=>match(w,item))){location.href='favorites.html#plan';return}
    if(!find(item))return;
    if(store([...rows,item])){sync();toast('已添加，可在「我的」整理志愿')}
  });
  function conflicts(rows){
    const marks=new Map();
    rows.forEach((a,i)=>{
      if(!a.from||!a.to)return;
      if(a.to<=a.from){marks.set(i,'结束时间须晚于开始时间');return}
      rows.forEach((b,j)=>{
        if(i!==j&&b.from&&b.to&&b.from<b.to&&a.from<b.to&&b.from<a.to){
          marks.set(i,`与第 ${j+1} 项时间重叠，请核对是否同场考试`);
        }
      });
    });
    return marks;
  }
  function dashboard(){
    const el=document.getElementById('plan');
    if(!el)return;
    const rows=read(),alerts=conflicts(rows);
    el.innerHTML=`<div class="passport"><span>2027 备考 · 本机保存</span><h1>我的志愿清单 <small>${rows.length} 项</small></h1><p>这是个人备忘，不会提交给招生系统。</p><a href="major-search.html">＋ 继续选专业</a> <a href="timeline.html">报考日历 ›</a></div>
    <div class="my-actions"><a href="#fav-body">我的收藏 ↓</a><button id="export-plan">导出备份</button><label>导入备份<input type="file" accept=".json" id="import-plan" hidden></label></div>
    ${rows.length?'<p class="major-info">按准考证填写校考起止时间（北京时间），填全后自动检查冲突。不同专业可能共用一场校考。</p>':''}
    ${rows.map((w,i)=>{
      const pair=find(w);
      return `<article class="wish" data-i="${i}"><small>意向 ${i+1}　${pair?.c.isDuikouBenke?'对口本科':'分类考试'}</small>
      <h3>${pair?`<a href="college-detail.html?id=${w.id}">${x(pair.c.name)} ›</a>`:'计划有变，请重新确认'}</h3>
      <b>${x(w.name)}</b>　${pair?annualFee(pair.m):''}
      <p>${x(pair?.c.interview?.content)}</p>${pair&&majorNotice(pair.m)?`<p class="offer-warn">${x(pair.m.note)}</p>`:''}
      <div class="exam-dates">${['from','to'].map((k,n)=>`<label>${n?'结束':'开始'}时间<input type="datetime-local" data-time="${k}" value="${x(w[k])}"></label>`).join('')}</div>
      <p role="status" class="clash">${alerts.get(i)||''}</p>
      <div class="my-actions"><button data-move="-1" ${i?'':'disabled'}>上移</button><button data-move="1" ${i+1<rows.length?'':'disabled'}>下移</button><button data-drop>移除</button></div></article>`;
    }).join('')}<h2 class="section-title">我的收藏</h2>`;
    el.onchange=async e=>{
      const input=e.target;
      if(input.dataset.time){
        const i=+input.closest('article').dataset.i;
        rows[i][input.dataset.time]=input.value;
        if(!store(rows))return;
        const warn=conflicts(rows);
        el.querySelectorAll('.clash').forEach((p,i)=>p.textContent=warn.get(i)||'');
      }else if(input.id==='import-plan'&&input.files.length){
        try{
          const f=input.files[0];if(f.size>1000000)throw Error();
          const obj=JSON.parse(await f.text());
          if(obj.kind!=='anhui-plan-v2'||!Array.isArray(obj.rows)||!Array.isArray(obj.favs))throw Error();
          const next=rows.slice();
          for(const w of obj.rows){
            if(!find(w)||[w.from,w.to].some(t=>t&&!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t)))throw Error();
            if(!next.some(a=>match(a,w)))next.push({id:w.id,name:w.name,code:w.code,from:w.from||'',to:w.to||''});
          }
          const favs=[...new Set([...getFavs(),...obj.favs.filter(id=>COLLEGES.some(c=>c.id===id))])];
          if(!confirm(`合并导入 ${next.length-rows.length} 项志愿，保留本机已有记录和时间？`))return;
          if(store(next)){localStorage.setItem('anhui_danzhao_favs',JSON.stringify(favs));renderFavorites();dashboard();toast('已合并')}
        }catch{toast('文件格式或专业信息不匹配，请检查备份')}
      }
    };
    el.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.id==='export-plan'){
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([JSON.stringify({kind:'anhui-plan-v2',rows,favs:getFavs()})],{type:'application/json'}));
        a.download='安徽单招志愿备份.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return;
      }
      const i=+b.closest('article').dataset.i;
      if(b.hasAttribute('data-drop')){if(!confirm('从本机志愿清单移除此项？'))return;rows.splice(i,1)}
      else{const j=i+Number(b.dataset.move);[rows[i],rows[j]]=[rows[j],rows[i]]}
      if(store(rows))dashboard();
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
  document.addEventListener('DOMContentLoaded',()=>{dashboard();cities()});
  window.addEventListener('pageshow',()=>{sync();dashboard()});
  window.addEventListener('storage',e=>{if(e.key===key){sync();dashboard()}});
})();
