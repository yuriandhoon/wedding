// 이 파일은 Paper/viewer.js보다 먼저 읽힙니다. 두 팝업에서 같은 확대 동작을 사용합니다.
function bindInvitationZoom(view, getImage, swipe = {}) {
  const points = new Map();
  let scale = 1, x = 0, y = 0, pinch = null, single = null, lastTap = null;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function place(s, dx, dy) {
    scale = clamp(s, 1, 4);
    x = clamp(dx, view.clientWidth * (1 - scale), 0);
    y = clamp(dy, view.clientHeight * (1 - scale), 0);
    const image = getImage();
    if (image) image.style.transform = scale === 1 ? '' : `translate3d(${x}px,${y}px,0) scale(${scale})`;
    view.classList.toggle('is-zoomed', scale > 1);
  }

  function reset() {
    points.clear();
    pinch = single = lastTap = null;
    place(1, 0, 0);
  }

  function zoomAt(next, center) {
    const s = clamp(next, 1, 4);
    place(s, center.x - (center.x - x) * s / scale, center.y - (center.y - y) * s / scale);
  }

  function position(event) {
    const rect = view.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function pair() {
    const [a, b] = points.values();
    return { x: (a.x+b.x)/2, y: (a.y+b.y)/2, span: Math.max(1, gap(a,b)) };
  }

  // 손가락으로 빠르게 넘길 때 브라우저의 스크롤 관성을 막습니다.
  view.addEventListener('touchmove', e => {
    if (points.size && e.cancelable) e.preventDefault();
  }, { passive: false });

  view.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('a,button') || points.size >= 2) return;
    const image = getImage();
    if (!image || !image.naturalWidth) return;
    const p = position(e);
    view.setPointerCapture(e.pointerId);
    points.set(e.pointerId, p);
    if (points.size === 2) {
      // 손가락을 하나 더 대면 진행 중이던 페이지 넘김을 취소합니다.
      swipe.cancel?.();
      lastTap = single = null;
      const center = pair();
      pinch = { span: center.span, scale, px: (center.x-x)/scale, py: (center.y-y)/scale };
      return;
    }
    single = { origin:p, x, y, start:performance.now(), tap:true, paging:scale === 1 };
    if (single.paging) swipe.start?.(e);
  });

  view.addEventListener('pointermove', e => {
    if (!points.has(e.pointerId)) return;
    const p = position(e);
    points.set(e.pointerId, p);
    if (pinch) {
      const center = pair();
      const s = clamp(pinch.scale * center.span / pinch.span, 1, 4);
      place(s, center.x - s*pinch.px, center.y - s*pinch.py);
    } else if (single) {
      if (gap(p, single.origin) > 6) single.tap = false;
      if (single.paging) swipe.move?.(e);
      else place(scale, single.x + p.x-single.origin.x, single.y + p.y-single.origin.y);
    }
  });

  function end(e) {
    if (!points.delete(e.pointerId)) return;
    if (pinch) {
      pinch = null;
      if (scale < 1.035) place(1, 0, 0);
      // 확대 중 한 손가락을 떼어도 남은 손가락은 이동만 담당합니다.
      single = { origin:points.values().next().value, x, y, tap:false, paging:false };
      return;
    }
    const gesture = single;
    single = null;
    if (!gesture) return;
    if (gesture.paging) swipe.end?.(e);
    const now = performance.now();
    if (e.type !== 'pointerup' || !gesture.tap || now - gesture.start > 340) {
      lastTap = null;
      return;
    }
    const p = position(e);
    if (lastTap && now-lastTap.time < 330 && gap(p, lastTap) < 28) {
      lastTap = null;
      zoomAt(scale > 1 ? 1 : 2, p);
    } else lastTap = { ...p, time:now };
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) view.addEventListener(type, end);

  view.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !getImage()) return;
    const steps = { ArrowLeft:[45,0], ArrowRight:[-45,0], ArrowUp:[0,45], ArrowDown:[0,-45] };
    if (scale > 1 && steps[e.key]) {
      const [dx,dy] = steps[e.key];
      place(scale, x+dx, y+dy);
    } else if (['+','=','-','0'].includes(e.key)) {
      const next = e.key === '0' ? 1 : scale * (e.key === '-' ? .8 : 1.25);
      zoomAt(next, { x:view.clientWidth / 2, y:view.clientHeight / 2 });
    } else return;
    e.preventDefault();
    e.stopPropagation();
  });
  window.addEventListener('resize', () => {
    if (view.clientWidth && (scale > 1 || points.size)) { swipe.cancel?.(); reset(); }
  });
  return { reset, active:() => points.size > 0 };
}

