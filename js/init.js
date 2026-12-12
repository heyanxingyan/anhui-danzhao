/* 安徽单招信息查询 —— 全站引导脚本（每页加载）
 * 1) 注册 Service Worker：二次访问走本地缓存，国内网络下体感从数秒降到几乎瞬开
 * 2) 反框架嵌套：页面被别站用 iframe 套住时跳回顶层（防点击劫持 / 仿站套壳）
 *    —— GitHub Pages 不能自定义响应头，CSP 的 frame-ancestors 在 meta 里无效，只能靠这一段兜底
 */
(function () {
  'use strict';

  // 1) Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* 静默：不影响主流程 */ });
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
