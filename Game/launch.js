// Only the Yuri invitation loads this script. The actual game loads on demand.
(() => {
  'use strict';
  const link = document.getElementById('yuriGame');
  if (!link || typeof HTMLDialogElement === 'undefined' ||
      !HTMLDialogElement.prototype.showModal) return;

  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', '결혼합니다 미니게임');
  dialog.id = 'yuriGameDialog';
  dialog.style.cssText = `
    position:fixed; inset:0; margin:0; padding:0; width:100%; height:100%;
    max-width:none; max-height:none; border:none; overflow:hidden;
    background:#fff9eb; color:#774239; overscroll-behavior:none;`;
  const box = document.createElement('div');
  box.style.cssText = `
    box-sizing:border-box; display:flex; flex-direction:column;
    width:100%; height:100%; padding:env(safe-area-inset-top)
    env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);`;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '청첩장으로 돌아가기';
  close.style.cssText = `
    flex:0 0 46px; margin:0 auto; padding:0 22px; color:inherit;
    font:500 14px "Noto Serif KR",serif; border:0; background:none;
    text-decoration:underline; text-underline-offset:4px; cursor:pointer;`;
  box.append(close);
  dialog.append(box);
  document.body.append(dialog);
  link.setAttribute('aria-controls', dialog.id);
  link.setAttribute('aria-haspopup', 'dialog');

  let frame, audio, priorOverflow, pushed = false;
  function finish(fromHistory = false) {
    if (!frame) return;
    const goBack = !fromHistory && pushed && history.state?.yuriGame;
    pushed = false;
    if (dialog.open) dialog.close();
    frame.remove();
    frame = null;
    if (audio && audio.state !== 'closed') audio.close().catch(() => {});
    audio = null;
    document.documentElement.style.overflow = priorOverflow;
    link.focus({preventScroll:true});
    if (goBack) history.back();
  }
  close.onclick = () => finish();
  dialog.addEventListener('cancel', e => { e.preventDefault(); finish(); });
  window.addEventListener('popstate', () => finish(true));
  window.addEventListener('pagehide', () => finish(true));

  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (frame) return;
    frame = document.createElement('iframe');
    frame.title = '결혼합니다';
    frame.allow = 'autoplay';
    frame.style.cssText = 'width:100%;flex:1 1 0;height:0;min-height:0;border:0;display:block;';
    priorOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    // Keep audio activation in the original tap, even on a slow connection.
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      audio = new Audio();
      audio.resume().catch(() => {});
      frame.gardenAudio = audio;
    } catch { /* The game can also start its own audio on the next tap. */ }
    frame.exitGarden = () => finish();
    frame.src = link.href;
    box.prepend(frame);
    dialog.showModal();
    close.focus({preventScroll:true});
    try {
      history.pushState({...history.state, yuriGame:true}, '', location.href);
      pushed = true;
    } catch { /* The return button works without the History API. */ }
  });
})();