// 오시는 길 약도
(() => {
  const map = document.querySelector('img.map-illustration');
  const dialog = document.createElement('dialog');
  if (!map || !dialog.showModal || document.getElementById('venueMapDialog')) return;
  const style = document.createElement('style');
  style.textContent = `
    .venue-map-preview { position: relative; }
    .venue-map-open {
      position: absolute; inset: 0; width: 100%; height: 100%;
      padding: 0; border: 0; background: transparent; cursor: pointer;
    }
    html.venue-map-viewing, html.venue-map-viewing body { overflow: hidden; }
    #venueMapDialog {
      --vm-height: 94vh;
      position: fixed; inset: 0; margin: auto; padding: 0 7px 7px;
      width: min(94vw, 600px, calc((var(--vm-height) - 55px) * var(--vm-ratio) + 16px));
      max-width: 96vw; max-height: 98vh; box-sizing: border-box;
      border: 1px solid var(--line, #eadbdd); border-radius: 12px;
      background: #fff; box-shadow: 0 8px 26px rgb(74 45 57 / 14%);
      overflow: hidden; overscroll-behavior: contain;
    }
    @supports (height: 1dvh) {
      #venueMapDialog { --vm-height: 94dvh; }
    }
    #venueMapDialog::backdrop { background: rgb(249 240 244 / 55%); }
    #venueMapDialog button {
      display: block; margin-left: auto; width: 44px; height: 44px;
      padding: 0; border: 0; background: transparent; color: #98546b;
      font: 23px/1 sans-serif; touch-action: manipulation;
    }
    #venueMapDialog :focus-visible { outline: 2px solid #98546b; outline-offset: -2px; }
    #venueMapDialog .vm-view {
      position: relative; width: 100%; aspect-ratio: var(--vm-ratio); overflow: hidden;
      touch-action: none; overscroll-behavior: contain; border-radius: 5px;
      user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
    }
    #venueMapDialog .vm-view.is-zoomed { cursor: grab; }
    #venueMapDialog .vm-view.is-zoomed:active { cursor: grabbing; }
    #venueMapDialog .vm-view img {
      display: block; width: 100%; height: auto; transform-origin: 0 0;
      pointer-events: none; -webkit-user-drag: none;
    }
  `;
  document.head.append(style);

  const preview = document.createElement('div');
  preview.className = 'venue-map-preview';
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'venue-map-open';
  open.setAttribute('aria-label', '약도 크게 보기');
  open.setAttribute('aria-haspopup', 'dialog');
  open.setAttribute('aria-controls', 'venueMapDialog');
  (map.closest('a.map-zoom') || map).replaceWith(preview);
  preview.append(map, open);

  dialog.id = 'venueMapDialog';
  dialog.setAttribute('aria-label', '약도 크게 보기');
  dialog.innerHTML = `
    <button type="button" aria-label="약도 닫기" autofocus>×</button>
    <div class="vm-view" role="region" aria-label="약도. 두 손가락으로 확대하거나 두 번 누르세요." tabindex="0">
      <img draggable="false" alt="호암교수회관 약도">
    </div>`;
  document.body.append(dialog);
  const view = dialog.querySelector('.vm-view'), photo = view.querySelector('img');
  const zoom = bindInvitationZoom(view, () => photo);
  open.onclick = () => {
    if (!map.naturalWidth || dialog.open) return;
    photo.width = map.naturalWidth;
    photo.height = map.naturalHeight;
    const src = map.currentSrc || map.src;
    if (photo.src !== src) photo.src = src;
    dialog.style.setProperty('--vm-ratio', String(map.naturalWidth / map.naturalHeight));
    zoom.reset();
    dialog.showModal();
    document.documentElement.classList.add('venue-map-viewing');
  };
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right ||
        e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  };
  dialog.onclose = () => {
    zoom.reset();
    document.documentElement.classList.remove('venue-map-viewing');
    open.focus({ preventScroll: true });
  };
})();
