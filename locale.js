(() => {
  const storageKey = 'between-the-wires.language';
  const valid = value => value === 'en' || value === 'zh';
  const listeners = new Set();
  let host;
  try {
    if (window.parent !== window) host = window.parent.WiresLocale;
  } catch { /* Standalone reader inside a different origin. */ }

  function saved() {
    try { return localStorage.getItem(storageKey); } catch { return null; }
  }
  function remember(lang) {
    try { localStorage.setItem(storageKey, lang); } catch { /* URL still carries the choice. */ }
  }
  function queryLanguage() {
    return new URL(location.href).searchParams.get('lang');
  }
  const requested = queryLanguage();
  const stored = saved();
  let current = host ? host.get() : valid(requested) ? requested : valid(stored) ? stored : 'en';
  document.documentElement.lang = current === 'zh' ? 'zh-CN' : 'en';
  if (!host && valid(requested)) remember(current);

  function url(href, lang = current) {
    const address = new URL(href, document.baseURI);
    address.searchParams.set('lang', lang);
    return address.href;
  }
  function apply(lang) {
    if (!valid(lang)) return;
    if (queryLanguage() !== lang) {
      try { history.replaceState(history.state, '', url(location.href, lang)); }
      catch { /* Some local-file readers allow switching but disallow URL changes. */ }
    }
    if (lang === current) return;
    current = lang;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    listeners.forEach(notify => notify(lang));
  }
  function set(lang) {
    if (!valid(lang)) return;
    if (host) { host.set(lang); return; }
    remember(lang);
    apply(lang);
  }
  function onChange(notify) {
    listeners.add(notify);
    return () => listeners.delete(notify);
  }
  function bindSwitch(button) {
    if (!button || button.hasAttribute('data-lang-bound')) return;
    button.setAttribute('data-lang-bound', '');
    function label(lang) {
      const english = lang === 'en';
      button.textContent = english ? 'Chinese' : 'English';
      button.lang = 'en';
      button.setAttribute('aria-label', english ? 'Switch to Chinese' : 'Switch to English');
    }
    label(current);
    onChange(label);
    button.addEventListener('click', () => set(current === 'en' ? 'zh' : 'en'));
    button.hidden = false;
  }
  window.WiresLocale = {get: () => current, url, set, onChange, bindSwitch};
  if (host) {
    let unsubscribe = host.onChange(apply);
    window.addEventListener('pagehide', () => unsubscribe());
    window.addEventListener('pageshow', event => {
      if (event.persisted) {
        unsubscribe = host.onChange(apply);
        apply(host.get());
      }
    });
  }
  window.addEventListener('popstate', () => {
    const lang = host ? host.get() : queryLanguage();
    if (valid(lang)) apply(lang);
  });
})();
