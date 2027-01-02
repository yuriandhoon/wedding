const letter = document.getElementById('letter');
const ranking = document.getElementById('ranking');
const form = letter.querySelector('form');
const { nickname, message } = form.elements;
const submit = form.querySelector('button');
const result = document.getElementById('result');
const backend = () => import('./firebase.js?v=6');
const seconds = ms => (Math.round(ms / 10) / 100).toFixed(2) + '초';
const status = dialog => dialog.querySelector('[role=status]');
const writeNote = document.getElementById('write-note');
const letterResult = document.getElementById('letter-result');
let timeMs, pending, letterRows, rankingRows, letterTime, saving = false;

// Warm up Firebase without reading the guestbook or blocking the game.
backend().then(api => api.session()).catch(error => console.warn('Firebase 준비 실패', error));

for (const dialog of [letter, ranking]) {
  dialog.querySelector('.close').onclick = () => dialog.close();
}

function load() {
  return backend().then(api => api.leaderboard());
}

document.addEventListener('finish', event => {
  timeMs = event.detail;
  result.textContent = seconds(timeMs);
  pending = fetchResult();
});

function fetchResult() {
  return load().then(rows => {
    const faster = rows.filter(row => !row.mine && row.timeMs != null && row.timeMs < timeMs);
    result.textContent = (faster.length + 1) + '위 · ' + seconds(timeMs);
    return rows;
  }).catch(error => {
    console.warn(error);
    pending = null;
    return null;
  });
}

async function populate(dialog, request, render) {
  const retry = dialog.querySelector('.retry');
  retry.hidden = true;
  status(dialog).textContent = '불러오는 중…';
  const token = dialog.request = {};
  try {
    const rows = await request;
    if (token !== dialog.request) return;
    if (!rows) throw new Error('기록 조회 실패');
    status(dialog).textContent = '';
    render(rows);
  } catch (error) {
    if (token !== dialog.request) return;
    console.warn(error);
    status(dialog).textContent = '기록을 불러오지 못했어요.';
    retry.hidden = false;
  }
}

function openLetter() {
  const noteOnly = ranking.open;
  letterTime = noteOnly ? undefined : timeMs;
  letterResult.hidden = noteOnly;
  if (!letter.open) letter.showModal();
  form.hidden = true;
  letterResult.textContent = noteOnly ? '' : result.textContent;
  populate(letter, noteOnly ? rankingRows : pending || fetchResult(), rows => {
    letterRows = rows;
    const mine = rows.find(row => row.mine);
    nickname.value = mine?.name || '';
    nickname.readOnly = !!mine;
    message.value = mine?.message || '';
    message.required = noteOnly || !!mine?.message;
    submit.textContent = mine?.message ? '수정하기' : '마음 전하기';
    letterResult.textContent = noteOnly ? '' : result.textContent;
    form.hidden = false;
  });
}
writeNote.onclick = openLetter;
document.getElementById('record').onclick = openLetter;
letter.querySelector('.retry').onclick = openLetter;
letter.oncancel = event => { if (saving) event.preventDefault(); };

form.onsubmit = async event => {
  event.preventDefault();
  const name = nickname.value.trim();
  const text = message.value.trim();
  if (!name || (message.required && !text)) {
    status(letter).textContent = !name ? '이름을 입력해 주세요.' : '축하의 글을 입력해 주세요.';
    return;
  }
  if (!nickname.readOnly && name.length > nickname.maxLength) {
    status(letter).textContent = `이름은 최대 ${nickname.maxLength}자까지 입력할 수 있어요.`;
    return;
  }
  if (text.length > message.maxLength && (letterTime == null || text !== letterRows.find(row => row.mine)?.message)) {
    status(letter).textContent = `축하의 글을 ${message.maxLength}자 이내로 줄여 주세요.`;
    return;
  }
  if (saving) return;
  const close = letter.querySelector('.close');
  saving = close.disabled = submit.disabled = true;
  status(letter).textContent = '';
  try {
    const saved = await (await backend()).save({ name, message: text, timeMs: letterTime });
    letter.close();
    const rows = letterRows.slice();
    const index = rows.findIndex(row => row.mine);
    if (index < 0) rows.push(saved);
    else rows[index] = saved;
    rows.sort((a, b) => (a.timeMs ?? Infinity) - (b.timeMs ?? Infinity));
    openRanking(rows);
  } catch (error) {
    console.warn(error);
    status(letter).textContent = '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
  } finally {
    saving = close.disabled = submit.disabled = false;
  }
};

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function openRanking(savedRows) {
  if (!ranking.open) ranking.showModal();
  const list = ranking.querySelector('ol');
  writeNote.disabled = true;
  list.replaceChildren();
  populate(ranking, savedRows ?? load(), rows => {
    rankingRows = rows;
    writeNote.disabled = false;
    writeNote.textContent = rows.some(row => row.mine && row.message) ? '방명록 수정하기' : '방명록 남기기';
    if (!rows.length) status(ranking).textContent = '첫 번째 축하의 글을 남겨 주세요!';
    let rank;
    rows.forEach((row, i) => {
      const item = document.createElement('li');
      const author = document.createElement('div');
      author.append(element('strong', row.name));
      if (row.timeMs != null) {
        if (!i || rows[i-1].timeMs !== row.timeMs) rank = i + 1;
        const place = element('b', rank + '위 · ' + seconds(row.timeMs));
        const medal = ['🥇','🥈','🥉'][rank-1];
        if (medal) place.prepend(element('span', medal));
        author.append(place);
      }
      if (row.mine) item.className = 'mine';
      item.append(author, element('p', row.message || '—'));
      list.append(item);
    });
    list.scrollTop = 0;
    if (savedRows) list.querySelector('.mine')?.scrollIntoView({ block: 'nearest' });
  });
}
document.getElementById('rankings').onclick = () => openRanking();
ranking.querySelector('.retry').onclick = () => openRanking();
