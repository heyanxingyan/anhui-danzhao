(function(){
  const key='anhui_danzhao_wishes_v2',x=v=>String(v??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  // Older drafts used a misleading qualifier for the 39 + 58 order-training seats.
  const oldLabel='机电一体化技术（高职专业学院）',newLabel='机电一体化技术（市域产教联合体定向委培）';
  // 目录代码与报考时使用的院校代号分开。仅对已有名称和旧码的组合做兼容。
  const legacyCodes=new Map([["图书档案管理|590602","550407"],["现代教育技术|570115","570115K"],["早期教育|570101","570101K"],["金融科技应用|530207","530202"],["特殊教育|570105K","570114K"],["现代殡葬技术与管理|590306","590305"],["智慧城市管理技术|440602","440202"],["安全智能监测技术|420902","420904"],["地质灾害调查与防治|420204","420207"],["矿山智能开采技术|420501","420601"],["矿物加工技术|420504","420602"],["摄影摄像技术|560209","560212"],["影视照明技术与艺术|550214","560209"],["录音技术与艺术|550213","560211"],["移动互联应用技术|510213","510106"],["智能交通技术|600202","500207"],["邮政快递运营管理|600702","500701"],["航海技术|600301","500301"],["航海技术（高职专业学院·铜陵理工学校）|600301","500301"],["轮机工程技术|600303","500303"],["港口机械与智能控制|600308","500306"],["智能工程机械运用技术|600206","500203"],["知识产权管理|","590208"],["社区矫正|580408","580505"],["民事执行|","580502"],["司法警务|580404","580504K"],["心理咨询|","520804"],["司法鉴定技术|","580603"],["行政管理|","590206"],["司法信息技术|580405","580602K"],["安全防范技术|580411","580701"],["党务工作|590101","590102"],["包装艺术设计|550115","550121"],["绿色食品生产技术|410117","410115"],["绿色食品生产技术（天长工业学校）|410117","410115"],["林业信息技术应用|410207","410211"],["现代竹木产品设计与制造|410213","410214"],["生态保护技术|410203","420803"],["森林草原防火技术|410212","420907"],["资产评估与管理|530602","530102"],["商务管理|530606","530603"],["电力系统自动化技术|430101","430105"],["水利水电工程智能管理|450104","450204"],["水土保持技术|450105","450401"],["智慧水利技术|450207","450202"],["水利水电工程技术|450202","450203"],["民族传统体育|570305","570304"],["体育艺术表演|570315","570316"],["职业健康安全技术|420801","420908"],["卫生检验与检疫技术|520602","520508"],["卫生信息管理|520701","520702"],["印刷媒体技术|480301","480302"],["国际邮轮乘务管理|500102","500304"],["音乐剧表演|550206","550208"],["电信服务与管理|510307","510309"],["新能源装备技术|460202","460204"],["测绘地理信息技术|420301","420303"],["铁道工程技术|","500101"],["纺织品设计|","480406"],["纺织品检验与贸易|","480411"],["数字时尚设计|","550128"],["公益慈善事业管理|","590106"],["会展策划与管理|540107","540112"],["微电子技术|510401","510402"],["金属智能加工技术|430501","430502"],["交通运营管理|500111","500209"],["数字图文信息处理技术|510210","560101"],["食品生物技术|490101","470101"],["制冷与空调技术|460201","460205"],["氢能技术应用|430108","430304"],["光电显示技术|510209","510110"],["计量测试与应用技术|460106","460311"],["质量管理与认证|460107","590207"],["储能材料技术|430602","430504"],["化工自动化技术|470207","470211"],["药膳与食疗|520411","520418"],["口腔卫生保健|520804","520807"],["现代工业清洗技术|470212","470214"],["现代农业装备应用技术|410112","410113"],["统计与会计核算|530304","530402"],["高分子材料智能制造技术|430603","430602"],["复合材料智能制造技术|430604","430603"],["港口物流管理|530803","530806"],["机械装备制造技术|460116","460118"],["智能机电技术|460307","460302"],["美容美体艺术|550108","550111"],["飞机电子设备维修|500403","500410"],["市场营销|","120202"],["旅游管理|","120901K"],["音乐学|","130202"],["体育教育|","040201"],["保险学|","020303"],["劳动与社会保障|","120403"],["金属材料工程|","080405"],["材料成型及控制工程|","080203"],["烹饪与营养教育|","082708T"],["酒店管理|","120902"],["会展经济与管理|","120903"],["学前教育|","040106"],["社会体育指导与管理|","040203"],["音乐表演|","130201"],["文化产业管理|","120210"],["社会工作|","030302"],["园林|","090502"],["动物医学|","090401"],["化学工程与工艺|","081301"],["服装与服饰设计|","130505"],["农业资源与环境|","090201"],["园艺|","090102"],["植物保护|","090103"],["动植物检疫|","090403T"],["生物科学|","071001"],["表演|","130301"],["机械设计制造及其自动化|","080202"],["光电信息科学与工程|","080705"],["电子信息工程|","080701"],["建筑电气与智能化|","081004"],["学前教育（师范）|","040106"],["物流管理|","120601"],["应用化学|","070302"],["土木工程|","081001"],["工程管理|","120103"],["自动化|","080801"],["财务管理|","120204"],["网络工程|","080903"],["工程造价|","120105"],["电气工程与智能控制|","080604T"],["车辆工程|","080207"],["互联网金融|","020309T"],["旅游管理与服务教育|","120904T"],["播音与主持艺术|","130309"],["产品设计|","130504"],["轨道交通信号与控制|","080802T"],["计算机科学与技术|","080901"],["智能科学与技术|","080907T"],["护理学|","101101K"],["会计学|","120203K"],["环境设计|","130503"],["舞蹈表演|","130204"],["智能制造工程技术|","260102"],["电气工程及自动化|","260302"],["新能源汽车工程技术|","260702"],["集成电路工程技术|","310401"],["全媒体电商运营|","330703"],["智能建造工程|","240302"],["食品质量与安全|","290102"]]);
  const splitCode=m=>m?.name==='电子商务'&&m.code==='';
  window.currentMajor=m=>{
    if(m?.name===oldLabel&&m.code==='460301'&&(m.id===undefined||m.id===37))return {...m,name:newLabel};
    if(typeof m?.name!=='string'||typeof m.code!=='string')return m;
    if(splitCode(m))return m.id===undefined?m:{...m,code:m.id===95?'330701':'120801'};
    const next=legacyCodes.get(m.name+'|'+m.code);
    return next?{...m,code:next}:m;
  };
  // 旧收藏可能同时含有同名的两个历史代码。保留首选顺序，合并重复项。
  window.currentSavedMajors=list=>{
    const seen=new Set();
    return list.flatMap(m=>splitCode(m)?[{...m,code:'120801'},{...m,code:'330701'}]:[window.currentMajor(m)]).filter(m=>{
      const token=JSON.stringify([m?.name,m?.code]);
      if(seen.has(token))return false;
      seen.add(token);return true;
    });
  };
  if(['major-detail','favorites'].includes(document.body?.dataset?.page)){
    const q=new URLSearchParams(location.search),param=document.body.dataset.page==='major-detail'?'name':'major';
    const before={name:q.get(param),code:q.get('code')??(q.get(param)===oldLabel?'460301':null)},now=window.currentMajor(before);
    if(now.name!==before.name||now.code!==before.code){
      q.set(param,now.name);q.set('code',now.code);history.replaceState(history.state,'',location.pathname+'?'+q+location.hash);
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
    if(["zx","area","veteran","rural"].includes(btn.dataset.path)){
      const m=find(row)?.m;
      const paths=[['area',m?.plan2026RevolutionaryArea],['veteran',m?.plan2026RetiredMilitary],['rural',m?.plan2026RuralDoctor]].filter(t=>t[1]>0);
      if(paths.some(([v])=>v===btn.dataset.path))row.path=btn.dataset.path;
      else if(paths.length===1)row.path=paths[0][0];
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
      <div class="wish-check" aria-live="polite">${PlanReview.checkForWish(pair,w)}</div>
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
        input.closest("article").querySelector(".wish-check").innerHTML=PlanReview.checkForWish(find(n),n);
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
