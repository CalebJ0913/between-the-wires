(() => {
  const main = document.querySelector('main');
  const network = document.getElementById('network-sheet');
  const links = [...document.querySelectorAll('nav a')];
  const locale = window.WiresLocale;
  const text = (zh, en) => locale.get() === 'en' ? en : zh;
  const originals = new WeakMap();
  const localized = [
    ['data-en', null], ['data-en-label', 'aria-label'],
    ['data-en-alt', 'alt'], ['data-en-src', 'src']
  ];

  function translateLabels(root) {
    for (const [marker, attribute] of localized) {
      for (const node of root.querySelectorAll('[' + marker + ']')) {
        let values = originals.get(node);
        if (!values) { values = new Map(); originals.set(node, values); }
        if (!values.has(marker)) values.set(marker, attribute ? node.getAttribute(attribute) : node.textContent);
        const value = text(values.get(marker), node.getAttribute(marker));
        if (!attribute) node.textContent = value;
        else if (value !== node.getAttribute(attribute)) node.setAttribute(attribute, value);
      }
    }
    for (const link of root.querySelectorAll('a[data-return-exhibit], a[data-visit-receiver]')) {
      const route = link.hasAttribute('data-visit-receiver') ? '../#receiving-1919' : '../';
      link.href = locale.url(route);
    }
  }

  if (location.protocol === 'file:') document.documentElement.classList.add('reading-only');
  const pages = {
    codebook: { title: ['1872 · 查码室', '1872 · Telegraph workshop'], render: window.renderCodebook },
    network: { title: ['1871 · 国际电报线路', '1871 · International telegraph cables'], render: root => { root.replaceChildren(network.content.cloneNode(true)); } },
    newspaper: { title: ['1919 · 报馆', '1919 · Newsroom'], render: window.renderNewspaper }
  };
  let updateReader = null;
  function pageTitle(route) {
    document.title = text(...pages[route].title) + ' · ' + text('电讯之间', 'Between the Wires');
  }
  function showPage(focusMain) {
    const route = location.hash.slice(1);
    if (!Object.hasOwn(pages, route)) {
      if (window.parent === window) location.replace(locale.url('../'));
      else if (route !== 'home') location.replace('#home');
      return;
    }
    for (const link of links) {
      if (link.hash === '#' + route) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    pageTitle(route);
    updateReader = pages[route].render(main, text);
    translateLabels(main);
    window.scrollTo(0, 0);
    if (focusMain) main.focus({ preventScroll: true });
  }

  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    main.focus();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-return-exhibit]');
    if (!link || window.parent === window || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    location.hash = 'home';
  });
  locale.bindSwitch(document.querySelector('.reader-language'));
  locale.onChange(() => {
    const route = location.hash.slice(1);
    if (!Object.hasOwn(pages,route)) return;
    pageTitle(route);
    if (updateReader) updateReader();
    translateLabels(document);
  });
  translateLabels(document);
  window.addEventListener('hashchange', () => showPage(true));
  showPage(false);
})();
