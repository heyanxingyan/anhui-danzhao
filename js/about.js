(()=>{
  const q=id=>document.getElementById(id);
  const input=q('source-search'),select=q('source-track'),more=q('more-sources'),results=q('source-results');
  if(!results||typeof CHARTERS_2026==='undefined'||typeof COLLEGES==='undefined')return;
  const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node};
  const track=c=>c.isDuikouBenke?'对口本科':'分类考试';
  let filtered=[],shown=0;
  function render(){
    const children=document.createDocumentFragment();
    for(const c of filtered.slice(shown,shown+6)){
      const card=el('article',''),title=el('a',c.name+' ›');
      title.href='college-detail.html?id='+c.id;
      card.append(title,el('small',c.city+' · '+track(c)));
      const links=CHARTERS_2026[c.id];
      if(links)links.forEach((url,i)=>{
        const a=el('a',(links.length>1?(i?'原安徽商贸':'原安徽机电')+' · ':'')+'2026 年招生章程 ↗');
        a.target='_blank';a.rel='noopener noreferrer';a.href=url;
        card.append(a)
      });
      else card.append(el('p','2026 年停招'));
      children.append(card)
    }
    results.append(children);shown=results.childElementCount;
    more.hidden=shown>=filtered.length;
    q('source-status').textContent='共 '+filtered.length+' 条记录，显示 '+shown+' 条'+(filtered.length?'':'。请换用学校全名或城市。');
  }
  function filter(){
    const term=input.value.trim();
    filtered=COLLEGES.filter(c=>(!select.value||track(c)===select.value)&&
      [c.name,c.city,...(c.id===21?['安徽机电职业技术学院','安徽商贸职业技术学院']:[]),...(c.id===52?['铜职']:[])].some(w=>w?.includes(term)));
    results.replaceChildren();shown=0;render()
  }
  input.oninput=select.onchange=filter;more.onclick=render;filter();
  const form=q('correction-form'),status=q('copy-state'),output=q('feedback-output');
  const clear=()=>{output.hidden=true;output.value='';status.textContent=''};
  form.onreset=form.oninput=clear;
  form.onsubmit=async e=>{
    e.preventDefault();
    const {topic,year,note,source}=Object.fromEntries(new FormData(form));
    if(!topic.trim()||!note.trim()){status.textContent='请补充页面和需要核对的内容。';return}
    const text=['安徽单招信息查询 · 纠错',year+' 年　'+topic.trim(),note.trim(),source.trim()].filter(Boolean).join('\n');
    output.value=text;output.hidden=false;
    try{await navigator.clipboard.writeText(text);if(output.value===text)status.textContent='已复制。请检查内容后自行发送。'}
    catch{if(output.value===text){status.textContent='请长按下方内容复制后自行发送。';output.select()}}
  }
})();