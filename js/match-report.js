/* Local report. Temporary score and sort choices never enter storage or URLs. */
(()=>{
  'use strict';
  let draft='';
  let track,sort='fit',path='',id='',raw='',limit=6,ctx,busy=false,error=false;
  const paths={
    area:['老区专项','plan2026RevolutionaryArea'],
    veteran:['退役军人','plan2026RetiredMilitary'],
    rural:['村医定向','plan2026RuralDoctor']
  };
  const modes={fit:'综合匹配',plan:'计划多',fee:'学费低'};
  const channels={gz:'普高',zz:'中职'};
  const policy={19:{max:300,kind:'专业线',phase:'第一志愿'},42:{max:600,kind:'全校统一线',phase:'预录取'},47:{max:600,kind:'全校统一线',phase:'预录取'}};
  const resetTrack=value=>{
    if(value!==track){track=value;sort='fit';path=id=draft=raw='';limit=6}
  };
  const normal=name=>name.replace(/（高职专业学院·/g,'（高职专业学院-');
  function lineFor(school,m){
    const spec=policy[id];
    const matches=school.rows.filter(r=>{
      if(r.track!==channels[track]||r.phase!==spec.phase||!Number.isFinite(r['26']))return false;
      if(id==='19')return r.name===normal(m.name);
      if(id==='47'&&track==='zz')return r.name.split(' · ')[1]?.split('、').includes(m.name);
      return r.name==='全校统一线';
    });
    if(matches.length!==1)return null;
    const row=matches[0];
    const kind=id==='47'&&track==='zz'?row.name.split(' · ')[0]+'组线':spec.kind;
    return {row,kind};
  }
  function render(){
    const {host,groups,terms,s,esc,track:label,annualFee,waivedTuition,schoolLabel,majorLink,reason,admissionCheck,
      specialBreakdown,wishButton,budgetTuition,favs,url}=ctx;
    const history=window.AnhuiScoreHistory;
    const pool=groups.flatMap(g=>g.schools);
    const candidates=new Map(pool.map(t=>[String(t.c.id),t.c.name]));
    const options=Object.entries(history||{}).filter(([key,h])=>policy[key]&&candidates.get(key)===h.n&&h.rows.some(r=>r.track===channels[track]&&r.phase===policy[key].phase&&Number.isFinite(r['26'])));
    if(!options.some(([key])=>key===id)){id=draft=raw=''}
    const school=history?.[id],max=policy[id]?.max;
    const valid=school&&raw.trim()!==''&&Number.isFinite(Number(raw))&&Number(raw)>=0&&Number(raw)<=max;
    const key=paths[path],kw=s.interest.trim().toLowerCase();
    const starred=new Set(s.majors.map(m=>m.name+'|'+(m.code||'')));
    const favorites=new Set(favs.map(Number));
    const rows=[];
    for(const {c,m,count} of pool){
      if(school&&String(c.id)!==id)continue;
      const n=key?m[key[1]]:count;
      if(!n)continue;
      const line=school?lineFor(school,m):null;
      const star=starred.has(m.name+'|'+(m.code||'')),fav=favorites.has(c.id);
      const rank=kw&&(m.name.toLowerCase()===kw||String(m.code||'')===kw)?3:kw&&m.name.toLowerCase().includes(kw)?2:0;
      const gap=valid&&line?Math.round((Number(raw)-line.row['26'])*1000)/1000:null;
      rows.push({c,m,n,count,star,fav,rank,line,gap});
    }
    const fee=(a,b)=>budgetTuition(a.m)-budgetTuition(b.m);
    const fit=(a,b)=>b.rank-a.rank||Number(b.star)-Number(a.star)||Number(b.fav)-Number(a.fav)||b.n-a.n||fee(a,b);
    rows.sort((a,b)=>{
      if(sort==='plan')return b.n-a.n||fit(a,b);
      if(sort==='fee')return fee(a,b)||fit(a,b);
      if(valid){
        const d=(a.gap===null?Infinity:Math.abs(a.gap))-(b.gap===null?Infinity:Math.abs(b.gap));
        if(d)return d;
      }
      return fit(a,b);
    });
    const seen=new Set();
    const ordered=school?rows:rows.filter(({c})=>!seen.has(c.id)&&seen.add(c.id));
    const picks=ordered.slice(0,limit);
    const conditions=[...terms,key?.[0],school?.n].filter(Boolean).join(' · ');
    const note=({gz:'只计普高名额，另查专业体检和加试要求。',zz:'只计中职高职名额，需核对技能考试类别和专业限制。',bk:'仅看对口本科计划，需核对中职专业类别、技能要求和报考资格。',zx:'专项需单独核验资格。多项并存时，请在志愿清单中确认通道。'})[track]||'未选通道，人数为专业总计划，可能包含专项。';
    const rule=sort==='fit'?((valid?'按与该校 2026 年对应线的分差绝对值从小到大排列，缺线项置后。':'')+'同等条件下优先专业名或代码匹配、收藏专业、收藏院校，再看计划数。'):sort==='fee'?'按参考学费从低到高，免学费需满足条件，待核项排在末尾。':'按对应计划数从多到少排列。';
    const link=(u,t)=>/^https:\/\//.test(u||'')?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+t+' ↗</a>':'';
    const select=(name,title,items,value)=>'<label>'+title+'<select id="mr-'+name+'">'+items.map(([v,t])=>'<option value="'+esc(v)+'"'+(value===v?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
    let tools='',source='',scope='';
    if(track==='zx')tools=select('path','专项类别',[['','全部专项'],...Object.entries(paths).map(([k,v])=>[k,v[0]])],path);
    if(channels[track]){
      if(!history)tools='<button id="mr-history" type="button" '+(busy?'disabled':'')+'>'+(busy?'正在加载历年数据…':error?'加载失败，重试':'对照我的成绩 ›')+'</button>';
      else if(options.length)tools=select('school','同校成绩对照',[['','全部匹配院校'],...options.map(([k,h])=>[k,h.n])],id);
      else tools='<p>当前条件下没有可对照的同校同通道分数，仍可查看计划。</p>';
      if(school){
        scope=school.policy+' '+school.notes;
        tools+='<label>该校综合分（满分 '+max+'）<input type="text" inputmode="decimal" id="mr-score" autocomplete="off" maxlength="9" placeholder="非单科成绩" value="'+esc(draft)+'"></label><button type="button" id="mr-apply">对照</button>';
        source='<div class="mr-policy"><b>'+esc(school.n)+' · '+channels[track]+'</b><p>'+esc(scope)+'</p>'+
          school.sources.filter(([year])=>year===2026||year===2025).map(([year,a,b])=>'<div>'+year+'　'+link(a,'分数公告')+'　'+link(b,'计分规则')+'</div>').join('')+
          '<a href="score-trend.html?history='+id+'&amp;track='+track+'">查看完整历年数据 ›</a></div>';
      }
    }
    const heading=school?rows.length+' 条专业计划':ordered.length+' 条院校记录';
    const shown='已展示 '+picks.length+' / '+ordered.length+(school?' 条专业计划':' 条院校记录，每条选一个专业');
    let html='<div class="mr-summary"><div class="mr-kicker">2026 年计划参考</div><h3>'+heading+'</h3><div>'+esc(conditions)+'</div><a href="#profile">修改偏好 ›</a></div>'+
      '<div class="mr-tools">'+tools+'</div>'+
      (school?'<p class="mr-help">综合分仅在本页使用，换校或换通道会清空。分享、下载和打印均隐藏个人分数与分差。</p><p role="status" id="mr-error"></p>':channels[track]&&options.length?'<p class="mr-help">仅列出有同通道可对照数据的学校。</p>':'')+source+
      '<div class="mr-order">'+Object.entries(modes).map(([v,t])=>'<button type="button" data-order="'+v+'" aria-pressed="'+(sort===v)+'">'+t+'</button>').join('')+'</div>'+
      '<div class="mr-meta"><b>'+shown+'</b><p>'+note+'</p><details><summary>排序依据与数据范围</summary><p>'+rule+'计划数及历史分差不能预测录取结果。学费含政策参考值，设置上限后排除待核项。面试按已有的通道和专业规则筛选，仅有院校汇总时需核对具体考试类别。2027 年以当年章程为准。</p></details></div>';
    const title='安徽单招信息查询 · 选校报告';
    const text=[title,'2026 年历史参考 · '+conditions,shown,note,'计划数及历史分差不能预测录取结果，2027 年以当年章程为准。',scope];
    if(school)for(const [y,a,b] of school.sources)if(y>=2025)text.push(y+' 分数与规则 '+a+' '+b);
    if(!rows.length)html+='<p>这类专项没有匹配计划，请切换类别或修改偏好。</p>';
    const checks=picks.map(({c,m})=>admissionCheck(c,m,track,path));
    const flagsToRead=checks.flatMap((review,i)=>review.label?[i]:[]);
    if(flagsToRead.length){
      html+='<details class="mr-guide"><summary>报考前核对 <b>当前 '+picks.length+' 条中有 '+flagsToRead.length+' 条提醒</b></summary>'+
        '<p>点选可查看对应专业。未列出提醒的专业也要核对当年章程。</p>'+
        flagsToRead.map(i=>'<button type="button" data-check-target="'+i+'"><span>'+schoolLabel(picks[i].c.id)+' · '+esc(picks[i].m.name)+'</span><small>'+esc(checks[i].label)+' ›</small></button>').join('')+'</details>';
      text.push('报考前核对 · 当前 '+picks.length+' 条中有 '+flagsToRead.length+' 条提醒，未列出事项也请核对当年章程。');
    }
    function checkBlock(review){
      const {exam,extra,label,facts,subjects}=review;
      return '<section class="mr-notice'+(label?' has-check':'')+'">'+
        (label?'<b>'+esc(label)+'</b>':'')+
        '<div class="mr-exam">'+esc(exam)+'</div>'+
        (extra?'<div>'+esc(extra)+'</div>':'')+
        facts.map(f=>'<div>'+esc(f)+'</div>').join('')+
        (subjects?'<div class="mr-subjects">'+esc(subjects)+'</div>':'')+'</section>';
    }
    for(const [i,{c,m,count,n,line,gap,star,fav}] of picks.entries()){
      const price=waivedTuition(m)?annualFee(m)+'（限条件）':m.fee>0?'参考学费 '+m.fee+' 元/年':'学费待核';
      const stats=(key?.[0]||label||'专业合计')+' '+n+' 人 · '+price;
      const check=checks[i];
      const flags=[star?'收藏专业':'',fav?'收藏院校':''].filter(Boolean).join(' · ');
      const why=reason(s,c,m,count,path).replace('专项有 '+count+' 个计划名额','专项合计 '+count+' 个计划名额');
      const ref=line?line.kind+' · '+line.row.phase+'　2026 年 '+line.row['26']+' 分'+(Number.isFinite(line.row['25'])?' / 2025 年 '+line.row['25']+' 分':' / 2025 年待核'):school?'无对应的同口径分数，仅列计划':'';
      const delta=gap===null?'':gap===0?'与 2026 年参考线持平':(gap>0?'高于':'低于')+' 2026 年参考线 '+Math.abs(gap)+' 分';
      const plan=link(m.planSource,'招生计划');
      html+='<article class="mr-card" tabindex="-1"><div class="mr-loc"><span>'+String(i+1).padStart(2,'0')+'　'+esc(c.city)+' · '+esc(c.nature)+'</span>'+esc(flags)+'</div>'+
        '<a class="mr-name" href="college-detail.html?id='+c.id+'">'+schoolLabel(c.id)+' ›</a>'+
        '<a class="mr-major" href="'+majorLink({name:m.name,code:m.code||''})+'">'+esc(m.name)+' ›</a>'+
        '<div class="mr-count">'+esc(stats)+'</div>'+
        (track==='zx'?specialBreakdown(m):'')+checkBlock(check)+
        (ref?'<div class="mr-ref">'+esc(ref)+(delta?'<strong>'+esc(delta)+'</strong>':'')+'</div>':'')+
        why+(plan?'<p>'+plan+'</p>':'')+wishButton(c,m,path||track)+'</article>';
      const plain=document.createElement('div');plain.innerHTML=why;
      text.push('',(i+1)+'. '+c.name+' · '+m.name,stats,plain.firstChild.textContent,check.label?'需核对 · '+check.label:'',check.summary,ref,...Array.from(plain.querySelectorAll('a'),a=>a.textContent+' '+a.href));
      if(plan)text.push('招生计划 '+m.planSource);
    }
    html+=(picks.length<ordered.length?'<button id="mr-more" type="button">再看 '+Math.min(6,ordered.length-picks.length)+' 条</button>':'')+
      (picks.length?'<div class="mr-actions"><button id="mr-save" type="button">下载已展示报告</button><button id="mr-share" type="button">分享报告</button><span role="status"></span></div>':'')+
      '<a href="'+esc(url)+'">按原偏好查看全部匹配与报考限制 ›</a>';
    host.innerHTML=html;
    const q=v=>host.querySelector('#mr-'+v);
    const bind=(v,event,fn)=>q(v)?.addEventListener(event,fn);
    host.querySelectorAll('[data-check-target]').forEach(btn=>btn.onclick=()=>{
      const card=host.querySelectorAll('.mr-card')[Number(btn.dataset.checkTarget)];
      card?.focus({preventScroll:true});card?.scrollIntoView({block:'start',behavior:'instant'});
    });
    const refresh=()=>{limit=6;render()};
    bind('history','click',async()=>{
      busy=true;error=false;render();
      try{await ctx.asset('js/score-history.js');if(!window.AnhuiScoreHistory)throw Error()}catch{error=true}
      busy=false;if(host.querySelector('.mr-summary')){refresh();q('school')?.focus({preventScroll:true})}
    });
    bind('school','change',e=>{id=e.target.value;draft=raw='';sort='fit';refresh()});
    bind('path','change',e=>{path=e.target.value;refresh()});
    const apply=()=>{
      const value=q('score').value.trim();
      if(value&&(!/^(?:\d{1,3}(?:\.\d{1,3})?|\.\d{1,3})$/.test(value)||Number(value)>max)){
        q('error').textContent='请输入 0 至 '+max+' 的综合分，最多三位小数。';return;
      }
      draft=raw=value;sort='fit';refresh();
    };
    bind('score','input',()=>{
      draft=q('score').value;raw='';q('error').textContent='点击对照更新结果。';
      host.querySelectorAll('.mr-ref strong').forEach(el=>el.remove());
    });
    bind('score','keydown',e=>{if(e.key==='Enter'){e.preventDefault();apply()}});
    bind('apply','click',apply);
    host.querySelectorAll('[data-order]').forEach(btn=>btn.onclick=()=>{
      sort=btn.dataset.order;refresh();host.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    });
    bind('more','click',()=>{const start=limit;limit+=6;render();host.querySelectorAll('article')[start]?.querySelector('a')?.focus()});
    const report=text.filter(Boolean).join('\n');
    function save(){
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',report],{type:'text/plain;charset=utf-8'}));
      a.download='安徽单招-选校报告.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }
    bind('save','click',save);
    bind('share','click',async()=>{
      const status=host.querySelector('.mr-actions span');
      try{
        if(navigator.share)await navigator.share({title,text:report});
        else if(navigator.clipboard){await navigator.clipboard.writeText(report);status.textContent='报告已复制，可粘贴分享。'}
        else save();
      }catch(e){if(e.name!=='AbortError')status.textContent='无法分享，请下载报告。'}
    });
  }
  // Compute each alternative independently. Never relax the selected track or exam requirements.
  function alternatives({host,s,terms,esc,opts,admissionCheck,majorGroups,annualFee,budgetTuition,waivedTuition,schoolLabel,track,apply}){
    const choices=[];
    const offer=(field,filter,value,title,action)=>{
      const next={...opts,[filter]:value};
      if(field!=='budget'&&!Object.values(next).some(Boolean))return;
      let rows=majorGroups(next).flatMap(g=>g.schools);
      if(!rows.length)return;
      if(field==='budget'){
        const fees=rows.map(({m})=>budgetTuition(m)).filter(n=>Number.isSafeInteger(n)&&n>Number(s.budget)&&n<=9999999);
        if(!fees.length)return;
        const low=Math.min(...fees);
        value=String(low);
        rows=rows.filter(({m})=>budgetTuition(m)<=low);
        title='学费上限调至 '+value+' 元';
        action='采用这个上限';
      }
      const term=next.kw.trim().toLowerCase();
      const rank=m=>term&&(m.name.toLowerCase()===term||String(m.code||'')===term)?1:0;
      rows.sort((a,b)=>rank(b.m)-rank(a.m)||b.count-a.count||budgetTuition(a.m)-budgetTuition(b.m)||a.c.id-b.c.id);
      const seen=new Set();
      const schools=rows.filter(({c})=>!seen.has(c.id)&&seen.add(c.id));
      choices.push({field,value,title,action,schools});
    };
    if(s.budget)offer('budget','fee','');
    if(s.city)offer('city','city','','城市改为全省','改为全省');
    if(s.nature)offer('nature','nature','','办学性质改为不限','不限办学性质');
    if(s.interest)offer('interest','kw','','清空专业关键词','清空关键词');
    host.innerHTML='<div class="mr-summary"><div class="mr-kicker">2026 年计划参考</div><h3>暂时没有匹配项</h3><div>'+esc(terms.join(' · '))+'</div><a href="#profile">修改偏好 ›</a></div>'+
      '<div class="mr-adjust"><h4>'+(choices.length?'只改一个条件，会怎样？':'可以再核对一下关键词和条件')+'</h4>'+
      '<p>'+(choices.length?'每项都按当前偏好单独试算。报考通道和面试条件保持不变，展开预览不会更改偏好。':'仅调整城市、学费、办学性质或关键词，暂时找不到可推荐的组合。可以检查专业全名、代码或其他条件。')+'</p></div>'+
      choices.map(({field,title,action,schools})=>{
        const list=schools.slice(0,3).map(({c,m,count})=>{
          const review=admissionCheck(c,m,s.track);
          const tag=(track||'专业合计')+' '+count+' 人 · '+annualFee(m)+(waivedTuition(m)?'（限条件）':'');
          return '<li><a href="college-detail.html?id='+c.id+'">'+schoolLabel(c.id)+' ›</a><span>'+esc(c.city+' · '+c.nature+' · '+m.name)+'</span><span>'+esc(tag)+'</span><span class="mr-trial-note">'+esc(review.exam+(review.label?' · 核对'+review.label:''))+'</span></li>';
        }).join('');
        return '<details class="mr-choice"><summary><span>'+esc(title)+'</span><b>'+schools.length+' 条匹配</b></summary>'+
          '<ul>'+list+'</ul><p>'+(schools.length>3?'仅展示前 3 条。':'')+'每条记录展示一个专业。学费含政策参考值，具体条件请查学校章程。</p>'+
          '<button type="button" data-adjust="'+field+'">'+esc(action)+'并查看报告</button></details>';
      }).join('')+'<a class="mr-return" href="#profile">返回修改偏好 ›</a>';
    host.querySelectorAll('[data-adjust]').forEach(btn=>{
      btn.onclick=()=>{const item=choices.find(x=>x.field===btn.dataset.adjust);if(item)apply(item.field,item.value,item.title)};
    });
  }
  window.MatchReport={resetTrack,alternatives,show(data){ctx=data;limit=6;render()}};
})();
