// Jekyll의 page.paper_pdf 링크와 이 스크립트의 data-role을 사용합니다.
(() => {
  "use strict";
  const script = document.currentScript;
  const folder = new URL(".", script.src);
  const byId = id => document.getElementById(id);
  const link = document.querySelector("a.paper-download");
  if (!link || byId("paperDialog")) return;
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = new URL("viewer.css?v=matte3", folder).href;
  document.head.append(style);

  const dialog = document.createElement("dialog");
  if (!dialog.showModal) return;
  const side = script.dataset.role === "groom" ? "jihoon" : "yuri";
  const icon = paths => '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths + '</svg>';
  dialog.id = "paperDialog";
  dialog.setAttribute("aria-label", "종이 청첩장");
  dialog.innerHTML = `
    <div class="paper-tools">
      <button type="button" id="paperZoom" aria-label="확대" aria-pressed="false">
        ${icon('<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5M7.5 10.5h6"/><path class="paper-plus" d="M10.5 7.5v6"/>')}
      </button>
      <div class="paper-nav">
        <button type="button" id="paperPrev" aria-label="이전 면">${icon('<path d="m15 5-7 7 7 7"/>')}</button>
        <span id="paperCount" aria-live="polite" aria-atomic="true"></span>
        <button type="button" id="paperNext" aria-label="다음 면">${icon('<path d="m9 5 7 7-7 7"/>')}</button>
      </div>
      <div class="paper-actions">
        <a id="paperSave" download aria-label="종이 청첩장 PDF 내려받기" title="종이 청첩장 PDF 내려받기">
          <span>${icon('<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>')}내려받기</span>
        </a>
        <button type="button" id="paperClose" aria-label="청첩장 닫기" autofocus>${icon('<path d="m6 6 12 12M18 6 6 18"/>')}</button>
      </div>
    </div>
    <div id="paperTrack" role="region" aria-label="종이 청첩장 좌우로 넘기기" tabindex="0">
      <canvas hidden aria-hidden="true"></canvas>
      <div class="paper-message" id="paperLoading" role="status" hidden>청첩장을 불러오는 중입니다.</div>
      <div class="paper-message" id="paperError" hidden>
        이 면을 불러오지 못했습니다.
        <a id="paperFallback" target="_blank" rel="noopener">PDF로 보기</a>
      </div>
    </div>`;
  document.body.append(dialog);
  byId("paperSave").href = byId("paperFallback").href = link.href;
  link.textContent = "종이 청첩장 보기";
  link.removeAttribute("download");
  link.setAttribute("aria-haspopup", "dialog");
  link.setAttribute("aria-controls", dialog.id);

  const track = byId("paperTrack"), zoom = byId("paperZoom");
  const canvas = track.querySelector("canvas"), ctx = canvas.getContext("2d");
  const prev = byId("paperPrev"), next = byId("paperNext");
  const labels = ["표지", "초대의 글", "오시는 길", "뒷표지"];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const images = [];
  const valid = i => i >= 0 && i < labels.length;
  const ready = i => images[i]?.complete && images[i].naturalWidth > 0;
  const clamp = x => Math.max(0, Math.min(1, x));
  let index = 0, drag = null, turn = null, frame = 0;

  // 기존 storyCount의 서식은 style.css 한 곳에서만 관리합니다.
  function syncCounter() {
    const story = byId("storyCount");
    if (!story) return;
    const source = getComputedStyle(story), target = byId("paperCount").style;
    const properties = ["fontFamily", "fontSize", "fontWeight", "fontStyle", "lineHeight",
      "letterSpacing", "wordSpacing", "fontVariantNumeric", "fontFeatureSettings",
      "color", "textAlign", "minWidth", "transform"];
    for (const name of properties) target[name] = source[name];
  }

  function prepare() {
    if (images.length) return;
    labels.forEach((label, i) => {
      const img = new Image();
      img.hidden = true;
      img.draggable = false;
      img.alt = "종이 청첩장 " + label;
      img.onload = img.onerror = () => { if (dialog.open && i === index) refresh(); };
      images.push(img);
      track.insertBefore(img, canvas);
      img.src = new URL(side + "-" + (i + 1) + ".webp", folder).href;
    });
  }

  function refresh() {
    images.forEach((img, i) => { img.hidden = i !== index || !ready(i); });
    byId("paperLoading").hidden = images[index].complete;
    byId("paperError").hidden = !images[index].complete || ready(index);
    byId("paperCount").textContent = (index + 1) + " / " + labels.length;
    prev.disabled = !valid(index - 1);
    next.disabled = !valid(index + 1);
    zoom.disabled = !ready(index);
  }

  function magnify(on) {
    track.classList.toggle("zoom", on);
    zoom.setAttribute("aria-label", on ? "축소" : "확대");
    zoom.setAttribute("aria-pressed", String(on));
    track.scrollTo(0, 0);
  }

  // 종이가 접히는 선은 항상 수직입니다. 이전 면은 같은 동작을 역순으로 그립니다.
  function paint(p) {
    if (!turn || !ctx || motion.matches) return;
    const low = Math.min(index, turn.to);
    if (!ready(low) || !ready(low + 1)) return;
    const w = canvas.width, h = canvas.height;
    const t = turn.to > index ? p : 1 - p;
    const fold = Math.round(w * (1 - t));
    const bend = .06 * w * Math.sin(Math.PI * t);
    const tip = Math.round(2 * fold - w + (Math.PI - 2) * bend);
    const left = Math.max(0, tip);

    // 바닥에 놓인 다음 면과, 아직 넘어가지 않은 앞면
    ctx.drawImage(images[low+1], 0, 0, w, h);
    if (left > 0) {
      const img = images[low];
      ctx.drawImage(img, 0, 0, img.naturalWidth * left / w, img.naturalHeight, 0, 0, left, h);
    }
    if (fold > left) {
      // 그림자는 아래쪽 종이에만 드리웁니다. 뒷면에는 반사광을 넣지 않습니다.
      ctx.save();
      ctx.fillStyle = "#faf9f7";
      ctx.shadowColor = "rgba(58, 41, 37, .21)";
      ctx.shadowBlur = bend * .85;
      ctx.shadowOffsetX = bend * .12;
      ctx.fillRect(tip, -h, fold - tip, 3*h);
      ctx.restore();

      // 뒷면에 앞면의 인쇄가 아주 약하게 비치는 효과
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, 0, fold - left, h);
      ctx.clip();
      ctx.globalAlpha = .05;
      ctx.translate(tip + w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(images[low], 0, 0, w, h);
      ctx.restore();
    }
    canvas.hidden = false;
  }

  function finish(commit) {
    cancelAnimationFrame(frame);
    if (turn && commit) index = turn.to;
    frame = 0;
    turn = drag = null;
    canvas.hidden = true;
    if (images.length) refresh();
  }

  function begin(to) {
    if (!valid(to) || turn) return false;
    magnify(false);
    const scale = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(track.clientWidth * scale);
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = Math.round(width * 1698 / 1200);
    }
    turn = { to, progress: 0 };
    return true;
  }

  function settle(commit) {
    if (!turn) return;
    if (!ctx || motion.matches || !ready(index) || !ready(turn.to)) {
      finish(commit);
      return;
    }
    const from = turn.progress, goal = commit ? 1 : 0;
    const time = performance.now();
    const duration = (commit ? 540 : 320) * Math.sqrt(Math.abs(goal - from));
    const animate = now => {
      const u = duration > 0 ? clamp((now - time)/duration) : 1;
      if (u >= 1) { finish(commit); return; }
      const mix = from === 0 ? u*u*(3-2*u) : 1-Math.pow(1-u, 2.3);
      paint(from + (goal - from)*mix);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
  }

  function step(dir) {
    if (drag || turn) return;
    if (begin(index + dir)) settle(true);
  }

  // 한 손가락으로 밀면 종이를 따라 움직이고, 짧게 당겼다가 놓으면 원래 면으로 복귀합니다.
  track.addEventListener("pointerdown", e => {
    if (turn || drag || !e.isPrimary || e.button !== 0 || track.classList.contains("zoom")) return;
    if (e.target.closest("a,button")) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, time: performance.now(), width: track.clientWidth };
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener("pointermove", e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = drag.x - e.clientX, dy = drag.y - e.clientY;
    if (!turn) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)*.85) return;
      if (!begin(index + Math.sign(dx))) return;
    }
    turn.progress = clamp(dx * (turn.to - index) / (drag.width * .94));
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (turn) paint(turn.progress); });
  });

  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = drag.x - e.clientX, dy = drag.y - e.clientY;
    const speed = Math.abs(dx)/Math.max(1,performance.now() - drag.time);
    const swipe = e.type === "pointerup" && Math.abs(dx) > Math.abs(dy)*.65 &&
      (Math.abs(dx) > drag.width*.23 || (Math.abs(dx) > 22 && speed > .45));
    drag = null;
    if (!turn) { if (swipe) step(Math.sign(dx)); return; }
    cancelAnimationFrame(frame);
    frame = 0;
    settle(swipe && Math.sign(dx) === turn.to-index);
  }
  ["pointerup","pointercancel","lostpointercapture"].forEach(type => track.addEventListener(type, release));

  link.addEventListener("click", e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !style.sheet) return;
    prepare();
    syncCounter();
    dialog.showModal();
    e.preventDefault();
    document.documentElement.classList.add("paper-viewing");
    index = 0;
    magnify(false);
    finish(false);
  });
  window.addEventListener("resize", () => { if (dialog.open) syncCounter(); });
  prev.onclick = () => step(-1);
  next.onclick = () => step(1);
  zoom.onclick = () => {
    if (turn) finish(true);
    magnify(!track.classList.contains("zoom"));
  };
  byId("paperClose").onclick = () => dialog.close();
  dialog.addEventListener("keydown", e => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    step(e.key === "ArrowRight" ? 1 : -1);
  });
  dialog.addEventListener("click", e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => {
    finish(false);
    document.documentElement.classList.remove("paper-viewing");
    link.focus({ preventScroll: true });
  });
})();
