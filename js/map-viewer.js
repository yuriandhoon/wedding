(() => {
  const map = document.querySelector('.map-illustration');
  if (!map) return;

  // 01. 약도 및 팝업 디자인
  const style = document.createElement('style');
  style.textContent = `
    .venue-map-open {
      display: block; position: relative;
      width: 100%; margin: 28px 0 18px;
      padding: 0; border: 0;
      background: transparent; cursor: zoom-in;
    }

    .venue-map-open .map-illustration { margin: 0; }

    /* 오른쪽 하단 돋보기 */
    .venue-map-open svg {
      position: absolute; right: 8px;
      bottom: 8px; width: 30px;
      height: 30px; padding: 6px;
      border-radius: 50%; color: #96596d;
      background: rgb(255 255 255 / 94%);
      box-shadow: 0 1px 6px #59314230;
    }

    html:has(#venueMapDialog[open]) { overflow: hidden; }

    /* 약도 팝업 */
    #venueMapDialog {
      position: fixed; inset: 0;
      margin: auto; padding: 0 8px 8px;
      width: min(94vw, 600px);
      border-radius: 12px; background: #fff;
      border: 1px solid var(--line);
      box-shadow: 0 8px 24px rgb(74 45 57 / 12%);
      overflow: hidden;
    }

    #venueMapDialog::backdrop {
      background: rgb(249 240 244 / 55%);
    }

    /* 닫기 버튼 */
    #venueMapDialog button {
      display: block; margin-left: auto;
      width: 44px; height: 36px;
      padding: 0; border: 0;
      background: transparent; color: #b0657e;
      font: 20px/1 sans-serif;
    }

    /* 약도 표시 영역 */
    .vm-view {
      width: 100%; max-height: 75dvh;
      overflow: auto; scrollbar-width: none;
      overscroll-behavior: contain; cursor: grab;
      border-radius: 6px; user-select: none;
      -webkit-user-select: none;
    }

    .vm-view::-webkit-scrollbar { display: none; }
    .vm-view:active { cursor: grabbing; }

    /* 약도 확대 배율 */
    .vm-view img {
      display: block; width: 200%;
      max-width: none; height: auto;
    }
  `;
  document.head.append(style);

  // 02. 돋보기 아이콘 추가
  const open = document.createElement('button');
  open.type = 'button'; open.className = 'venue-map-open';
  open.setAttribute('aria-label', '약도 크게 보기');

  open.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
         stroke-width="2" stroke-linecap="round" aria-hidden="true">
      <circle cx="10" cy="10" r="7"/>
      <path d="M15 15l6 6M7 10h6M10 7v6"/>
    </svg>`;

  (map.closest('a.map-zoom') || map).replaceWith(open);
  open.prepend(map);

  // 03. 약도 팝업 생성
  const dialog = document.createElement('dialog');
  dialog.id = 'venueMapDialog';
  dialog.setAttribute('aria-label', '약도 크게 보기');

  dialog.innerHTML = `
    <button type="button" aria-label="닫기" autofocus>×</button>
    <div class="vm-view" tabindex="0">
      <img draggable="false" alt="호암교수회관 약도">
    </div>`;

  document.body.append(dialog);

  const view = dialog.querySelector('.vm-view');
  const photo = view.querySelector('img');

  // 04. 팝업 열기 및 중앙 정렬
  open.onclick = () => {
    if (!map.naturalWidth) return;

    photo.width = map.naturalWidth;
    photo.height = map.naturalHeight;
    photo.src = map.currentSrc || map.src;

    dialog.showModal();
    view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2;
    view.scrollTop = (view.scrollHeight - view.clientHeight) / 2;
  };

  // 05. 팝업 닫기
  dialog.querySelector('button').onclick = () => dialog.close();

  dialog.onclick = e => {
    if (e.target !== dialog) return;

    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right ||
        e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  };

  // 06. PC 마우스 드래그 이동
  let drag = null;

  view.onpointerdown = e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;

    view.setPointerCapture(e.pointerId);
    drag = { x: e.clientX + view.scrollLeft, y: e.clientY + view.scrollTop };
  };

  view.onpointermove = e => {
    if (drag) view.scrollTo(drag.x - e.clientX, drag.y - e.clientY);
  };

  view.onlostpointercapture = () => { drag = null; };
})();
