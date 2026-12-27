/* ============================================================
 * 安徽单招信息查询 · 首页专用脚本
 *
 * ⚠️ 本文件由 tools/build-home-js.js 从 js/app.js 自动裁剪生成，请勿手改。
 *    改动 app.js 后请重跑：node tools/build-home-js.js
 *
 * 只包含首页（index.html）渲染所需的 8 个函数
 * + 3 个常量，按源码原顺序排列。
 * 完整版 app.js 用于其它 26 个页面。
 *
 * 导入的函数：toast, renderTabbar, prepRegState, nextMilestone, applyPrepStatus, initPrepCollapse, renderFooter, renderIndex
 * ============================================================ */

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
 * 首页启动
 *
 * 原 app.js 的 DOMContentLoaded 里维护了覆盖 27 个页面的 handlers 表，
 * 那会把所有页面的渲染器都打进包里。首页只需要下面这几步。
 * ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  if (document.body && document.body.dataset.page === 'index') {
    if (typeof renderIndex === 'function') renderIndex();
    applyPrepStatus();
    document.addEventListener('visibilitychange', applyPrepStatus);
    window.addEventListener('pageshow', applyPrepStatus);
    setTimeout(() => {applyPrepStatus();setInterval(applyPrepStatus,60000)},60000-Date.now()%60000);
    renderFooter();
    // 注意：initPrepCollapse() 已在 renderIndex() 内部调用，这里不要再调一次。
    // 重复调用会导致一次点击触发两次 setState（展开又立刻收起），
    // 表现为「展开后续 3 个节点」点不动；initPrepCollapse 内部已加 dataset 幂等保护。
  }
});
