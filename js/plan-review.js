/* 2027 年省级志愿规则。分专业通道由 2026 年有计划的类别生成，不能用于审核资格。 */
const PlanReview = (() => {
  'use strict';
  const labels = {gz:'普高普通',zz:'中职普通',bk:'对口本科',area:'老区专项',veteran:'退役军人专项',rural:'村医定向'};
  const fields = {gz:'Gaozhong',zz:'Zhongzhi',area:'RevolutionaryArea',veteran:'RetiredMilitary',rural:'RuralDoctor'};
  const esc = v => String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const source = '<a href="https://www.ahzsks.cn/zyyx/9250.htm" rel="noopener noreferrer" target="_blank">省考试院通知 ↗</a>　'+
    '<a href="https://jyt.ah.gov.cn/tsdw/zyycrjyc/tzgg/40806921.html" rel="noopener noreferrer" target="_blank">分类与专项 ↗</a>　'+
    '<a href="https://jyt.ah.gov.cn/tsdw/zyycrjyc/tzgg/40807485.html" rel="noopener noreferrer" target="_blank">对口本科 ↗</a>';
  function choices(pair){
    if(!pair)return [];
    if(pair.c.isDuikouBenke)return ['bk'];
    return Object.keys(fields).filter(k=>pair.m['plan2026'+fields[k]]>0);
  }
  function valid(pair,path){
    return path===undefined || (typeof path==='string'&&choices(pair).includes(path));
  }
  function selected(pair,w){
    const opts=choices(pair);
    return opts.includes(w.path)?w.path:opts.length===1?opts[0]:'';
  }
  // Keep the scope of an interview separate from school-wide information.
  function admissionCheck(c,m,track,path=''){
    const info=c.interview||{},policy=info.scope;
    const special=track==='zx',bk=!!c.isDuikouBenke;
    const note=typeof m.note==='string'&&!m.note.includes('data.js')?m.note.trim():'';
    const known=interviewForTrack(c,m,track);
    const topics=[],facts=[];
    const add=(topic,line)=>{if(!topics.includes(topic))topics.push(topic);if(line&&!facts.includes(line))facts.push(line)};
    let exam='',extra='';
    if(special){
      const veteran=!!m.plan2026RetiredMilitary&&(path==='veteran'||!path);
      const veteranInterview=policy==='veteran'||[17,19,30,51].includes(c.id);
      if(veteran&&veteranInterview)exam='退役军人专项有面试';
      else exam='专项考试形式需按类别核对';
      add('专项资格',path==='rural'?'核对定向县区和委托培养要求。':path==='area'?'核对革命老区专项资格。':path==='veteran'?'核对退役军人专项资格。':'核对专项类别和资格，不能沿用普通计划的面试结论。');
      if(veteran&&veteranInterview)add('面试');
    }else if(policy==='policy'){
      exam='普通报考无面试';
      extra='鼓励政策另有面试，仅适用于申请相应政策的考生。';
    }else if(policy==='veteran'){
      exam='普通报考无面试';
      if(!track&&m.plan2026RetiredMilitary)extra='退役军人专项另设面试。';
    }else if(policy==='none')exam='普通报考无面试';
    else if(policy==='regular'){
      if(typeof known==='boolean'){
        exam=majorExam(c,m,track);
        if(known)add('面试');
        if(c.id===9&&known)extra=info.content;
      }else if(bk&&c.id===86&&m.name==='音乐学'){
        exam='音乐学有专业技能面试';extra=info.content;add('面试');
      }else{
        exam='院校有面试安排，需核对专业及考试类别';
        extra=info.content||'';
        add('面试范围');
      }
    }else{exam='面试要求待核';add('面试范围')}
    if(!special&&!track&&m.plan2026RetiredMilitary&&[17,19,30,51].includes(c.id)){
      if(!extra.includes('退役军人'))extra+='退役军人专项另设面试。';
    }
    if(/色弱|色盲|身高|视力|身体|疤痕|体检|听力|健康状况|米以上/.test(note))add('身体条件');
    if(/委培|委托培养|定向培养|签订/.test(note))add('培养协议');
    if(/订单班/.test(note)&&!(c.id===9&&track==='gz'))add('订单班');
    if(/联合培养|培养点|培养地点|高职专业学院|就读|校区|办学地址/.test(note)||/高职专业学院|联合培养/.test(m.name))add('校区与地点');
    if(/只可|只允许|只限|限填|不参与录取调剂|不进行专业间计划调整/.test(note))add('志愿限制');
    if(/证书|运动员|等级证明/.test(note))add('资格要求');
    if(bk){
      add('对口类别',m.categoryText?'报考类别 · '+m.categoryText:'请核对可报考的中职专业类别。');
    }
    if(waivedTuition(m))add('免学费条件');
    if(!topics.length&&majorNotice(m))add('专业要求');
    if(note&&!(c.id===9&&track==='gz'&&note.includes('订单班'))&&(majorNotice(m)||/仅|方向招生|培养|就读|校区|办学地址|订单班|调剂|专业间计划调整|招生类别|招生范围|学费减免|免学费|技能考试|技能测试/.test(note)))facts.push(note);
    if(!topics.length&&facts.length)add('专业要求');
    if(topics.includes('校区与地点')&&!note)add('校区与地点','请核对培养学校和实际就读地点。');
    const subjects=bk?m.examSubjects||'':examHintsFor(m,track);
    const label=topics.join(' · ');
    const summary=[exam,extra,...facts,subjects].filter(Boolean).join('\n');
    return {exam,extra,label,facts,subjects,summary};
  }
  function checkForWish(pair,w){
    if(!pair)return '<p>计划信息待核，请重新确认院校和专业。</p>';
    const path=selected(pair,w),{c,m}=pair;
    const track=['area','veteran','rural'].includes(path)?'zx':path;
    const review=admissionCheck(c,m,track,path);
    const primary=path?labels[path]+'　'+review.exam:'院校面试提示　'+(c.interview?.content||'请核对当年章程');
    const more=path?[review.extra,...review.facts,review.subjects]:review.facts;
    const links=[c.interview?.source,c.id===21&&c.interview?.extra].filter(u=>/^https:\/\//.test(u||''));
    const sources=links.map((url,i)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+(links.length===2?(i?'原商贸':'原机电'):'')+'2026 年章程 ↗</a>').join('　');
    return '<p>'+esc(primary)+'</p>'+
      (review.label?'<p class="offer-warn"><b>报考前核对</b>　'+esc(review.label)+'</p>':'')+
      more.filter(Boolean).map(line=>'<p>'+esc(line)+'</p>').join('')+
      ((path||review.label)&&sources?'<p>'+sources+'</p>':'');
  }
  function selector(pair,w,i) {
    const opts=choices(pair),path=selected(pair,w);
    if(!opts.length)return '';
    if(opts.length===1)return '<div class="path-only">'+labels[path]+' · 2026 年计划</div>';
    return '<label class="path-picker">意向通道 <select data-path aria-label="第 '+(i+1)+' 项意向通道"><option value="">请选择通道</option>'+
      opts.map(k=>'<option value="'+k+'" '+(k===path?'selected':'')+'>'+labels[k]+' · '+pair.m['plan2026'+fields[k]]+' 人</option>').join('')+'</select></label>';
  }
  function audit(rows,find) {
    const regular=new Set(),area=new Set(),bk=new Set(),unknown=[],other=[],warn=[];
    let pending=0;
    let g=false,z=false,b=0;
    for(let i=0;i<rows.length;i++){
      const w=rows[i],pair=find(w),k=selected(pair,w);
      if(k==='bk'){bk.add(w.id);b++}
      else if(k==='area')area.add(w.id);
      else if(k==='gz'||k==='zz'){regular.add(w.id);if(k==='gz')g=true;else z=true}
      else if(k)other.push(i);
      else {
        const opts=choices(pair);
        if(opts.length&&opts.every(k=>k==='gz'||k==='zz'))regular.add(w.id);
        else pending++;
        unknown.push(i);
      }
    }
    if(regular.size>3)warn.push('普通高职超过 3 所，请减少 '+(regular.size-3)+' 所或拆分备选方案。');
    if(area.size>3)warn.push('老区专项超过 3 所，请减少 '+(area.size-3)+' 所。');
    if(b>1)warn.push('对口本科有 '+bk.size+' 所、'+b+' 个专业，只能报 1 所的 1 个相同或相近专业。');
    if(g&&(z||b))warn.push('同时选了普高普通和中职方向，请按本人毕业类型核对。对口本科限符合条件的安徽省三年制及以上中职毕业生。');
    if(area.size)warn.push('老区专项须符合革命老区建档立卡贫困家庭学生专项条件。请核对当年的资格和计划。');
    if(other.length)warn.push('退役军人或村医定向共 '+other.length+' 项，未计入上方额度。请单独核实资格、名额和填报规则。');
    if(unknown.length)warn.push(unknown.length+' 项需核对通道。'+(pending?pending+' 项类别不明，暂不计数。':'仅有普通计划的专业已计入普通高职。'));
    return {regular:regular.size,area:area.size,b,unknown,warn};
  }
  function panel(rows,find){
    if(!rows.length)return '';
    const a=audit(rows,find);
    const metric=(title,n,max,unit)=>'<div style="--used:'+Math.min(100,100*n/max)+'%"'+(n>max?' class="over"':'')+'><span>'+title+'</span><b>'+n+' <small>/ '+max+' '+unit+'</small></b></div>';
    return '<div class="quota">'+metric('普通高职',a.regular,3,'所')+metric('对口本科',a.b,1,'项')+metric('老区专项',a.area,3,'所')+'</div>'+
      (a.warn.length?'<ul>'+a.warn.map(t=>'<li>'+t+'</li>').join('')+'</ul>':'')+
      (a.unknown.length?'<a href="#wish-'+a.unknown[0]+'">前往第 '+(a.unknown[0]+1)+' 项核对通道 ›</a>':'');
  }
  function guide(){
    return '<details class="quota-policy"><summary>2027 年填报规则和来源</summary>'+
      '<p>3 月 6 日 10:00 至 3 月 9 日 17:00 正式填报。提交后不能修改。普通高职按院校去重，同校专业上限看当年章程。</p>'+
      '<p>对口本科限报 1 所的 1 个相同或相近专业，可兼报分类高职。符合条件的老区考生可另报 3 所老区专项院校。其他专项不套用此规则。</p>'+
      '<p>意向通道取自 2026 年计划。每项只记录一个通道，可复制方案比较不同选择。请按 2027 年章程确认资格。</p>'+source+'</details>';
  }
  function stamp(t){
    if(typeof t!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t))return false;
    const d=new Date(t+':00Z');
    return Number.isFinite(+d)&&d.toISOString().slice(0,16)===t;
  }
  function schedule(rows){
    const dates=[],notes=rows.map(()=>[]),overlaps=rows.map(()=>({n:0,ids:[]}));
    rows.forEach((w,i)=>{
      if(!w.from&&!w.to)return;
      if(!w.from||!w.to){notes[i].push('请补全起止时间');return}
      if(!stamp(w.from)||!stamp(w.to)){notes[i].push('请检查日期格式');return}
      if(w.from>=w.to){notes[i].push('结束时间须晚于开始时间');return}
      if(w.from<'2027-03-12'||w.to>='2027-03-27')notes[i].push('超出省定校考日期 2027 年 3 月 12 至 26 日，请核对准考证');
      dates.push({...w,i});
    });
    dates.sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to)||a.i-b.i);
    function mark(i,j){const a=overlaps[i];a.n++;if(a.ids.length<3)a.ids.push(j+1)}
    for(let a=0;a<dates.length;a++){
      const w=dates[a];
      for(let b=a+1;b<dates.length&&dates[b].from<w.to;b++){
        mark(w.i,dates[b].i);mark(dates[b].i,w.i);
      }
    }
    overlaps.forEach((o,i)=>{
      if(o.n)notes[i].push('与第 '+o.ids.sort((a,b)=>a-b).join('、')+(o.n>3?' 等 '+o.n:'')+' 项时间重叠，请核对是否同场考试');
    });
    return {dates,overlaps,alerts:notes.map(x=>x.join('。'))};
  }
  const dateLabel=w=>w.from.replace('T',' ')+' – '+(w.to.slice(0,10)===w.from.slice(0,10)?w.to.slice(11):w.to.replace('T',' '));
  // 用 UTC 时间写入日历，避免设备当前时区影响北京时间。
  function calendar(dates,find) {
    const utc=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
    const iso=t=>utc(new Date(t+':00+08:00'));
    const quote=s=>String(s).replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&');
    const out=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Anhui Danzhao//Study Plan//ZH-CN','CALSCALE:GREGORIAN'];
    const now=utc(new Date()),enc=new TextEncoder();
    for(const w of dates){
      const pair=find(w);
      if(!pair)continue;
      const name=pair.c.name+' · '+w.name;
      const id=Array.from(enc.encode(w.name+'|'+w.code),v=>v.toString(16).padStart(2,'0')).join('');
      out.push('BEGIN:VEVENT','UID:'+w.id+'-'+id+'@anhui-danzhao.local','DTSTAMP:'+now,
        'DTSTART:'+iso(w.from),'DTEND:'+iso(w.to),'SUMMARY:'+quote('校考 · '+name),
        'DESCRIPTION:个人填写的校考时间，请按准考证核对。','END:VEVENT');
    }
    out.push('END:VCALENDAR');
    const fold=line=>{
      let bytes=0,s='';
      for(const c of line){
        const n=enc.encode(c).length;
        if(bytes+n>75){s+='\r\n ';bytes=1}
        bytes+=n;s+=c;
      }
      return s;
    };
    return out.map(fold).join('\r\n')+'\r\n';
  }
  function print(rows,find){
    const a=audit(rows,find),{alerts}=schedule(rows);
    const report=document.createElement('section');report.id='plan-report';
    report.innerHTML='<h1>2027 志愿备忘</h1><p>普通高职 '+a.regular+' / 3 所　对口本科 '+a.b+' / 1 项　老区专项 '+a.area+' / 3 所</p>'+
      '<p>专业、通道和费用参考 2026 年计划。以下意向仅供个人整理，请按 2027 年章程与准考证核对。时间为北京时间。</p>'+
      a.warn.map(t=>'<p>'+t+'</p>').join('')+
      rows.map((w,i)=>{
        const pair=find(w);
        const time=stamp(w.from)&&stamp(w.to)&&w.from<w.to?dateLabel(w):'未排期';
        return '<article><h2>'+(i+1)+'. '+esc(pair?.c.name||'院校待核')+' · '+esc(w.name)+'</h2><p>'+
          (labels[selected(pair,w)]||'通道待选')+'　'+(waivedTuition(pair?.m)?annualFee(pair.m)+'（限条件）':pair?.m.fee>0?'参考学费 '+pair.m.fee+' 元/年':'学费待核')+
          '</p><p>校考　'+time+'</p>'+checkForWish(pair,w)+(alerts[i]?'<p>'+alerts[i]+'</p>':'')+'</article>';
      }).join('')+'<footer>安徽单招信息查询 · 个人清单，不代表正式填报结果</footer>';
    document.getElementById('plan-report')?.remove();
    document.body.append(report);
    document.body.classList.add('printing-plan');
    const clear=()=>{report.remove();document.body.classList.remove('printing-plan');window.removeEventListener('afterprint',clear)};
    window.addEventListener('afterprint',clear);
    try{window.print()}catch(e){clear();throw e}
  }
  // Compare saved choices by identity, never by display position. No archive writes.
  function comparePlans(left,right,budget){
    const index=new Map();
    for(const c of COLLEGES)if(!c.stoppedEnrollment)index.set(c.id,c);
    const find=w=>{
      const c=index.get(w.id),m=c?.majors?.find(m=>m.name===w.name&&(m.code||'')===w.code);
      return m?{c,m}:null;
    };
    function summarize(rows){
      const a=audit(rows,find),{dates,alerts,overlaps}=schedule(rows);
      const items=rows.map((w,i)=>{
        const pair=find(w),m=pair?.m;
        const key=JSON.stringify([w.id,w.name,w.code]);
        const path=selected(pair,w),fee=m?.fee>0?m.fee:null;
        const cost=waivedTuition(m)?'waiver':fee===null?'pending':budget!==''&&fee>Number(budget)?'over':'';
        return {key,i,w,school:pair?.c.name||'计划待核',path:labels[path]||'通道待核',
          fee:m?annualFee(m):'金额待核',cost,alert:alerts[i]};
      });
      return {items,a,missing:rows.length-dates.length,clashes:overlaps.filter(o=>o.n).length,
        over:items.filter(x=>x.cost==='over').length,pending:items.filter(x=>x.cost==='pending').length,
        waiver:items.filter(x=>x.cost==='waiver').length};
    }
    const l=summarize(left),r=summarize(right);
    const remaining=new Map(r.items.map(item=>[item.key,item]));
    const groups=[[],[],[],[]];
    for(const x of l.items){
      const y=remaining.get(x.key);
      if(!y){groups[1].push({x});continue}
      remaining.delete(x.key);
      const diff=[];
      if(x.path!==y.path)diff.push('通道');
      if(['from','to'].some(k=>(x.w[k]||'')!==(y.w[k]||'')))diff.push('时间');
      if(x.i!==y.i)diff.push('顺序');
      if(x.alert!==y.alert&&!diff.includes('时间'))diff.push('时间提醒');
      groups[diff.length?0:3].push({x,y,diff});
    }
    for(const y of remaining.values())groups[2].push({y});
    return {l,r,groups};
  }

  return {comparePlans,admissionCheck,checkForWish,choices,valid,selector,audit,panel,guide,stamp,schedule,dateLabel,calendar,print};
})();