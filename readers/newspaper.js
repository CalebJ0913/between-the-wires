(() => {
  const pageSource = 'https://archive.org/details/shenbao-1919.05-116/page/n6/mode/1up';
  const frontSource = 'https://archive.org/details/shenbao-1919.05-116/page/n0/mode/1up';

  function installStyles() {
    if (document.getElementById('newspaper-reader-styles')) return;
    const sheet = document.createElement('style');
    sheet.id = 'newspaper-reader-styles';
    sheet.textContent = `
      .news-reader .news-mount { display:flex; flex-direction:column; align-items:center; justify-content:center; margin:0; }
      .news-reader .news-frame { display:block; position:relative; width:min(100%,var(--news-width)); margin:auto; }
      .news-reader .news-page { --news-width:min(49vh,370px); }
      .news-reader .news-column { --news-width: min(90vh,730px); }
      .news-reader .news-dateline { --news-width:620px; }
      .news-reader .news-frame > img { display:block; width:100%; height:auto; max-height:none; max-width:none; }
      .news-reader .news-mark { position:absolute; display:block; box-sizing:border-box; padding:0; margin:0;
        border:2px solid #9d321d; border-radius:2px; background:rgb(173 73 42 / 8%); cursor:pointer;
        box-shadow:0 0 0 1px #ffedd3, inset 0 0 0 1px #ffedd3; color:#62281d; }
      .news-reader .news-mark:focus-visible { outline:3px solid #067b95; outline-offset:4px; }
      .news-reader .news-page-mark { left:51%; top:37.3%; width:10.7%; height:11.6%; }
      .news-reader .news-letter { left:36.8%; top:63.9%; width:9.8%; height:9.1%; 
        border-color:transparent; background:transparent; box-shadow:none; }
      .news-reader .news-letter:hover,.news-reader .news-letter:focus-visible,.news-reader .news-found {
        border-color:#9d321d; background:rgb(173 73 42 / 9%); box-shadow:0 0 0 1px #ffedd3; }
      .news-reader .news-letter::before { content:""; position:absolute; min-width:42px; min-height:42px; 
        width:100%; height:100%; top:50%; left:50%; transform:translate(-50%,-50%); }
      .news-reader .news-caption { font-size:.85rem; line-height:1.5; margin:0.75rem 0 0; text-align:center; }
      .news-reader .news-nav { display:flex; flex-wrap:wrap; gap:.6rem; align-items:center; margin-block:1rem; }
      .news-reader .news-front-page { display:block; max-height:28vh; max-width:100%; width:auto; margin:1.1rem auto 0; }
      @media (max-width:700px) { .news-reader .news-page { --news-width:min(68vw,42vh); } }
    `;
    document.head.appendChild(sheet);
  }

  window.renderNewspaper = function (root, text) {
    installStyles();
    let view = 'page';
    let returnTo = 'page';
    let found = false;
    const action = (key, label, kind = 'secondary') =>
      `<button type="button" class="${kind}" data-news="${key}">${label}</button>`;
    const source = (url, label) =>
      `<a class="source" href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;

    function draw(focusTitle = false) {
      let title, copy, paper, lower = '', caption, result = '', buttons, citation;
      if (view === 'page') {
        title = text('在第七版找一封电文', 'Find a telegram on page seven');
        copy = text('从上往下数到第三道正文横带，点开细框里的竖排栏目。', 'Count down to the third horizontal band of text. Open the outlined column just right of centre.');
        const pageTarget = `<button class="target news-mark news-page-mark" type="button" data-news="column" aria-label="${text('放大第七版第三横带的目标栏','Enlarge the marked column in the third band on page seven')}"></button>`;
        paper = `<div class="image-wrap news-frame news-page"><img class="folio-image" src="assets/shenbao-n6.jpg" width="1560" height="2399" alt="${text('1919年5月4日《申报》第七版全页，目标栏在版面中部偏右','Page seven of Shenbao, 4 May 1919. The marked column is just right of centre.')}">${pageTarget}</div>`;
        caption = text('《申报》第七版 · 整页', 'Shenbao · Page seven');
        buttons = action('column', text('放大目标栏', 'Enlarge the marked column'), 'action') + action('front', text('核对头版日期与期号', 'Check the date and issue number'));
        citation = source(pageSource, text('Internet Archive · 第七版原页', 'Internet Archive · Original page seven'));
      } else if (view === 'column') {
        title = found ? text('一封刊入报纸的电文', 'A telegram in print') : text('找出竖题末尾的「電」', 'Find the last character in the headline');
        copy = found ? text('沿着刚才点中的字向上看，就能读出这则电文的完整标题。', 'Look above the character you selected to see the rest of the telegram’s headline.') : text('从黑色圈点往下读，点一下这行粗体标题的最后一个字。', 'Find the black dot, follow the bold vertical headline down and select its last character. It reads dian, which here identifies a telegram.');
        const letter = found
          ? '<span class="news-mark news-letter news-found" aria-hidden="true"></span>'
          : `<button type="button" class="target news-mark news-letter" data-news="find" aria-label="${text('选中原报竖题末字電','Select dian, the last character of the vertical headline')}"></button>`;
        paper = `<div class="image-wrap news-frame news-column"><img class="folio-image" src="assets/paper-column.jpg" width="432" height="384" alt="${text('《申报》第七版栏目局部，保留圈点下方竖题和相邻正文','Detail of page seven showing the vertical headline beneath a black dot and the surrounding news columns.')}">${letter}</div>`;
        caption = text('第七版 · 第三横带局部', 'Page seven · Detail of the third band');
        if (found) {
          result = `<div class="result"><strong>${text('《皖人主撤倪嗣沖電》','“Telegram from Anhui calling for the removal of Ni Sichong”')}</strong><p>${text('这张原页证明，1919 年 5 月 4 日的《申报》刊载了这则电文。收报设备和逐手处理经过仍待考证。','This is a translation of the printed headline. The page shows that Shenbao published the telegram on 4 May 1919. The receiving equipment and the people who handled this particular message remain unknown.')}</p></div>`;
        }
        buttons = action('page', text('看第七版整页', 'View the whole page')) + action('front', text('核对头版日期与期号', 'Check the date and issue number'));
        citation = source(pageSource, text('Internet Archive · 第七版原页','Internet Archive · Original page seven'));
      } else {
        title = text('用头版核对这一期', 'Date the issue from its front page');
        copy = text('同一期头版左上印着英文日期和期号：1919 年 5 月 4 日，星期日，第 16596 号。','At the upper left, the masthead gives the date and issue number in English: Sunday, 4 May 1919, No. 16,596.');
        paper = `<div class="image-wrap news-frame news-dateline"><img class="folio-image" src="assets/paper-dateline.jpg" width="552" height="109" alt="${text('头版报头原字 Shanghai, Sunday, May 4, 1919. No. 16,596.','The masthead reads: Shanghai, Sunday, May 4, 1919. No. 16,596.')}"></div>`;
        lower = `<a href="assets/shenbao-n0.jpg" target="_blank" rel="noopener noreferrer" aria-label="${text('打开头版整页扫描图','Open the full front-page scan')}"><img class="news-front-page" src="assets/shenbao-n0.jpg" width="3103" height="4840" alt="${text('头版全页缩图，顶部左侧为这条日期与期号','Front page with the date and issue number in the upper left corner.')}"></a>`;
        caption = text('头版 · 英文日期与期号局部', 'Front page · Date and issue number');
        buttons = action('back', text('返回第七版阅读', 'Return to page seven'), 'action');
        citation = source(frontSource, text('Internet Archive · 同期头版原页','Internet Archive · Original front page'));
      }

      root.innerHTML = `<section class="reader-layout news-reader" aria-labelledby="news-title">
        <figure class="folio news-mount">${paper}<figcaption class="news-caption">${caption}</figcaption>${lower}</figure>
        <div class="reader-aside"><p class="eyebrow">${text('1919 · 上海 ·《申报》','1919 · Shanghai · Shenbao')}</p>
          ${view === 'page' ? '<p class="reader-copy">' + text('距 1872 年的查码室已过 47 年。','Forty-seven years have passed since the 1872 codebook.') + '</p>' : ''}
          <h2 id="news-title" class="reader-title" tabindex="-1">${title}</h2>
          <p class="reader-copy">${copy}</p>${result}
          <div class="news-nav">${buttons}<a class="secondary" href="${window.WiresLocale.url('../')}" data-return-exhibit>${text('返回街角展台','Return to the exhibit')}</a></div>
          ${citation}
        </div></section>`;
      root.querySelectorAll('[data-news]').forEach(control => {
        control.addEventListener('click', () => {
          const next = control.dataset.news;
          if (next === 'front') { returnTo = view; view = 'front'; }
          else if (next === 'back') view = returnTo;
          else if (next === 'find') found = true;
          else view = next;
          draw(true);
        });
      });
      if (focusTitle) root.querySelector('#news-title').focus({preventScroll:true});
    }
    draw();
    return () => {
      const focused = root.contains(document.activeElement) ? document.activeElement : null;
      const actionKey = focused?.dataset.news;
      const isTarget = focused?.classList.contains('target');
      draw();
      if (actionKey) root.querySelector(`[data-news="${actionKey}"]${isTarget ? '.target' : ':not(.target)'}`)?.focus({preventScroll:true});
      else if (focused?.id === 'news-title') root.querySelector('#news-title').focus({preventScroll:true});
      else if (focused?.tagName === 'A') {
        const link = [...root.querySelectorAll('a')].find(a => focused.hasAttribute('data-return-exhibit') ? a.hasAttribute('data-return-exhibit') : a.href === focused.href);
        link?.focus({preventScroll:true});
      }
    };
  };
})();
