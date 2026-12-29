/* ============================================================
 * 安徽单招信息查询 - 全局逻辑
 * ============================================================ */

// ========== 工具函数 ==========
function getQuery(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ========== ECharts 按需加载 ==========
 * 为什么不在 <head> 里同步引入：echarts.min.js 有 1.03MB（gzip 约 338KB），
 * 而全站只有「院校详情页的分数走势图」和「分数走势页」两个地方真正需要它。
 * 原先 college-detail.html 在 <head> 第 8 行从 unpkg CDN 同步加载，
 * 结果①阻塞整页渲染 ②每次打开都要多一次跨域请求（DNS+TLS+下载）③CDN 在国内不稳。
 * 现在改为：先把页面渲染出来，等真要画图时再加载本地 js/echarts.min.js，
 * 并且同一个页面的多次请求会复用同一个 Promise（不会重复下载）。
 */
let _echartsLoading = null;
function withECharts(cb) {
  if (typeof echarts !== 'undefined') { cb(echarts); return; }
  if (!_echartsLoading) {
    _echartsLoading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      // 用相对路径，兼容 GitHub Pages 子目录部署
      s.src = 'js/echarts.min.js';
      s.async = true;
      s.onload = () => (typeof echarts !== 'undefined' ? resolve(echarts) : reject(new Error('echarts 已加载但未挂载到全局')));
      s.onerror = () => reject(new Error('echarts 加载失败'));
      document.head.appendChild(s);
    }).catch((err) => {
      _echartsLoading = null;   // 失败后允许重试
      throw err;
    });
  }
  _echartsLoading.then(cb).catch((err) => {
    console.warn('[echarts] ' + err.message);
    const tip = document.createElement('div');
    tip.style.cssText = 'padding:24px 12px;text-align:center;color:#999;font-size:13px';
    tip.textContent = '图表组件加载失败，请检查网络后刷新重试';
    const host = document.querySelector('.chart-box') || document.getElementById('score-chart') || document.getElementById('trend-score');
    if (host) { host.innerHTML = ''; host.appendChild(tip); }
  });
}

// 分数年份标签：只认 2026 官方最低分；没有就如实显示「分数待查证」。
// 说明：2026-10 起剔除了早期估算生成的 minScore2024/minScore2025（与官方分全面冲突），
// 所以这里不再回退到那两个字段——查不到就如实说「待查证」，不猜。
function scoreLabel(c) {
  if (c.stoppedEnrollment) return '未收录当年计划';
  if (c.scorePending) return '分数来源待核';
  const lines = [];
  if (!c.isDuikouBenke && Number.isFinite(c.minScore2026)) lines.push('普高 ' + c.minScore2026);
  if (Number.isFinite(c.minScore2026Zhongzhi)) lines.push((c.isDuikouBenke ? '对口本科 ' : '中职 ') + c.minScore2026Zhongzhi);
  return lines.length ? '2026 校级最低分 · ' + lines.join(' / ') + (c.scoreScope ? ' · ' + c.scoreScope : '') : '校级最低分待查证';
}

// ========== 底部 Tab 导航渲染 ==========
// 2026 视觉改版：Emoji 图标统一更换为 24px 线性 SVG（stroke 1.8 / currentColor），
// 与 css/style.css 的 .tabbar-item .icon 尺寸规则配套
const TAB_ITEMS = [
  { key: 'index', name: '首页', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.8V20h13V9.8"/><path d="M9.8 20v-5.5h4.4V20"/></svg>', href: 'index.html' },
  { key: 'college', name: '院校', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 3 9h18z"/><path d="M5 9v9M9.3 9v9M14.7 9v9M19 9v9"/><path d="M3.5 18h17M4 21h16"/></svg>', href: 'college-list.html' },
  { key: 'major', name: '专业', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10 5 7.5 4.5 4 4.5v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-14c-3.5 0-6 .5-8 2z"/><path d="M12 6.5v14"/></svg>', href: 'major-search.html' },
  { key: 'score', name: '分数', href: 'score-trend.html', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 3v17h17M8 15v-4m5 4V6m5 9V9"/></svg>' },
  { key: 'me', name: '我的', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 20.5v-1.8a4.2 4.2 0 0 0-4.2-4.2H8.7a4.2 4.2 0 0 0-4.2 4.2v1.8"/><circle cx="12" cy="7.2" r="4"/></svg>', href: 'favorites.html' }
];

function renderTabbar(activeKey) {
  const bar = document.querySelector('.tabbar');
  if (!bar || (activeKey === 'index' && bar.dataset.staticNav === 'index')) return;
  if (['score-trend','probability','recommend','archive'].includes(document.body.dataset.page)) activeKey = 'score';
  bar.innerHTML = TAB_ITEMS.map(item => `
    <a href="${item.href}" class="tabbar-item ${item.key === activeKey ? 'active' : ''}">
      <span class="icon">${item.icon}</span>
      <span>${item.name}</span>
    </a>
  `).join('');
}

// ========== 顶部导航栏 ==========
/* 返回键兜底：从微信分享/扫码/新标签直接打开时没有可回退的历史，
 * 单纯 history.back() 会「点了没反应」。这里没历史就回首页，保证一定有反馈。 */
function backOrHome() {
  if (window.history && window.history.length > 1) {
    window.history.back();
    return;
  }
  location.href = 'index.html';
}
window.backOrHome = backOrHome;

function renderNavbar(title, showBack = true) {
  const nav = document.querySelector('.navbar');
  if (!nav) return;
  nav.innerHTML = `
    ${showBack ? '<button class="back-btn" aria-label="返回" onclick="backOrHome()">‹</button>' : ''}
    <div class="title">${title}</div>
  `;
}

// ========== 收藏功能（localStorage） ==========
function savedIds(key){
  try{const ids=JSON.parse(localStorage.getItem(key)||'[]');
    return Array.isArray(ids)?[...new Set(ids.filter(id=>typeof id==='number'||typeof id==='string').map(Number).filter(id=>Number.isSafeInteger(id)&&id>0))]:[];
  }catch{return []}
}
function writeIds(key,ids){
  try{localStorage.setItem(key,JSON.stringify(ids));return true}
  catch{toast('浏览器未能保存，请检查本地存储权限或剩余空间');return false}
}
function getFavs(){return savedIds('anhui_danzhao_favs')}
function toggleFav(id){
  id=Number(id);
  const favs=getFavs(),on=favs.includes(id);
  if(!writeIds('anhui_danzhao_favs',on?favs.filter(x=>x!==id):[...favs,id]))return on;
  toast(on?'已取消收藏':'收藏成功');
  return !on;
}
function isFav(id) {
  return getFavs().includes(Number(id));
}

// ========== 院校对比（localStorage: compareList，最多4所） ==========
function getCompareList(){return savedIds('anhui_danzhao_compare').slice(0,4)}

function inCompare(id) {
  return getCompareList().includes(Number(id));
}

// 返回操作后是否在对比列表中；超出4所返回 'full'
function toggleCompare(id){
  id=Number(id);
  const list=getCompareList(),on=list.includes(id);
  if(!on&&list.length>=4)return 'full';
  return writeIds('anhui_danzhao_compare',on?list.filter(x=>x!==id):[...list,id])?!on:null;
}
function removeFromCompare(id){return writeIds('anhui_danzhao_compare',getCompareList().filter(x=>x!==Number(id)))}

/* ============================================================
 * 各页面渲染入口（DOMContentLoaded 后根据 body 的 data-page 判断）
 * ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  if (!page) return;

  const handlers = {
    'index': renderIndex,
    'college-list': renderCollegeList,
    'college-detail': renderCollegeDetail,
    'major-search': renderMajorSearch,
    'major-detail': renderMajorDetail,
    'score-trend': renderScoreTrend,
    'category': renderCategory,
    'gaozhong': renderGaozhong,
    'zhongzhi': renderZhongzhi,
    'zhuanxiang': renderZhuanxiang,
    'campus': renderCampus,
    'zhuanxiang-tuiyi': renderZhuanxiangTuiyi,
    'zhuanxiang-laoxiang': renderZhuanxiangLaoxiang,
    'zhuanxiang-xiangcun': renderZhuanxiangXiangcun,
    'ranking': renderRanking,
    'benke': renderBenke,
    'compare': renderCompare,
    'favorites': renderFavorites,
    'guide': renderGuide,
    'faq': renderFaq,
    'recommend': renderRecommend,
    'timeline': renderTimeline,
    'about': renderAbout
  };

  if (['college-list','major-search','score-trend'].includes(page) && typeof COLLEGES==='undefined') return;
  if(page==='college-detail' && window.schoolDataReady){
    window.schoolDataReady.then(ok=>{
      const status=document.getElementById('detail-loading');
      if(!ok||typeof COLLEGES==='undefined'||typeof EXAM_GROUPS==='undefined'){
        (document.getElementById('detail-progress')||status).innerHTML='院校资料暂时无法加载。请检查网络后重试。 <a href="">重新加载</a> · <a href="college-list.html">返回院校库</a>';
        document.querySelector('.tab-switch')?.setAttribute('hidden','');
        return;
      }
      status.remove();renderCollegeDetail();
      document.querySelector('.tab-switch')?.removeAttribute('hidden');
      window.dispatchEvent(new Event('school-rendered'));
    });
  }else if(handlers[page]) handlers[page]();
  if (document.querySelector('[data-prep-badge], [data-prep-reg-flag], [data-prep-reg-hint]')) {
    applyPrepStatus();
    document.addEventListener('visibilitychange', applyPrepStatus);
    window.addEventListener('pageshow', applyPrepStatus);
    setTimeout(() => {
      applyPrepStatus();
      setInterval(applyPrepStatus, 60000);
    }, 60000 - Date.now() % 60000);
  }
  renderFooter();
});

/* ============================================================
 * 2027年分类考试/对口招生报名状态 · 按当前时间自动判断
 *
 * 报名窗口是省教育招生考试院2026-12-24发布的固定时段：
 *   2027-01-19 10:00 ~ 2027-01-23 17:00（缴费截止 2027-01-24 17:00）
 *
 * 本站是纯静态站，如果把「报名进行中」写死进 HTML，10月21日一过就变成错信息。
 * 所以状态一律由这里按浏览器时间算，自动在
 *   即将开始 → 报名进行中（剩 N 天/小时） → 报名已截止
 * 之间切换；页面只留空容器和 data-* 标记，不再手写状态文字。
 * ============================================================ */
const PREP_REG_START = Date.parse('2027-01-19T10:00:00+08:00');
const PREP_REG_END = Date.parse('2027-01-23T17:00:00+08:00');

function prepRegState(now) {
  const t = now == null ? Date.now() : now;
  // 天数用 floor（向下取整）：10月18日距 21 日 17:00 截止是「3 天多」，
  // 写成 ceil 会显示「剩余 4 天」，比实际多算一天，容易让考生误判。
  if (t < PREP_REG_START) {
    const days = Math.floor((PREP_REG_START - t) / 86400000);
    const hours = Math.max(1, Math.ceil((PREP_REG_START - t) / 3600000));
    return { key: 'before', label: '即将开始', hint: (days >= 1 ? `距开始 ${days} 天` : `距开始 ${hours} 小时`) + ' · 缴费截止1月24日17:00' };
  }
  if (t < PREP_REG_END) {
    const ms = PREP_REG_END - t;
    const days = Math.floor(ms / 86400000);
    const hours = Math.max(1, Math.ceil(ms / 3600000));
    return { key: 'open', label: '报名进行中', hint: (days >= 1 ? `报名剩余 ${days} 天` : `报名剩余 ${hours} 小时`) + ' · 缴费截止1月24日17:00' };
  }
  return { key: 'closed', label: '报名已截止', hint: t < Date.parse('2027-01-24T17:00:00+08:00') ? '已报名请及时缴费' : '报名及缴费已结束' };
}

function nextMilestone(now) {
  const events=[
    ['01-19T10:00','报名开始'],['01-23T17:00','报名截止'],['01-24T17:00','报名缴费截止'],
    ['02-28T09:00','文化测试开始'],['02-28T11:30','文化测试结束'],
    ['03-06T10:00','志愿填报开始'],['03-09T17:00','志愿填报截止'],
    ['03-12T00:00','院校考试期开始'],['04-06T10:00','预录取确认开始'],['04-08T17:00','预录取确认截止'],
    ['04-10T10:00','递补确认开始'],['04-11T17:00','递补确认截止'],['04-14T10:00','高考补缴费开始'],['04-18T17:00','高考补缴费截止']
  ];
  if(now>=Date.parse('2027-03-12T00:00:00+08:00')&&now<Date.parse('2027-03-27T00:00:00+08:00'))return '院校考试期间 · 请核对准考证';
  for(const [at,title] of events){
    const left=Date.parse('2027-'+at+':00+08:00')-now;
    if(left<=0)continue;
    const remain=left>=86400000?Math.floor(left/86400000)+'天':left>=3600000?Math.floor(left/3600000)+'小时':Math.ceil(left/60000)+'分钟';
    return Number(at.slice(0,2))+'月'+Number(at.slice(3,5))+'日'+title+' · 还剩'+remain;
  }
  return '本轮安排已结束';
}

function applyPrepStatus() {
  document.querySelectorAll('[data-next-event]').forEach(el=>el.textContent=nextMilestone(Date.now()));
  const st = prepRegState();
  document.querySelectorAll('[data-prep-badge]').forEach((el) => {
    el.textContent = st.key === 'open' ? '单招报名进行中' : (st.key === 'before' ? '报名未开始' : '单招报名已截止');
    el.classList.toggle('is-live', st.key === 'open');
    el.classList.toggle('is-closed', st.key === 'closed');
  });
  document.querySelectorAll('[data-prep-reg-flag]').forEach((el) => {
    el.textContent = st.label;
    el.classList.toggle('is-live', st.key === 'open');
    el.classList.toggle('is-closed', st.key === 'closed');
  });
  document.querySelectorAll('[data-prep-reg-hint]').forEach((el) => {
    el.textContent = st.hint;
  });
}

// ========== 首页备考时间轴折叠 ==========
function initPrepCollapse() {
  const tl = document.querySelector('.prep-timeline');
  const btn = document.getElementById('prep-toggle');
  if (!tl || !btn) return;

  // 幂等保护：renderIndex() 与 DOMContentLoaded 都会调用本函数，
  // 若重复绑定，一次点击会触发两次 setState（展开又立刻收起），
  // 表现就是「点了没反应」——手机端尤其容易踩到。
  if (btn.dataset.collapseBound === '1') return;
  btn.dataset.collapseBound = '1';

  const extra = tl.querySelectorAll('.prep-item.is-extra').length;
  const label = btn.querySelector('.prep-toggle-text');
  const KEY = 'anhui_danzhao_prep_open';

  const setState = (open) => {
    tl.classList.toggle('prep-collapsed', !open);
    btn.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    label.textContent = open ? '收起时间轴' : `展开后续 ${extra} 个节点`;
    try { localStorage.setItem(KEY, open ? '1' : '0'); } catch { }
  };

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { }
  setState(saved === '1');

  btn.addEventListener('click', () => {
    setState(tl.classList.contains('prep-collapsed'));
  });
}

// ========== 备考时间轴收纳页 ==========
function renderTimeline() {
  renderTabbar('');
}

// ========== 全站页脚：快捷导航 + 非盈利标识 + 署名水印 ==========
function renderFooter() {
  const page = document.querySelector('.page');
  if (!page || document.querySelector('.site-footer')) return;

  // 页脚快捷导航（收藏/对比/指南/推荐/常见问题）
  const nav = document.createElement('div');
  nav.className = 'foot-nav';
  nav.innerHTML = `
    <a href="favorites.html">收藏</a>
    <a href="compare.html">对比</a>
    <a href="guide.html">指南</a>
    <a href="recommend.html">相近分数</a>
    <a href="low-score.html">低分上公办</a>
    <a href="faq.html">常见问题</a>`;

  // 非盈利 / 永久免费 标识（全站每页可见）
  const free = document.createElement('div');
  free.className = 'free-flag';
  free.textContent = '本站为非盈利性质 · 永久免费 · 不代报名';

  // 防诈骗声明（页脚常驻；仿站冒名是本站面临的最现实风险）
  const anti = document.createElement('div');
  anti.className = 'foot-anti';
  anti.innerHTML = '唯一官方地址：<b>heyanxingyan.github.io/anhui-danzhao</b><br>'
    + '本站不向考生收取任何费用、不代报名、无「内部指标」、不承诺录取。'
    + '凡以本平台名义收费、代办、包过的，均为假冒。';

  // 署名水印
  const foot = document.createElement('div');
  foot.className = 'site-footer';
  foot.textContent = '抖音@星焉 整理制作';

  const bar = document.querySelector('.tabbar');
  if (bar) {
    page.insertBefore(nav, bar); page.insertBefore(free, bar);
    page.insertBefore(anti, bar); page.insertBefore(foot, bar);
  } else {
    page.appendChild(nav); page.appendChild(free);
    page.appendChild(anti); page.appendChild(foot);
  }
}

/* ============================================================
 * 1. 首页
 * ============================================================ */
function renderIndex() {
  renderTabbar('index');

  // 备考时间轴折叠（默认收起后续节点，展开状态本地记忆）
  initPrepCollapse();

  // 板块入口（三大板块各有独立页面；中职起点内含中职专科/对口本科子标签；专项计划内含三个子类别）
  const catEl = document.getElementById('category-grid');
  if (catEl && catEl.dataset?.staticNav !== 'index') {
    catEl.innerHTML = Object.values(CATEGORIES).map(c => {
      const hrefMap = { gaozhong: 'gaozhong.html', zhongzhi: 'zhongzhi.html', zhuanxiang: 'zhuanxiang.html' };
      const href = hrefMap[c.key] || `college-list.html?category=${c.key}`;
      return `
      <a href="${href}" class="category-card" style="text-decoration:none">
        <div class="icon">${c.icon}</div>
        <div class="name">${c.name}</div>
        <div class="desc">${c.desc}</div>
      </a>`;
    }).join('');
  }

  // 热门院校（横向滚动）
  const hotEl = document.getElementById('hot-colleges');
  if (hotEl && hotEl.dataset?.staticNav !== 'index') {
    const hot = COLLEGES.filter(c => c.hot && !c.stoppedEnrollment).slice(0, 6);
    hotEl.innerHTML = hot.map(c => `
      <a href="college-detail.html?id=${c.id}" class="college-chip">
        <div class="chip-top">
          <span aria-hidden="true" class="seal s${c.id===94?35:c.id===95?55:c.id}"></span>
          <div class="chip-body">
            <div class="name">${c.name}${c.stoppedEnrollment ? ' <span style="font-size:10px;background:#ff4d4f;color:#fff;padding:1px 5px;border-radius:8px">停招</span>' : ''}</div>
            <div class="meta">${c.city} · ${c.nature}</div>
          </div>
        </div>
        <div class="score">查看招生详情 ›</div>
      </a>
    `).join('');
  }

  // 分数查询搜索框（按钮点击 + 回车都触发）
  const scoreBtn = document.getElementById('score-search-btn');
  const scoreInput = document.getElementById('score-search-input');
  if (scoreBtn && scoreInput && !scoreInput.form) {
    const go = () => {
      const kw = scoreInput.value.trim();
      if (!kw) { toast('请输入院校名或专业名'); return; }
      location.href = `college-list.html?kw=${encodeURIComponent(kw)}`;
    };
    scoreBtn.addEventListener('click', go);
    scoreInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) go(); });
  }
}

/* ============================================================
 * 2. 院校列表页
 * ============================================================ */
let listState = { filtered: [], page: 1, pageSize: 20, loading: false };

function interviewTag(c) {
  const label = {regular:'有面试 · 看专业',policy:'鼓励政策面试',veteran:'退役专项面试'}[c.interview?.scope];
  return label ? '<span class="tag" style="color:#90520a">' + label + '</span>' : '';
}

function renderCollegeList() {
  renderTabbar('college');
  let category = ['gaozhong','zhongzhi','zhuanxiang','duikou'].find(x=>x===getQuery('category')) || '';
  const kw = getQuery('kw') || '';

  // 标题
  const titleMap = { gaozhong: '高中起点 · 院校列表', zhongzhi: '中职起点 · 院校列表', zhuanxiang: '专项计划 · 院校列表', duikou:'对口本科 · 院校列表' };
  renderNavbar(titleMap[category] || '院校列表', true);

  // 搜索框预填
  const searchInput = document.getElementById('college-search');
  if (kw && !searchInput.dataset?.edited) searchInput.value = kw;

  // 城市筛选
  const cities = [...new Set(COLLEGES.map(c => c.city))];
  const cityFilter = document.getElementById('city-filter');
  cityFilter.innerHTML = '<button class="filter-chip active" data-city="">全部</button>' +
    cities.map(c => `<button class="filter-chip" data-city="${c}">${c}</button>`).join('');

  // 办学性质筛选
  const natureFilter = document.getElementById('nature-filter');
  natureFilter.innerHTML = `
    <button class="filter-chip active" data-nature="">全部</button>
    <button class="filter-chip" data-nature="公办">公办</button>
    <button class="filter-chip" data-nature="民办">民办</button>
  `;

  // 类型筛选
  const types = [...new Set(COLLEGES.map(c => c.type))];
  const typeFilter = document.getElementById('type-filter');
  typeFilter.innerHTML = '<button class="filter-chip active" data-type="">全部类型</button>' +
    types.map(t => `<button class="filter-chip" data-type="${t}">${t}</button>`).join('');

  // 学历层次筛选（本科/专科）
  // 赛道入口（高中/中职/专项）下隐藏这一行：对口本科记录的 tags 只有 benke/duikou，
  // 赛道过滤后「对口本科」片永远 0 结果（中职生点了反而看不到对口本科，误导），
  // 「高职专科」等于全量，属于无效筛选。仅在「全部院校」入口显示。
  const levelFilter = document.getElementById('level-filter');
    levelFilter.innerHTML = `
    <button class="filter-chip active" data-level="">全部层次</button>
    <button class="filter-chip" data-level="本科">对口本科</button>
    <button class="filter-chip" data-level="专科">高职专科</button>
  `;
  const compareLink=document.getElementById('list-compare');
  const results=document.getElementById('college-list');
  function syncCompare(){
    const ids=getCompareList();
    compareLink.textContent=ids.length?'查看对比 '+ids.length+'/4 ›':'院校对比 ›';
    results.querySelectorAll('[data-pick]').forEach(btn=>{
      const picked=ids.includes(Number(btn.dataset.pick));
      btn.setAttribute('aria-pressed',String(picked));
      btn.textContent=picked?'已选':'＋对比';
    });
  }
  results.addEventListener('click',e=>{
    const btn=e.target.closest('[data-pick]');
    if(!btn)return;
    try{
      const state=toggleCompare(btn.dataset.pick);
      if(state===null)return;
      if(state==='full')return toast('最多对比 4 条，请先移除一条');
      syncCompare();
      toast(state?'已加入对比，可在列表上方查看':'已移出对比');
    }catch{toast('当前浏览器无法保存对比清单')}
  });
  window.addEventListener('pageshow',syncCompare);
  window.addEventListener('storage',syncCompare);
  compareLink.textContent=getCompareList().length?'查看对比 '+getCompareList().length+'/4 ›':'院校对比 ›';
  const trackBar=document.getElementById('list-track');
  const routes=[['','全部'],['gaozhong','普高'],['zhongzhi','中职高职'],['duikou','对口本科'],['zhuanxiang','专项']];
  function showTrack(){
    trackBar.style?.setProperty?.('--slot',routes.findIndex(r=>r[0]===category));
    levelFilter.style.display=category?'none':'';
    trackBar.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.track===category)));
  }
  trackBar.innerHTML=routes.map(([key,label])=>'<button type="button" data-track="'+key+'">'+label+'</button>').join('');
  showTrack();
  trackBar.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    category=btn.dataset.track;
    levelFilter.querySelectorAll('.filter-chip').forEach((b,i)=>b.classList.toggle('active',i===0));
    showTrack();
    renderNavbar(titleMap[category]||'院校列表',true);
    applyFilters(category,searchInput.value.trim());
  });

  // 录取规则筛选
  const ruleFilter = document.getElementById('rule-filter');
  ruleFilter.innerHTML = `
    <button class="filter-chip active" data-rule="">全部规则</button>
    <button class="filter-chip" data-rule="分数优先">分数优先</button>
    <button class="filter-chip" data-rule="志愿优先">志愿优先</button>
  `;

  // 面试筛选
  const interviewFilter = document.getElementById('interview-filter');
  interviewFilter.innerHTML = `
    <button class="filter-chip active" data-interview="">全部</button>
    <button class="filter-chip" data-interview="yes">普通报考有面试</button>
    <button class="filter-chip" data-interview="no">普通报考无面试</button>
    <button class="filter-chip" data-interview="special">仅专项或鼓励政策面试</button>
    <small style="width:100%;line-height:1.6">按 2026 年章程筛选。部分专业有面试即归入有面试。普通报考不含退役军人专项和鼓励政策，实操另看专业要求。</small>
  `;

  document.getElementById('reset-filters').addEventListener('click', () => {
    for(const bar of [cityFilter,natureFilter,typeFilter,levelFilter,ruleFilter,interviewFilter]){
      bar.querySelectorAll('.filter-chip').forEach((el,i)=>el.classList.toggle('active',i===0));
    }
    searchInput.value = '';
    category='';showTrack();renderNavbar('院校列表',true);
    applyFilters(category,'');
  });
  document.getElementById('load-more').addEventListener('click', loadMore);
  applyFilters(category, searchInput.value.trim());

  // 事件绑定
  [cityFilter, natureFilter, typeFilter, levelFilter, ruleFilter, interviewFilter].forEach(bar => {
    bar.addEventListener('click', e => {
      const chip = e.target.closest('.filter-chip');
      if (!chip) return;
      bar.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      applyFilters(category, searchInput.value.trim());
    });
  });

  searchInput.addEventListener('input', () => applyFilters(category, searchInput.value.trim()));

  // 下拉加载
  let scrollQueued=false;
  window.addEventListener('scroll', () => {
    if (listState.loading||scrollQueued) return;
    scrollQueued=true;
    requestAnimationFrame(()=>{scrollQueued=false;
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 100) {
      loadMore(category, searchInput.value.trim());
    }
    });
  }, {passive:true});
}

