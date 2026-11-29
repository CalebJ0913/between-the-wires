(() => {
  const lang = window.WiresLocale.get();
  const isEnglish = lang === 'en';
  const text = (en, zh) => isEnglish ? en : zh;
  const get = id => document.getElementById(id);
  const status = get('status');
  const progress = get('progress');
  const retry = get('retry');
  const save = get('save');
  const exhibit = get('exhibit');
  const heading = get('heading');
  exhibit.href = './?lang=' + lang;
  exhibit.textContent = text('Between the Wires', '电讯之间');
  heading.textContent = text('Download the 3D model', '下载三维模型');
  document.title = exhibit.textContent + ' · ' + heading.textContent;
  save.textContent = text('Save model again', '再次保存模型');
  retry.textContent = text('Retry download', '重新下载');

  const manifestUrl = new URL('./models/manifest.json', location.href);
  const loaded = [];
  let model;
  let active = false;
  let retrying = false;

  async function getPart(part) {
    const response = await fetch(new URL(part.path, manifestUrl), {cache: retrying ? 'reload' : 'default'});
    if (!response.ok) throw new Error('Part unavailable');
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== part.bytes) throw new Error('Incomplete part');
    if (window.crypto?.subtle) {
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const hex = Array.from(hash, pair => pair.toString(16).padStart(2, '0')).join('');
      if (hex !== part.sha256) throw new Error('Part failed verification');
    }
    return bytes;
  }

  async function start() {
    if (active) return;
    active = true;
    retry.hidden = true;
    progress.hidden = false;
    status.textContent = text('Preparing the model…', '正在准备模型…');
    try {
      if (!model) {
        const response = await fetch(manifestUrl, {cache: 'no-cache'});
        if (!response.ok) throw new Error('Model unavailable');
        model = (await response.json())[lang];
      }
      get('file').textContent = model.filename + ' · ' + (model.bytes / 1048576).toFixed(1) + ' MiB';
      progress.max = model.bytes;
      progress.value = loaded.reduce((sum, buffer) => sum + buffer.byteLength, 0);
      while (loaded.length < model.parts.length) {
        const i = loaded.length;
        status.textContent = text('Receiving part ' + (i + 1) + ' of ' + model.parts.length + '…',
          '正在接收第 ' + (i + 1) + ' 部分，共 ' + model.parts.length + ' 部分…');
        const bytes = await getPart(model.parts[i]);
        loaded.push(bytes);
        progress.value += bytes.byteLength;
      }
      const blob = new Blob(loaded, {type: 'model/gltf-binary'});
      if (blob.size !== model.bytes) throw new Error('Model size mismatch');
      save.href = URL.createObjectURL(blob);
      save.download = model.filename;
      save.hidden = false;
      status.textContent = text('Your model is ready. If a download did not start, use the button below.',
        '模型已准备好。如果浏览器未开始下载，请点击下方按钮。');
      save.click();
      loaded.length = 0;
    } catch {
      status.textContent = text('The download was interrupted. Check your connection and try again.',
        '下载中断，请检查网络连接后重试。');
      retry.hidden = false;
      retrying = true;
    } finally {
      active = false;
    }
  }
  retry.addEventListener('click', start);
  window.addEventListener('pagehide', event => {
    if (!event.persisted && save.hasAttribute('href')) URL.revokeObjectURL(save.href);
  });
  start();
})();
