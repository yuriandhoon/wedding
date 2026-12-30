import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore, collection, query, orderBy, limit, getDocs, doc, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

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

export async function entries(board) {
  const order = board === 'guestbook' ? orderBy('createdAt', 'desc') : orderBy('timeMs');
  const result = await getDocs(query(collection(db, board), order, limit(20)));
  return result.docs.map(entry => entry.data());
}

export async function save({ name, message, timeMs }) {
  const { getAuth, signInAnonymously } = await import(
    "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js"
  );
  const auth = getAuth(app);
  await auth.authStateReady();
  const user = auth.currentUser || (await signInAnonymously(auth)).user;
  const batch = writeBatch(db);
  const createdAt = serverTimestamp();
  if (message) {
    batch.set(doc(db, 'guestbook', user.uid), { name, message, createdAt });
  }
  batch.set(doc(db, 'rankings', user.uid), { name, timeMs, createdAt });
  await batch.commit();
}