function applyFilters(category, kw) {
  let list = COLLEGES.filter(c => !c.stoppedEnrollment);
  const channel=['gaozhong','zhongzhi','zhuanxiang','duikou'].indexOf(category);
  if(channel>=0)list=list.filter(c=>channel===3?c.isDuikouBenke:!c.isDuikouBenke&&[c.plan2026Gaozhong,c.plan2026Zhongzhi,c.plan2026Zhuanxiang][channel]>0);
  listState.matches=new Map();
  const alias=kw&&typeof schoolAliasId==='function'?schoolAliasId(kw):0;
  if(kw){
    list=list.filter(c=>{
      const matches=[];
      if(c.majorNames?.includes(kw)){
        c.majorNames.split(' ').forEach((name,i)=>{
          if(!name.includes(kw))return;
          const seats=c.majorSeats[i];
          const n=channel<0?seats.reduce((a,b)=>a+b,0):seats[channel];
          if(n>0)matches.push({name,n});
        });
      }
      if(matches.length)listState.matches.set(c.id,matches);
      return (alias&&isAliasMatch(c.id,alias))||matches.length||c.name.includes(kw)||(c.city||'').includes(kw);
    });
  }
  listState.category=category;
  if(typeof history!=='undefined'&&history.replaceState){
    const params=new URLSearchParams(location.search);
    if(category)params.set('category',category);else params.delete('category');
    if(kw)params.set('kw',kw);else params.delete('kw');
    const path=location.pathname+(params.size?'?'+params:'');
    if(path!==location.pathname+location.search)history.replaceState(history.state,'',path);
  }
  const city = document.querySelector('#city-filter .filter-chip.active')?.dataset.city || '';
  const nature = document.querySelector('#nature-filter .filter-chip.active')?.dataset.nature || '';
  const type = document.querySelector('#type-filter .filter-chip.active')?.dataset.type || '';
  const level = document.querySelector('#level-filter .filter-chip.active')?.dataset.level || '';
  const rule = document.querySelector('#rule-filter .filter-chip.active')?.dataset.rule || '';
  const interview = document.querySelector('#interview-filter .filter-chip.active')?.dataset.interview || '';
  if (city) list = list.filter(c => c.city === city);
  if (nature) list = list.filter(c => c.nature === nature);
  if (type) list = list.filter(c => c.type === type);
  if (level === '本科') list = list.filter(c => c.isUndergraduate);
  if (level === '专科') list = list.filter(c => !c.isUndergraduate);
  if (rule) list = list.filter(c => (c.admissionRule2026 || '').indexOf(rule) === 0);
  if (interview === 'special') list = list.filter(c => ['policy','veteran'].includes(c.interview?.scope));
  if (interview === 'yes') list = list.filter(c => c.interview && c.interview.hasInterview);
  if (interview === 'no') list = list.filter(c => c.interview?.hasInterview === false);

  if(alias)list.sort((a,b)=>Number(b.id===alias)-Number(a.id===alias));
  document.getElementById('result-count').textContent = '共 ' + list.length + ' 条记录';
  listState.filtered = list;
  listState.page = 1;
  renderCollegeListItems(true);
}

function renderCollegeListItems(reset) {
  const container = document.getElementById('college-list');
  if (reset) container.innerHTML = '';
  const start = reset ? 0 : (listState.page-1)*listState.pageSize;
  const end = listState.page * listState.pageSize;
  const slice = listState.filtered.slice(start, end);

  if (listState.filtered.length === 0) {
    container.innerHTML = `<div class="empty"><div class="icon">🔍</div><div>未找到符合条件的院校</div></div>`;
    document.getElementById('load-more').style.display = 'none';
    return;
  }

  const curCat=listState.category;
  const chosen=new Set(getCompareList());
  const cards = slice.map(c => {
    const aliasLabel=c.id===21&&typeof schoolAliasId==='function'&&schoolAliasId(document.getElementById('college-search')?.value||'')===21?'原安徽商贸、安徽机电合计 · ':'';
    const hit=listState.matches.get(c.id)||[];
    const matchLabel=hit.slice(0,2).map(m=>majorText(m.name)+' '+m.n+' 人').join(' · ')+(hit.length>2?' 等 '+hit.length+' 个专业':'');
    let planText = '';
    if (curCat === 'gaozhong' && c.plan2026Gaozhong) {
      planText = `普高招 ${c.plan2026Gaozhong} 人`;
    } else if (curCat === 'zhongzhi' && c.plan2026Zhongzhi) {
      planText = `中职招 ${c.plan2026Zhongzhi} 人`;
    } else if (curCat === 'zhuanxiang' && c.plan2026Zhuanxiang) {
      planText = `专项招 ${c.plan2026Zhuanxiang} 人`;
    } else if (c.plan2026) {
      // 提取总计划数
      const totalMatch = String(c.plan2026).match(/(\d+)\s*人/);
      planText = totalMatch ? `招 ${totalMatch[1]} 人` : '计划待核';
    } else {
      planText = '计划待核';
    }
    return `
    <div class="school-choice"><a href="college-detail.html?id=${c.id}${curCat ? `&category=${curCat}` : ''}" class="college-card brand${c.id===94?35:c.id===95?55:c.id}"><span aria-hidden="true" class="seal s${c.id===94?35:c.id===95?55:c.id}"></span>
      <div class="head">
        <div class="name">${c.name}</div>
      </div>
      <div class="tags">
        <span class="tag ${c.nature === '公办' ? 'tag-public' : 'tag-private'}">${c.nature}</span>
        <span class="tag tag-type">${c.type}</span>
        ${c.isUndergraduate
          ? '<span class="tag" style="color:#722ed1">对口本科</span>'
          : (c._track === 'fenlei' ? '<span class="tag" style="color:#1677ff">分类考试</span>' : '')}
        ${c.stoppedEnrollment ? '<span class="tag" style="color:#ff4d4f">⚠️ 已停招</span>' : ''}
        ${interviewTag(c)}
        ${c.hot ? '<span class="tag tag-hot">热门</span>' : ''}
      </div>
      <div class="meta-row">
        <span>${aliasLabel}${c.city} · ${matchLabel?'全校 ':''}${planText.replace(/([0-9]+) 人/,'<b>$1</b> 人')}${c._track === 'fenlei' ? '（高职专科）' : (c.isUndergraduate ? '（对口本科）' : '')}</span>
      </div>
      ${matchLabel?'<div class="seat-hit">'+matchLabel+'</div>':''}
    </a><button type="button" data-pick="${c.id}" aria-label="对比${majorText(c.name)} · ${c.isDuikouBenke?'对口本科':'分类考试'}" aria-pressed="${chosen.has(c.id)}">${chosen.has(c.id)?'已选':'＋对比'}</button></div>
  `}).join('');

  if(reset) container.innerHTML=cards;
  else container.insertAdjacentHTML('beforeend',cards);
  const loadMoreEl = document.getElementById('load-more');
  loadMoreEl.style.display = 'block';
  loadMoreEl.disabled = end >= listState.filtered.length;
  if (end >= listState.filtered.length) {
    loadMoreEl.textContent = '— 已加载全部 —';
  } else {
    loadMoreEl.textContent = '加载更多（剩余 ' + (listState.filtered.length-end) + ' 条）';
  }
}

function loadMore() {
  if (listState.loading) return;
  if (listState.page * listState.pageSize >= listState.filtered.length) return;
  listState.page++;
  renderCollegeListItems(false);
}

/* ============================================================
 * 3. 院校详情页
 * ============================================================ */
