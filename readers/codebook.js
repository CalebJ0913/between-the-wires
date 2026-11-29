(() => {
  "use strict";

  // Cell boundaries measured on the 366 × 294 crop. The first column is on the right.
  const widths = [5, 73, 142, 211, 278, 346];
  const heights = [19, 79, 132, 185, 237, 290];
  const numerals = ["一", "二", "三", "四", "五"];
  const crop = "assets/book-upper-right.jpg";
  const full = "assets/codebook-1872.jpg";

  function addStyles() {
    if (document.getElementById("book-reader-style")) return;
    const style = document.createElement("style");
    style.id = "book-reader-style";
    style.textContent = `
      .book-reader [hidden] { display: none !important; }
      .book-reader .book-frame { position: relative; display: block; width: 100%; margin: 0 auto; padding: 0; line-height: 0; }
      .book-reader .book-frame .folio-image { display: block; position: static; width: 100%; height: auto; max-height: none; margin: 0; padding: 0; border: 0; }
      .book-reader .book-frame.is-full { max-width: 32rem; }
      .book-reader .book-cell { position: absolute; display: block; appearance: none; margin: 0; padding: 0; background: transparent; border: 0; border-radius: 2px; box-shadow: none; cursor: pointer; min-width: 0; min-height: 0; transform: none; }
      .book-reader .book-cell:hover, .book-reader .book-cell:focus-visible { background: rgba(137,77,31,.12); box-shadow: inset 0 0 0 2px #744524; outline: none; }
      .book-reader .book-cell.found { background: rgba(141,48,29,.1); box-shadow: inset 0 0 0 3px #943c2b; }
      .book-reader .book-message:empty { display: none; }
      .book-reader .book-caption { margin: .7rem 0 0; line-height: 1.5; }
    `;
    document.head.append(style);
  }

  window.renderCodebook = function renderCodebook(root, text) {
    addStyles();
    let solved = false;
    let fullView = false;
    let hint = '';
    root.innerHTML = `
      <section class="reader-layout book-reader" aria-labelledby="book-heading">
        <figure class="folio">
          <div class="image-wrap book-frame">
            <img class="folio-image" src="${crop}" width="366" height="294" alt="《电报新书》右上五列。每格上方印小字数码，下方印一个较大的汉字。">
            <div class="book-cells" role="group" aria-label="查码字格，可用方向键换格，回车选格" data-en-label="Codebook grid. Use the arrow keys to move between cells and Enter to select."></div>
          </div>
          <figcaption class="source book-caption">原页右上角 · 由右向左排栏，每栏自上而下读</figcaption>
        </figure>
        <aside class="reader-aside">
          <p class="eyebrow" data-en="Shanghai telegraph workshop · 1872">上海查码室 · 1872</p>
          <h2 class="reader-title" id="book-heading" data-en="Look up the character Ding">在码本里找「丁」</h2>
          <p class="reader-copy" data-en="Start with the single horizontal stroke in the top right cell. Move one cell down to Ding, shaped like a capital T with a hook. Look at the small numerals above it, then select the cell.">从右上角的「一」沿这一栏向下读。找到「丁」之后，先看同格上方的小字数码，再点选这一格。</p>
          <div class="book-message reader-copy" role="status" aria-live="polite"></div>
          <div class="result book-result" hidden>
            <h3 tabindex="-1" data-en="Ding = 0002">丁＝0002</h3>
            <p data-en="In modern numerals, the code printed above Ding reads 0002. The sender looked up the character and keyed its number over the wire. At the other end, an operator used a matching codebook to turn 0002 back into Ding.">这格上方的四位数码，换成今天的数字写作 0002。发报人查字得码，再用电键发出信号。收报人用对应的码本，才能从数码查回「丁」。</p>
            <div class="book-next">
              <a class="action" href="../#receiving-1919" target="_top" data-visit-receiver data-en="Visit the receiving desk">去看收报台</a>
              <a href="#newspaper" data-en="Read the newspaper page">直接读《申报》原页</a>
            </div>
          </div>
          <button type="button" class="secondary book-toggle" aria-pressed="false">查看整页</button>
          <p class="source"><span data-en="Septime Auguste Viguier, Dianbao xinshu (telegraph codebook), Shanghai, 1872. Royal Danish Library, OA 102-299, image 13. ">威基謁《电报新书》，上海，1872 年。丹麦皇家图书馆藏，OA 102-299，数码图 13。</span><a href="https://permalink.kb.dk/permalink/2006/manus/340/eng/13/" target="_blank" rel="noopener noreferrer" data-en="Library record">馆藏原件</a> · <a href="https://commons.wikimedia.org/wiki/File:Obsolete_chinese_telegraph_code.jpg" target="_blank" rel="noopener noreferrer" data-en="Image source">图像来源</a></p>
        </aside>
      </section>`;

    const frame = root.querySelector(".book-frame");
    const scan = frame.querySelector("img");
    const group = frame.querySelector(".book-cells");
    const message = root.querySelector(".book-message");
    const result = root.querySelector(".book-result");
    const caption = root.querySelector(".book-caption");
    const toggle = root.querySelector(".book-toggle");
    const cells = [];
    const cropAlt = scan.alt;
    const cropCaption = caption.textContent;
    const hints = {
      wrongColumn: ["试着回到最右栏，从圈出的「一」往下读。", "Try the rightmost column. Read down from the single horizontal stroke."],
      firstRow: ["这是「一」。沿同一栏往下看一格。", "That is the first entry. Look one cell lower in the same column."],
      lowerRow: ["你找对了栏。往上看，找到「一」下面的那个字。", "You have the right column. Move up to the second entry."],
      returned: ["已返回原页右上角。", "You are back in the top right corner of the page."]
    };
    function setHint(value) {
      hint = value;
      message.textContent = hint ? text(...hints[hint]) : "";
    }
    function labelCell(cell, column, row) {
      const characters = ["一", "丁", "七", "丈", "三"];
      const readings = ["Yi", "Ding", "Qi", "Zhang", "San"];
      cell.setAttribute("aria-label", text(
        "右起第" + numerals[column] + "栏，第" + numerals[row] + "格" + (column === 0 ? "，" + characters[row] : ""),
        "Column " + (column + 1) + " from the right, row " + (row + 1) + (column === 0 ? ", " + readings[row] : "")
      ));
    }

    function focusCell(column, row) {
      const next = cells[column * 5 + row];
      for (const cell of cells) cell.tabIndex = cell === next ? 0 : -1;
      next.focus({ preventScroll: true });
    }

    for (let column = 0; column < 5; column++) {
      for (let row = 0; row < 5; row++) {
        const cell = document.createElement("button");
        const x = 4 - column;
        cell.type = "button";
        cell.className = "target book-cell";
        cell.tabIndex = column === 0 && row === 0 ? 0 : -1;
        cell.style.left = (widths[x] / 366 * 100) + "%";
        cell.style.width = ((widths[x + 1] - widths[x]) / 366 * 100) + "%";
        cell.style.top = (heights[row] / 294 * 100) + "%";
        cell.style.height = ((heights[row + 1] - heights[row]) / 294 * 100) + "%";
        cell.addEventListener("click", () => {
          focusCell(column, row);
          if (column === 0 && row === 1) {
            setHint("");
            solved = true;
            cell.classList.add("found");
            result.hidden = false;
            result.querySelector("h3").focus();
          } else {
            setHint(column > 0 ? "wrongColumn" : row === 0 ? "firstRow" : "lowerRow");
          }
        });
        cell.addEventListener("keydown", event => {
          let nextColumn = column;
          let nextRow = row;
          switch (event.key) {
            case "ArrowLeft": nextColumn = Math.min(4, column + 1); break;
            case "ArrowRight": nextColumn = Math.max(0, column - 1); break;
            case "ArrowUp": nextRow = Math.max(0, row - 1); break;
            case "ArrowDown": nextRow = Math.min(4, row + 1); break;
            default: return;
          }
          event.preventDefault();
          focusCell(nextColumn, nextRow);
        });
        cells.push(cell);
        group.append(cell);
      }
    }

    function updateLabels() {
      toggle.textContent = fullView ? text("返回查码局部", "Return to the detail") : text("查看整页", "View the full page");
      scan.alt = fullView ? text("《电报新书》馆藏页图，从右上起分栏排印汉字与对应数码。", "The full codebook page. Columns of characters and their codes begin at the top right.")
        : text(cropAlt, "Five columns from the top right of the 1872 codebook. Each large character has small numerals above it.");
      caption.textContent = fullView ? text("馆藏数码图 13 · 此幅收录 0001 至 0200", "Library image 13 · Codes 0001 to 0200")
        : text(cropCaption, "Top right of the page · Read down each column, starting on the right.");
      cells.forEach((cell, index) => labelCell(cell, Math.floor(index / 5), index % 5));
      setHint(hint);
    }
    toggle.addEventListener("click", () => {
      fullView = !fullView;
      toggle.setAttribute("aria-pressed", String(fullView));
      frame.classList.toggle("is-full", fullView);
      scan.width = fullView ? 800 : 366;
      scan.height = fullView ? 1152 : 294;
      scan.src = fullView ? full : crop;
      group.hidden = fullView;
      hint = fullView || solved ? "" : "returned";
      updateLabels();
    });
    updateLabels();
    return updateLabels;
  };
})();
