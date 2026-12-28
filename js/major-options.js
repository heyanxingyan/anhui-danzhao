/* 本地专业对比与教学标准查询 */
(()=>{
  'use strict';
  const base='https://www.moe.gov.cn/jyb_xwfb/moe_2082/siju/zyjyycrjys/zyjygjjxbztx/17zt06_bznr/bznr_zyjyzyjxbz/gdzyjy_zk/';
  const q=id=>document.getElementById(id);
  const text=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const same=(a,b)=>a.name===b.name&&a.code===b.code;
  function facts(group){
    const r=typeof STUDY_FIELDS!=='undefined'&&STUDY_FIELDS[group.code];
    return r&&r[0]===group.name&&group.schools.every(t=>!t.c.isDuikouBenke)?r:null;
  }
  const url=g=>'major-detail.html?name='+encodeURIComponent(g.name)+'&code='+encodeURIComponent(g.code);
  const reference=f=>'<a target="_blank" rel="noopener noreferrer" href="'+base+f[3]+'">教育部教学标准 PDF ↗</a>';
  function detail(){
    const box=q('major-detail-body');if(!box)return;
    const params=new URLSearchParams(location.search);
    const matches=majorGroups().filter(g=>g.name===params.get('name')&&(!params.has('code')||g.code===params.get('code')||(params.get('code')===''&&g.name==='电子商务'&&['120801','330701'].includes(g.code))));
    if(matches.length!==1)return;
    const g=matches[0],f=facts(g);
    const panel=document.createElement('details');
    panel.className='study study-panel';panel.id='teaching';
    const bachelor=g.schools.every(t=>t.c.isDuikouBenke);
    panel.innerHTML='<summary>'+text(g.name)+' · '+(f?'课程与就业方向':'专业选择提示')+'</summary>'+
      (f?'<p><b>核心课程举例</b>　'+text(f[1])+'</p><p><b>职业方向举例</b>　'+text(f[2])+'</p><p>依据教育部高职专科专业教学标准。各校实际课程以培养方案为准，职业方向仅供了解专业。</p>'+reference(f):
      '<p>本站暂未匹配到同名、同代码的高职专科教学标准。可到学校官网查看专业培养方案、实训安排和毕业要求。</p>')+
      (bachelor?'<p>此处为中职毕业生对口本科招生。请对照<a href="https://jyt.ah.gov.cn/tsdw/zyycrjyc/tzgg/40807485.html" rel="noopener noreferrer" target="_blank">对口招生方案 ↗</a>核实报考要求。</p>':
      '<p><b>想继续升本</b>　先记下专业全名和代码，再查看目标本科院校当年的普通专升本招生章程。核对允许报考的专科专业、考试科目与附加要求，专业同名也要逐项确认。</p>');
    box.before(panel);
    const actions=q('save-major')?.parentElement;
    if(actions){
      const link=document.createElement('a');link.href='favorites.html?major='+encodeURIComponent(g.name)+'&code='+encodeURIComponent(g.code)+'#major-compare';link.textContent='对比专业 ›';actions.append(link)
    }
  }
  function comparison(){
    const pane=q('major-compare');if(!pane)return;
    const pool=majorGroups(),search=q('major-find'),choices=q('major-pick'),track=q('compare-track');
    const state=()=>{try{return JSON.parse(localStorage.getItem('anhui_danzhao_student_v1'))?.majors||[]}catch{return []}};
    const saved=()=>{const s=state();return Array.isArray(s)?window.currentSavedMajors(s).map(a=>a&&pool.find(g=>same(a,g))).filter(Boolean):[]};
    const params=new URLSearchParams(location.search);
    const targets=pool.filter(g=>g.name===params.get('major')&&(g.code===params.get('code')||(params.get('code')===''&&g.name==='电子商务'&&['120801','330701'].includes(g.code))));
    let picks=[],ready=false,loading=false;
    function loadFields(){
      if(loading||typeof STUDY_FIELDS!=='undefined'||!picks.length)return;
      loading=true;
      const retry=document.createElement('button'),script=document.createElement('script');
      retry.type='button';retry.disabled=true;retry.textContent='正在加载课程与职业资料…';
      q('major-comparison').before(retry);
      const v=document.querySelector('script[src*="app-study.js"]')?.src?.match(/\?v=[a-z0-9]+/i)?.[0]||'';
      script.src='js/study-fields.js'+v;
      script.onerror=()=>{script.remove();retry.disabled=false;retry.textContent='课程资料加载失败，点击重试';retry.onclick=()=>{retry.remove();loading=false;loadFields()}};
      script.onload=()=>{if(typeof STUDY_FIELDS==='undefined'){script.onerror();return}retry.remove();loading=false;refresh()};
      document.head.append(script);
    }
    const label=g=>g.name+' · '+(g.code||'代码待核');
    function choicesList(){
      const term=search.value.trim().toLowerCase();
      const pinned=saved();
      const list=[...new Set([...pinned,...pool])].filter(g=>!picks.includes(g)&&(!term||label(g).toLowerCase().includes(term)));
      choices.replaceChildren();
      for(const g of list)choices.add(new Option((pinned.includes(g)?'★ ':'')+label(g),pool.indexOf(g)));
      q('major-add').disabled=!list.length||picks.length>=3;
      q('major-counter').textContent=picks.length===3?'已选满三个。移除一项即可更换。':list.length?'可选 '+list.length+' 个专业，已选 '+picks.length+' / 3':'没有匹配项，请换个关键词。'
    }
    function refresh(){
      if(!ready){
        picks=[...new Set([...targets,...saved()].filter(Boolean))].slice(0,3);ready=true
      }
      loadFields();
      const data=picks.map(g=>{
        const rows=g.schools.map(t=>({...t,count:majorTrack(t.c,t.m,track.value)})).filter(t=>t.count>0);
        const fees=rows.map(t=>t.m.fee).filter(v=>Number.isFinite(v)&&v>0);
        const count=rows.reduce((n,t)=>n+Number(t.count),0),unique=new Set(rows.map(t=>t.c.name)).size;
        const low=Math.min(...fees),high=Math.max(...fees);
        const fee=fees.length?low+(high!==low?' – '+high:'')+' 元'+(fees.length<rows.length?'（部分待核）':''):'待核';
        return {g,rows,unique,count,fee,f:facts(g)}
      });
      const line=(title,value)=>'<tr><th scope="row">'+title+'</th>'+data.map(d=>'<td>'+value(d)+'</td>').join('')+'</tr>';
      q('major-comparison').innerHTML=!data.length?'<p>通过上方搜索添加专业，或在专业详情中收藏后回来对比。</p>':
        '<div class="study-table" tabindex="0" aria-label="专业对比表，可横向滚动"><table><thead><tr><th scope="col">2026 年</th>'+
        data.map(({g},i)=>'<th scope="col"><a href="'+url(g)+'">'+text(g.name)+' ›</a><small>'+text(g.code||'代码待核')+'</small><button type="button" data-omit="'+i+'" aria-label="移除'+text(g.name)+'">移除</button></th>').join('')+
        '</tr></thead><tbody>'+
        line('计划数',d=>d.count?'<b>'+d.count+' 人</b>':'该通道无计划')+
        line('招生学校',d=>d.count?d.unique+' 所':'—')+
        line('年学费',d=>d.count?d.fee:'—')+
        line('招生城市',d=>text([...new Set(d.rows.map(t=>t.c.city))].join('、')||'—'))+
        line('核心课程举例',d=>d.f?text(d.f[1]):'请查培养方案')+
        line('职业方向举例',d=>d.f?text(d.f[2]):'请查培养方案')+
        line('资料',d=>d.f?reference(d.f):'<a href="'+url(d.g)+'">查看院校 ›</a>')+
        '</tbody></table></div>';
      choicesList()
    }
    pane.addEventListener('toggle',()=>{if(pane.open&&!ready)refresh()});
    if(pane.open)refresh();
    search.oninput=choicesList;
    track.onchange=refresh;
    q('major-add').onclick=()=>{
      if(choices.selectedIndex<0||picks.length>=3)return;
      const g=pool[Number(choices.value)];if(g&&!picks.includes(g))picks.push(g);
      search.value='';refresh()
    };
    window.addEventListener('pageshow',e=>{if(e.persisted&&ready)choicesList()});
    q('major-comparison').onclick=e=>{
      const b=e.target.closest('[data-omit]');if(b){picks.splice(Number(b.dataset.omit),1);refresh()}
    };
    window.addEventListener('storage',()=>{if(ready)choicesList()});
  }
  document.addEventListener('DOMContentLoaded',()=>{
    if(typeof majorGroups!=='function'||typeof COLLEGES==='undefined')return;
    if(document.body.dataset.page==='major-detail')detail();
    if(document.body.dataset.page==='favorites')comparison()
  });
})();