const record = document.getElementById('record');
let previousName = '';

record.addEventListener('click', () => {
  const timeMs = Number(record.dataset.timeMs);
  if (!Number.isInteger(timeMs) || timeMs <= 0) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'community';
  dialog.setAttribute('aria-labelledby', 'board-title');
  dialog.innerHTML = `
    <div class="board-head">
      <strong id="board-title">축하의 글</strong>
      <button type="button" autofocus>닫기</button>
    </div>
    <form>
      <b>완주 기록 · ${(timeMs / 1000).toFixed(3)}초</b>
      <input name="nickname" aria-label="닉네임" placeholder="닉네임 (20자 이내)" maxlength="20" required>
      <textarea name="message" aria-label="축하의 글" rows="3" maxlength="300" placeholder="두 사람에게 축하의 글을 남겨 주세요 (300자 이내)"></textarea>
      <small>닉네임과 글, 기록은 공개돼요. 글은 한 번만 남길 수 있어요. 이미 남겼다면 글을 비우고 새 기록만 등록해 주세요.</small>
      <button type="submit">축하 글과 기록 등록하기</button>
    </form>
    <div role="status"></div>
    <strong>완주 순위 · 상위 20명</strong>
    <ol></ol>
    <strong>최근 축하 글</strong>
    <ul></ul>`;
  const form = dialog.querySelector('form');
  const status = dialog.querySelector('[role=status]');
  const submit = form.querySelector('button');
  form.elements.nickname.value = previousName;
  function updateLabel() {
    submit.textContent = form.elements.message.value.trim() ? '축하 글과 기록 등록하기' : '기록만 등록하기';
  }
  form.elements.message.oninput = updateLabel;
  updateLabel();
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();

  const backend = import('./firebase.js');
  async function refresh(board, selector) {
    const list = dialog.querySelector(selector);
    list.textContent = '불러오는 중…';
    try {
      const rows = await (await backend).entries(board);
      list.replaceChildren();
      if (!rows.length) list.textContent = '아직 등록된 내용이 없어요.';
      for (const row of rows) {
        const item = document.createElement('li');
        const name = document.createElement('b');
        name.textContent = row.name;
        item.append(name, board === 'guestbook' ? '\n' + row.message : '　' + (row.timeMs / 1000).toFixed(3) + '초');
        list.append(item);
      }
    } catch (error) {
      console.warn(error);
      list.textContent = '목록을 불러오지 못했어요. 잠시 후 다시 열어 주세요.';
    }
  }
  const refreshAll = () => Promise.all([refresh('rankings', 'ol'), refresh('guestbook', 'ul')]);
  const initial = refreshAll();
  form.onsubmit = async event => {
    event.preventDefault();
    const name = form.elements.nickname.value.trim();
    const message = form.elements.message.value.trim();
    if (!name) {
      status.textContent = '닉네임을 입력해 주세요.';
      return;
    }
    submit.disabled = true;
    status.textContent = '저장 중…';
    try {
      await (await backend).save({ name, message, timeMs });
      previousName = name;
      form.remove();
      status.textContent = message ? '축하 글과 기록을 등록했어요!' : '기록을 등록했어요!';
      await initial;
      await refreshAll();
    } catch (error) {
      console.warn(error);
      submit.disabled = false;
      status.textContent = error.code === 'permission-denied'
        ? '저장되지 않았어요. 글은 한 번만, 기록은 이전보다 빠를 때만 등록할 수 있어요.'
        : '저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요.';
    }
  };
});
