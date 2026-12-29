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
      // A newly activated worker can claim an already loading page before DOMContentLoaded.
      const navigation=window.performance?.getEntriesByType?.('navigation')?.[0];
      const firstView=!navigator.serviceWorker.controller||navigation?.workerStart===0;
      navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(reg=>{
        const page=location.pathname.split('/').pop().replace(/\.html$/,'')||'index';
        const id=page==='college-detail'?new URLSearchParams(location.search).get('id'):null;
        const warm=(key,school)=>reg.active?.postMessage({type:'warm',page:key,id:school});
        if(firstView)warm(page,id);
        const hint=navigator.connection;
        if(hint?.saveData||/2g|3g/.test(hint?.effectiveType||''))return;
        // Warm only on an actual navigation hint. Never race the first search with speculative downloads.
        let last='',intent;
        const hintPage=e=>{
          if(e.type==='pointerover'&&e.pointerType!=='mouse')return;
          const a=e.target.closest('a[href]');
          if(!a||a.origin!==location.origin)return;
          const name=a.pathname.split('/').pop().replace(/\.html$/,'');
          const dest=new URL(a.href);
          const school=name==='college-detail'?dest.searchParams.get('id'):null;
          const key=name+':'+(school||'');
          if(key!==last&&['index','college-list','major-search','college-detail','score-trend','timeline','about','favorites','major-detail','ranking','probability'].includes(name)){
            clearTimeout(intent);
            const start=()=>{if(!document.hidden&&key!==last){last=key;warm(name,school)}};
            if(e.type==='pointerdown')start();
            else intent=setTimeout(()=>{if(a.matches(':hover'))start()},160);
          }
        };
        document.addEventListener('pointerover',hintPage,{passive:true});
        document.addEventListener('pointerdown',hintPage,{passive:true});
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

// If the static host drops a deferred dependency, keep a recovery path visible.
if(typeof document!=='undefined'&&document.currentScript&&typeof window.addEventListener==='function'){
  const notice=()=>{
    if(document.getElementById('asset-retry')||document.getElementById('profile-loading')||document.getElementById('grade-loading')&&typeof COLLEGES==='undefined')return;
    const slot=document.querySelector('.page');if(!slot)return;
    const box=document.createElement('p');box.id='asset-retry';box.className='major-info';box.setAttribute('role','alert');
    box.innerHTML='部分资料加载失败，请检查网络。 <button type="button">重新加载</button>　<a href="index.html">回首页</a>';
    box.querySelector('button').onclick=()=>location.reload();
    const bar=slot.querySelector('.navbar');if(bar)bar.after(box);else slot.prepend(box);
  };
  window.addEventListener('error',e=>{if(e.target?.matches?.('script[defer][src]'))notice()},true);
  document.addEventListener('DOMContentLoaded',()=>{
    if(document.querySelector('script[src^="js/app"]')&&typeof renderIndex!=='function'&&typeof renderFavorites!=='function'&&typeof renderCollegeList!=='function'&&typeof renderMajorSearch!=='function')notice();
    if(document.querySelector('script[defer][src^="js/data"]')&&typeof COLLEGES==='undefined')notice();

  });
}

// Shared with tools/home-shell.cjs for the static first view.
function desktopNavigation(section){
  const route=[['index','首页'],['college-list','院校库'],['major-search','专业库'],['score-trend','录取分数'],['timeline','报考日历'],['guide','报考指南'],['favorites','我的备考']];
  return '<nav aria-label="主要导航"><a href="index.html" class="wordmark"><svg aria-hidden="true" viewBox="0 0 32 32" fill="none"><path d="M2 25 13 5.5a2.1 2.1 0 0 1 3.7.1l3.6 7-4.2 3.8-2.1-4.3L7 25Z" fill="white"/><path d="m11 25 11.6-12.5L30 25h-6l-2.7-5.1-5 5.1Z" fill="#9eeeff"/><path d="M24 1.8c.8 3.2 1.6 4 4.8 4.8-3.2.8-4 1.6-4.8 4.8-.8-3.2-1.6-4-4.8-4.8C22.4 5.8 23.2 5 24 1.8Z" fill="white"/></svg>安徽单招信息查询</a>'+route.map(([key,label])=>'<a href="'+key+'.html" '+(section===key?'aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>';
}

// 桌面导航与键盘操作。保留移动端各页原有入口。
document.addEventListener('DOMContentLoaded', () => {
  const page=document.querySelector('.page');
  if(!page)return;
  const section=document.body.dataset.page;
  const header=document.createElement('header');
  header.className='desktop-head';
  if(!document.querySelector('header.desktop-head')){
    header.innerHTML=desktopNavigation(section);
    page.before(header);
  }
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
function bindNavigationFeedback(){
  if(window.homeNavigationBound)return;
  window.homeNavigationBound=true;
  let timer;
  const clearNav=()=>{clearTimeout(timer);document.documentElement.classList.remove('loading-next')};
  function start(){
    clearTimeout(timer);
    timer=setTimeout(()=>{document.documentElement.classList.add('loading-next');timer=setTimeout(clearNav,12000)},120);
  }
  document.addEventListener('submit',e=>{
    if(!e.defaultPrevented&&e.target.matches('form[role="search"]'))start();
  });
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||a.target||a.download||a.origin!==location.origin||a.pathname===location.pathname&&a.search===location.search)return;
    start();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)clearNav()});
  window.addEventListener('pagehide',clearNav);
}
if(typeof window!=='undefined'&&window.addEventListener)bindNavigationFeedback();

if(typeof navigator!=='undefined'&&(navigator.connection?.saveData||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=2)){
  document.documentElement?.classList?.add('quiet');
}
if(typeof IntersectionObserver!=='undefined')window.addEventListener(window.schoolDataReady?'school-rendered':'DOMContentLoaded',()=>{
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
  const badgeVersion=new URL(document.currentScript.src).search;
  function hydrateImages(){
    const loadBadges=()=>ready('campus/seals.webp','badges-ready');
    const hot=page==='index'&&document.querySelector('#hot-colleges');
    if(hot&&typeof IntersectionObserver==='function'){
      const observer=new IntersectionObserver(entries=>{
        if(!entries.some(entry=>entry.isIntersecting))return;
        observer.disconnect();loadBadges();
      },{rootMargin:'180px 0px'});
      observer.observe(hot);
    }else if(page!=='college-detail')loadBadges();
    else {
      const badge=document.querySelector('#detail-head .seal');
      const id=badge?.className.match(/(?:^|\s)s(\d+)(?:\s|$)/)?.[1];
      // Fetch one original cell. The full atlas remains available for lists and failures.
      if(id&&[1,2,4,6,8,9,10,12,14,15,16,20,21,24,25,26,28,30,31,33,35,37,38,39,40,41,44,45,47,49,50,51,54,55,57,60,62,63,64,66,67,69,70,72,74,75,79,81,82,83,84,85,87,88,91,5,18,29,42,52,76,78,80,86,92,93,7,34,46,61,65].includes(Number(id))){
        const sheet=document.createElement('link');
        sheet.rel='stylesheet';sheet.fetchPriority='low';
        sheet.href=new URL('css/seal-'+id+'.css'+badgeVersion,site).href;
        sheet.onload=()=>document.documentElement.classList.add('badges-ready');
        sheet.onerror=loadBadges;
        document.head.appendChild(sheet);
      }
    }
    if(page==='college-detail'){
      const id=Number(new URLSearchParams(location.search).get('id'));
      const key=id===94?35:id===95?55:id;
      if([1,2,5,6,9,10,12,14,15,16,21,24,25,26,33,35,37,38,39,40,41,42,45,46,47,49,50,54,55,62,63,64,66,67,75,76,79,80,81,83,85,86,87,88,91,92,93].includes(key)){
        ready('campus/'+key+'.webp','campus-ready');
      }
    }
  }
  // Wait for the data before downloading the crest atlas or campus photo.
  if(page==='college-detail')window.addEventListener('school-rendered',hydrateImages,{once:true});
  else if(page==='college-list')document.addEventListener('DOMContentLoaded',()=>{
    if(document.querySelector('#college-list .college-card'))hydrateImages();
    else {
      const list=document.getElementById('college-list');
      if(!list)return;
      const observer=new MutationObserver(()=>{
        if(list.querySelector('.college-card')){observer.disconnect();hydrateImages()}
      });
      observer.observe(list,{childList:true,subtree:true});
    }
  },{once:true});
  else if(page==='index')hydrateImages();
}
