(() => {
  const locale = window.WiresLocale;
  const get = selector => Array.from(document.querySelectorAll(selector));
  // Capture the Chinese copy before the deferred WebGL module starts.
  const labels = get('[data-en], [data-en-label], [data-en-content], [data-initial-en]').map(node => {
    const attribute = node.hasAttribute('data-en-label') ? 'aria-label'
      : node.hasAttribute('data-en-content') ? 'content' : null;
    return {
      node, attribute,
      initial: node.hasAttribute('data-initial-en'),
      zh: attribute ? node.getAttribute(attribute) : node.textContent,
      en: node.dataset.en ?? node.dataset.enContent ?? node.dataset.enLabel ?? node.dataset.initialEn
    };
  });
  const sources = get('a[data-reader]');
  const localizedAttributes = ['href', 'download', 'srcset', 'src', 'title'].flatMap(attribute =>
    get('[data-en-' + attribute + ']').map(node => ({
      node, attribute, zh: node.getAttribute(attribute), en: node.getAttribute('data-en-' + attribute)
    }))
  );
  const loading = document.getElementById('loading');
  let moduleFailed = false;
  function apply(lang) {
    for (const item of labels) {
      const {node, attribute, initial, zh, en} = item;
      // The viewer takes ownership of active stations, lid and error messages.
      if (initial && node.textContent !== zh && node.textContent !== en) continue;
      if (attribute) node.setAttribute(attribute, item[lang]);
      else node.textContent = item[lang];
    }
    for (const link of sources) link.href = locale.url(link.href);
    for (const item of localizedAttributes) {
      if (item.node.getAttribute(item.attribute) !== item[lang]) item.node.setAttribute(item.attribute, item[lang]);
    }
    if (moduleFailed) loading.textContent = lang === 'en'
      ? 'The 3D exhibit could not load. The primary sources are available below.'
      : '三维展台未能载入。可在下方阅读史料原件。';
  }
  for (const button of get('[data-lang-switch]')) locale.bindSwitch(button);
  apply(locale.get());
  locale.onChange(apply);
  document.querySelector('script[type="module"]').addEventListener('error', () => {
    moduleFailed = true;
    apply(locale.get());
  });
})();
