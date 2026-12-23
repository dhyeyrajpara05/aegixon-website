import { initializeApp } from "firebase/app";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut,
  setPersistence, browserSessionPersistence,
} from "firebase/auth";
import {
  getFirestore, collection, doc, writeBatch, serverTimestamp, getDocs, query, orderBy, limit, deleteDoc,
} from "firebase/firestore/lite";
import { firebaseConfig } from "./config.js";

let app, auth, db;

export function init() {
  if (app) return { auth, db };
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  // Session-only persistence: the sign-in ends when the tab is closed.
  setPersistence(auth, browserSessionPersistence).catch(() => {});
  db = getFirestore(app);
  return { auth, db };
}

export function watchUser(cb) {
  init();
  return onAuthStateChanged(auth, cb);
}

export async function googleSignIn() {
  init();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export function logout() {
  init();
  return signOut(auth);
}

// Writes the encrypted enquiry together with a per-user throttle marker in one
// atomic batch. firestore.rules reject the batch if the user sent one recently.
export async function submitInquiry(uid, sealed) {
  init();
  const ref = doc(collection(db, "inquiries"));
  const batch = writeBatch(db);
  batch.set(ref, { uid, createdAt: serverTimestamp(), ...sealed });
  batch.set(doc(db, "throttle", uid), { last: serverTimestamp() });
  await batch.commit();
  return ref.id;
}

export async function listInquiries(max = 200) {
  init();
  const snap = await getDocs(query(collection(db, "inquiries"), orderBy("createdAt", "desc"), limit(max)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function removeInquiry(id) {
  init();
  return deleteDoc(doc(db, "inquiries", id));
}
