// 현재 스크립트와 같은 폴더에 신랑·신부용 WebP를 각 4장씩 둡니다.
(() => {
  const byId = id => document.getElementById(id);
  const script = document.currentScript;
  const folder = new URL(".", script.src);
  const sheet = document.createElement("link");
  sheet.rel = "stylesheet";
  sheet.href = new URL("viewer.css", folder).href;
  document.head.append(sheet);

  const link = document.querySelector("a.paper-download");
  if (!link || byId("paperDialog")) return;
  link.textContent = "종이 청첩장 보기";
  link.removeAttribute("download");
  const dialog = document.createElement("dialog");
  if (typeof dialog.showModal !== "function") return;
  dialog.id = "paperDialog";
  dialog.setAttribute("aria-label", "종이 청첩장");
  dialog.dataset.side = script.dataset.role === "groom" ? "jihoon" : "yuri";
  dialog.innerHTML = `
  <div class="paper-tools">
    <button type="button" id="paperZoom" aria-label="확대" aria-pressed="false">＋</button>
    <div class="paper-nav">
      <button type="button" id="paperPrev" aria-label="이전 면">‹</button>
      <span id="paperCount" aria-live="polite">1 / 4</span>
      <button type="button" id="paperNext" aria-label="다음 면">›</button>
    </div>
    <button type="button" id="paperClose" aria-label="청첩장 닫기" autofocus>×</button>
  </div>
  <div id="paperTrack" tabindex="0" role="region" aria-label="종이 청첩장 좌우로 넘기기"></div>
  <div id="paperError" hidden>
    미리보기를 불러오지 못했습니다.<br>
    <a id="paperFallback" target="_blank" rel="noopener">PDF로 보기</a>
  </div>
  `;
  document.body.append(dialog);
  byId("paperFallback").href = link.href;
  const track = byId("paperTrack"), zoom = byId("paperZoom");
  const prev = byId("paperPrev"), next = byId("paperNext");
  const labels = ["표지", "초대의 글", "오시는 길", "뒷표지"];
  let index = 0;
  link.setAttribute("aria-haspopup", "dialog");
  link.setAttribute("aria-controls", dialog.id);

  function update(i) {
    index = Math.max(0, Math.min(i, labels.length - 1));
    byId("paperCount").textContent = (index + 1) + " / " + labels.length;
    prev.disabled = index === 0;
    next.disabled = index === labels.length - 1;
    Array.from(track.children).forEach((page, n) => page.setAttribute("aria-hidden", n !== index));
  }

  function magnify(on) {
    track.classList.toggle("zoom", on);
    zoom.textContent = on ? "−" : "＋";
    zoom.setAttribute("aria-label", on ? "축소" : "확대");
    zoom.setAttribute("aria-pressed", String(on));
    const page = track.children[index];
    if (page) page.scrollTo(0, 0);
  }

  function go(i) {
    magnify(false);
    update(i);
    track.scrollLeft = index * track.clientWidth;
  }

  function prepare() {
    if (track.childElementCount) return;
    labels.forEach((title, i) => {
      const page = document.createElement("div"), img = new Image();
      img.alt = "종이 청첩장 " + title;
      img.draggable = false;
      img.onerror = () => {
        track.hidden = true;
        byId("paperError").hidden = false;
        prev.hidden = next.hidden = zoom.hidden = byId("paperCount").hidden = true;
      };
      img.src = new URL(dialog.dataset.side + "-" + (i + 1) + ".webp", folder).href;
      page.append(img);
      track.append(page);
    });
  }

  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    prepare();
    dialog.showModal();
    event.preventDefault();
    document.documentElement.classList.add("paper-viewing");
    go(0);
  });
  track.addEventListener("scroll", () => {
    if (!track.clientWidth) return;
    const i = Math.round(track.scrollLeft / track.clientWidth);
    if (i !== index) update(i);
  }, { passive: true });
  prev.onclick = () => go(index - 1);
  next.onclick = () => go(index + 1);
  zoom.onclick = () => magnify(!track.classList.contains("zoom"));
  byId("paperClose").onclick = () => dialog.close();
  dialog.addEventListener("keydown", event => {
    if (track.hidden || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    go(index + (event.key === "ArrowRight" ? 1 : -1));
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("paper-viewing");
    link.focus({ preventScroll: true });
  });
})();
