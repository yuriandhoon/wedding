const letter = document.getElementById('letter');
const ranking = document.getElementById('ranking');
const form = letter.querySelector('form');
const { nickname, message } = form.elements;
const submit = form.querySelector('button');
const result = document.getElementById('result');
const backend = () => import('./firebase.js?v=5');
const seconds = ms => (Math.round(ms / 10) / 100).toFixed(2) + '초';
const status = dialog => dialog.querySelector('[role=status]');
let timeMs, pending, letterRows, saving = false;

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
  pending = fetchResult();
});

function fetchResult() {
  return load().then(rows => {
    const faster = rows.filter(row => !row.mine && row.timeMs < timeMs);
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
  if (!letter.open) letter.showModal();
  form.hidden = true;
  document.getElementById('letter-result').textContent = result.textContent;
  populate(letter, pending || fetchResult(), rows => {
    letterRows = rows;
    const mine = rows.find(row => row.mine);
    nickname.value = mine?.name || '';
    nickname.readOnly = !!mine;
    message.value = mine?.message || '';
    message.required = !!mine?.message;
    submit.textContent = mine ? '수정하기' : '마음 전하기';
    document.getElementById('letter-result').textContent = result.textContent;
    form.hidden = false;
  });
}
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
  if (saving) return;
  const close = letter.querySelector('.close');
  saving = close.disabled = submit.disabled = true;
  status(letter).textContent = '저장 중…';
  try {
    const saved = await (await backend()).save({ name, message: text, timeMs });
    letter.close();
    const rows = letterRows.filter(row => !row.mine);
    rows.push(saved);
    rows.sort((a, b) => a.timeMs - b.timeMs);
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
  list.replaceChildren();
  populate(ranking, savedRows ?? load(), rows => {
    if (savedRows) status(ranking).textContent = '저장했어요. 개인 최고 기록을 표시해요.';
    if (!rows.length) status(ranking).textContent = '첫 번째 완주의 주인공이 되어 보세요!';
    let rank;
    rows.forEach((row, i) => {
      if (!i || rows[i-1].timeMs !== row.timeMs) rank = i + 1;
      const item = document.createElement('li');
      const place = element('b', rank + '위');
      const medal = ['🥇','🥈','🥉'][rank-1];
      if (medal) {
        const icon = element('span', medal);
        icon.setAttribute('aria-hidden', 'true');
        place.prepend(icon);
      }
      place.append(element('small', seconds(row.timeMs)));
      const player = element('strong', row.name);
      if (row.mine) item.className = 'mine';
      item.append(place, player, element('span', row.message || '—'));
      list.append(item);
    });
    list.scrollTop = 0;
    if (savedRows) list.querySelector('.mine')?.scrollIntoView({ block: 'nearest' });
  });
}
document.getElementById('rankings').onclick = () => openRanking();
ranking.querySelector('.retry').onclick = () => openRanking();
