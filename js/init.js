/* 安徽单招信息查询 —— 全站引导脚本（每页加载）
 * 1) 注册 Service Worker：二次访问走本地缓存，国内网络下体感从数秒降到几乎瞬开
 * 2) 反框架嵌套：页面被别站用 iframe 套住时跳回顶层（防点击劫持 / 仿站套壳）
 *    —— GitHub Pages 不能自定义响应头，CSP 的 frame-ancestors 在 meta 里无效，只能靠这一段兜底
 */
(function () {
  'use strict';

  // 1) Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('DOMContentLoaded', function () {
      navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(reg=>{
        const hint=navigator.connection;
        if(hint?.saveData||/2g|3g/.test(hint?.effectiveType||''))return;
        const page=document.body.dataset.page;
        const queue=page==='index'?['lookup','index','score-trend']:page==='college-list'?['college-detail']:[page];
        const warm=key=>reg.active?.postMessage({type:'warm',page:key});
        queue.forEach((k,i)=>setTimeout(()=>{if(!document.hidden)warm(k)},100+i*1400));
        let last='';
        document.addEventListener('pointerover',e=>{
          if(e.pointerType!=='mouse')return;
          const a=e.target.closest('a[href]');
          if(!a||a.origin!==location.origin)return;
          const name=a.pathname.split('/').pop().replace(/\.html$/,'');
          if(name!==last){last=name;warm(name)}
        },{passive:true});
      }).catch(()=>{});
    });
  }

  // 2) 反嵌套
  try {
    if (window.top !== window.self) {
      window.top.location.href = window.self.location.href;
    }
  } catch (e) {
    // 跨域无法改写 top，直接把本身藏起来，避免被当作套壳内容展示
    document.documentElement.style.display = 'none';
  }
})();

// 桌面导航与键盘操作。保留移动端各页原有入口。
document.addEventListener('DOMContentLoaded', () => {
  const page=document.querySelector('.page');
  if(!page)return;
  const section=document.body.dataset.page;
  const header=document.createElement('header');
  header.className='desktop-head';
  const route=[['index','首页'],['college-list','院校库'],['major-search','专业库'],['score-trend','录取分数'],['timeline','报考日历'],['guide','报考指南'],['favorites','我的清单']];
  header.innerHTML='<nav aria-label="主要导航"><a href="index.html" class="wordmark"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12 16 5l13 7-13 7zM8 15v7l8 4 8-4v-7M29 12v10"/></svg>安徽单招信息查询</a>'+route.map(([key,label])=>'<a href="'+key+'.html" '+(section===key?'aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>';
  page.before(header);
  document.querySelectorAll('input[placeholder]').forEach(el=>{
    if(!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.placeholder);
  });
  document.querySelectorAll('.back-btn').forEach(el=>el.setAttribute('aria-label','返回上一页'));
  document.querySelectorAll('.tabbar').forEach(el=>{el.setAttribute('role','navigation');el.setAttribute('aria-label','底部导航')});
  const heading=document.querySelector('.navbar .title');
  if(heading && section!=='index'){heading.setAttribute('role','heading');heading.setAttribute('aria-level','1')}
  for (const el of document.querySelectorAll('.prob-type-tab,.tab-item,.faq-q')){
    if(el.tagName==='DIV'){el.tabIndex=0;el.setAttribute('role','button');el.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();el.click()}})}
  }
});


/* 手机触摸时立即给出反馈，返回历史页后清除。 */
if(typeof window!=='undefined'&&window.addEventListener){
  let timer;
  const clearNav=()=>{clearTimeout(timer);document.documentElement.classList.remove('loading-next')};
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||a.target||a.download||a.origin!==location.origin||a.pathname===location.pathname&&a.search===location.search)return;
    clearTimeout(timer);
    timer=setTimeout(()=>{document.documentElement.classList.add('loading-next');timer=setTimeout(clearNav,12000)},120);
  });
  window.addEventListener('pageshow',clearNav);
  window.addEventListener('pagehide',clearNav);
}

if(typeof navigator!=='undefined'&&(navigator.connection?.saveData||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=2)){
  document.documentElement?.classList?.add('quiet');
}
if(typeof IntersectionObserver!=='undefined')window.addEventListener('DOMContentLoaded',()=>{
  const header=document.querySelector('.page .navbar');
  const title=header?.querySelector('.title');
  const school=document.getElementById('detail-head');
  if(!header||!title||!school||!window.IntersectionObserver)return;
  const name=school.querySelector('.name')?.firstChild?.textContent?.trim();
  if(!name)return;
  const initial=title.textContent;
  const observer=new IntersectionObserver(([entry])=>{
    const compact=!entry.isIntersecting&&entry.boundingClientRect.top<0;
    header.classList.toggle('compact',compact);
    title.textContent=compact?name:initial;
  },{rootMargin:'-58px 0px 0px 0px'});
  observer.observe(school);
});

// A slow image must never obscure the name or delay search and navigation.
if(typeof Image==='function' && typeof document!=='undefined' && document.currentScript){
  const site=new URL('../',document.currentScript.src);
  const ready=(path,flag)=>{
    const image=new Image();
    image.fetchPriority='low';
    image.onload=async()=>{
      try{if(image.decode)await image.decode()}catch{return}
      document.documentElement.classList.add(flag);
    };
    image.src=new URL(path,site).href;
  };
  const page=document.body.dataset.page;
  if(['index','college-detail','college-list'].includes(page)){
    ready('campus/seals.webp','badges-ready');
    if(page==='college-detail'){
      const id=Number(new URLSearchParams(location.search).get('id'));
      const key=id===94?35:id===95?55:id;
      if([1,2,5,6,9,10,12,14,15,16,21,24,25,26,33,35,37,38,39,40,41,42,45,46,47,49,50,54,55,62,63,64,66,67,75,76,79,80,81,83,85,86,87,88,91,92,93].includes(key)){
        ready('campus/'+key+'.webp','campus-ready');
      }
    }
  }
}
