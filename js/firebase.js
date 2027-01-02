import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore, collection, query, orderBy, limit, getDocsFromServer, startAfter, doc, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const app = initializeApp({
  apiKey: "AIzaSyBHbgSLLR-vsmQbJddBRRCskVVKrr0ERcc",
  authDomain: "wedding-eb724.firebaseapp.com",
  projectId: "wedding-eb724",
  storageBucket: "wedding-eb724.firebasestorage.app",
  messagingSenderId: "763819704093",
  appId: "1:763819704093:web:bdcea4e51d53e1de306bf4",
  measurementId: "G-6TFG6333HX"
});

export const db = getFirestore(app);

// Keep visit statistics separate from public Firestore entries.
async function startAnalytics() {
  const { isSupported, getAnalytics } = await import(
    "https://www.gstatic.com/firebasejs/11.10.0/firebase-analytics.js"
  );
  if (await isSupported()) getAnalytics(app);
}

if (window.top === window && location.hostname === "yuriandhoon.github.io") {
  startAnalytics().catch(error => console.warn("방문 통계 초기화 실패", error));
}

// Read all pages under the existing per-query limit, including tied scores.
async function entries(board, field) {
  const rows = new Map();
  let cursor;
  do {
    const constraints = [orderBy(field), limit(20)];
    if (cursor) constraints.push(startAfter(cursor));
    const page = await getDocsFromServer(query(collection(db, board), ...constraints));
    for (const entry of page.docs) rows.set(entry.id, entry.data());
    if (page.size < 20) break;
    cursor = page.docs.at(-1);
  } while (cursor);
  return rows;
}

export async function session() {
  const { getAuth, signInAnonymously } = await import(
    "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js"
  );
  const auth = getAuth(app);
  await auth.authStateReady();
  return { auth, signInAnonymously };
}

export async function leaderboard() {
  const [scores, notes, { auth }] = await Promise.all([
    entries('rankings', 'timeMs'), entries('guestbook', 'createdAt'), session()
  ]);
  const rows = Array.from(scores, ([id, score]) => ({
    ...score, mine: id === auth.currentUser?.uid, message: notes.get(id)?.message || ''
  }));
  for (const [id, note] of notes) {
    if (!scores.has(id)) rows.push({ name: note.name, message: note.message, mine: id === auth.currentUser?.uid });
  }
  return rows;
}

export async function save({ name, message, timeMs }) {
  const { auth, signInAnonymously } = await session();
  const user = auth.currentUser || (await signInAnonymously(auth)).user;
  const score = doc(db, 'rankings', user.uid);
  const note = doc(db, 'guestbook', user.uid);
  return runTransaction(db, async transaction => {
    const best = (await transaction.get(score)).data();
    const previous = (await transaction.get(note)).data();
    const now = serverTimestamp();
    const text = message || previous?.message || '';
    if (!previous && text) {
      transaction.set(note, { name, message: text, createdAt: now });
    } else if (previous && (name !== previous.name || text !== previous.message)) {
      const history = doc(collection(note, 'history'));
      transaction.set(history, {
        name: previous.name, message: previous.message, archivedAt: now
      });
      transaction.update(note, { name, message: text, updatedAt: now, historyId: history.id });
    }

    const improved = timeMs != null && (!best || timeMs < best.timeMs);
    if (improved) {
      transaction.set(score, { name, timeMs, createdAt: now });
    } else if (best && name !== best.name) {
      transaction.update(score, { name });
    }
    return { mine: true, name, timeMs: improved ? timeMs : best?.timeMs, message: text };
  });
}