// A school is a local navigation hint. Always resolve the name, code and school together.
function schoolMajorLink(c,m,category){
  const name=majorText(m.name);
  if(c.stoppedEnrollment||!(m.plan2026>0))return name;
  const hint=c.isDuikouBenke?'bk':({gaozhong:'gz',zhongzhi:'zz',zhuanxiang:'zx','zhuanxiang-tuiyi':'veteran','zhuanxiang-laoxiang':'area','zhuanxiang-xiangcun':'rural'})[category];
  const suffix=typeof hint==='string'?'&amp;path='+hint:'';
  const url='major-detail.html?name='+encodeURIComponent(m.name)+'&amp;code='+encodeURIComponent(m.code||'')+'#school='+c.id+suffix;
  return '<a href="'+url+'" style="color:var(--primary)">'+name+'</a>';
}
function renderCollegeDetail() {
  const id = getQuery('id');
  const c = getCollegeById(id);
  if (!c) {
    document.querySelector('.page').innerHTML = '<div class="empty"><div class="icon">⚠️</div><div>未找到该院校</div></div>';
    return;
  }

  renderNavbar('院校详情', true);
  renderTabbar('college');
  document.title = c.name + ' - 安徽单招';

  // 头部
  const head = document.getElementById('detail-head');
  const brand=c.id===94?35:c.id===95?55:c.id;
  head.classList.add('brand'+brand);
  const fees=(c.majors||[]).map(m=>m.fee).filter(n=>Number.isFinite(n)&&n>0);
  const feeText=fees.length?Math.min(...fees)+(Math.min(...fees)===Math.max(...fees)?'':'–'+Math.max(...fees)):'待核';
  const total=c.stoppedEnrollment?0:parseInt(c.plan2026,10);
  const seats=c.isDuikouBenke?[['对口本科',total]]:[['普高',c.plan2026Gaozhong],['中职',c.plan2026Zhongzhi],['专项',c.plan2026Zhuanxiang]];
  head.innerHTML = `
    <span aria-hidden="true" class="seal s${c.id===94?35:c.id===95?55:c.id}"></span>
    <div class="name">${c.name}${c.isUndergraduate ? ' <span style="font-size:12px;background:#722ed1;color:#fff;padding:2px 8px;border-radius:10px;margin-left:6px">对口本科</span>' : (c._track === 'fenlei' ? ' <span style="font-size:12px;background:#1677ff;color:#fff;padding:2px 8px;border-radius:10px;margin-left:6px">分类考试</span>' : '')}${c.stoppedEnrollment ? ' <span style="font-size:12px;background:#ff4d4f;color:#fff;padding:2px 8px;border-radius:10px;margin-left:6px">2026 年未收录计划</span>' : ''}${(c.secondCutoff && c.secondCutoff.enabled) ? ' <span style="font-size:12px;background:#faad14;color:#fff;padding:2px 8px;border-radius:10px;margin-left:6px">校考入围</span>' : ''}</div>
    ${c._sameSchoolAs ? `<div style="font-size:11.5px;color:#8c8c8c;margin-top:2px">该校同时以另一条招生通道收录（<a href="college-detail.html?id=${c._sameSchoolAs}" style="color:var(--primary)">查看另一条 ›</a>）</div>` : ''}
    <div class="sub">
      <span>${c.city}</span>
      <span>${c.nature}</span>
      <span>${c.type}</span>
    </div>
    <button class="cmp-btn ${inCompare(c.id) ? 'active' : ''}" id="cmp-btn">${inCompare(c.id) ? '✓ 已对比' : '＋ 加入对比'}</button>
    <button aria-pressed="${isFav(c.id)}" aria-label="收藏或取消收藏" class="fav-btn ${isFav(c.id) ? 'active' : ''}" id="fav-btn">${isFav(c.id) ? '★' : '☆'}</button>
  `;
  document.getElementById('fav-btn').addEventListener('click', () => {
    const active = toggleFav(c.id);
    document.getElementById('fav-btn').setAttribute('aria-pressed',String(active));
    document.getElementById('fav-btn').textContent = active ? '★' : '☆';
    document.getElementById('fav-btn').classList.toggle('active', active);
  });
  document.getElementById('cmp-btn').addEventListener('click', () => {
    const r = toggleCompare(c.id);
    if (r === null) return;
    if (r === 'full') { toast('最多对比4所院校，请先移除'); return; }
    document.getElementById('cmp-btn').textContent = r ? '✓ 已对比' : '＋ 加入对比';
    document.getElementById('cmp-btn').classList.toggle('active', r);
    document.getElementById('cmp-btn').setAttribute('aria-pressed',String(r));
    toast(r ? '已加入对比，可在「我的备考」查看' : '已移出对比');
  });

  const syncSaved=()=>{
    const fav=document.getElementById('fav-btn'),cmp=document.getElementById('cmp-btn');
    const saved=isFav(c.id),compared=inCompare(c.id);
    if(fav){fav.setAttribute('aria-pressed',String(saved));fav.textContent=saved?'★':'☆';fav.classList.toggle('active',saved)}
    if(cmp){cmp.setAttribute('aria-pressed',String(compared));cmp.textContent=compared?'✓ 已对比':'＋ 加入对比';cmp.classList.toggle('active',compared)}
  };
  window.addEventListener('pageshow',syncSaved);
  window.addEventListener('storage',syncSaved);
  syncSaved();
  if(total>0 && head.insertAdjacentHTML){
    const score=scoreLabel(c).replace('2026 校级最低分 · ','').replace('校级最低分待查证','待核实');
    head.insertAdjacentHTML('afterend',`<section class="metrics" aria-label="2026 年招生数据">
      <div><small>2026 计划人数</small><b>${total}</b><div class="seat-bar">${seats.filter(x=>x[1]>0).map(([label,n])=>'<i title="'+label+' '+n+' 人" style="flex:'+n+'"></i>').join('')}</div><span>${seats.filter(x=>x[1]>0).map(([label,n])=>label+' '+n).join(' · ')}</span></div>
      <div><small>2026 校级最低分</small><strong>${majorText(score)}</strong></div>
      <div><small>参考学费 · 元/年</small><b>${feeText}</b><span>按已收录专业统计</span></div>
    </section>`);
  }
  // 基本信息
  // 对口本科新增院校缺地址/电话/规模等资料时，如实显示「待补」而不是空白，
  // 也不显示站内估算层按公式拼出来的占位号码（那种号码打不通）。
  const bkPh = c._bkPlaceholder || {};
  // 双轨院校：对口本科条目（如 id=94）把「院校本身属性」留空，指向同校的分类考试条目
  // （_sameSchoolAs）。这些属性对同一所学校是同一个值，所以缺值时回退到原条目取，
  // 否则页面会显示「待补」，让人误以为这所学校完全没有数据。
  const twin = c._sameSchoolAs ? COLLEGES.find((x) => x.id === c._sameSchoolAs) : null;
  const tv = (field) => {
    if (c[field] != null && c[field] !== '') return c[field];
    if (twin && twin[field] != null && twin[field] !== '') return twin[field];
    return null;
  };
  // dash：缺值时优先显示原因注释（如「首届学生尚未毕业」），其次显示「待补」，最后才是「—」
  const dash = (v, todo, field) => {
    if (v) return v;
    // 「专升本率」对对口本科条目不适用（本科层次没有专升本这一说），这是由
    // isDuikouBenke 决定的规则，不写成数据字段 —— 写成 note 会被下面的 twin 继承逻辑
    // 反向泄漏给同校的高职条目：芜湖职业技术大学 id=55 是分类考试（专科）通道，
    // 它的学生当然可以专升本，绝不能跟着显示「不适用」。
    if (field === 'upgradeRate' && c.isDuikouBenke) {
      return '<span style="color:#8c8c8c">不适用（本科院校，无专升本口径）</span>';
    }
    // ⚠️ note 只认本条自己的 c[field+'Note']，不回退到 twin。
    //    回退会让方向反了：对口本科条目的说明会盖到高职条目上（见上）。
    const note = field ? c[field + 'Note'] : null;
    if (note) return `<span style="color:#8c8c8c">${note}</span>`;
    return todo ? '<span style="color:#bbb">待补</span>' : '—';
  };
  document.getElementById('basic-info').innerHTML = `
    <div class="row"><div class="label">所在城市</div><div class="value">${c.city || '—'}</div></div>
    <div class="row"><div class="label">学校地址</div><div class="value">${dash(tv('address'), bkPh.address, 'address')}</div></div>
    <div class="row"><div class="label">办学性质</div><div class="value">${c.nature || '—'}</div></div>
    <div class="row"><div class="label">院校类型</div><div class="value">${c.type || '—'}${c.type && c.type.indexOf('本科')>=0 ? '（本科层次）' : ''}</div></div>
    <div class="row"><div class="label">在校生规模</div><div class="value">${dash(tv('scale'), bkPh.scale, 'scale')}</div></div>
    <div class="row"><div class="label">招生办电话</div><div class="value">${(() => { const p = tv('phone'); if (p && /^[\d\-—()（）\s,，、]+$/.test(p)) { const tels = p.split(/[,，、]/).map(s => s.trim()).filter(Boolean); return tels.map(t => `<a href="tel:${t.replace(/[^\d]/g, '')}" style="color:var(--primary);font-weight:600;text-decoration:none">${t}</a>`).join('、'); } return dash(p, bkPh.phone, 'phone'); })()}</div></div>
    <div class="row"><div class="label">就业率</div><div class="value">${dash(tv('employmentRate'), bkPh.employmentRate, 'employmentRate')}</div></div>
    <div class="row"><div class="label">专升本率</div><div class="value">${dash(tv('upgradeRate'), bkPh.upgradeRate, 'upgradeRate')}</div></div>
    <div class="row"><div class="label">官方网站</div><div class="value">${c.website ? `<a href="${c.website}" target="_blank" rel="noopener">${c.website.replace('https://','')}</a>` : (c.websiteNote ? `<span style="color:#8c8c8c">${c.websiteNote}</span>` : '—')}</div></div>
    ${twin ? `<div class="row"><div class="label">招生通道</div><div class="value" style="font-size:12.5px">本校同时以两条通道收录：本页为${c.isDuikouBenke?'对口本科':'分类考试'}<a href="college-detail.html?id=${twin.id}" style="color:var(--primary)"> · 查看${c.isDuikouBenke?'分类考试':'对口本科'}口径 ›</a></div></div>` : ''}
  `;

  // Tab 切换
  document.querySelectorAll('.tab-switch .tab-item').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab-switch .tab-item').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      tab.parentElement?.style?.setProperty?.('--tab',[...tab.parentElement.children].indexOf(tab));
      document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
      if (tab.dataset.tab === 'score') renderScore2026(c, entryTrack);
    });
  });

  // 判断2026计划是否为真实数据
  const isRealPlan = c.plan2026 && !c.plan2026.includes('参考') && !c.plan2026.includes('预估') && !c.plan2026.includes('未采集') && !c.plan2026.includes('待公布') && !c.plan2026.includes('2025');
  const planLabel = isRealPlan ? '2026年' : '2026参考';
  const isRealRule = c.admissionRule2026 && !c.admissionRule2026.includes('参考') && !c.admissionRule2026.includes('预估');
  const ruleLabel = isRealRule ? '2026年' : '2026参考';

  // 招生计划
  const fromCat = getQuery('category');
  // 入口赛道：从「中职起点」板块进来只看中职口径，从「高中起点」进来只看普高口径；
  // 默认入口（首页/搜索/收藏/对比等）不受限，两边都显示。
  const entryTrack = fromCat === 'zhongzhi' ? 'zhongzhi' : (fromCat === 'gaozhong' ? 'gaozhong' : null);
  const planDetail = [];
  if (entryTrack !== 'zhongzhi' && c.plan2026Gaozhong) planDetail.push(`普高 ${c.plan2026Gaozhong} 人`);
  if (entryTrack !== 'gaozhong' && c.plan2026Zhongzhi) planDetail.push(`中职 ${c.plan2026Zhongzhi} 人`);
  if (fromCat === 'zhuanxiang-tuiyi' && c.plan2026RetiredMilitary) planDetail.push(`退役军人 ${c.plan2026RetiredMilitary} 人`);
  else if (fromCat === 'zhuanxiang-laoxiang' && c.plan2026RevolutionaryArea) planDetail.push(`革命老区 ${c.plan2026RevolutionaryArea} 人`);
  else if (fromCat === 'zhuanxiang-xiangcun' && c.plan2026RuralDoctor) planDetail.push(`乡村医生 ${c.plan2026RuralDoctor} 人`);
  else if (c.plan2026Zhuanxiang) planDetail.push(`专项计划 ${c.plan2026Zhuanxiang} 人`);
  const planDetailHtml = planDetail.length > 0 
    ? `<div style="margin-top:8px;padding:8px 12px;background:#f6f0ff;border-radius:8px;font-size:13px;color:#531dab">
         <b>分类计划：</b>${planDetail.join(' ｜ ')}</div>` 
    : '';
  // 分专业计划：根据来源板块只显示对应列
  const catColMap = {
    gaozhong: { label: '普高计划', field: 'plan2026Gaozhong' },
    zhongzhi: { label: '中职计划', field: 'plan2026Zhongzhi' },
    zhuanxiang: { label: '专项计划', field: 'plan2026Zhuanxiang' },
    'zhuanxiang-tuiyi': { label: '退役军人计划', field: 'plan2026RetiredMilitary' },
    'zhuanxiang-laoxiang': { label: '革命老区计划', field: 'plan2026RevolutionaryArea' },
    'zhuanxiang-xiangcun': { label: '乡村医生计划', field: 'plan2026RuralDoctor' }
  };
  const showCols = fromCat && catColMap[fromCat] ? [catColMap[fromCat]] : [
    { label: '普高计划', field: 'plan2026Gaozhong' },
    { label: '中职计划', field: 'plan2026Zhongzhi' },
    { label: '专项计划', field: 'plan2026Zhuanxiang' }
  ];
  const majorTableHeader = `<tr><th>专业名称</th><th>专业代码</th>${showCols.map(col => `<th>${col.label}</th>`).join('')}<th>学费(元/年)</th></tr>`;

  const conditionTag = m => {
    const mode=regularInterview(c,m);
    const label = mode ? (interviewForTrack(c,m,'') ? (mode==='zz'?'中职面试':mode==='gz'?'普高面试':'需面试') : '') : c.id===40&&m.note ? (m.interview2026?'中职面试':'看要求') : m.interview2026 ? '需面试' : c.id===8 && m.name==='助产' ? '只招女生' : c.id===34 && m.note?.includes('限报') ? '限报' : c.id===68 && m.note?.includes('不宜报考') ? '慎报' : '';
    return label ? '<span class="plan-tag">'+label+'</span>' : '';
  };
  const conditions = c.id===6 ? '临床医学仅限与该校签订委托培养协议的县区考生填报。29 人均为乡村医生定向委托培养，章程列为免费。' : c.majors?.some(m=>regularInterview(c,m)) ? c.interview.content : {
    8:'本表各专业均不招色弱、色盲考生，助产专业只招女生。',
    34:'城市轨道交通供配电技术、现代通信技术这两个专业，色盲、色弱考生限报。章程建议男生填报，女生慎报。普通报考无面试，退役军人专项另设面试。',
    37:'标注「需面试」的是类别二定向委培专业。只可选择一个专业组，线下结构化面试占总成绩的 40%，录取后须签订三方协议。太湖职业技术学校的机电一体化技术属于普通类，无面试。',
    40:'普通高中考生参加线下笔试，中职音乐表演另有面试。高铁客运、空中乘务有身高及视听等要求，医学检验、美术与设计类有色觉要求。点击专业名称查看报考提醒。',
    55:'标注「需面试」的是类别三创新类专业，只能填一个专业志愿，中职还须参加专业能力笔试。数控技术在天长市工业学校培养的中职计划不属于创新类。',
    68:'章程提示，色盲、色弱考生不宜报考下表中标注「慎报」的专业。'
  }[c.id];
  const majorRowHtml = (m, groupId, open) => {
    const cells = showCols.map(col => {
      const val = m[col.field];
      return `<td>${c.stoppedEnrollment ? '<span style="color:#ff4d4f">停招</span>' : (val ? val + ' 人' : '—')}</td>`;
    }).join('');
    return `<tr${groupId ? ` class="mcg-item" data-group="${groupId}"` : ''}${open === false ? ' style="display:none"' : ''}>
      <td>${schoolMajorLink(c,m,fromCat)}${conditionTag(m)}</td>
      <td>${m.code || '—'}</td>
      ${cells}
      <td>${annualFee(m)}</td>
    </tr>`;
  };

  // ===== 校考考纲区（独立于专业表，按入口赛道过滤，可折叠看原文）=====
  const egAll = (typeof EXAM_GROUPS !== 'undefined') ? EXAM_GROUPS[c.id] : null;
  const examSyllabusHtml = (() => {
    if (!egAll) return '';
    const mkTrack = (track, label) => {
      const set = egAll[track];
      if (!set) return '';
      if (!set.groups?.length) return set.note ? '<div class="exg2-track">'+label+'</div><p>'+campusEsc(set.note)+'</p>' : '';
      const rows = set.groups.map((g, gi) => {
        const detailId = `exs-${track}-${gi}`;
        const form = g.form ? ` · ${g.form}` : '';
        const cnt = (g.majors && g.majors.length) ? ` · 覆盖 ${g.majors.length} 个专业` : ' · 覆盖全部专业';
        return `
        <div class="exg2-item" data-target="${detailId}">
          <div class="exg2-head">
            <span class="exg-title">🎯 ${g.name}</span>
            <span class="exg-form">${form}${cnt}</span>
            <span class="exg-toggle">考纲 ▾</span>
          </div>
          <div class="exg2-body" id="${detailId}" style="display:none">
            ${(g.majors && g.majors.length) ? `<div class="exg-majors">${g.majors.map((n) => `<span class="exg-major-chip">${n}</span>`).join('')}</div>` : ''}
            <div class="exg-content">${g.content || '该校未单独公布该类别考纲，详见上方「录取规则」标签页。'}</div>
            ${g.source ? `<div class="exg-src">来源：<a href="${g.source}" target="_blank" rel="noopener">${String(g.source).replace(/^https?:\/\//, '').slice(0, 60)}</a></div>` : ''}
          </div>
        </div>`;
      }).join('');
      return `<div class="exg2-track">${label}</div>${rows}`;
    };
    // 高中板块只看普高考纲，中职板块只看中职考纲；默认入口两侧都列
    const gz = entryTrack === 'zhongzhi' ? '' : mkTrack('gaozhong', '【普高类校考】');
    const zz = entryTrack === 'gaozhong' ? '' : mkTrack('zhongzhi', '【中职类校考】');
    if (!gz && !zz) return '';
    return `
    <div class="about-section" style="margin:8px 12px">
      <h3>🎯 校考考纲（${planLabel}）</h3>
      ${gz}${zz}
      ${egAll.sources?.length ? '<a class="text-link" target="_blank" rel="noopener" href="'+campusEsc(egAll.sources[0])+'">查看校考资料来源 ↗</a>' : ''}
    </div>`;
  })();

  // ===== 分专业计划表：固定按「专业大类」折叠分组 =====
  // 专业多的学校一张平铺表要滑很久，且看不出结构；按大类折叠后一屏即可浏览全貌。
  const displayMajors = dedupeByMajorName(c.majors);
  const catGroups = groupMajorsByCategory(displayMajors);
  const byName = new Map(displayMajors.map((m) => [normMajorName(m.name), m]));
  const colCount = 2 + showCols.length + 1;

  // 大类标题行：显示该大类的专业数与各列计划合计，点击展开/收起
  const catRowHtml = (g, gi, open) => {
    const ms = (g.majors || []).map((n) => byName.get(normMajorName(n))).filter(Boolean);
    const sums = showCols.map((col) => {
      const s = ms.reduce((acc, m) => acc + (m[col.field] || 0), 0);
      return s > 0 ? `${col.label.replace('计划', '')} ${s} 人` : '';
    }).filter(Boolean).join(' · ');
    return `
      <tr class="exam-group-row mcg-row${gi === 0 ? ' open' : ''}" data-target="mcg-${gi}">
        <td colspan="${colCount}">
          <div class="exg-head">
            <span class="exg-title">📂 ${g.name}</span>
            <span class="exg-form">${ms.length} 个专业${sums ? ' · ' + sums : ''}</span>
            <span class="exg-toggle">${gi === 0 ? '收起 ▴' : '展开 ▾'}</span>
          </div>
        </td>
      </tr>`;
  };

  // 默认只展开第一个大类，其余折叠
  const majorTableBody = catGroups.map((g, gi) => {
    const ms = (g.majors || []).map((n) => byName.get(normMajorName(n))).filter(Boolean);
    return catRowHtml(g, gi, gi === 0) + ms.map((m) => majorRowHtml(m, `mcg-${gi}`, gi === 0)).join('');
  }).join('');

  const planNoteSyllabus = entryTrack === 'gaozhong' ? '普高类' : (entryTrack === 'zhongzhi' ? '中职类' : '普高/中职各类别');
  const planNote = `<div style="padding:8px 12px;font-size:12px;color:var(--text-light)">📂 已按「专业大类」折叠分组，点大类行展开查看该类专业明细；上方「校考考纲」区可查看${planNoteSyllabus}的考试科目与形式。</div>`;

  // 2026合计已删去，仅显示分类计划明细；无明细字段时回退显示plan2026
  const planTotalHtml = planDetail.length > 0 ? '' : `<p style="font-size:16px;font-weight:600;color:var(--primary)">${c.plan2026 || '待院校公布'}</p>`;
  document.getElementById('panel-plan').innerHTML = `
    <div class="about-section" style="margin:8px 12px">
      <h3>📋 招生计划（${planLabel}）</h3>
      ${c.stoppedEnrollment ? '<div style="background:#fff1f0;border:2px solid #ff4d4f;border-radius:8px;padding:16px;margin:12px 0;text-align:center"><div style="font-size:24px;margin-bottom:8px">⚠️</div><div style="font-size:18px;font-weight:700;color:#ff4d4f;margin-bottom:8px">2026年已停止分类考试招生</div><div style="font-size:13px;color:#666">该校2026年未在安徽省教育招生考试院分类考试招生章程名单中，2025年为最后一届分类招生。2027年是否恢复招生请关注院校官网及省考试院公告。</div></div>' : ''}
      ${planTotalHtml}
      ${planDetailHtml}
    </div>
    ${c.stoppedEnrollment ? '<div style="background:#fff1f0;border:2px solid #ff4d4f;border-radius:8px;padding:12px;margin:8px 12px;text-align:center"><div style="font-size:16px;font-weight:700;color:#ff4d4f">⚠️ 2026年已停招，以下专业2026年均无招生计划</div><div style="font-size:12px;color:#666;margin-top:4px">2024-2025年计划数为历史数据，供参考</div></div>' : ''}
    ${examSyllabusHtml}
    <div class="about-section" style="margin:8px 12px">
      <h3>📚 分专业招生计划（${planLabel}）${fromCat && catColMap[fromCat] ? ' · ' + catColMap[fromCat].label : ''}</h3>
    </div>
    ${conditions ? '<div class="plan-condition"><b>2026 年报考提醒</b>'+majorText(conditions)+'</div>' : ''}
    <div class="table-wrap" style="margin:0 12px">
      <table>
        <thead>${majorTableHeader}</thead>
        <tbody>${majorTableBody}</tbody>
      </table>
    </div>
    ${planNote}
    ${schoolFeeSource(c)}
    <div style="padding:8px 12px;font-size:12px;color:var(--text-light)">2026 年计划供参考。招生名额、学费及培养地点请以当年公布的招生章程为准。</div>
  `;

  // 专业大类行：点击展开/收起该大类的专业明细
  document.querySelectorAll('#panel-plan .mcg-row').forEach((rowEl) => {
    rowEl.addEventListener('click', () => {
      const gid = rowEl.dataset.target;
      const items = document.querySelectorAll(`#panel-plan .mcg-item[data-group="${gid}"]`);
      const open = rowEl.classList.toggle('open');
      items.forEach((it) => { it.style.display = open ? '' : 'none'; });
      const toggle = rowEl.querySelector('.exg-toggle');
      if (toggle) toggle.textContent = open ? '收起 ▴' : '展开 ▾';
    });
  });
  // 考纲条目：点击展开/收起考纲原文
  document.querySelectorAll('#panel-plan .exg2-item').forEach((item) => {
    item.querySelector('.exg2-head').addEventListener('click', () => {
      const body = item.querySelector('.exg2-body');
      if (!body) return;
      const open = body.style.display === 'none';
      body.style.display = open ? '' : 'none';
      const toggle = item.querySelector('.exg-toggle');
      if (toggle) toggle.textContent = open ? '收起 ▴' : '考纲 ▾';
    });
  });

  // ===== 对口本科院校：标签为 招生计划 / 录取规则 / 录取分数 / 学校简介 =====
  // 「2026 分数」是分类考试口径（普高类最低录取分），对口本科不适用 → 改名为「录取分数」
  // （展示 2026 年对口招生各专业录取线）；
  // 原「普高/中职/专项」三列的分专业计划表也不适用（对口本科没有这三类计划），
  // 所以「招生计划」标签改为展示 招生规模 + 专业清单。
  // 「学校简介」保留：18 所对口本科的简介已按官方资料补全。
  if (c.isDuikouBenke) {
    document.querySelectorAll('.tab-switch .tab-item').forEach((t) => {
      if (t.dataset.tab === 'score') t.textContent = '录取分数';
    });
    renderDuikouBenkePlanPanel(c);
    renderDuikouBenkeScorePanel(c);
  }

  // ===== 专项计划模块：把「2026 分数」板块换成专项政策 =====
  // 从专项计划页进来时（?category=zhuanxiang-*），学生关心的是"这个专项怎么录"，
  // 而不是该校 2026 分数；因此「2026 分数」整体替换为政策说明。
  //   · 从「全部专项」进入（category=zhuanxiang）→ 三个专项的招生说明一并展示
  //   · 从某个专项子板块进入（category=zhuanxiang-xxx）→ 只展示那一个专项
  if (fromCat === 'zhuanxiang') {
    renderAllSpecialPolicyPanel(c);
  } else {
    const specialKind = fromCat === 'zhuanxiang-tuiyi' ? 'tuiyi'
      : (fromCat === 'zhuanxiang-laoxiang' ? 'laoxiang'
        : (fromCat === 'zhuanxiang-xiangcun' ? 'xiangcun' : null));
    if (specialKind) {
      renderSpecialPolicyPanel(c, specialKind);
    }
  }

  // ===== 没有 2026 官方分数的院校：隐藏「2026 分数」标签 =====
  // 只有 招生计划 / 录取规则 / 学校简介 三个标签，避免点进去是一片「暂未查到」。
  // 例外：对口本科的「录取分数」标签（数据源是 bkScores2026，不是分类考试分数）、
  //       以及从专项计划页进入时被改写为「专项政策」的标签，都必须保留。
  const _specialTabActive = fromCat === 'zhuanxiang' || fromCat === 'zhuanxiang-tuiyi'
    || fromCat === 'zhuanxiang-laoxiang' || fromCat === 'zhuanxiang-xiangcun';
  if (!c.isDuikouBenke && !_specialTabActive && !c.scoreSources2026?.length && score2026State(c) !== 'official') {
    const _scoreTab = document.querySelector('.tab-switch .tab-item[data-tab="score"]');
    const _scorePanel = document.getElementById('panel-score');
    const _wasActive = _scoreTab && _scoreTab.classList.contains('active');
    if (_scoreTab) _scoreTab.remove();
    if (_scorePanel) _scorePanel.remove();
    if (_wasActive) {
      const _planTab = document.querySelector('.tab-switch .tab-item[data-tab="plan"]');
      const _planPanel = document.getElementById('panel-plan');
      if (_planTab) _planTab.classList.add('active');
      if (_planPanel) _planPanel.classList.add('active');
    }
  }

  // 2026录取规则
  const scoreCompHtml = c.scoreComposition ? `
    <div class="score-composition">
      <div>📐 取分规则（2026年院校章程）</div>
      <div>${c.scoreComposition}</div>
    </div>` : '';
  // 退役军人专项计划录取政策：**仅**在"从专项计划页进入"时显示。
  // 普通浏览（普高/中职/对口等入口）不展示退役军人政策，避免误导非专项考生。
  const showTuiyiPolicy = fromCat === 'zhuanxiang-tuiyi';
  const hasYinglu = showTuiyiPolicy && c.retiredMilitaryPolicy &&
    (c.retiredMilitaryPolicy.indexOf('应录尽录') >= 0 ||
     c.retiredMilitaryPolicy.indexOf('参加测试即录取') >= 0 ||
     c.retiredMilitaryPolicy.indexOf('全部录取') >= 0);
  const yingluHtml = !showTuiyiPolicy ? '' : (hasYinglu ? `
    <div style="background:linear-gradient(135deg,#f6ffed,#d9f7be);border:2px solid #52c41a;border-radius:12px;padding:14px 16px;margin:10px 0">
      <div style="font-size:13px;color:#389e0d;font-weight:700;margin-bottom:6px">⭐ 退役军人专项计划 · 应录尽录</div>
      <div style="font-size:16px;color:#135200;font-weight:700;line-height:1.6">${c.retiredMilitaryPolicy}</div>
    </div>` : (c.retiredMilitaryPolicy ? `
    <div style="background:#f5f5f5;border:1px solid #d9d9d9;border-radius:8px;padding:10px 14px;margin:10px 0">
      <div style="font-size:13px;color:#595959;font-weight:600;margin-bottom:4px">退役军人专项计划录取政策</div>
      <div style="font-size:14px;color:#262626;line-height:1.5">${c.retiredMilitaryPolicy}</div>
    </div>` : ''));
  // 校考入围（二次划线）机制提示
  const secondCutoffHtml = (c.secondCutoff && c.secondCutoff.enabled) ? `
    <div style="background:linear-gradient(135deg,#fffbe6,#fff1b8);border:2px solid #faad14;border-radius:12px;padding:14px 16px;margin:10px 0">
      <div style="font-size:14px;color:#ad6800;font-weight:700;margin-bottom:8px">校考入围（二次划线）机制</div>
      <div style="font-size:14px;color:#614700;line-height:1.7;margin-bottom:6px"><b>入围比例：</b>${c.secondCutoff.ratio}</div>
      <div style="font-size:13px;color:#874d00;line-height:1.7">${c.secondCutoff.note}</div>
      <div style="font-size:12px;color:#d46b08;margin-top:8px;line-height:1.6">提示：文化统考未达入围线将无法参加校考，志愿直接作废；请核对学校正式公布的入围条件。</div>
    </div>` : '';
  // 「待补」渲染：字段缺失且已标记待补时显示灰字提示，避免显示成空白或假的估算值。
  // 另外区分三种「没有值」的情况，语义不同不能都写成「待补」：
  //   ① 不适用（本科院校无专升本率）→ 显示「不适用（本科院校）」
  //   ② 有明确原因（新建院校尚无毕业生、校方明示不公开）→ 显示该原因
  //   ③ 单纯还没查到 → 显示「待补」
  const pend = (v, field) => {
    if (v) return v;
    // 与 dash() 保持一致：对口本科的专升本率属于「规则上不适用」，不依赖数据 note
    if (field === 'upgradeRate' && c.isDuikouBenke) {
      return '<span style="color:#8c8c8c">不适用（本科院校，无专升本口径）</span>';
    }
    const note = c[field + 'Note'];
    if (note) return `<span style="color:#8c8c8c">${note}</span>`;
    const todo = (c._bkPlaceholder || {})[field];
    return todo ? '<span style="color:#bbb">待补</span>' : '—';
  };
  document.getElementById('panel-rule').innerHTML = `
    <div class="about-section" style="margin:8px 12px">
      <h3>📌 录取规则（${ruleLabel}）</h3>
      ${secondCutoffHtml}
      ${yingluHtml}
      ${scoreCompHtml}
      <p><b>录取规则：</b>${c.admissionRule2026 || '参考院校章程'}</p>
      <p><b>学历层次：</b>${c.isUndergraduate ? '应用型本科（对口本科）' : (c.type && c.type.indexOf('本科')>=0 ? c.type : '高职（专科）')}</p>
      <p><b>2026录取参考分：</b><span style="color:#722ed1;font-weight:600">${filterScoreTextByTrack(c.score2026, entryTrack) || '—'}</span></p>
    </div>
    <div class="about-section" style="margin:8px 12px">
      <h3>📊 院校概况</h3>
      <p><b>就业率：</b>${pend(c.employmentRate, 'employmentRate')}</p>
      <p><b>专升本率：</b>${pend(c.upgradeRate, 'upgradeRate')}</p>
      <p><b>2026招生计划（${planLabel}）：</b>${c.plan2026 || '待院校公布'}</p>
    </div>
    <div class="about-section" style="margin:8px 12px">
      <h3>2026 面试要求</h3>
      ${c.interview?.source ? `
        <p><b>${c.interview.form}</b></p>
        <p>${c.interview.content}</p>
        <p><a class="cmp-link" target="_blank" rel="noopener" href="${c.interview.source}">${c.id===21?'原安徽机电章程':'查看招生章程'} ↗</a>
        ${c.interview.extra ? '<a class="cmp-link" style="margin-left:14px" target="_blank" rel="noopener" href="'+c.interview.extra+'">'+(c.id===21?'原安徽商贸章程':'学校招生网')+' ↗</a>' : ''}</p>
      ` : '暂无当年招生计划'}
    </div>
    <div class="note" style="margin:8px 12px">
      ⚠️ 以上录取规则、成绩构成、面试信息为2026年数据，供2027考生参考；2027年实际规则以院校公布的最新招生章程及安徽省教育招生考试院为准。
    </div>
  `;

  // 学校简介
  // 对口本科院校原先被整块去掉（这些院校当时没有 intro 内容）。现已按官方资料补全，
  // 因此保留该标签，并把学校属性一并列出，方便考生快速了解。
  document.getElementById('panel-intro').innerHTML = `
    <div class="about-section" style="margin:0 12px">
      <h3>🏫 ${c.name}</h3>
      <p style="line-height:1.8">${c.intro || '<span style="color:#bbb">待补</span>'}</p>
    </div>
    <div class="about-section" style="margin:8px 12px">
      <h3>📋 学校属性</h3>
      <p><b>所在城市：</b>${c.city || '—'}</p>
      <p><b>办学性质：</b>${c.nature || '—'}</p>
      <p><b>院校类型：</b>${c.type || '—'}</p>
      <p><b>学历层次：</b>${c.isUndergraduate ? '本科（应用型本科对口招生）' : '高职（专科）'}</p>
      <p><b>在校生规模：</b>${dash(tv('scale'), bkPh.scale)}</p>
      <p><b>官方网站：</b>${c.website ? `<a href="${c.website}" target="_blank" rel="noopener" style="color:var(--primary)">${c.website}</a>` : '—'}</p>
    </div>
  `;
}

/**
 * 从 COLLEGES 提取所有专业，按「专业名+代码」去重，附带开设院校列表。
 * 返回 [{ name, code, category, fee, schools: [{ collegeId, collegeName, city, fee }] }]
 */
function majorText(v) {
  return String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
// An explicit waiver is distinct from a missing fee. Only the former passes a budget filter.
function waivedTuition(m) {return m?.fee===0&&m.feeSource2026==='章程免学费'}
function budgetTuition(m) {return waivedTuition(m)?0:m?.fee>0?m.fee:Infinity}
function annualFee(m) {
  if(waivedTuition(m))return m.plan2026RuralDoctor?'定向免学费':'免学费';
  if (!(m.fee > 0)) return '金额待核';
  return (/283号文|^参考$/.test(m.feeSource2026) ? '参考 ' : '') + m.fee + ' 元/年';
}
function majorTrack(c,m,track) {
  if (c.isDuikouBenke) return !track || track==='bk' ? m.plan2026 : 0;
  return ({gz:m.plan2026Gaozhong,zz:m.plan2026Zhongzhi,zx:m.plan2026Zhuanxiang,bk:0})[track || 'all'] ?? (track ? 0 : m.plan2026);
}
function examHintsFor(m,track){
  if(track==='zx')return '';
  const hints=(m.examHints||[]).filter(h=>track==='gz'?h.startsWith('普高'):track==='zz'?h.startsWith('中职'):true);
  return hints.join(' · ');
}
function majorNotice(m) {
  return /男生慎报|色弱|色盲|身高|视力|身体|疤痕|体检|听力|健康状况|须|慎报|不招|仅限|只限|证书|资格|只接受|限报|面试|限男|限女/.test(m.note || '');
}
function regularInterview(c,m){
  switch(c.id){
    case 9:return m.name==='现代物流管理'?'zz':'no';
    case 13:return m.name==='健身指导与管理'?'zz':'no';
    case 19:return ['空中乘务','社会体育','休闲体育'].includes(m.name)?'both':'no';
    case 30:return m.name==='电子竞技运动与管理'?'both':'no';
    case 33:return ['艺术设计','视觉传达设计','数字媒体艺术设计','服装与服饰设计','环境艺术设计','书画艺术','动漫设计','人物形象设计','影视编导'].includes(m.name)?'no':'both';
    case 36:case 39:case 49:return 'zz';
    case 57:return ['环境艺术设计','艺术设计','学前教育'].includes(m.name)?'zz':'no';
    case 64:return ['护理','康复治疗技术'].includes(m.name)?'zz':'no';
    case 69:return 'gz';
  }
}
function interviewForTrack(c,m,track){
  const rule=regularInterview(c,m);
  if(rule){
    if(track==='zx')return undefined;
    if(rule==='no')return false;
    if(track)return rule==='both'||track===rule;
    return rule==='both'||majorTrack(c,m,rule)>0;
  }
  if(c.id===40 && m.name==='音乐表演')return !track||track==='zz';
  return m.interview2026;
}
function describeRegularExam(c,m,track){
  const rule=regularInterview(c,m);
  if(track==='zx')return '专项按具体类别核对';
  if(!interviewForTrack(c,m,track))return track==='gz'?'普高无面试':track==='zz'?'中职无面试':'普通报考无面试';
  return rule==='both'?'普通报考有面试':rule==='zz'?'中职有面试':'普高有面试';
}
function majorExam(c,m,track) {
  if(regularInterview(c,m))return describeRegularExam(c,m,track);
  if(c.id===9)return interviewForTrack(c,m,track)?(track?'中职订单班有面试':'仅中职订单班有面试'):'该通道未列面试';
  if([36,39].includes(c.id)&&['gz','zz'].includes(track))return track==='zz'?'中职有面试':'普高无面试';
  if(c.id===40&&m.name==='音乐表演')return track==='gz'?'普高无面试':track==='zz'?'中职有面试':'普高无面试，中职有面试';
  const info=c.interview;
  if (!info?.scope) return '要求待核';
  if(typeof m.interview2026==='boolean') return m.interview2026 ? '该专业有面试' : '该专业无面试';
  if(info.scope==='regular') return /面试/.test((m.note||'').replace(/(?:无|免|不设|无需)面试/g,'')) || (c.id===86 && m.name==='音乐学') ? '该专业有面试' : '该校有面试安排';
  return info.scope==='veteran' ? '退役专项有面试' : info.scope==='policy' ? '鼓励政策有面试' : '章程未列面试';
}
function specialBreakdown(m){
  if(!m.plan2026Zhuanxiang)return "";
  const items=[['老区专项',m.plan2026RevolutionaryArea],['退役军人',m.plan2026RetiredMilitary],['村医定向',m.plan2026RuralDoctor]].filter(([label,n])=>n>0);
  return items.length?'<p class="special-counts">'+items.map(([label,n])=>label+' '+n+' 人').join(' · ')+'</p>':'';
}
function offerHTML(c,m,track) {
  const x=majorText, info=c.interview||{};
  const tracks=c.isDuikouBenke ? [['对口本科',m.plan2026]] : [['普高',m.plan2026Gaozhong],['中职',m.plan2026Zhongzhi],['专项',m.plan2026Zhuanxiang]];
  const source=(url,label)=>/^https?:\/\//.test(url||'') ? `<a href="${x(url)}" target="_blank" rel="noopener">${label} ↗</a>` : '';
  const warning=majorNotice(m);
  const inList=inCompare(c.id);
  return `<article class="offer">
    <div class="offer-title"><a href="college-detail.html?id=${c.id}">${x(c.name)} ›</a><span>${x(c.city)} · ${x(c.nature)}</span></div>
    <div class="offer-numbers"><b>${annualFee(m)}</b><span>${tracks.filter((t,i)=>t[1]>0&&(!track||track===(c.isDuikouBenke?'bk':['gz','zz','zx'][i]))).map(t=>t[0]+' '+t[1]+' 人').join(' · ')}</span></div>
    ${(!track||track==="zx")?specialBreakdown(m):""}
    <p class="offer-exam"><strong>${majorExam(c,m,track)}</strong>　${m.interview2026===undefined && !(c.id===9&&track!=='zx'&&!interviewForTrack(c,m,track)) ? x(info.content) : ''}</p>
    ${warning ? `<p class="offer-warn"><b>报考注意</b>　${x(m.note)}</p>` : ''}
    ${m.categoryText ? `<p>招生类别　${x(m.categoryText)}</p>` : ''}
    ${examHintsFor(m,track)?`<p>考纲提及　${x(examHintsFor(m,track))}</p>`:""}
    ${m.examSubjects ? `<details><summary>考试科目与要求</summary><p>${x(m.examSubjects)}</p></details>` : ''}
    ${!warning && m.note ? `<details><summary>专业备注</summary><p>${x(m.note)}</p></details>` : ''}
    <div class="offer-links">
      ${source(info.source,c.id===21?'原安徽机电章程':'2026 章程')}
      ${source(info.extra,c.id===21?'原安徽商贸章程':'学校说明')}
      ${m.planSource!==info.source?source(m.planSource,'计划原文'):''}
      ${source(waivedTuition(m)?info.source:/^https?:/.test(m.feeSource2026)?m.feeSource2026:c.feeSourceUrl,'学费来源')}
      ${!c.isDuikouBenke?[['gz','普高',m.plan2026Gaozhong],['zz','中职',m.plan2026Zhongzhi]].filter(([k,l,v])=>v>0&&(!track||track===k)).map(([k,l])=>'<a href="probability.html?school='+c.id+'&amp;type='+k+'&amp;major='+encodeURIComponent(m.name)+'">'+l+'折算 ›</a>').join(''):''}
      ${typeof wishButton==="function"?wishButton(c,m,track):""}
      <button type="button" data-compare-id="${c.id}" aria-pressed="${inList}">${inList?'已加入对比':'＋ 对比院校'}</button>
    </div></article>`;
}
function bindOffers(root) {
  root.addEventListener('click',e=>{
    const btn=e.target.closest('[data-compare-id]');
    if(!btn)return;
    const id=Number(btn.dataset.compareId),added=toggleCompare(id);
    if(added===null)return;
    if(added==='full')return toast('最多对比 4 条，请先移除一条');
    root.querySelectorAll('[data-compare-id="'+id+'"]').forEach(b=>{
      b.setAttribute('aria-pressed',String(added));
      b.textContent=added?'已加入对比':'＋ 对比院校';
    });
    toast(added?'已加入院校对比':'已移出院校对比');
  });
}
function getMajorCategoryName(key) {
  if (!key || typeof MAJOR_CATEGORIES === 'undefined') return '';
  return MAJOR_CATEGORIES.find(c => c.key === key)?.name || '';
}
const schoolNameOrder=new Intl.Collator('zh-CN');
function majorGroups(filters={}) {
  const {kw='',cat='',city='',nature='',track='',fee='',exam='',sort=''}=filters;
  const map=new Map(),term=kw.trim().toLowerCase();
  for(const c of COLLEGES) {
    if(c.stoppedEnrollment || city && c.city!==city || nature && c.nature!==nature)continue;
    const scope=c.interview?.scope;
    if(exam==='none' && (!scope || (scope==='veteran' && track==='zx'))) continue;
    if(exam==='strict' && scope!=='none')continue;
    if(exam==='yes' && scope!=='regular')continue;
    for(const m of c.majors||[]){
      if(exam==='none' && scope==='regular' && interviewForTrack(c,m,track)!==false)continue;
      if(exam==='yes' && (interviewForTrack(c,m,track)===false || (track==='zx'&&regularInterview(c,m)&&(![19,30].includes(c.id)||!m.plan2026RetiredMilitary))))continue;
      const count=majorTrack(c,m,track);
      if(filters.form){
        const text=examHintsFor(m,track)+' '+(m.examSubjects||'');
        const pattern={'笔试':/笔试/,'机考':/上机|机考|机试/,'实操':/实操|现场操作/}[filters.form];
        if(!pattern?.test(text))continue;
      }
      if(exam==='none' && !track && scope==='veteran' && !(m.plan2026Gaozhong||m.plan2026Zhongzhi))continue;
      if(!count || cat && m.category!==cat)continue;
      if(fee && budgetTuition(m)>Number(fee))continue;
      if(term && ![m.name,m.code,m.categoryText,getMajorCategoryName(m.category),c.name].some(v=>String(v||'').toLowerCase().includes(term)))continue;
      const key=m.name+'|'+(m.code||'');
      if(!map.has(key))map.set(key,{name:m.name,code:m.code||'',category:m.category,schools:[],total:0});
      const g=map.get(key);
      g.schools.push({c,m,count});
      g.total+=Number(count);
    }
  }
  const rows=[...map.values()];
  for(const g of rows) {
    g.schools.sort((a,b)=>sort==='fee'?budgetTuition(a.m)-budgetTuition(b.m):b.count-a.count);
    g.low=Math.min(...g.schools.map(t=>budgetTuition(t.m)));
  }
  return rows.sort((a,b)=>Number(b.name===term)-Number(a.name===term)||(sort==='fee'?a.low-b.low:sort==='plan'?b.total-a.total:b.schools.length-a.schools.length)||schoolNameOrder.compare(a.name,b.name));
}
function renderMajorSearch() {
  renderTabbar('major');
  renderNavbar('专业查询',false);
  const root=document.getElementById('major-list'), panel=document.getElementById('major-controls');
  const fields=[...document.querySelectorAll('[data-filter]')];
  const city=panel.querySelector('[data-filter=city]');
  for(const name of [...new Set(COLLEGES.map(c=>c.city).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-CN')))city.add(new Option(name,name));
  for(const cat of MAJOR_CATEGORIES)panel.querySelector('[data-filter=cat]').add(new Option(cat.name,cat.key));
  // Read private filters on this device. Keep the public search-link format for other visits.
  const personal=location.hash==='#my-preferences';
  let prefs={};
  if(personal)try{
    const s=JSON.parse(localStorage.getItem('anhui_danzhao_student_v1')||'{}');
    prefs={kw:s.interest,track:s.track,fee:s.budget,city:s.city,nature:s.nature,exam:s.preferredExam};
  }catch{}
  // Keep edits made from "my preferences" in this history entry only.
  const restored=history.state?.majorSearch;
  if(personal&&restored?.fields)prefs=restored.fields;
  const initial=k=>personal?(typeof prefs[k]==='string'?prefs[k]:''):getQuery(k);
  const cap=initial('fee'),fees=panel.querySelector('[data-filter=fee]');
  if(fees && /^\d{1,7}$/.test(cap) && ![...fees.options].some(o=>o.value===cap))fees.add(new Option('≤ '+cap+' 元/年',cap));
  for(const f of fields) {
    if(!f.dataset.edited)f.value=initial(f.dataset.filter)||'';
    if(f.tagName==='SELECT' && f.selectedIndex<0)f.selectedIndex=0;
  }
  bindOffers(root);
  let groups=[],shown=0,filters;
  function more(){
    root.querySelector('#major-load-more')?.remove();
    const next=groups.slice(shown,shown+20);
    root.insertAdjacentHTML('beforeend',next.map((g,i)=>{
      const warn=g.schools.filter(t=>majorNotice(t.m)).length;
      // Carry ordered public record IDs, never the user's budget, keywords or scores.
      const selection=Object.values(filters).some(Boolean)?'#plans='+g.schools.map(t=>t.c.id).join(',')+(filters.track?'&path='+filters.track:''):'';
      const url='major-detail.html?name='+encodeURIComponent(g.name)+'&code='+encodeURIComponent(g.code)+selection;
      return `<article class="major-item"><div class="top"><div><a class="m-name" href="${url}">${majorText(g.name)} ›</a><div class="m-code">${g.code||'代码待核'} · ${majorText(getMajorCategoryName(g.category))}</div></div></div>
        <div class="major-metrics"><b>${g.total} 人</b><span>${g.low===0?'含免学费计划，限条件':Number.isFinite(g.low)?'参考学费 '+g.low+' 元/年起':'学费待核'}</span></div>
        ${warn?`<p class="notice-count">${warn} 条报考提醒</p>`:''}
        <button type="button" class="schools-toggle" data-row="${shown+i}" aria-expanded="false">查看 ${g.schools.length} 条院校计划 ▾</button>
        <div class="schools-list"></div></article>`;
    }).join(''));
    shown+=next.length;
    if(shown<groups.length)root.insertAdjacentHTML('beforeend','<button id="major-load-more" class="btn-primary">加载更多（还剩 '+(groups.length-shown)+' 个专业）</button>');
  }
  function refresh(){
    filters=Object.fromEntries(fields.map(f=>[f.dataset.filter,f.value.trim()]));
    const params=new URLSearchParams(Object.entries(filters).filter(([,v])=>v));
    const state={...history.state,majorSearch:personal?{fields:filters}:{}};
    history.replaceState(state,'',personal?location.href:location.pathname+(params.toString()?'?'+params:''));
    const summary=document.getElementById('fit-summary');
    summary.textContent=fields.filter(f=>f.value&&f.dataset.filter!=='sort').map(f=>f.tagName==='SELECT'?f.selectedOptions[0].text:f.value.trim()).join(' · ') || '选择条件，查看匹配的专业和院校';
    groups=majorGroups(filters);
    shown=0;
    const schools=new Set(groups.flatMap(g=>g.schools.map(t=>t.c.id)));
    document.getElementById('major-total').textContent='共 '+groups.length+' 个专业 · '+schools.size+' 条院校记录';
    root.innerHTML=groups.length?'':'<div class="empty">没有匹配的专业，请放宽筛选条件或清空重试。</div>';
    more();
  }
  root.addEventListener('click',e=>{
    if(e.target.closest('#major-load-more')){
      more();
      history.replaceState({...history.state,majorSearch:{...history.state?.majorSearch,shown}},'');
      return;
    }
    const btn=e.target.closest('.schools-toggle');
    if(!btn)return;
    const g=groups[Number(btn.dataset.row)],box=btn.nextElementSibling;
    const open=btn.getAttribute('aria-expanded')!=='true';

    btn.setAttribute('aria-expanded',String(open));
    btn.textContent=open?'收起计划 ▴':'查看 '+g.schools.length+' 条院校计划 ▾';
    const item=btn.closest('.major-item');
    if(open){
      if(!box.children.length)box.innerHTML=g.schools.map(t=>offerHTML(t.c,t.m,filters.track)).join('');
      item.classList.add('expanded');
      box.classList.add('open');
    }
    if(!open){box.classList.remove('open');box.replaceChildren();item.classList.remove('expanded')}
  });
  let pending;
  panel.addEventListener('input',e=>{
    clearTimeout(pending);
    if(e.isComposing)return;
    if(e.target.type==='search'&&e.target.value)pending=setTimeout(refresh,90);
    else refresh();
  });
  panel.addEventListener('compositionend',()=>{clearTimeout(pending);pending=setTimeout(refresh,60)});
  document.getElementById('major-sort').addEventListener('change',refresh);
  document.getElementById('major-reset').onclick=()=>{fields.forEach(f=>f.value='');refresh()};
  refresh();
  if(!fields.some(f=>f.dataset.edited)&&Number.isInteger(restored?.shown)&&restored.shown>20){
    while(shown<Math.min(groups.length,restored.shown))more();
    history.replaceState({...history.state,majorSearch:{...history.state?.majorSearch,shown}},'');
  }
}
// Treat the fragment as a selection only. Re-read every count from this year's linked plans.
function matchedMajorPlans(matches,ref){
  const ids=ref.get('plans'),track=ref.get('path')||'';
  if(matches.length!==1||ref.has('school')||ref.getAll('plans').length!==1||ref.getAll('path').length>1||
     !['','gz','zz','bk','zx'].includes(track)||!ids||ids.length>1024||!/^[1-9][0-9]*(,[1-9][0-9]*)*$/.test(ids))return;
  const g=matches[0],keys=ids.split(','),pool=new Map(g.schools.map(t=>[String(t.c.id),t]));
  if(pool.size!==g.schools.length||new Set(keys).size!==keys.length||keys.length>pool.size)return;
  const schools=keys.map(id=>pool.get(id));
  let total=0;
  for(const t of schools){
    if(!t)return;
    const count=majorTrack(t.c,t.m,track);
    if(!(count>0))return;
    total+=Number(count);
  }
  return {g,schools,track,total};
}
function renderMajorDetail(){
  renderNavbar('专业详情',true);
  renderTabbar('major');
  const name=getQuery('name'),code=getQuery('code'),root=document.getElementById('major-detail-body');
  const matches=majorGroups().filter(g=>g.name===name && (code===null||g.code===code||(code===''&&name==='电子商务'&&['120801','330701'].includes(g.code))));
  if(!matches.length){root.innerHTML='<div class=empty>未找到该专业</div>';return;}
  document.title=name+' - 安徽单招';
  const ref=new URLSearchParams(location.hash.slice(1));
  if(ref.has('plans')){
    const pick=matchedMajorPlans(matches,ref);
    if(!pick){
      root.innerHTML='<div class="major-info">这组筛选结果已失效，请重新筛选或<a href="#">查看全部院校</a>。</div>';
      return;
    }
    const {g,schools,track,total}=pick;
    const label={gz:'普高',zz:'中职',bk:'对口本科',zx:'专项', '':'全部通道'}[track];
    root.innerHTML='<section class="plan-match" aria-labelledby="match-name"><div>2026 年历史计划 · '+label+'</div>'+
      '<h1 id="match-name">'+majorText(name)+'</h1><div class="match-stats"><strong>'+total+' 人</strong> · 匹配 '+schools.length+' 所院校</div>'+
      '<div class="match-actions"><a href="#">查看全部院校</a><a href="compare.html">院校对比 ›</a></div></section>'+
      '<p class="match-note">专业目录代码 '+majorText(g.code||'待核')+'，填报代号以当年系统为准。学费以学校公示为准。'+
      (track==='zx'?'有多类专项时，请在志愿清单中核对并选择具体专项。':'')+'</p>'+
      '<div class="offer-grid">'+schools.map(t=>offerHTML(t.c,t.m,track)).join('')+'</div>';
    bindOffers(root);
    return;
  }
  root.innerHTML=`<div class="major-info"><b>2026 全部院校计划</b> · 按计划人数排序　<a href="major-search.html?kw=${encodeURIComponent(name)}">筛选院校</a>　<a href="compare.html">院校对比</a><p>专业代码为目录代码，填报时请使用当年系统中的代号。参考金额含政策基准，实收以校方公示为准。面试提示按院校汇总。</p></div>`+matches.map(g=>`<h2 class="section-title">${majorText(g.name)} · ${g.code||'代码待核'}</h2><div class="offer-grid">${g.schools.map(t=>offerHTML(t.c,t.m,'')).join('')}</div>`).join('');
  bindOffers(root);
}

/* ============================================================
 * 6. 2026 分数页（详情面板 + 全站列表）
 * ============================================================ */
/* ===== 2026 分数 · 公共渲染 ===== */
/** 分数状态标签：官方公布 / 来源待核 / 公网未公布 / 待查证 */
function score2026State(c) {
  if (c.minScore2026 != null || c.minScore2026Zhongzhi != null || (Array.isArray(c.majorScores2026) && c.majorScores2026.length)) return 'official';
  const t = String(c.score2026 || '');
  if (t.indexOf('来源待核') >= 0) return 'unverified';
  if (t.indexOf('公网未公布') >= 0) return 'absent';
  return 'unknown';
}

function score2026Sources(c) {
  const a = Array.isArray(c.scoreSources2026) ? c.scoreSources2026 : [];
  return a.filter(u => typeof u === 'string' && /^https?:\/\//.test(u));
}

const SC_TAG_STYLE = {
  '官方': 'background:#e8f7ee;color:#389e0d;border-color:#b7e4c7',
  '待核': 'background:#fff7e6;color:#d46b08;border-color:#ffd591',
  '存疑': 'background:#fff1f0;color:#cf1322;border-color:#ffa39e',
  '未公布': 'background:#f5f5f5;color:#8c8c8c;border-color:#e8e8e8'
};
function scoreTagHTML(tag) {
  if (!tag) return '';
  const css = SC_TAG_STYLE[tag] || SC_TAG_STYLE['未公布'];
  return `<span class="tag" style="${css}">${tag}</span>`;
}

/** 分专业分数表：高中（普高类）/ 中职类 分列 */
function majorScoresHTML(c, track) {
  const rows = Array.isArray(c.majorScores2026) ? c.majorScores2026 : [];
  if (!rows.length) return '';
  const showG = !c.isDuikouBenke && track !== 'zhongzhi';
  const showZ = track !== 'gaozhong';
  const cell = (v, cls) => (v == null ? '<span class="dash">—</span>' : `<span class="${cls}">${v}</span>`);
  const body = rows.map(m => `<tr>
      <td class="sn">${m.n}</td>
      ${showG ? `<td>${cell(m.g, 'g')}</td>` : ''}
      ${showZ ? `<td>${cell(m.z, 'z')}</td>` : ''}
      <td>${m.p == null ? '<span class="dash">—</span>' : m.p}</td>
      <td><a href="${m.src}" target="_blank" rel="noopener">来源</a></td>
    </tr>`).join('');
  const scoreNote = '满分与折算方式按各校章程执行。';
  return `
    <div style="margin-top:16px">
      <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">
        <div style="font-size:13px;font-weight:700;color:#434343">${c.scorePending ? '待核资料（不参与推荐）' : '分专业最低分'}</div>
        <div style="font-size:11.5px;color:#8c8c8c">共 ${rows.length} 个专业 · 附原始链接</div>
      </div>
      <table class="sc-table">
        <thead><tr><th style="text-align:left">专业</th>${showG ? '<th>高中（普高类）</th>' : ''}${showZ ? (c.isDuikouBenke ? '<th>对口本科</th>' : '<th>中职类</th>') : ''}<th>2026 计划</th><th>来源</th></tr></thead>
        <tbody>${body}</tbody>
      </table>
      <div style="font-size:11.5px;color:#8c8c8c;line-height:1.8;margin-top:6px">
        专业名沿用该校公布口径；「—」表示本站暂无该项已核实分数。${scoreNote}
      </div>
    </div>`;
}

/** 普高 / 中职 两个数字块；track='gaozhong'|'zhongzhi' 时只显示对应一侧 */
function scoreSumHTML(c, track) {
  const boxes = [];
  if (track !== 'zhongzhi' && c.minScore2026 != null) boxes.push(`<div class="box"><div class="lab">高中（普高类）最低分</div><div class="val g">${c.minScore2026}<span class="u"> 分</span></div></div>`);
  if (track !== 'gaozhong' && c.minScore2026Zhongzhi != null) boxes.push(`<div class="box"><div class="lab">${c.isDuikouBenke ? "对口本科最低分" : "中职类最低分"}</div><div class="val z">${c.minScore2026Zhongzhi}<span class="u"> 分</span></div></div>`);
  return (c.scoreScope ? '<div class="note">' + c.scoreScope + '</div>' : '') + (boxes.length ? `<div class="sc-sum">${boxes.join('')}</div>` : '');
}

/** 详情页「2026 分数」面板：只展示 2026 年、只展示官网能查到的数字；track 限定只显示一侧 */
function renderScore2026(c, track) {
  const el = document.getElementById('score-2026-panel');
  if (!el) return;
  const srcs = score2026Sources(c);
  const srcHTML = srcs.length
    ? '<div style="margin-top:14px"><div style="font-size:12px;color:#8c8c8c;margin-bottom:6px">来源</div>' +
      srcs.map((u, i) => `<a href="${u}" target="_blank" rel="noopener" style="display:block;font-size:12px;color:var(--primary);word-break:break-all;line-height:1.8">${i + 1}. ${u}</a>`).join('') +
      '</div>'
    : '';
  const noteHTML = c.scoreSourceNote2026
    ? `<div style="margin-top:12px;font-size:12px;color:#8c8c8c;line-height:1.85">${filterScoreTextByTrack(c.scoreSourceNote2026, track)}</div>`
    : '';
  const rawHTML = c.score2026
    ? `<div style="margin-top:14px;padding:12px 14px;background:#fafafa;border-radius:8px;font-size:12.5px;color:#595959;line-height:1.9">${filterScoreTextByTrack(c.score2026, track)}</div>`
    : '';
  const majorHTML = majorScoresHTML(c, track);

  if (score2026State(c) === 'official') {
    const gran = c.scoreGranularity2026 === 'by_major'
      ? '分专业或考试类别公布'
      : (c.scoreGranularity2026 === 'by_college' ? '院校级公布' : '');
    el.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <div style="font-size:13px;color:#434343;font-weight:600">${c.scorePending ? '2026 年分数资料待核' : '2026 年录取分数'}</div>
        <div style="margin-left:auto">${scoreTagHTML(c.score2026Tag || '官方')}</div>
      </div>
      ${gran ? `<div style="margin-top:8px;font-size:12px;color:#8c8c8c">${gran}</div>` : ''}
      ${scoreSumHTML(c, track)}
      ${majorHTML}
      ${rawHTML}${noteHTML}${srcHTML}`;
    return;
  }

  const st = score2026State(c);
  const head = st === 'unverified'
    ? '该校 2026 年分数<b>待核实</b>'
    : (st === 'absent' ? '暂未查到该校官网公开的 2026 年最低录取分' : '该校 2026 年最低录取分<b>暂未查到</b>');
  el.innerHTML = `
    <div class="empty" style="padding:32px 20px;text-align:center;background:none">
      <div style="font-size:34px;opacity:.45;margin-bottom:10px">🔍</div>
      <div style="font-size:15px;font-weight:700;color:#434343;margin-bottom:10px">${head}</div>
      <div style="font-size:12.5px;color:#8c8c8c;line-height:1.9;max-width:420px;margin:0 auto">
        多数院校只公示「预录取名单 PDF」，正文不列最低分；<br>
        请查看以下资料核对公布口径。本站不估算最低分。
      </div>
    </div>
    ${rawHTML}${noteHTML}${srcHTML}`;
}

/* ===== 2026 分数 · 列表页（各校各专业 高中/中职） ===== */
let SC_Q = '';
let SC_MODE = 'all';

function scHasData(c) {
  if(c.scorePending)return true;
  if(c.isDuikouBenke && c.bkScores2026?.lines?.length) return true;
  return c.minScore2026 != null || c.minScore2026Zhongzhi != null ||
    (Array.isArray(c.majorScores2026) && c.majorScores2026.length);
}

function renderScoreTrend() {
  renderTabbar('index');
  renderNavbar('2026 各校各专业分数', true);

  const host = document.getElementById('score2026-body');
  if (!host) return;

  const all = COLLEGES.filter(scHasData);
  const benke = all.filter(c => c.isDuikouBenke);
  const general = all.filter(c => !c.isDuikouBenke && !c.scorePending);
  const pending = all.filter(c=>c.scorePending);
  const rest = COLLEGES.filter(c => !c.stoppedEnrollment && !scHasData(c));
  host.innerHTML = `
    <div class="data-intro">已收录 ${general.length+benke.length} 条有分数的招生记录，另有 ${pending.length} 条待核。各校满分、批次不同，合格线不能代替录取最低分。</div>
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px">
      <input id="sc-q" aria-label="搜索院校或专业" type="search" placeholder="搜院校或专业，如：护理" autocomplete="off"
        style="flex:1;height:38px;border:1px solid #e8e8e8;border-radius:10px;padding:0 12px;font-size:13px;background:#fff;outline:none">
    </div>
    <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap" id="sc-chips">
      <button class="sc-chip is-on" data-mode="all">全部</button>
      <button class="sc-chip" data-mode="general">高职</button>
      <button class="sc-chip" data-mode="benke">对口本科</button>
      <button class="sc-chip" data-mode="pending">待核 ${pending.length}</button>
    </div>
    <div id="sc-list" aria-live="polite"></div>
    <div id="sc-unlisted"></div>
    <div class="note" style="margin-top:16px">
      展开院校查看分数和来源，点击详情查看招生计划与计分规则。
    </div>`;

  const listEl = document.getElementById('sc-list');
  const qEl = document.getElementById('sc-q');
  const chipsEl = document.getElementById('sc-chips');

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  const missingCard=c=>`<a class="sc-unlisted-link" href="college-detail.html?id=${c.id}"><span><b>${esc(c.name)}</b><small>${c.isDuikouBenke?"对口本科":"高职分类"} · ${esc(c.city)} · ${esc(c.scoreScope||"暂无已核实录取分数，请查看招生章程")}</small></span><span>›</span></a>`;
  const cardHTML = (c) => {
    if(c.scorePending)return missingCard(c);
    if(c.isDuikouBenke && c.bkScores2026?.lines?.length) {
      return `<details class="sc-wrap"><summary><div style="flex:1;min-width:0"><div class="sc-name">${esc(c.name)} <span class="tag tag-type">对口本科</span></div>
        <div class="sc-meta">${esc(c.city)} · ${esc(c.nature)} · ${c.bkScores2026.lines.length} 条专业或方向记录</div></div>
        <span class="scope-label">${esc(c.bkScores2026.scoreType||'分专业')} </span><div class="sc-arrow">›</div></summary>
        <div class="inner">${benkeScoreHTML(c)}<a class="text-link" href="college-detail.html?id=${c.id}">查看对口本科招生详情 →</a></div></details>`;
    }
    const majors = Array.isArray(c.majorScores2026) ? c.majorScores2026 : [];
    const g = c.minScore2026, z = c.minScore2026Zhongzhi;
    const inline = [
      g != null ? `<span class="g">${g}</span><span class="u">分（普高）</span>` : '',
      z != null ? `<span class="z">${z}</span><span class="u">分（中职）</span>` : ''
    ].filter(Boolean).join('<span class="sep">/</span>');
    return `
      <details class="sc-wrap">
        <summary>
          <div style="flex:1;min-width:0">
            <div class="sc-name">${esc(c.name)} ${scoreTagHTML(c.score2026Tag || '官方')}</div>
            <div class="sc-meta">${esc(c.city)} · ${esc(c.nature)}${majors.length ? ` · 分专业 ${majors.length} 个` : ' · 仅全校最低分'}</div>
          </div>
          ${inline ? `<div class="sc-num">${inline}</div>` : ""}
          <div class="sc-arrow">›</div>
        </summary>
        <div class="inner">
          ${scoreSumHTML(c)}
          ${!majors.length && c.scoreSources2026?.length ? '<a class="text-link" target="_blank" rel="noopener" href="'+esc(c.scoreSources2026[0])+'">查看来源 ↗</a>' : ''}
          ${majors.length ? majorScoresHTML(c) : '<div style="font-size:12.5px;color:#8c8c8c;line-height:1.9">本站暂未收录该校分专业分数。</div>'}
          <div style="margin-top:12px"><a href="college-detail.html?id=${c.id}" style="font-size:12.5px;color:var(--primary);font-weight:600">查看该校详情 ›</a></div>
        </div>
      </details>`;
  };

  const paint = () => {
    const kw = SC_Q.trim();
    let pool = all;
    if (SC_MODE === 'general') pool = general;
    else if (SC_MODE === 'benke') pool = benke;
    else if (SC_MODE === 'pending') pool = pending;
    if (kw) {
      pool = pool.filter(c => c.bkScores2026?.lines?.some(l=>l.major.includes(kw)) || c.name.indexOf(kw) >= 0 || c.city.indexOf(kw) >= 0 ||
        (Array.isArray(c.majorScores2026) && c.majorScores2026.some(m => m.n.indexOf(kw) >= 0)));
    }
    const sorted = pool.slice().sort((a,b) => schoolNameOrder.compare(a.name,b.name));
    const unlisted=rest.filter(c=>SC_MODE!=='pending' && (SC_MODE==='all'||Boolean(c.isDuikouBenke)===(SC_MODE==='benke')) && (!kw||c.name.includes(kw)||c.city.includes(kw)));
    const more=document.getElementById('sc-unlisted');
    more.innerHTML=unlisted.length?`<details class="sc-wrap" ${kw?'open':''}><summary>暂无已核实分数（${unlisted.length} 条）<span class="sc-arrow">›</span></summary>${unlisted.map(missingCard).join('')}</details>`:'';
    listEl.innerHTML=sorted.length ? sorted.map(cardHTML).join('') :
      unlisted.length ? '' : '<div class="empty" style="padding:36px 10px">没有匹配的院校或专业</div>';
  };

  if (qEl) qEl.addEventListener('input', () => { SC_Q = qEl.value; paint(); });
  if (chipsEl) chipsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.sc-chip');
    if (!b) return;
    SC_MODE = b.dataset.mode;
    [...chipsEl.children].forEach(x => x.classList.toggle('is-on', x === b));
    paint();
  });
  paint();
}

/* ============================================================
 * 7. 板块说明页
 * ============================================================ */
function renderCategory() {
  renderTabbar('college');
  renderNavbar('招生板块说明', true);

  const body = document.getElementById('category-body');
  body.innerHTML = Object.values(CATEGORIES).map(c => `
    <div class="category-detail">
      <div class="cat-head">
        <div class="icon">${c.icon}</div>
        <div class="name">${c.name}</div>
      </div>
      <div class="info-block">
        <div class="info-label">板块介绍</div>
        <div class="info-content">${c.desc}</div>
      </div>
      <div class="info-block">
        <div class="info-label">报考条件</div>
        <div class="info-content">${c.condition}</div>
      </div>
      <div class="info-block">
        <div class="info-label">考试科目</div>
        <div class="info-content">${c.subjects}</div>
      </div>
      <div class="info-block">
        <div class="info-label">录取规则</div>
        <div class="info-content">${c.rule}</div>
      </div>
      <a href="${c.key === 'zhongzhi' ? 'zhongzhi.html' : `college-list.html?category=${c.key}`}" class="btn-primary" style="margin:12px 0 0">${c.key === 'zhongzhi' ? '进入中职起点板块 →' : `查看${c.name}院校 →`}</a>
    </div>
  `).join('');
}

/* ============================================================
 * 8. 关于页
 * ============================================================ */
function renderAbout() {
  renderTabbar('me');
  renderNavbar('关于本站', false);
}

/* ============================================================
 * 9. 对口本科页
 * ============================================================ */
/**
 * 构建对口本科院校卡片列表（benke.html 与中职起点「对口本科」子标签共用）。
 *
 * 数据来源：js/benke-schools.js 的 BENKE_SCHOOLS（从各校官网/省考试院章程采集）。
 * 采集字段可能缺项，这里一律**优雅降级**：缺就省略那一行，不显示 undefined/空标签。
 */
function buildBenkeCards(keyword) {
  const kw = (keyword || '').trim().toLowerCase();
  const esc = (s) => String(s == null ? '' : s);
  const localByName = new Map(COLLEGES.map((c) => [c.name, c]));
  const schools = (typeof BENKE_SCHOOLS !== 'undefined' && BENKE_SCHOOLS.length) ? BENKE_SCHOOLS : [];

  // 按关键词筛选（校名 / 城市 / 专业名 / 大类都能搜到）
  const list = kw ? schools.filter((s) => {
    if ((s.name || '').toLowerCase().includes(kw)) return true;
    if ((s.city || '').toLowerCase().includes(kw)) return true;
    if ((s.categoryText || '').toLowerCase().includes(kw)) return true;
    return (s.majors || []).some((m) =>
      (m.name || '').toLowerCase().includes(kw) || (m.categoryText || '').toLowerCase().includes(kw));
  }) : schools;

  if (!list.length) {
    return '<div class="empty" style="padding:30px 20px"><div class="icon">🎓</div><div>未找到匹配的对口本科院校</div></div>';
  }

  return list.map((s) => {
    const local = localByName.get(s.name);
    // 校名/整卡指向：本站已收录 → 站内详情页（与高职院校一致）；否则 → 官网
    const nameHref = local ? `college-detail.html?id=${local.id}`
      : (s.zhaoshengSite || s.schoolSite || s.charterUrl || '');
    const nameExt = !local && nameHref;

    // 卡片**完全对齐**「分类考试」的高职院校卡片，不多挂任何额外信息：
    //   高职：a.college-card > .head > .name + .tags（性质/类型/批次标记） + .meta-row（城市 · 计划 N 人）
    //   对口本科：同结构；meta 行同样写作「计划 N 人」，批次由标签行的「对口本科」表达。
    // 曾多出来的「已收录分数」「数据置信度中」标签、「· N 个专业」、「看招生计划与分数 ›」
    // 以及卡片下方的分数线块、专业表、考试办法折叠块，**全部移除** ——
    // 列表里只留与高职卡片一样的信息；分数线/专业/考试办法一律进院校详情页看。
    const planText = s.planTotal ? `招 ${s.planTotal} 人` : '招生计划待公布';
    // 标签改为**无底色无边框的纯文字**（仅用颜色区分），去掉商品化的小色块观感。
    // 用行内样式而非全局 .tag 覆盖，避免影响高职院校卡片与其它页面。
    const plainTag = (color, text) => `<span style="font-size:11.5px;color:${color}">${text}</span>`;
    return `
      <a href="${esc(nameHref || '#')}"${nameExt ? ' target="_blank" rel="noopener"' : ''} class="college-card">
        <div class="head">
          <div class="name">${esc(s.name)}</div>
        </div>
        <div class="tags" style="gap:10px">
          ${plainTag('#1677ff', esc(s.nature || ''))}
          ${s.type ? plainTag('#52c41a', esc(s.type)) : ''}
          ${plainTag('#722ed1', '对口本科')}
        </div>
        <div class="meta-row">
          <span>${esc(s.city || '')} · ${planText}（对口本科）</span>
        </div>
      </a>`;
  }).join('');
}

function renderBenke() {
  renderTabbar('college');

  // 速览卡 + 目录（与中职起点页共用 js/benke-content.js 的同一份内容）
  const introEl = document.getElementById('bk-intro');
  if (introEl && typeof renderBenkeIntro === 'function') {
    introEl.innerHTML = renderBenkeIntro({ listId: 'bk-schools', nav: true });
  }
  const otherEl = document.getElementById('benke-other');
  if (otherEl) otherEl.innerHTML = buildBenkeCards('');

  const blocksEl = document.getElementById('bk-blocks');
  if (blocksEl && typeof renderBenkeBlocks === 'function') {
    blocksEl.innerHTML = renderBenkeBlocks();
  }
}

/* ============================================================
 * 10. 中职起点板块页（中职专科 / 对口本科 子标签）
 * ============================================================ */
function renderZhongzhi() {
  renderTabbar('college');

  // 板块介绍
  const zc = CATEGORIES.zhongzhi;
  document.getElementById('zz-desc').textContent = zc.desc;
  document.getElementById('zz-condition').textContent = zc.condition;
  document.getElementById('zz-subjects').textContent = zc.subjects;
  document.getElementById('zz-rule').textContent = zc.rule;

  // 中职专科：招收中职生的高职专科院校（过滤招生计划为0）
  const allZhuanke = COLLEGES.filter(c => c.tags.includes('zhongzhi') && !c.isUndergraduate && !c.stoppedEnrollment && (c.plan2026Zhongzhi || 0) > 0);
  const zkEl = document.getElementById('zz-zhuanke-list');
  
  function renderZhuankeList(keyword) {
    let list = allZhuanke;
    if (keyword) {
      const kw = keyword.toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(kw));
    }
    zkEl.innerHTML = list.map(c => {
      const plan = c.plan2026Zhongzhi || 0;
      return `
      <a href="college-detail.html?id=${c.id}&category=zhongzhi" class="college-card" style="display:block">
        <div class="head">
          <div class="name">${c.name}</div>
        </div>
        <div class="tags">
          <span class="tag ${c.nature === '公办' ? 'tag-public' : 'tag-private'}">${c.nature}</span>
          <span class="tag tag-type">${c.city}</span>
          <span class="tag tag-type">${c.type}</span>
          ${interviewTag(c)}
        </div>
        <div class="meta-row"><span>中职计划 ${plan} 人</span><span style="font-size:12px;color:var(--text-light)">2026年</span></div>
      </a>
    `}).join('');
    
    if (list.length === 0) {
      zkEl.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#999;font-size:14px">未找到相关院校</div>';
    }
  }
  renderZhuankeList('');
  
  // 中职专科搜索
  const zkSearchInput = document.getElementById('zz-zk-search-input');
  const zkClearBtn = document.getElementById('zz-zk-search-clear');
  if (zkSearchInput) {
    zkSearchInput.addEventListener('input', function() {
      renderZhuankeList(this.value.trim());
    });
  }
  if (zkClearBtn) {
    zkClearBtn.addEventListener('click', function() {
      zkSearchInput.value = '';
      renderZhuankeList('');
    });
  }

  // ===== 对口本科 =====
  // 与独立页 benke.html 用同一份内容与同一套卡片构建函数（js/benke-content.js + buildBenkeCards），
  // 避免两处各写一份导致不一致（卡片撑爆、宿州学院重复都是双份内容造成的）。
  const bkEl = document.getElementById('zz-benke-list');
  if (bkEl && typeof renderBenkeIntro === 'function') {
    bkEl.innerHTML =
      renderBenkeIntro({
        listId: 'zz-benke-schools',
        nav: true,
        tip: '中职生也可升入全日制本科（应用型本科对口招生），单独划线、单独录取。',
      }) +
      '<div class="section-title" id="zz-benke-schools" style="margin:14px 12px 8px"><span>对口本科招生院校（' +
        ((typeof BENKE_SCHOOLS !== 'undefined' && BENKE_SCHOOLS.length) ? BENKE_SCHOOLS.length : 0) + ' 所）</span></div>' +
      '<div style="padding:0 12px" id="zz-benke-cards"></div>' +
      '<div class="bk-block" style="margin-top:10px">' +
        '<p style="font-size:12px;color:#666">📌 名单依据安徽省教育招生考试院「应用型本科对口招生章程」栏目。其中' +
        '<b>宿州学院、芜湖职业技术大学、安徽职业技术大学、安徽艺术学院已收录在本站</b>，可直接查看 2026 分数；' +
        '其余院校点击进入官网查询最新章程。<b>分专业计划与选考类别以各院校当年对口招生章程为准。</b></p>' +
      '</div>' +
      renderBenkeBlocks();
  }

  function renderBenkeList(keyword) {
    const cardsEl = document.getElementById('zz-benke-cards');
    if (cardsEl) cardsEl.innerHTML = buildBenkeCards(keyword);
  }
  renderBenkeList('');

  // 对口本科搜索
  const bkSearchInput = document.getElementById('zz-bk-search-input');
  const bkClearBtn = document.getElementById('zz-bk-search-clear');
  if (bkSearchInput) {
    bkSearchInput.addEventListener('input', function() {
      renderBenkeList(this.value.trim());
    });
  }
  if (bkClearBtn) {
    bkClearBtn.addEventListener('click', function() {
      bkSearchInput.value = '';
      renderBenkeList('');
    });
  }

  // 子标签切换（支持 ?tab=benke 深链）
  const tabs = document.querySelectorAll('#zz-tabs .subtab');
  const panelZhuanke = document.getElementById('panel-zhuanke');
  const panelBenke = document.getElementById('panel-benke');
  function activate(tab) {
    tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    panelZhuanke.style.display = tab === 'zhuanke' ? 'block' : 'none';
    panelBenke.style.display = tab === 'benke' ? 'block' : 'none';
  }
  tabs.forEach(t => t.addEventListener('click', () => activate(t.dataset.tab)));
  activate(getQuery('tab') === 'benke' ? 'benke' : 'zhuanke');
}

// ========== 高中起点页面 ==========
function renderGaozhong() {
  renderTabbar('college');

  const gc = CATEGORIES.gaozhong;
  document.getElementById('gz-desc').textContent = gc.desc;
  document.getElementById('gz-condition').textContent = gc.condition;
  document.getElementById('gz-subjects').textContent = gc.subjects;
  document.getElementById('gz-rule').textContent = gc.rule;

  // 招收普高生的院校（排除对口本科、停招、招生计划为0）
  let allList = COLLEGES.filter(c => c.tags.includes('gaozhong') && !c.isUndergraduate && !c.stoppedEnrollment && (c.plan2026Gaozhong || 0) > 0);
  const el = document.getElementById('gz-list');
  
  function renderList(keyword) {
    let list = allList;
    if (keyword) {
      const kw = keyword.toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(kw));
    }
    el.innerHTML = list.map(c => {
      const plan = c.plan2026Gaozhong || 0;
      return `
      <a href="college-detail.html?id=${c.id}&category=gaozhong" class="college-card" style="display:block">
        <div class="head">
          <div class="name">${c.name}</div>
        </div>
        <div class="tags">
          <span class="tag ${c.nature === '公办' ? 'tag-public' : 'tag-private'}">${c.nature}</span>
          <span class="tag tag-type">${c.city}</span>
          <span class="tag tag-type">${c.type}</span>
          ${interviewTag(c)}
        </div>
        <div class="meta-row"><span>普高计划 ${plan} 人</span><span style="font-size:12px;color:var(--text-light)">2026年</span></div>
      </a>
    `}).join('');
    
    if (list.length === 0) {
      el.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#999;font-size:14px">未找到相关院校</div>';
    }
  }
  
  renderList('');
  
  // 搜索功能
  const searchInput = document.getElementById('gz-search-input');
  const clearBtn = document.getElementById('gz-search-clear');
  if (searchInput) {
    searchInput.addEventListener('input', function() {
      renderList(this.value.trim());
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', function() {
      searchInput.value = '';
      renderList('');
    });
  }
}

/**
 * 专项子页面（退役军人 / 革命老区 / 乡村医生）：把政策说明渲染进 #zx-policy。
 * 文案来自 js/special-policy.js，未收录时显示占位提示而不是空白。
 */
function renderSpecialPolicyPage(kind) {
  const el = document.getElementById('zx-policy');
  if (!el) return;
  if (typeof SPECIAL_POLICY === 'undefined') {
    el.innerHTML = '<div style="color:#d46b08">政策数据未加载（special-policy.js 缺失）。</div>';
    return;
  }
  el.innerHTML = specialPolicyBlocksHtml(kind);
}

/**
 * 专项政策醒目提示卡片（如革命老区「可多报 3 所院校」）。
 * 放在每块政策内容最上方，用金色高亮，便于学生一眼看到关键报考优势。
 */
function specialHighlightHtml(P, esc) {
  const e = esc || ((s) => String(s == null ? '' : s));
  if (!P || !P.highlight) return '';
  const h = P.highlight;
  return `
    <div style="background:linear-gradient(135deg,#fffbe6,#ffe58f);border:2px solid #faad14;border-radius:10px;padding:10px 12px;margin-bottom:10px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-size:20px">🎯</span>
        <span style="font-size:17px;font-weight:800;color:#ad4e00">${e(h.title)}</span>
        ${h.big ? `<span style="background:#fa8c16;color:#fff;font-size:13px;font-weight:800;padding:2px 9px;border-radius:20px;letter-spacing:.5px">${e(h.big)}</span>` : ''}
      </div>
      ${h.desc ? `<div style="font-size:13px;color:#613400;line-height:1.7;margin-top:6px">${e(h.desc)}</div>` : ''}
      ${h.note ? `<div style="font-size:11px;color:#ad6800;line-height:1.5;margin-top:5px">${e(h.note)}</div>` : ''}
    </div>`;
}


/**
 * 专项计划页：生成各子板块的政策说明 HTML。
 *
 * · currentSub === 'all'     → 三个专项（退役军人/革命老区/乡村医生）的政策各写一段
 * · 其余（tuiyi/laoxiang/xiangcun） → 只写对应那一项的政策
 *
 * 政策文案来自 js/special-policy.js（官方来源，见各条 sources）。
 */
function specialPolicyBlocksHtml(currentSub) {
  const kinds = currentSub === 'all' ? ['tuiyi', 'laoxiang', 'xiangcun'] : [currentSub];
  const esc = (s) => String(s == null ? '' : s);

  // 运行时统计：各专项 2026 年实际招生院校数
  const countOf = (k) => {
    const field = k === 'tuiyi' ? 'plan2026RetiredMilitary'
      : k === 'laoxiang' ? 'plan2026RevolutionaryArea' : 'plan2026RuralDoctor';
    return COLLEGES.filter((c) => c[field] > 0 && !c.stoppedEnrollment).length;
  };
  const yingluCountOf = () =>
    COLLEGES.filter((c) => c.retiredMilitaryPolicy &&
      (c.retiredMilitaryPolicy.indexOf('应录尽录') >= 0 ||
       c.retiredMilitaryPolicy.indexOf('参加测试即录取') >= 0 ||
       c.retiredMilitaryPolicy.indexOf('全部录取') >= 0)).length;

  const block = (P) => {
    if (!P) return '';
    const rows = [];
    if (P.condition) rows.push(['报考条件', esc(P.condition)]);
    if (P.regions && P.regions.list && P.regions.list.length) {
      rows.push([
        '适用地区',
        (P.regions.batchNote ? `<div style="margin-bottom:4px">${esc(P.regions.batchNote)}</div>` : '') +
          `<div style="background:#f6f8ff;border:1px solid #d6e4ff;border-radius:8px;padding:8px 10px;line-height:1.9">${P.regions.list.map(esc).join('、')}</div>` +
          `<div style="font-size:12px;color:var(--text-light);margin-top:3px">共 ${P.regions.list.length} 个</div>`,
      ]);
    } else if (P.regions && P.regions.note) {
      rows.push(['适用地区', esc(P.regions.note)]);
    }
    if (P.exam) rows.push(['考试办法', esc(P.exam)]);
    if (P.admission) rows.push(['录取政策', esc(P.admission)]);
    if (P.agreement) rows.push(['定向协议与毕业去向', esc(P.agreement)]);

    return `
      <div style="border-left:4px solid var(--primary);background:#fafafa;border-radius:8px;padding:10px 12px;margin-bottom:10px">
        <div style="font-size:15px;font-weight:700;margin-bottom:2px">${esc(P.icon)} ${esc(P.fullName || P.name)}</div>
        <div style="font-size:12px;color:var(--text-light);margin-bottom:6px">2026年招收院校 ${countOf(P.key)} 所${P.key === 'tuiyi' ? `，其中 ${yingluCountOf()} 所明确「应录尽录」` : ''}</div>
        ${specialHighlightHtml(P, esc)}
        ${P.intro ? `<div style="font-size:13px;color:#595959;line-height:1.7;margin-bottom:8px">${esc(P.intro)}</div>` : ''}
        ${(P.yinglu && (P.yinglu.text || P.yinglu.scaleNote)) ? (P.yinglu.has
          ? `<div style="background:linear-gradient(135deg,#f6ffed,#d9f7be);border:1px solid #52c41a;border-radius:8px;padding:8px 10px;margin-bottom:8px">
               <div style="font-size:12px;font-weight:700;color:#389e0d;margin-bottom:3px">⭐ 应录尽录</div>
               ${P.yinglu.text ? `<div style="font-size:13px;color:#135200;line-height:1.7">${esc(P.yinglu.text)}</div>` : ''}
               ${P.yinglu.scaleNote ? `<div style="font-size:12px;color:#237804;line-height:1.7;margin-top:6px;padding-top:6px;border-top:1px dashed #95de64">${esc(P.yinglu.scaleNote)}</div>` : ''}
             </div>`
          : `<div style="background:#f6ffed;border:1px solid #b7eb8f;border-left:4px solid #52c41a;border-radius:8px;padding:8px 10px;margin-bottom:8px">
               <div style="font-size:12px;font-weight:700;color:#389e0d;margin-bottom:3px">📉 ${esc(P.yinglu.label || '录取情况')}</div>
               ${P.yinglu.text ? `<div style="font-size:13px;color:#135200;line-height:1.7">${esc(P.yinglu.text)}</div>` : ''}
               ${P.yinglu.scaleNote ? `<div style="font-size:12px;color:#237804;line-height:1.7;margin-top:6px;padding-top:6px;border-top:1px dashed #95de64">${esc(P.yinglu.scaleNote)}</div>` : ''}
             </div>`) : ''}
        ${rows.map(([k, v]) => `<div style="margin-bottom:6px"><span style="font-size:12px;font-weight:700;color:var(--primary)">${k}：</span><span style="font-size:13px;color:#262626;line-height:1.7">${v}</span></div>`).join('')}
        ${(P.sources && P.sources.length) ? `<div style="font-size:11px;color:var(--text-light);margin-top:6px;line-height:1.5">来源：${P.sources.map((s) => `<a href="${esc(s)}" target="_blank" rel="noopener" style="color:var(--primary);word-break:break-all">${esc(s)}</a>`).join('<br>')}</div>` : ''}
      </div>`;
  };

  // 每个专项的关键报考优势（如革命老区「可多报 3 所院校」）都会在各自区块顶部显示；
  // 「全部专项」并列三个专项时同样显示——学生正需要看到这个优势。
  return kinds.map((k) => block(SPECIAL_POLICY[k])).join('');
}

// ========== 专项计划页面 ==========
function renderZhuanxiang() {
  renderTabbar('college');

  // 折叠块标题随子板块变化（招生说明收纳在 <details> 里，默认收起）
  const foldTitleEl = document.querySelector('.zx-fold > summary > span');
  const FOLD_TITLES = {
    all: '⭐ 专项计划招生说明',
    tuiyi: '🎖️ 退役军人专项计划招生说明',
    laoxiang: '🏔️ 革命老区专项计划招生说明',
    xiangcun: '🏥 乡村医生专项计划招生说明',
  };

  let currentSub = 'all';
  let currentKeyword = '';

  function renderList() {
    let list = [];
    let tipText = '';
    let planField = '';
    let planLabel = '';
    let catParam = 'zhuanxiang';

    if (currentSub === 'all') {
      list = COLLEGES.filter(c => c.tags.includes('zhuanxiang') && c.plan2026Zhuanxiang > 0 && !c.stoppedEnrollment);
      tipText = '面向退役士兵、革命老区考生等专项群体，下列院校招收专项计划生。';
      planField = 'plan2026Zhuanxiang';
      planLabel = '专项计划';
      catParam = 'zhuanxiang';
    } else if (currentSub === 'tuiyi') {
      list = COLLEGES.filter(c => c.plan2026RetiredMilitary > 0 && !c.stoppedEnrollment);
      tipText = '下列院校2026年招收退役军人专项计划生，免文化素质测试。';
      planField = 'plan2026RetiredMilitary';
      planLabel = '退役军人';
      catParam = 'zhuanxiang-tuiyi';
    } else if (currentSub === 'laoxiang') {
      list = COLLEGES.filter(c => c.plan2026RevolutionaryArea > 0 && !c.stoppedEnrollment);
      tipText = '下列院校2026年招收革命老区建档立卡专项计划生。';
      planField = 'plan2026RevolutionaryArea';
      planLabel = '革命老区';
      catParam = 'zhuanxiang-laoxiang';
    } else if (currentSub === 'xiangcun') {
      list = COLLEGES.filter(c => c.plan2026RuralDoctor > 0 && !c.stoppedEnrollment);
      tipText = '下列院校2026年招收乡村医生定向培养计划生，签订定向协议。注：2027年省教育厅分类考试通知的专项计划仅含退役军人、革命老区两项，乡村医生已不再列入。';
      planField = 'plan2026RuralDoctor';
      planLabel = '乡村医生';
      catParam = 'zhuanxiang-xiangcun';
    }
    
    // 搜索过滤
    if (currentKeyword) {
      const kw = currentKeyword.toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(kw));
    }

    document.getElementById('zx-tip').textContent = tipText;

    // ===== 顶部招生说明（保留）+ 每张院校卡片内的「专项政策」 =====
    // 顶部：全部专项→三个专项各一段；其余子板块→写自己那一项。
    if (foldTitleEl) foldTitleEl.textContent = FOLD_TITLES[currentSub] || FOLD_TITLES.all;
    const descEl = document.getElementById('zx-desc');
    if (descEl) {
      descEl.innerHTML = (typeof SPECIAL_POLICY !== 'undefined')
        ? specialPolicyBlocksHtml(currentSub)
        : '';
    }
    const el = document.getElementById('zx-list');
    el.innerHTML = list.map(c => {
      const plan = c[planField] || 0;
      const hasYinglu = currentSub === 'tuiyi' && c.retiredMilitaryPolicy && c.retiredMilitaryPolicy.indexOf('应录尽录') >= 0;
      const yingluBadge = hasYinglu ? '<span class="tag" style="color:#389e0d">⭐ 应录尽录</span>' : '';
      const yingluNote = hasYinglu ? `<div style="margin-top:6px;padding:6px 10px;background:#f6ffed;border-radius:6px;font-size:12px;color:#389e0d;font-weight:600;line-height:1.4">🎖️ ${c.retiredMilitaryPolicy}</div>` : '';
      return `
      <a href="college-detail.html?id=${c.id}&category=${catParam}" class="college-card" style="display:block">
        <div class="head">
          <div class="name">${c.name}</div>
        </div>
        <div class="tags">
          <span class="tag ${c.nature === '公办' ? 'tag-public' : 'tag-private'}">${c.nature}</span>
          <span class="tag tag-type">${c.city}</span>
          <span class="tag tag-type">${c.type}</span>
          ${yingluBadge}
        </div>
        <div class="meta-row"><span>${planLabel} ${plan} 人</span><span style="font-size:12px;color:var(--text-light)">2026年</span></div>
        ${yingluNote}
      </a>
    `}).join('');
    
    if (list.length === 0) {
      el.innerHTML = '<div style="text-align:center;padding:40px 20px;color:#999;font-size:14px">未找到相关院校</div>';
    }
  }

  // 子标签切换
  document.querySelectorAll('.sub-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.sub-tab').forEach(t => {
        t.style.background = '#fff';
        t.style.color = '#666';
        t.style.border = '2px solid #e8e8e8';
      });
      tab.style.background = 'var(--primary)';
      tab.style.color = '#fff';
      tab.style.border = '2px solid var(--primary)';
      currentSub = tab.dataset.sub;
      renderList();
    });
  });
  
  // 搜索功能
  const searchInput = document.getElementById('zx-search-input');
  const clearBtn = document.getElementById('zx-search-clear');
  if (searchInput) {
    searchInput.addEventListener('input', function() {
      currentKeyword = this.value.trim();
      renderList();
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', function() {
      searchInput.value = '';
      currentKeyword = '';
      renderList();
    });
  }

  renderList();
}

// 退役军人专项页面
function renderZhuanxiangTuiyi() {
  renderTabbar('college');
  renderSpecialPolicyPage('tuiyi');
  const list = COLLEGES.filter(c => c.plan2026RetiredMilitary > 0 && !c.stoppedEnrollment);
  const el = document.getElementById('zx-list');
  el.innerHTML = list.map(c => {
    const plan = c.plan2026RetiredMilitary || 0;
    const hasYinglu = c.retiredMilitaryPolicy && c.retiredMilitaryPolicy.indexOf('应录尽录') >= 0;
    const yingluBadge = hasYinglu ? '<span class="tag" style="color:#389e0d">⭐ 应录尽录</span>' : '';
    return `
    <a href="college-detail.html?id=${c.id}&category=zhuanxiang-tuiyi" class="college-card" style="display:block">
      <div class="head">
        <div class="name">${c.name}</div>
      </div>
      <div class="tags">
        <span class="tag ${c.nature === '公办' ? 'tag-public' : 'tag-private'}">${c.nature}</span>
        <span class="tag tag-type">${c.city}</span>
        <span class="tag tag-type">${c.type}</span>
        ${yingluBadge}
      </div>
      <div class="meta-row"><span>退役军人 ${plan} 人</span><span style="font-size:12px;color:var(--text-light)">2026年</span></div>
    </a>
  `}).join('');
}

// 革命老区建档立卡专项页面
function renderZhuanxiangLaoxiang() {
  renderTabbar('college');
  renderSpecialPolicyPage('laoxiang');
  const list = COLLEGES.filter(c => c.plan2026RevolutionaryArea > 0 && !c.stoppedEnrollment);
  const el = document.getElementById('zx-list');
  el.innerHTML = list.map(c => {
    const plan = c.plan2026RevolutionaryArea || 0;
    return `
    <a href="college-detail.html?id=${c.id}&category=zhuanxiang-laoxiang" class="college-card" style="display:block">
      <div class="head">
        <div class="name">${c.name}</div>
      </div>
      <div class="tags">
        <span class="tag ${c.nature === '公办' ? 'tag-public' : 'tag-private'}">${c.nature}</span>
        <span class="tag tag-type">${c.city}</span>
        <span class="tag tag-type">${c.type}</span>
      </div>
      <div class="meta-row"><span>革命老区 ${plan} 人</span><span style="font-size:12px;color:var(--text-light)">2026年</span></div>
    </a>
  `}).join('');
}

// 乡村医生定向培养页面
function renderZhuanxiangXiangcun() {
  renderTabbar('college');
  renderSpecialPolicyPage('xiangcun');
  const list = COLLEGES.filter(c => c.plan2026RuralDoctor > 0 && !c.stoppedEnrollment);
  const el = document.getElementById('zx-list');
  el.innerHTML = list.map(c => {
    const plan = c.plan2026RuralDoctor || 0;
    return `
    <a href="college-detail.html?id=${c.id}&category=zhuanxiang-xiangcun" class="college-card" style="display:block">
      <div class="head">
        <div class="name">${c.name}</div>
      </div>
      <div class="tags">
        <span class="tag ${c.nature === '公办' ? 'tag-public' : 'tag-private'}">${c.nature}</span>
        <span class="tag tag-type">${c.city}</span>
        <span class="tag tag-type">${c.type}</span>
      </div>
      <div class="meta-row"><span>乡村医生 ${plan} 人</span><span style="font-size:12px;color:var(--text-light)">2026年</span></div>
    </a>
  `}).join('');
}

/* ============================================================
 * 报考人数排行榜
 * ============================================================ */
function renderRanking() {
  renderTabbar('college');
  const host=document.getElementById('ranking-list');
  const picker=document.getElementById('plan-mode');
  function paint(){
    const key=picker.value || 'all';
    const rows=COLLEGES.filter(c=>!c.stoppedEnrollment && !!c.isDuikouBenke === (key==='benke'))
      .map(c=>({c,n:key==='all'||key==='benke'?parseInt(c.plan2026,10):c[key]}))
      .filter(x=>Number.isFinite(x.n)&&x.n>0).sort((a,b)=>b.n-a.n || a.c.id-b.c.id);
    document.getElementById('province-overview').textContent=rows.length+' 条记录 · 按计划人数从多到少排列';
    host.innerHTML=rows.map(({c,n},i)=>
      '<a class="plan-row" href="college-detail.html?id='+c.id+'"><span>'+String(i+1).padStart(2,'0')+'</span><div><b>'+c.name+'</b><small>'+c.city+' · '+c.nature+'</small><i style="width:'+n/rows[0].n*100+'%"></i></div><strong>'+n.toLocaleString('zh-CN')+' 人</strong></a>'
    ).join('');
  }
  picker.addEventListener('change',paint);
  paint();
}

/* ============================================================
 * 11. 院校对比页
 * ============================================================ */
/* 按入口赛道过滤分数长文本：逐句（。；分隔）检查，
 * 高中入口去掉只讲中职的句子，中职入口去掉只讲普高/高中的句子；
 * 同时提到两条赛道的句子（如"普高/中职均未公布"）保留，否则语义会断。
 * 只用于展示层过滤，原始数据不动。 */
function filterScoreTextByTrack(text, track) {
  if (!track) return text;
  const s = String(text || '');
  if (!s) return s;
  const tagM = s.match(/^【[^】]+】/);
  const tag = tagM ? tagM[0] : '';
  const body = tag ? s.slice(tag.length) : s;
  // 切成分句并保留分隔符
  const parts = [];
  let cur = '';
  for (const ch of body) {
    cur += ch;
    if (ch === '。' || ch === '；' || ch === ';') { parts.push(cur); cur = ''; }
  }
  if (cur.trim()) parts.push(cur);
  const isG = (p) => /普高|高中|普通类|职业适应性/.test(p);
  const isZ = (p) => /中职|专业能力|技术技能/.test(p);
  const kept = parts.filter((p) => {
    const g = isG(p), z = isZ(p);
    if (track === 'gaozhong') return !(z && !g);
    if (track === 'zhongzhi') return !(g && !z);
    return true;
  });
  return tag + kept.join('');
}

/* 对比页表头用的短校名：去掉办学层次后缀，保证在手机窄列里能一行放下。
 * 完整校名放在 title 里，点进去仍是完整名称。 */
function shortCollegeName(name) {
  const s = String(name || '');
  const short = s
    .replace(/职业技术学院$/, '')
    .replace(/职业学院$/, '')
    .replace(/高等专科学校$/, '')
    .replace(/职业技术大学$/, '')
    .replace(/职业大学$/, '');
  // 太短会歧义（如"安徽"），短于 3 字就不缩
  return short.length >= 3 ? short : s;
}

/* ============================================================
 * 校考考试类别（专业组）与考纲
 *
 * 数据来自 EXAM_GROUPS（js/data.js）：每所院校一组「考试类别」，
 * 每个类别说明考什么、包含哪些专业。院校详情页的分专业表按这个分组渲染，
 * 同一个专业组的考纲只写一次（否则 78 个专业会把同一段话重复 78 遍）。
 * ============================================================ */

// 取某校某考生类别的分组定义
function getExamGroups(college, type) {
  if (typeof EXAM_GROUPS === 'undefined' || !college || !college.id) return null;
  const g = EXAM_GROUPS[college.id];
  if (!g || !g[type] || !Array.isArray(g[type].groups) || !g[type].groups.length) return null;
  return g[type];
}

// 归一化：去空格、全角括号统一，便于跨来源匹配专业名
function normMajorName(s) {
  return String(s || '')
    .replace(/[\s（）()·・]/g, '')
    .trim();
}

// 判断某专业是否属于某个考试类别
function majorInGroup(major, group) {
  const norm = (arr) => (arr || []).map(normMajorName);
  const mj = normMajorName(major.name);
  const groupMajors = norm(group.majors);
  // 1) 直接同名
  if (groupMajors.includes(mj)) return true;
  // 2) 包含匹配（如分组写「护理」而专业写「护理（中外合作）」）
  if (groupMajors.some((g) => g && (mj.includes(g) || g.includes(mj)))) return true;
  // 3) 退到专业大类（数据里有 major.category，与分组声明的 categories 对照）
  if (group.categories && group.categories.includes(major.category)) return true;
  return false;
}

// 把专业列表按考试类别分组；未命中的放最后
function groupMajorsByExamGroup(majors, groups) {
  const buckets = groups.map((g) => ({ group: g, majors: [] }));
  const rest = [];
  for (const m of majors) {
    let hit = false;
    for (const b of buckets) {
      if (majorInGroup(m, b.group)) {
        b.majors.push(m);
        hit = true;
        break;
      }
    }
    if (!hit) rest.push(m);
  }
  return { grouped: buckets.filter((b) => b.majors.length), rest };
}

/**
 * 没有考纲/考试类别数据时的兜底：按「专业大类」归并。
 *
 * 说明：一所学校 30-70 个专业平铺出来，用户看不出哪些专业考同一套题；
 * 而同一专业大类通常考相同或相近科目，按大类折叠比平铺有用得多。
 * 这里只做「归类」，不编造任何具体考试科目——科目仍要求用户看学校考纲。
 */
function groupMajorsByCategory(majors) {
  const order = (typeof MAJOR_CATEGORIES !== 'undefined' && Array.isArray(MAJOR_CATEGORIES))
    ? MAJOR_CATEGORIES.map((x) => x.key) : [];
  const map = new Map();
  for (const m of majors) {
    const k = m.category || 'other';
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(m);
  }
  return [...map.entries()]
    .sort((a, b) => {
      const ia = order.indexOf(a[0]); const ib = order.indexOf(b[0]);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    })
    .map(([k, ms]) => ({
      kind: 'category',
      name: getMajorCategoryName(k),
      categories: [k],
      majors: ms.map((m) => m.name),
      content: '',
      source: '',
    }));
}

// 同一院校里"归一化后完全相同"的专业名只显示一行。
// 注意：不能用包含匹配 —— "护理" 与 "护理（日语方向）" 是不同招生方向，必须都保留。
function dedupeByMajorName(rows) {
  const seen = new Set();
  return rows.filter((m) => {
    // 去掉方向括注后再比，这样"护理（日语方向）"不会与"护理"互相抵消，
    // 但真正的重复（同校同名同方向）会被合掉
    const key = normMajorName(m.name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * 专项计划模块：把院校详情页的「2026 分数」板块替换为该专项的政策说明。
 *
 * @param {object} c   院校对象
 * @param {string} kind 'tuiyi' | 'laoxiang' | 'xiangcun'
 */
function renderSpecialPolicyPanel(c, kind) {
  const panel = document.getElementById('panel-score');
  if (!panel) return;
  const P = (typeof SPECIAL_POLICY !== 'undefined') ? SPECIAL_POLICY[kind] : null;

  // tab 文案也换掉，避免"2026 分数"下面却是政策
  const tabEl = document.querySelector('.tab-switch .tab-item[data-tab="score"]');
  if (tabEl) tabEl.textContent = (P && P.icon ? P.icon + ' ' : '') + '专项政策';

  const esc = (s) => String(s == null ? '' : s);
  const sec = (title, body) => body
    ? `<div style="margin-bottom:12px"><div style="font-size:13px;font-weight:700;color:var(--primary);margin-bottom:4px">${title}</div>
       <div style="font-size:14px;color:#262626;line-height:1.7">${body}</div></div>`
    : '';

  // 逐校政策：退役军人有 per-school 文本；其余专项暂无逐校字段
  const schoolPolicy = (kind === 'tuiyi' && c.retiredMilitaryPolicy) ? c.retiredMilitaryPolicy : '';
  const schoolYinglu = schoolPolicy && schoolPolicy.indexOf('应录尽录') >= 0;
  const schoolYinglu2 = schoolPolicy &&
    (schoolPolicy.indexOf('参加测试即录取') >= 0 || schoolPolicy.indexOf('全部录取') >= 0);

  // 地区名单（革命老区）
  let regionHtml = '';
  if (P && P.regions && ((P.regions.list && P.regions.list.length) || P.regions.note)) {
    const list = (P.regions.list || []);
    regionHtml = sec('适用地区（仅这些地方的考生可报考）',
      (P.regions.batchNote ? `<div style="margin-bottom:6px">${esc(P.regions.batchNote)}</div>` : '') +
      (list.length
        ? `<div style="background:#f6f8ff;border:1px solid #d6e4ff;border-radius:8px;padding:10px 12px;line-height:1.9">${list.map(esc).join('、')}</div>
           <div style="font-size:12px;color:var(--text-light);margin-top:4px">共 ${list.length} 个</div>`
        : `<div style="color:#d46b08">${esc(P.regions.note)}</div>`));
  }

  const header = P
    ? `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
         <span style="font-size:26px">${esc(P.icon)}</span>
         <div>
           <div style="font-size:17px;font-weight:700">${esc(P.fullName || P.name)}</div>
           ${P.fullName && P.fullName !== P.name ? `<div style="font-size:12px;color:var(--text-light)">简称「${esc(P.name)}」</div>` : ''}
         </div>
       </div>`
    : `<div style="font-size:15px;color:#d46b08">该专项政策暂未收录。</div>`;

  // 「应录尽录」标签只给退役军人专项；其余专项按实际效果表述（如革命老区「滑档极少」）
  const yingluBlock = (P && P.yinglu && (P.yinglu.text || P.yinglu.scaleNote))
    ? (P.yinglu.has
      ? `<div style="background:linear-gradient(135deg,#f6ffed,#d9f7be);border:2px solid #52c41a;border-radius:12px;padding:12px 14px;margin-bottom:12px">
           <div style="font-size:13px;font-weight:700;color:#389e0d;margin-bottom:6px">⭐ 应录尽录</div>
           ${P.yinglu.text ? `<div style="font-size:14px;color:#135200;line-height:1.7">${esc(P.yinglu.text)}</div>` : ''}
           ${P.yinglu.scaleNote ? `<div style="font-size:12px;color:#237804;line-height:1.7;margin-top:8px;padding-top:8px;border-top:1px dashed #95de64">${esc(P.yinglu.scaleNote)}</div>` : ''}
         </div>`
      : `<div style="background:#f6ffed;border:1px solid #b7eb8f;border-left:4px solid #52c41a;border-radius:12px;padding:12px 14px;margin-bottom:12px">
           <div style="font-size:13px;font-weight:700;color:#389e0d;margin-bottom:6px">📉 ${esc(P.yinglu.label || '录取情况')}</div>
           ${P.yinglu.text ? `<div style="font-size:14px;color:#135200;line-height:1.7">${esc(P.yinglu.text)}</div>` : ''}
           ${P.yinglu.scaleNote ? `<div style="font-size:12px;color:#237804;line-height:1.7;margin-top:8px;padding-top:8px;border-top:1px dashed #95de64">${esc(P.yinglu.scaleNote)}</div>` : ''}
         </div>`)
    : '';

  // 该校的具体政策（仅当有逐校数据时）
  const schoolBlock = schoolPolicy
    ? `<div style="background:${(schoolYinglu || schoolYinglu2) ? 'linear-gradient(135deg,#f6ffed,#d9f7be)' : '#f5f5f5'};
              border:${(schoolYinglu || schoolYinglu2) ? '2px solid #52c41a' : '1px solid #d9d9d9'};
              border-radius:12px;padding:12px 14px;margin-bottom:12px">
         <div style="font-size:13px;font-weight:700;color:${(schoolYinglu || schoolYinglu2) ? '#389e0d' : '#595959'};margin-bottom:6px">
           ${(schoolYinglu || schoolYinglu2) ? '⭐ ' : ''}${esc(c.name)} · 2026年章程原文${(schoolYinglu || schoolYinglu2) ? '（应录尽录）' : ''}
         </div>
         <div style="font-size:14px;color:#262626;line-height:1.7">${esc(schoolPolicy)}</div>
       </div>`
    : '';

  const srcBlock = (P && P.sources && P.sources.length)
    ? `<div style="font-size:12px;color:var(--text-light);margin-top:8px;line-height:1.6">
         来源：${P.sources.map((s) => `<a href="${esc(s)}" target="_blank" rel="noopener" style="color:var(--primary);word-break:break-all">${esc(s)}</a>`).join('<br>')}
       </div>`
    : '';

  // 收纳：关键结论（应录尽录 / 可多报）留在外面始终可见，政策正文折进 <details>
  panel.innerHTML = `
    <div class="about-section" style="margin:8px 12px">
      ${header}
      ${specialHighlightHtml(P, esc)}
      <div class="zx-fold-below">
        ${yingluBlock}
        ${schoolBlock}
      </div>
      <details class="zx-fold zx-fold-inline">
        <summary>
          <span>📖 详细政策说明</span>
          <span class="zx-fold-hint">
            <span class="zx-fold-hint-text">点击展开</span>
            <span class="zx-fold-collapse-text">点击收起</span>
            <span class="zx-fold-arrow">▼</span>
          </span>
        </summary>
        <div class="zx-fold-body" style="padding:12px 0 0">
          ${sec('政策说明', esc(P && P.intro))}
          ${sec('报考条件', esc(P && P.condition))}
          ${regionHtml}
          ${sec('考试办法', esc(P && P.exam))}
          ${sec('录取政策', esc(P && P.admission))}
          ${sec('定向协议与毕业去向', esc(P && P.agreement))}
          ${srcBlock}
        </div>
      </details>
      <div class="note" style="margin-top:10px">以上为该专项的政策说明；各院校具体测试科目、分值以院校当年招生章程为准。</div>
    </div>`;
}

/**
 * 院校详情页的返回按钮。
 *
 * 优先用 document.referrer 回到**来源页的完整 URL**（含查询串），
 * 这样从「中职起点 → 🎓 对口本科」进来的，返回时仍停在对口本科栏，
 * 而不是掉回默认的中职专科栏（history.back() 在部分浏览器里会丢掉查询串）。
 * referrer 不可用（直接打开、跨域）时退回 history.back()。
 */
function goBackSmart() {
  try {
    const ref = document.referrer;
    if (ref) {
      const u = new URL(ref);
      if (u.origin === location.origin) {
        // 来源页是本站页面 → 直接跳回去（保留 ?tab= 之类的查询串）
        location.href = u.href;
        return;
      }
    }
  } catch (e) { /* 解析失败就走下面的兜底 */ }
  if (history.length > 1) history.back();
  else location.href = 'index.html';
}

/**
 * 对口本科院校的「招生计划」面板。
 *
 * 与高职院校不同，对口本科：
 *   · 考试口径是「文化素质测试 300 + 职业技能考试 450 = 750」，没有普高/中职/专项三列计划，
 *     所以不复用那张分专业计划表（复用了每格都是「—」，前面就是被这么撑出空表格的）；
 *   · 招生规模小，因此直接给「招生计划 + 专业清单」，
 *     2026 录取分数线放在并列的「录取分数」标签里（见 renderDuikouBenkeScorePanel）。
 *
 * @param {object} c 院校对象（COLLEGES 中的对口本科条目）
 */
function schoolFeeSource(c){
  return c.feeSourceUrl ? '<div class="note" id="fee-evidence"><a target="_blank" rel="noopener" href="'+majorText(c.feeSourceUrl)+'">'+(c.id===33?'校方高考简章（参考）':c.id===96?'分类考试章程（第 1、11、12 页）':c.feeSourceUrl==='https://www.ja.gov.cn/public/6597931/26556341.html'?'省级收费政策（参考）':'校方收费标准')+' ↗</a>'+([35,94].includes(c.id)?' · <a href="https://www.ja.gov.cn/public/6597931/26556341.html" target="_blank" rel="noopener">省级分类依据 ↗</a>':'')+(c.id===40?' · <a href="https://www.quanjiao.gov.cn/ztzl/msfwztylly/tzgg/392396622.html" target="_blank" rel="noopener">全椒县定向补助 ↗</a>':'')+(c.feeCampusUrl?' · <a href="'+majorText(c.feeCampusUrl)+'" target="_blank" rel="noopener">南陵校区 ↗</a>':'')+' · 核对日期 '+majorText(c.feeChecked)+'<br>'+majorText(c.feePolicyNote)+'</div>' : '';
}
function renderDuikouBenkePlanPanel(c) {
  const panel = document.getElementById('panel-plan');
  if (!panel) return;
  const esc = (s) => String(s == null ? '' : s);

  const majors = c.majors || [];
  const planTotal = c.plan2026Benke || majors.reduce((a, m) => a + (Number(m.plan2026) || 0), 0);
  const bkExam = c.bkExam || {};

  // ---- 招生专业清单（名称 / 大类 / 计划 / 学费 / 职业技能测试科目）----
  const MC = (typeof MAJOR_CATEGORIES !== 'undefined') ? MAJOR_CATEGORIES : {};
  const key2name = {};
  Object.values(MC).forEach((v) => { if (v && v.key) key2name[v.key] = v.name; });
  const majorRows = majors.map((m) => `<tr>
      <td>${schoolMajorLink(c,m)}</td>
      <td style="font-size:12px">${esc(key2name[m.category] || m.categoryText || '—')}</td>
      <td style="text-align:right;font-weight:600">${m.plan2026 != null ? esc(m.plan2026) : '—'}</td>
      <td style="text-align:right">${m.fee||waivedTuition(m) ? annualFee(m) : (m.tuitionText ? esc(m.tuitionText) : '—')}</td>
      <td class="bk-subject">${esc(m.examSubjects || '请查招生章程')}</td>
    </tr>`).join('');

  panel.innerHTML = `
    <div class="about-section" style="margin:8px 12px">
      <h3>招生计划（2026年）</h3>
      <p style="font-size:16px;font-weight:600;color:var(--primary)">对口本科 ${planTotal} 人 · ${majors.length} 个专业</p>
      ${bkExam.scoreFormula || c.scoreComposition
        ? `<div style="font-size:12.5px;color:#595959;line-height:1.7;margin-top:6px">${esc(String(bkExam.scoreFormula || c.scoreComposition).slice(0, 300))}</div>`
        : ''}
    </div>

    <div class="about-section" style="margin:8px 12px">
      <h3>招生专业（2026年）</h3>
    </div>
    <div class="table-wrap bk-plan" style="margin:0 12px">
      <table aria-label="2026 年对口本科招生专业">
        <thead><tr>
          <th>专业名称</th><th>所属大类</th><th style="text-align:right">计划</th>
          <th style="text-align:right">学费(元/年)</th><th>职业技能测试</th>
        </tr></thead>
        <tbody>${majorRows || '<tr><td colspan="5" style="text-align:center;color:#999">暂无数据</td></tr>'}</tbody>
      </table>
    </div>
    ${schoolFeeSource(c)}
    <div style="padding:8px 12px;font-size:12px;color:var(--text-light)">注：数据来源为该校 2026 年面向中职毕业生对口招生章程，最终招生专业及计划以安徽省教育厅下达为准。</div>
  `;
}

/**
 * 对口本科院校的「录取分数」面板（与 招生计划 / 录取规则 并列的第三个标签）。
 *
 * 分数线分三种**互不可比**的口径，必须分组展示：
 *   ① 普通类：总分（满分 750）
 *   ② 艺术/体育类：综合分（满分约 350）
 *   ③ 其他控制线：免测项目的文化课线、专业大类线（量纲各不相同）
 *
 * @param {object} c 院校对象（COLLEGES 中的对口本科条目）
 */
function renderDuikouBenkeScorePanel(c) {
  const panel = document.getElementById('panel-score');
  if (!panel) return;
  panel.innerHTML = benkeScoreHTML(c);
}
function benkeScoreHTML(c) {
  const esc = campusEsc;
  const sc = c.bkScores2026;

  if (!sc || !sc.lines || !sc.lines.length) {
    return `
      <div class="about-section" style="margin:8px 12px">
        <h3>📊 2026 年录取分数线</h3>
        <div style="font-size:13px;color:#8c8c8c;line-height:1.8">
          ${c.scores2026Checked
            ? `本站尚未取得可核实的分数原文${c.scoreNote ? `<div style="margin-top:6px;font-size:12.5px">${esc(String(c.scoreNote).slice(0, 220))}</div>` : ''}`
            : '该校 2026 年对口招生录取分数线暂未收录。'}
        </div>
      </div>`;

  }

  const noteOf = (l) => String(l.note || '');
  const isSpecial = (l) => /文化课|免测|大类线/.test(noteOf(l));
  const isComp = (l) => !isSpecial(l) && (/综合/.test(noteOf(l)) || sc.scoreType === '综合分');
  const groups = [
    { label: '按总分录取', rows: sc.lines.filter((l) => !isSpecial(l) && !isComp(l)) },
    { label: '按综合成绩录取', rows: sc.lines.filter(isComp) },
    { label: '⚠️ 其他控制线（口径与总分不同，请勿直接比较）', rows: sc.lines.filter(isSpecial) },
  ].filter((g) => g.rows.length);

  return `
    <div class="about-section" style="margin:8px 12px">
      <h3>📊 2026 年录取分数线${sc.publishedAt ? `（${esc(sc.publishedAt)} 公布）` : ''}</h3>
      ${sc.scoreFormulaNote ? `<div style="font-size:12.5px;color:#595959;line-height:1.7;margin-bottom:6px">${esc(sc.scoreFormulaNote)}</div>` : ''}
      ${groups.map((g) => `
        ${groups.length > 1 ? `<div style="font-size:12.5px;font-weight:600;color:#a8071a;margin:10px 0 2px">${g.label}</div>` : ''}
        <div class="table-wrap">
          <table>
            <thead><tr><th>专业（方向）</th><th style="text-align:right">录取线</th><th>说明</th></tr></thead>
            <tbody>${g.rows.map((l) => `<tr>
              <td>${esc(l.major)}</td>
              <td style="text-align:right;font-weight:700;color:#cf1322">${esc(l.score)}</td>
              <td style="font-size:12px;color:#666">${esc(l.note || '')}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>`).join('')}
      ${sc.sourceUrl ? `<div style="font-size:11.5px;margin-top:8px"><a href="${esc(sc.sourceUrl)}" target="_blank" rel="noopener" style="color:var(--primary)">分数线原文 ›</a></div>` : ''}
      <div style="font-size:11.5px;color:var(--text-light);margin-top:8px;line-height:1.7">
        各校、专业及方向的成绩构成不同，录取分、控制线与综合分请结合原文分别查看。
      </div>
    </div>`;
}

/**
 * 院校详情页「🎖️ 专项政策」：从「全部专项」点进来时，把三个专项的招生说明一并展示。
 *
 * 与单专项面板（renderSpecialPolicyPanel）内容同源，都来自 js/special-policy.js；
 * 这里只负责把三个专项依次铺开，方便学生在一个页面里横向比较。
 */
function renderAllSpecialPolicyPanel(c) {
  const panel = document.getElementById('panel-score');
  if (!panel) return;
  const tabEl = document.querySelector('.tab-switch .tab-item[data-tab="score"]');
  if (tabEl) tabEl.textContent = '🎖️ 专项政策';

  const esc = (s) => String(s == null ? '' : s);
  const sec = (title, body) => body
    ? `<div style="margin-bottom:10px"><div style="font-size:13px;font-weight:700;color:var(--primary);margin-bottom:3px">${title}</div>
       <div style="font-size:13.5px;color:#262626;line-height:1.7">${body}</div></div>`
    : '';

  const kinds = ['tuiyi', 'laoxiang', 'xiangcun'];
  const blockOf = (k) => {
    const P = (typeof SPECIAL_POLICY !== 'undefined') ? SPECIAL_POLICY[k] : null;
    if (!P) return '';

    const schoolPolicy = (k === 'tuiyi' && c.retiredMilitaryPolicy) ? c.retiredMilitaryPolicy : '';
    const schoolYinglu = schoolPolicy &&
      (schoolPolicy.indexOf('应录尽录') >= 0 || schoolPolicy.indexOf('参加测试即录取') >= 0 || schoolPolicy.indexOf('全部录取') >= 0);

    let regionHtml = '';
    if (P.regions && P.regions.list && P.regions.list.length) {
      regionHtml = sec('适用地区（仅这些地方的考生可报考）',
        (P.regions.batchNote ? `<div style="margin-bottom:5px">${esc(P.regions.batchNote)}</div>` : '') +
        `<div style="background:#f6f8ff;border:1px solid #d6e4ff;border-radius:8px;padding:8px 10px;line-height:1.9">${P.regions.list.map(esc).join('、')}</div>` +
        `<div style="font-size:12px;color:var(--text-light);margin-top:3px">共 ${P.regions.list.length} 个</div>`);
    } else if (P.regions && P.regions.note) {
      regionHtml = sec('适用地区', esc(P.regions.note));
    }

    const yingluBlock = (P.yinglu && P.yinglu.text)
      ? (P.yinglu.has
        ? `<div style="background:linear-gradient(135deg,#f6ffed,#d9f7be);border:1px solid #52c41a;border-radius:8px;padding:8px 10px;margin-bottom:10px">
             <div style="font-size:12px;font-weight:700;color:#389e0d;margin-bottom:3px">⭐ 应录尽录</div>
             <div style="font-size:13px;color:#135200;line-height:1.7">${esc(P.yinglu.text)}</div>
           </div>`
        : `<div style="background:#f5f5f5;border:1px solid #d9d9d9;border-radius:8px;padding:8px 10px;margin-bottom:10px">
             <div style="font-size:12px;font-weight:700;color:#595959;margin-bottom:3px">录取方式</div>
             <div style="font-size:13px;color:#262626;line-height:1.7">${esc(P.yinglu.text)}</div>
           </div>`)
      : '';

    const schoolBlock = schoolPolicy
      ? `<div style="background:${schoolYinglu ? 'linear-gradient(135deg,#f6ffed,#d9f7be)' : '#fafafa'};
                border-left:3px solid ${schoolYinglu ? '#52c41a' : 'var(--primary)'};
                border-radius:8px;padding:8px 10px;margin-bottom:10px">
           <div style="font-size:12px;font-weight:700;color:${schoolYinglu ? '#389e0d' : 'var(--primary)'};margin-bottom:3px">
             ${schoolYinglu ? '⭐ ' : ''}${esc(c.name)} · 2026年章程原文
           </div>
           <div style="font-size:13px;color:#262626;line-height:1.7">${esc(schoolPolicy)}</div>
         </div>`
      : '';

    // 收纳：每个专项一块可折叠。标题 + 关键结论（应录尽录/可多报）留在外面，
    // 详细的报考条件/地区名单/考试办法/录取政策折进 <details>。
    return `
      <details class="zx-fold zx-fold-inline" style="margin:0 0 10px;box-shadow:none;border:1px solid #eee">
        <summary>
          <span>${esc(P.icon)} ${esc(P.fullName || P.name)}</span>
          <span class="zx-fold-hint">
            <span class="zx-fold-hint-text">点击展开</span>
            <span class="zx-fold-collapse-text">点击收起</span>
            <span class="zx-fold-arrow">▼</span>
          </span>
        </summary>
        <div class="zx-fold-body">
          ${specialHighlightHtml(P, esc)}
          ${yingluBlock}
          ${schoolBlock}
          ${sec('政策说明', esc(P.intro))}
          ${sec('报考条件', esc(P.condition))}
          ${regionHtml}
          ${sec('考试办法', esc(P.exam))}
          ${sec('录取政策', esc(P.admission))}
          ${sec('定向协议与毕业去向', esc(P.agreement))}
        </div>
      </details>`;
  };

  panel.innerHTML = `
    <div class="about-section" style="margin:8px 12px">
      <div style="font-size:15px;font-weight:700;margin-bottom:8px">⭐ 专项计划招生说明</div>
      <div style="font-size:13px;color:#595959;line-height:1.7;margin-bottom:12px">
        以下为三类专项计划各自的招生说明，点击可展开。该校 2026 年招收哪些专项，见「招生计划」标签页。
      </div>
      ${kinds.map(blockOf).join('')}
      <div class="note" style="margin-top:4px">各院校具体测试科目、分值以院校当年招生章程为准。</div>
    </div>`;
}

function renderCompare() {
  renderTabbar('college');
  const body = document.getElementById('compare-body');

  const q = getQuery('ids');
  const shared = q !== null;
  const raw = shared ? q.split(',') : getCompareList();
  const ids = [...new Set((Array.isArray(raw) ? raw : []).map(Number))]
    .filter(id => Number.isInteger(id) && getCollegeById(id)).slice(0,4);
  const list = ids.map(id => getCollegeById(id));
  // Never import a shared URL into local history. Respect the existing history switch.
  if(!shared && ids.length>=2){
    try{
      const key='anhui_danzhao_student_v1',s=JSON.parse(localStorage.getItem(key)||'{}');
      if(s && typeof s==='object' && !Array.isArray(s) && s.remember!==false){
        const groups=Array.isArray(s.compareHistory)?s.compareHistory.filter(Array.isArray):[];
        if(groups[0]?.join()!==ids.join()){
          s.compareHistory=[ids,...groups.filter(g=>g.join()!==ids.join())].slice(0,5);
          localStorage.setItem(key,JSON.stringify(s));
        }
      }
    }catch{} // Storage may be unavailable; comparison itself still works.
  }
  const diff = body.querySelector('#cmp-diff')?.checked && ids.length > 1;
  const trackName = c => c.isDuikouBenke ? '对口本科' : '分类考试';

  // 分享页只修改当前链接，保留本机已有的对比清单。
  function update(next) {
    if (shared) {
      const url = new URL(location.href);
      url.searchParams.set('ids', next.join(','));
      history.replaceState(history.state, '', url);
    } else {
      if(!writeIds('anhui_danzhao_compare',next))return;
    }
    renderCompare();
    document.getElementById('cmp-add')?.focus({preventScroll:true});
  }
  function addPicker() {
    const box = document.createElement('div');
    box.className = 'cmp-picker';
    const title = document.createElement('strong');
    title.textContent = (shared ? '分享清单' : '院校对比') + ' · ' + ids.length + '/4';
    box.append(title);
    if (ids.length < 4) {
      const select = document.createElement('select');
      select.id = 'cmp-add';
      select.setAttribute('aria-label','添加院校到对比');
      select.add(new Option('＋ 选择院校加入对比',''));
      const favs = new Set(getFavs());
      const options = COLLEGES.filter(c => !c.stoppedEnrollment && parseInt(c.plan2026,10) > 0 && !ids.includes(c.id))
        .sort((a,b)=>schoolNameOrder.compare(a.name,b.name));
      for (const group of ['我的收藏','分类考试','对口本科']) {
        const section = document.createElement('optgroup');
        section.label = group;
        for (const c of options) {
          if ((favs.has(c.id) ? '我的收藏' : trackName(c)) !== group) continue;
          section.append(new Option(c.name + ' · ' + trackName(c), c.id));
        }
        if (section.children.length) select.append(section);
      }
      select.addEventListener('change',()=>{ if(select.value) update([...ids,Number(select.value)]); });
      box.append(select);
    } else box.append('已满，请先移除一项');
    body.prepend(box);
  }
  if (!list.length) {
    body.innerHTML = '<div class="empty">选择两条招生记录，即可查看计划、面试和费用差异。</div><a href="college-list.html" class="btn-primary">浏览院校库 ›</a>';
    addPicker();
    return;
  }

  // 对比表统一用「显示全文 + 自动换行」，不再截断：
  // 之前用 … 截断 + title 悬停提示，手机上根本看不到完整信息。
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function txt(v, missing) {
    const empty = v === undefined || v === null || v === '';
    if (empty) return `<span class="cmp-miss">${esc(missing || '—')}</span>`;
    return `<span class="cmp-full">${esc(v)}</span>`;
  }

  const planParts = (c) => {
    if (c.isDuikouBenke) return '对口本科 ' + c.plan2026Benke;
    const arr = [];
    if (c.plan2026Gaozhong) arr.push('普高 ' + c.plan2026Gaozhong);
    if (c.plan2026Zhongzhi) arr.push('中职 ' + c.plan2026Zhongzhi);
    if (c.plan2026Zhuanxiang) arr.push('专项 ' + c.plan2026Zhuanxiang);
    return arr.length ? arr.join(' · ') : '';
  };

  const scoreCell = (key) => (c) => {
    if (Boolean(c.isDuikouBenke) !== (key === 'b')) return '不适用';
    if(c.scoreConflict) return txt('口径待核，详见原表');
    const line = predLine(c, key);
    return line == null ? '待查证' : '<span class="cmp-score">' + line + ' 分' + (c.scoreScope ? '（' + c.scoreScope + '）' : '') + '</span>';
  };

  // 行定义：{ label, fn } —— fn 返回 HTML
  const SECTIONS = [
    {
      title: '基本信息',
      rows: [
        { label: '城市', fn: (c) => txt(c.city) },
        { label: '招生层次', fn: (c) => txt(c.isUndergraduate ? '本科' : '专科（高职）') },
        { label: '性质', fn: (c) => txt(c.nature) },
        { label: '类型', fn: (c) => txt(c.type) },
        { label: '院校地址', fn: (c) => txt(c.address, '待补充') },
        {
          label: '官网',
          fn: (c) => (c.website
            ? `<a class="cmp-link" href="${esc(c.website)}" target="_blank" rel="noopener">${esc(c.website.replace(/^https?:\/\//, ''))}</a>`
            : txt('', c.websiteNote || '官网待补')),
        },
      ],
    },
    {
      title: '2026 招生',
      rows: [
        { label: '招生计划', fn: (c) => txt(c.plan2026, '待公布') },
        { label: '计划分项', fn: (c) => txt(planParts(c), '—') },
        { label: '计分规则', fn: (c) => txt(c.examRatio || (c.stoppedEnrollment ? '已停招' : ''), c.examRatioNote || '待补') },
        { label: '面试', fn: c => txt(c.interview?.source ? c.interview.form + '。' + c.interview.content : '无当年计划') },
        { label: '录取规则', fn: (c) => txt(c.admissionRule2026, '详见招生章程') },
      ],
    },
    {
      title: '2026 分数',
      rows: [
        { label: '普高最低', fn: scoreCell('g') },
        { label: '中职高职最低', fn: scoreCell('z') },
        { label: '对口本科最低', fn: scoreCell('b') },
        { label: '分数说明', fn: (c) => txt(c.score2026, '暂未查到官方公布分数') },
      ],
    },
    {
      title: '专业与费用',
      rows: [
        { label: '专业计划条目', fn: (c) => txt(c.stoppedEnrollment ? '无当年计划' : (c.majors || []).filter(m=>m.plan2026>0).length + ' 条') },
        { label: '部分专业', fn: (c) => c.stoppedEnrollment ? '无当年计划' : txt((c.majors || []).slice(0, 8).map((m) => m.name).join('、') + ((c.majors || []).length > 8 ? ' 等' : ''), '待补充') },
        { label: '参考学费', fn: c => {
          const fees=(c.majors||[]).filter(m=>m.plan2026>0).map(m=>m.fee).filter(n=>n>0);
          if(!fees.length)return txt('待核');
          const low=Math.min(...fees),high=Math.max(...fees);
          return txt(low+(low===high?'':'–'+high)+' 元/年（含政策参考值，仅计已知金额）');
        } },
        { label: '学费说明', fn: (c) => txt(c.feePolicyNote, '详见招生章程') },
      ],
    },
    {
      title: '就业与规模',
      rows: [
        { label: '在校生规模', fn: (c) => txt(c.scale, '待补') },
        { label: '就业率', fn: (c) => txt(c.employmentRate, '待补') },
        { label: '专升本率', fn: (c) => txt(c.upgradeRate, '待补') },
      ],
    },
    {
      title: '联系方式',
      rows: [
        { label: '招生办电话', fn: (c) => txt(c.phone, '待补') + (c.phoneNote ? '<div style="font-size:11px;color:#8a8f99;margin-top:3px;line-height:1.5">' + esc(c.phoneNote) + '</div>' : '') },
      ],
    },
  ];

  // 「只看不一样」：值全相同的行默认隐藏（长文本下能省很多滚动）
  const rowHTML = (r) => {
    const cells = list.map((c) => `<td>${r.fn(c)}</td>`).join('');
    const vals = list.map((c) => {
      const d = document.createElement('div');
      d.innerHTML = r.fn(c);
      return (d.textContent || '').trim();
    });
    const same = list.length > 1 && vals.every((v) => v === vals[0]);
    return `<tr class="cmp-row${same ? ' cmp-same' : list.length>1?' cmp-different':''}"><td class="dim">${esc(r.label)}</td>${cells}</tr>`;
  };

  body.innerHTML = `
    <div class="cmp-hint">${shared ? '修改此页不会更改本机清单。' : ''}左右滑动查看各校。不同考试或计分规则的分数不能直接比较。</div>
    <div style="margin:0 12px 8px;display:flex;gap:8px">
      <button id="cmp-share-btn" style="flex:1;padding:6px 0;border:1px solid var(--primary);border-radius:6px;background:#fff;color:var(--primary);font-size:13px;cursor:pointer">🔗 复制分享链接</button>
    </div>
    <label class="cmp-diffbar" ${list.length < 2 ? 'style="display:none"' : ''}><input type="checkbox" id="cmp-diff"> 只看有差异的项</label>
    <div class="table-wrap cmp-wrap">
      <table class="compare-table cmp-full-table">
        <thead><tr><th class="dim">对比项</th>${list.map(c => `
          <th>
            <a href="college-detail.html?id=${c.id}" class="cmp-name">${esc(c.name)}</a>
            <button type="button" class="cmp-remove" data-id="${c.id}" aria-label="移除 ${esc(c.name)} ${trackName(c)}">✕</button><div class="cmp-track">${trackName(c)}</div>
          </th>`).join('')}</tr></thead>
        <tbody>
          ${SECTIONS.map((s) => `
            <tr class="cmp-sec"><td colspan="${list.length + 1}">${esc(s.title)}</td></tr>
            ${s.rows.map(rowHTML).join('')}
          `).join('')}
        </tbody>
      </table>
    </div>`;

  addPicker();
  const diffBox = document.getElementById('cmp-diff');
  if (diffBox) {
    diffBox.addEventListener('change', () => {
      body.querySelectorAll('.cmp-row.cmp-same').forEach((tr) => {
        tr.style.display = diffBox.checked ? 'none' : '';
      });
    });
  }

  if (diff && diffBox) { diffBox.checked = true; diffBox.dispatchEvent(new Event('change')); }

  // 复制分享链接
  const shareBtn = document.getElementById('cmp-share-btn');
  if (shareBtn) {
    shareBtn.addEventListener('click', () => {
      const url = location.origin + location.pathname + '?ids=' + ids.join(',');
      navigator.clipboard.writeText(url).then(() => toast('分享链接已复制')).catch(() => toast('复制失败'));
    });
  }

  body.querySelectorAll('.cmp-remove').forEach(el => {
    el.addEventListener('click', () => {
      update(ids.filter(id => id !== Number(el.dataset.id)));
    });
  });
}

/* ============================================================
 * 12. 我的收藏页
 * ============================================================ */
function renderFavorites() {
  renderTabbar('me');
  const body = document.getElementById('fav-body');
  const favs = getFavs();
  const list = favs.map(id => COLLEGES.find(c=>c.id===Number(id))).filter(Boolean);

  if (list.length === 0) {
    body.innerHTML = `
      <div class="empty"><div class="icon">⭐</div><div>还没有收藏院校</div></div>
      <a href="college-list.html" class="btn-primary">去院校列表逛逛 ›</a>`;
    return;
  }

  body.innerHTML = `
    <div style="margin:0 12px 10px;display:flex;justify-content:flex-end">
      <button id="fav-copy-btn" style="padding:6px 14px;border:1px solid var(--primary);border-radius:6px;background:#fff;color:var(--primary);font-size:13px;cursor:pointer">📋 复制清单</button>
    </div>
  ` + list.map(c => `
    <div class="college-card" style="position:relative">
      <div class="head">
        <div class="name">${c.name}</div>
        <span class="score" style="color:var(--danger);font-weight:600">${scoreLabel(c)}</span>
      </div>
      <div class="tags">
        <span class="tag ${c.nature === '公办' ? 'tag-public' : 'tag-private'}">${c.nature}</span>
        <span class="tag tag-type">${c.city}</span>
        <span class="tag tag-type">${c.type}</span><span class="tag tag-type">${c.isDuikouBenke ? "对口本科" : "分类考试"}</span>
      </div>
      <div class="meta-row">
        <a href="college-detail.html?id=${c.id}" style="color:var(--primary)">查看详情 ›</a>
        <button type="button" class="fav-remove" data-id="${c.id}" aria-label="取消收藏${c.name}">取消收藏</button>
      </div>
    </div>
  `).join('');

  // 复制清单
  const copyBtn = document.getElementById('fav-copy-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const lines = list.map((c, i) => `${i + 1}. ${c.name}（${c.city} · ${c.nature} · ${c.type} · ${c.isDuikouBenke ? "对口本科" : "分类考试"}）${scoreLabel(c) !== '校级最低分待查证' ? ' — ' + scoreLabel(c) : ''}`);
      const text = `我收藏了 ${list.length} 条安徽单招记录：\n${lines.join('\n')}\n\n来源：https://heyanxingyan.github.io/anhui-danzhao/`;
      const manual=()=>{
        let box=document.getElementById('fav-text');
        if(!box){box=document.createElement('textarea');box.id='fav-text';box.readOnly=true;box.setAttribute('aria-label','院校收藏清单，长按或使用快捷键复制');copyBtn.parentElement.after(box)}
        box.value=text;box.focus();box.select();toast('请长按或使用快捷键复制清单');
      };
      if(!navigator.clipboard?.writeText)return manual();
      navigator.clipboard.writeText(text).then(()=>toast('已复制到剪贴板')).catch(manual);
    });
  }

  body.querySelectorAll('.fav-remove').forEach(el => {
    el.addEventListener('click', () => {
      if(!writeIds('anhui_danzhao_favs',getFavs().filter(x=>x!==Number(el.dataset.id))))return;
      renderFavorites();
      window.dispatchEvent(new Event('study-favs'));
      toast('已取消收藏');
    });
  });
}

/* ============================================================
 * 13. 报考指南页（内容为静态HTML，此处仅渲染导航/页脚）
 * ============================================================ */
function renderGuide() {
  renderTabbar('me');
}

/* ============================================================
 * 14. 常见问题页
 * ============================================================ */
const FAQ_LIST = [
  { q: '高职单招（分类考试）和普通高考有什么区别？', a: '单招由安徽省统一文化测试 + 院校职业适应性/技能测试组成，考试时间早于高考；被单招录取后不再参加普通高考，入学后与高考录取学生待遇完全相同（同一专业、同一毕业证、同一学费）。' },
  { q: '可以同时报几所院校？', a: '分类考试最多填报 3 所高职院校。对口本科可填报 1 所，同时可兼报最多 3 所分类考试高职院校。' },
  { q: '文化素质测试考什么？难吗？', a: '文化素质测试面向高中/中职毕业生，考查语文、数学、英语基础，难度低于普通高考；安徽省2024-2025年文化素质合格线为82分。' },
  { q: '职业适应性测试 / 职业技能测试考什么？', a: '面向高中毕业生为"职业适应性测试"，面向中职毕业生为"职业技能测试"，由招生院校按专业类别自行组织，内容与报考专业相关，具体以院校最新招生章程为准。' },
  { q: '录取规则里的"分数优先"和"专业志愿优先"有什么不同？', a: '"分数优先（分数清）"按考生总分从高到低排序，依次满足专业志愿；"专业志愿优先（专业清）"先按第一专业志愿分组，组内按分数录取，第一志愿录不满才看后续志愿。安徽单招以这两种为主，各校不同。' },
  { q: '被单招录取后还能专升本吗？', a: '可以。单招录取的专科生在大三可参加安徽省普通专升本考试，具体要求请查阅毕业当年的招生政策。' },
  { q: '中职生可以报普通高考的专科专业吗？', a: '可以。中职起点含"中职专科"通道（高职分类考试），也有"对口本科"通道（应用型本科对口招生），两条通道可按需选择。' },
  { q: '对口本科和普通本科一样吗？', a: '对口本科面向中职毕业生招生，录取后进入应用型本科院校全日制学习，毕业颁发全日制本科毕业证书，与普通本科文凭效力相同。' },
  { q: '退役军人、革命老区专项如何报考？', a: '可报考"专项计划"，单独划线、单独排队录取，不占用普通计划名额，具体资格条件以安徽省教育招生考试院公布为准。' },
  { q: '本站的分数线是官方公布的吗？', a: '本站的录取最低分只收录院校官网、安徽省教育招生考试院页面上可查证的数字；原公告暂时无法核验的存档标记为待核，不参与推荐；查不到的院校显示「待查证」，不提供估算分数。2026年数据供2027考生参考，实际录取分以官方最新公布为准。' },
  { q: '单招没被录取怎么办？', a: '单招未录取不影响后续普通高考，考生可继续参加6月普通高考及志愿填报。' },
  { q: '在哪里报名？什么时候报名？', a: '先完成2027年普通高考报名取得考生号；分类考试/对口招生报名时间为2027年1月19日10:00至1月23日17:00，报名网站 https://xgk.ahzsks.cn/ ，报名费60元，须在1月24日17:00前缴费，逾期视为放弃。报名阶段不填院校专业志愿；文化素质测试为2月28日9:00–11:30，志愿填报为3月6日10:00–3月9日17:00。' },
  { q: '民办院校和公办院校文凭一样吗？', a: '文凭均为国家承认的全日制学历，区别主要在学费（民办较高）与办学性质，毕业证效力相同。' },
  { q: '如何选择适合自己的院校？', a: '建议综合参考：2026 各校最低分（本站分数页）、就业/专升本率、校考占比、有无面试、所在城市与专业，并用"相近分数"按生源类别查找相近分数，再核对各校计分规则。' }
];

function renderFaq() {
  renderTabbar('me');
  const body = document.getElementById('faq-body');
  body.innerHTML = FAQ_LIST.map((f, i) => `
    <div class="faq-item">
      <div class="faq-q" data-i="${i}">
        <span>${i + 1}. ${f.q}</span>
        <span class="faq-arrow">▸</span>
      </div>
      <div class="faq-a">${f.a}</div>
    </div>
  `).join('');

  body.querySelectorAll('.faq-q').forEach(el => {
    el.addEventListener('click', () => {
      const item = el.parentElement;
      item.classList.toggle('open');
    });
  });
}

/* ============================================================
 * 15. 按生源类别查找相近的校级最低分
 * ============================================================ */
function predLine(c, key = 'g') {
  if (c.scoreConflict || c.scorePending || c.stoppedEnrollment || Boolean(c.isDuikouBenke) !== (key === 'b')) return null;
  const line = key === 'g' ? c.minScore2026 : c.minScore2026Zhongzhi;
  return Number.isFinite(line) ? line : null;
}

function renderRecommend() {
  renderTabbar('index');
  const body = document.getElementById('rec-body');
  const input = document.getElementById('rec-score');
  const track = document.getElementById('rec-track');
  const school = document.getElementById('rec-school');
  if (!school || typeof COLLEGES==='undefined' || typeof SCORE_FORMULA==='undefined') {
    body.innerHTML='<div class="note">分数资料加载失败，<a href="">重新加载</a></div>';
    return;
  }
  function basis(c) {
    // These two 2026 records have school-level totals, including possible policy points.
    if(c.isDuikouBenke) return [75,95].includes(c.id)?'对口本科 · 文化与技能合计 750 分，政策加分另核':'';
    const f=SCORE_FORMULA[c.id];
    if(f?.risk!=='ok'||!f.basis||!Number.isFinite(f.axisMax))return '';
    return f.basis;
  }
  function eligible() {
    return COLLEGES.filter(c=>Number.isFinite(predLine(c,track.value)) && basis(c));
  }
  function options() {
    school.innerHTML='<option value="">全部院校，按计分方式分组</option>'+eligible().map(c=>
      '<option value="'+c.id+'">'+campusEsc(c.name)+'</option>').join('');
    body.textContent='';
  }
  function run() {
    const n=input.valueAsNumber;
    if (!Number.isFinite(n)||!input.validity.valid) {
      body.textContent='请输入 0 至 1000 的查询分数，最多保留三位小数。';return;
    }
    const key=track.value, specific=school.value;
    if(key==='b'&&n>750){body.textContent='本页按 750 分基础总分查询。含政策加分的成绩请核对学校原文。';return}
    const groups=new Map();
    for(const c of eligible()){
      if(specific&&String(c.id)!==specific)continue;
      if(!c.isDuikouBenke && n>SCORE_FORMULA[c.id].axisMax){
        if(specific){
          body.textContent='输入的分数超过该校计分公式的满分 '+SCORE_FORMULA[c.id].axisMax+' 分。请核对折算规则，政策加分和特殊类别另查学校公告。';
          return;
        }
        continue;
      }
      const line=predLine(c,key);
      const diff=Math.round(line*1000)-Math.round(n*1000);
      if(!specific&&Math.abs(diff)>15000)continue;
      const label=c.isDuikouBenke?basis(c):basis(c).replace(/，按满分 (\d+) 折算/,' · $1 分制');
      if(!groups.has(label))groups.set(label,[]);
      groups.get(label).push({c,line,diff});
    }
    body.innerHTML=Array.from(groups,([label,rows])=>{
      return '<section class="rec-group"><h2 class="rec-title">'+campusEsc(label)+'</h2>'+
      rows.map(({c,line,diff})=>{
        const delta=diff===0?'与输入分数相同':'比输入分数'+(diff>0?'高 ':'低 ')+Math.abs(diff)/1000+' 分';
        return '<a class="college-card" style="display:block" href="college-detail.html?id='+c.id+
          '"><div class="name">'+campusEsc(c.name)+'</div><div>2026 年'+({g:'普高',z:'中职',b:'对口本科'})[key]+'最低分 <b>'+line+
          ' 分</b></div><div class="meta-row">'+delta+' · '+campusEsc(c.city)+' · '+campusEsc(c.nature)+'</div>'+
          (c.scoreScope?'<p class="score-method">'+campusEsc(c.scoreScope)+'</p>':'')+
          '<p class="score-method">核对该校录取规则与分数来源 ›</p></a>';
      }).join('')+'</section>';
    }).join('')||'<div class="note">当前通道暂无相差 15 分以内的记录。可以先选定学校，再核对分差。</div>';
    body.insertAdjacentHTML('beforeend','<p class="score-hint">仅列有校级分数且计分方式可确认的记录。专业线、合格线及待核数据不参与匹配。<a href="score-trend.html">查各校分数原文 ›</a></p>');
  }
  options();
  document.getElementById('rec-btn').addEventListener('click',run);
  input.addEventListener('keydown',e=>{if(e.key==='Enter')run()});
  input.addEventListener('input',()=>{body.textContent=''});
  track.addEventListener('change',()=>{options();if(input.value)run()});
  school.addEventListener('change',()=>{if(input.value)run();else body.textContent=''});
}

/* ============================================================
 * 14.5 校园环境页
 * 数据：js/campus-data.js 的 CAMPUS_DATA（92 所，官网/百科/阳光高考/在校生分享整理）
 * 展示：占地与校区、宿舍（几人间/床型）、位置周边（商圈/交通）、
 *       日常管理（晚自习/早自习/校园跑/晚训），页首有「仅供参考」声明。
 * ============================================================ */
function campusEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

// 从 possibly-混合文本的 totalMu 中提取数字亩数（提取不到返回 null）
function campusMuNum(v) {
  if (typeof v === 'number') return v;
  const m = String(v || '').match(/(\d[\d,]*)\s*亩/);
  return m ? Number(m[1].replace(/,/g, '')) : null;
}

// 床型是否"已落实"——开头是留白措辞的一律视为未核实，避免被正文里引用的字样误判
function campusBedKnown(bed) {
  const b = String(bed || '').trim();
  if (!b) return false;
  // 留白措辞（未核实/未查到/未公布/未明确 开头）→ 未落实
  if (/^(还没核实到位|未查到|未找到|未公布|未明确)/.test(b)) return false;
  // 非官方口径（学生侧 / 第三方、仅供参考）→ 不算官方确认，不计入「上床下桌」官方筛选
  if (/(非官方|仅供参考|学生侧|第三方（无年份）)/.test(b)) return false;
  return true;
}

// 卡片头部摘要用的短判断
function campusShortBed(dorm) {
  const b = String(dorm.bed || '').trim();
  if (/^(还没核实到位|未查到|未找到|未公布|未明确)/.test(b)) return '床型未核实';
  const hasDesk = /上床下桌/.test(b);
  const hasBunk = /上下铺|上下床/.test(b);
  const isUnofficial = /(非官方|仅供参考|学生侧|第三方（无年份）)/.test(b);
  if (isUnofficial) {
    if (hasDesk && hasBunk) return '上床下桌/上下铺混合（学生侧）';
    if (hasDesk) return '上床下桌（学生侧）';
    if (hasBunk) return '上下铺（学生侧）';
    return '床型未核实（学生侧有说法）';
  }
  if (/混合/.test(b)) return '上下铺/上床下桌混合';
  if (hasDesk && hasBunk) return '上床下桌为主，部分上下铺';
  if (hasDesk) return '上床下桌';
  if (hasBunk) return '上下铺';
  return b.slice(0, 12);
}

function campusShortRule(s) {
  const t = String(s || '');
  if (/未查到|^$/.test(t)) return '未查到';
  if (/^无/.test(t)) return '无';
  if (/^有/.test(t)) return '有';
  if (/部分|大一|年级|学院|专业/.test(t)) return '部分/分年级';
  return t.slice(0, 8);
}

const CAMPUS_FILTERS = [
  { key: 'all', name: '全部' },
  { key: 'public', name: '公办' },
  { key: 'private', name: '民办' },
  { key: 'evening', name: '有晚自习' },
  { key: 'bed', name: '上床下桌' }
];

let campusState = { kw: '', filter: 'all' };

function renderCampus() {
  renderTabbar('me');

  const collegeMap = {};
  COLLEGES.forEach(c => { collegeMap[c.id] = c; });

  const filterBar = document.getElementById('campus-filters');
  const countEl = document.getElementById('campus-count');
  const listEl = document.getElementById('campus-list');
  const searchInput = document.getElementById('campus-search-input');
  if (!listEl || typeof CAMPUS_DATA === 'undefined') return;

  filterBar.innerHTML = CAMPUS_FILTERS.map(f =>
    `<button type="button" class="filter-chip ${f.key === 'all' ? 'active' : ''}" data-f="${f.key}">${f.name}</button>`
  ).join('');

  const match = (d) => {
    const c = collegeMap[d.id] || {};
    if (campusState.kw && !d.name.includes(campusState.kw)) return false;
    switch (campusState.filter) {
      case 'public': return c.nature === '公办';
      case 'private': return c.nature === '民办';
      case 'evening': return /^有/.test(d.rules.eveningStudy || '');
      case 'bed': return campusBedKnown(d.dorm.bed) && /上床下桌/.test(d.dorm.bed || '');
      default: return true;
    }
  };

  const render = () => {
    const list = CAMPUS_DATA.filter(match);
    countEl.textContent = `共 ${list.length} 所院校${campusState.filter !== 'all' || campusState.kw ? `（全部 ${CAMPUS_DATA.length} 所）` : ''}`;

    if (!list.length) {
      listEl.innerHTML = '<div class="campus-empty">没有找到匹配的院校，换个关键词或筛选条件试试</div>';
      return;
    }

    listEl.innerHTML = list.map(d => {
      const c = collegeMap[d.id] || {};
      const mu = campusMuNum(d.totalMu);
      const confLabel = d.confidence === 'high' ? '信息较全' : '部分待核';
      const campuses = (d.campuses || []).map(cp => `
        <div class="campus-campus">
          <span class="cn">${campusEsc(cp.name)}</span>${cp.mu ? (typeof cp.mu === 'number' ? ` · <span class="cmu">${cp.mu} 亩</span>` : ` · <span class="cmu">${campusEsc(cp.mu)}</span>`) : ''}
          ${cp.addr ? `<div>地址：${campusEsc(cp.addr)}</div>` : ''}
          ${cp.loc ? `<div>${campusEsc(cp.loc)}</div>` : ''}
        </div>`).join('');
      const srcs = (d.sources || []).map(s => campusEsc(s)).join('；');

      return `
      <div class="campus-item" data-id="${d.id}">
        <div class="campus-head">
          <div class="campus-head-main">
            <div class="campus-name">${campusEsc(d.name)}
              <span class="campus-badge ${d.confidence === 'high' ? 'high' : 'medium'}">${confLabel}</span>
            </div>
            <div class="campus-meta">${campusEsc(c.city || '')}${c.nature ? ' · ' + campusEsc(c.nature) : ''}${c.type ? ' · ' + campusEsc(c.type) : ''}${d.campuses && d.campuses.length > 1 ? ' · ' + d.campuses.length + ' 个校区' : ''}</div>
            <div class="campus-stats">
              <span>占地 <b>${mu ? mu + ' 亩' : '见详情'}</b></span>
              <span>宿舍 <b>${campusEsc(campusShortBed(d.dorm))}</b></span>
              <span>晚自习 <b>${campusEsc(campusShortRule(d.rules.eveningStudy))}</b></span>
            </div>
          </div>
          <span class="campus-arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></span>
        </div>
        <div class="campus-body">
          <div class="campus-sec">
            <div class="campus-sec-title"><span class="campus-sec-emoji">🏫</span>校园与占地</div>
            <div class="campus-kv"><span class="k">总占地：</span>${campusEsc(d.totalMu)}</div>
            ${campuses}
          </div>
          <div class="campus-sec">
            <div class="campus-sec-title"><span class="campus-sec-emoji">🛏</span>宿舍</div>
            <div class="campus-kv"><span class="k">几人间：</span>${campusEsc(d.dorm.rooms)}</div>
            <div class="campus-kv"><span class="k">床型：</span>${campusEsc(d.dorm.bed)}</div>
            <div class="campus-kv"><span class="k">配套：</span>${campusEsc(d.dorm.facilities)}</div>
          </div>
          <div class="campus-sec">
            <div class="campus-sec-title"><span class="campus-sec-emoji">📍</span>位置与周边</div>
            <div class="campus-kv"><span class="k">位置：</span>${campusEsc(d.location.summary)}</div>
            <div class="campus-kv"><span class="k">商圈：</span>${campusEsc(d.location.mall)}</div>
            <div class="campus-kv"><span class="k">交通：</span>${campusEsc(d.location.metro)}</div>
            ${d.location.note ? `<div class="campus-kv"><span class="k">补充：</span>${campusEsc(d.location.note)}</div>` : ''}
          </div>
          <div class="campus-sec">
            <div class="campus-sec-title"><span class="campus-sec-emoji">📋</span>日常管理</div>
            <div class="campus-rule-row"><span class="rk">晚自习</span><span>${campusEsc(d.rules.eveningStudy)}</span></div>
            <div class="campus-rule-row"><span class="rk">早自习</span><span>${campusEsc(d.rules.morningStudy)}</span></div>
            <div class="campus-rule-row"><span class="rk">校园跑</span><span>${campusEsc(d.rules.campusRun)}</span></div>
            <div class="campus-rule-row"><span class="rk">晚训</span><span>${campusEsc(d.rules.eveningTraining)}</span></div>
          </div>
          ${d.id === 96 ? `<div class="campus-src"><a href="https://www.lastc.edu.cn/upload/files/2026/3/311eb79f54b1aca7.pdf" target="_blank" rel="noopener">学校原文 · ${srcs} ↗</a></div>` : srcs ? `<div class="campus-src"><span class="src-note">原始资料出处：下面保留的是各网站/报刊的原名（如「考动力」「高校数据」等是第三方高考资讯站的站名），方便你自行核对。</span><br>来源：${srcs}</div>` : ''}
        </div>
      </div>`;
    }).join('');

    listEl.querySelectorAll('.campus-head').forEach(head => {
      head.addEventListener('click', () => head.parentElement.classList.toggle('open'));
    });
  };

  filterBar.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      filterBar.querySelectorAll('.filter-chip').forEach(x => x.classList.remove('active'));
      chip.classList.add('active');
      campusState.filter = chip.dataset.f;
      render();
    });
  });

  searchInput.addEventListener('input', () => {
    campusState.kw = searchInput.value.trim();
    render();
  });

  render();
}
