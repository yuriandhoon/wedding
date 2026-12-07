// 오시는 길의 약도 확대 기능
(() => {
  const map = document.querySelector('.location img.map-illustration');
  if (!map || document.getElementById('venueMapDialog')) return;

  // 01. 약도 및 팝업 디자인
  const style = document.createElement('style');
  style.textContent = `
    .venue-map-open {
      display: block; position: relative;
      width: 100%; margin: 28px 0 18px;
      padding: 0; border: 0;
      background: transparent; cursor: zoom-in;
    }

    .venue-map-open .map-illustration {
      display: block; margin: 0;
    }

    /* 약도 오른쪽 하단 돋보기 */
    .venue-map-open svg {
      position: absolute; right: 8px;
      bottom: 8px; width: 30px;
      height: 30px; padding: 6px;
      box-sizing: border-box; border-radius: 50%;
      color: #96596d; background: rgb(255 255 255 / 94%);
      box-shadow: 0 1px 6px #59314230; pointer-events: none;
    }

    html:has(#venueMapDialog[open]) { overflow: hidden; }

    /* 약도 팝업 */
    #venueMapDialog {
      padding: 0 10px; margin: auto;
      box-sizing: border-box; position: fixed;
      inset: 0; border-radius: 14px;
      max-width: 94vw; max-height: 192dvh;
      width: min(94vw, 782px, calc((94dvh - 100px) * var(--ratio) + 22px));
      background: white; color: #625653;
      border: 1px solid var(--line, #eadbdd);
      box-shadow: 0 8px 30px #4a2d3926;
    }

    #venueMapDialog::backdrop {
      background: rgb(249 240 244 / 65%);
    }

    /* 팝업 버튼 공통 */
    #venueMapDialog button {
      display: grid; place-items: center;
      width: 44px; height: 44px;
      padding: 0; border: 0;
      background: transparent; color: #a15e75;
      font: 22px/1 sans-serif; cursor: pointer;
    }

    #venueMapDialog button:disabled {
      opacity: .35; cursor: default;
    }

    #venueMapDialog button:focus-visible { outline-offset: -3px; }

    #venueMapDialog .vm-close {
      margin-left: auto; font-size: 21px;
    }

    /* 확대된 약도 표시 영역 */
    #venueMapDialog .vm-view {
      width: 100%; aspect-ratio: var(--ratio);
      overflow: auto; overscroll-behavior: contain;
      scrollbar-width: none; touch-action: pan-x pan-y;
      user-select: none; -webkit-user-select: none;
      border-radius: 5px; scroll-behavior: auto;
    }

    .vm-view::-webkit-scrollbar { display: none; }
    .vm-view.vm-large { cursor: grab; }
    .vm-view.vm-large:active { cursor: grabbing; }

    #venueMapDialog img {
      display: block; max-width: none;
      height: auto;
    }

    /* 오른쪽 하단 확대 및 축소 버튼 */
    #venueMapDialog .vm-controls {
      display: flex; justify-content: flex-end;
      align-items: center; height: 50px;
    }

    #venueMapDialog .vm-controls button {
      background: #fcf3f6; border-radius: 9px;
      height: 42px; margin-left: 5px;
    }

    #venueMapDialog output {
      font: 14px/1 sans-serif; color: #896471;
      margin-right: 8px; font-variant-numeric: tabular-nums;
    }
  `;
  document.head.append(style);

  // 02. 기존 약도에 돋보기 아이콘 추가
  const open = document.createElement('button');
  open.type = 'button'; open.className = 'venue-map-open';
  open.setAttribute('aria-label', '약도 크게 보기');
  open.setAttribute('aria-haspopup', 'dialog');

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
  dialog.setAttribute('aria-label', '호암교수회관 약도');

  dialog.innerHTML = `
    <button class="vm-close" type="button" aria-label="약도 닫기" autofocus>×</button>
    <div class="vm-view" tabindex="0" role="region" aria-label="확대한 약도 이동">
      <img draggable="false" alt="호암교수회관 약도">
    </div>
    <div class="vm-controls">
      <output aria-label="확대 비율"></output>
      <button type="button" aria-label="약도 확대">+</button>
      <button type="button" aria-label="약도 축소">−</button>
    </div>`;

  document.body.append(dialog);

  const view = dialog.querySelector('.vm-view'), photo = view.querySelector('img');
  const [close, plus, minus] = dialog.querySelectorAll('button');
  const percent = dialog.querySelector('output');

  // 04. 최대 확대 배율 및 클릭당 확대 배율
  const maxZoom = 2, step = 0.5;
  let zoom = 1, drag = null;

  // 현재 보고 있는 지점을 중심으로 확대 및 축소
  function setZoom(value) {
    const ratio = value / zoom;
    const x = view.scrollLeft + view.clientWidth / 2;
    const y = view.scrollTop + view.clientHeight / 2;

    zoom = value; photo.style.width = zoom * 100 + '%';

    view.scrollLeft = x * ratio - view.clientWidth / 2;
    view.scrollTop = y * ratio - view.clientHeight / 2;

    view.classList.toggle('vm-large', zoom > 1);
    percent.textContent = Math.round(zoom * 100) + '%';
    plus.disabled = zoom >= maxZoom; minus.disabled = zoom <= 1;
  }

  // 05. 팝업 열기
  open.onclick = () => {
    if (!map.naturalWidth) return;

    dialog.style.setProperty('--ratio', map.naturalWidth / map.naturalHeight);
    photo.src = map.currentSrc || map.src;

    dialog.showModal(); setZoom(1);
    view.scrollTo(0, 0);
  };

  // 06. 확대, 축소 및 닫기
  plus.onclick = () => setZoom(Math.min(maxZoom, zoom + step));
  minus.onclick = () => setZoom(Math.max(1, zoom - step));
  close.onclick = () => dialog.close();

  // 팝업 바깥쪽 클릭 시 닫기
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();

    if (e.clientX < r.left || e.clientX > r.right ||
        e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  };

  // 07. PC에서 마우스 드래그로 약도 이동
  // 모바일에서는 브라우저의 기본 스크롤 기능 사용
  view.onpointerdown = e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || zoom <= 1) return;

    view.setPointerCapture(e.pointerId);
    drag = { x: e.clientX + view.scrollLeft, y: e.clientY + view.scrollTop };
  };

  view.onpointermove = e => {
    if (drag && view.hasPointerCapture(e.pointerId))
      view.scrollTo(drag.x - e.clientX, drag.y - e.clientY);
  };

  view.onlostpointercapture = () => { drag = null; };
})();
