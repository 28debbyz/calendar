// The only file that talks to Firebase. app.js uses what connect() returns.
import * as fb from './vendor/firebase.js';

export function connect(config) {
  const app = fb.initializeApp(config);
  const auth = fb.initializeAuth(app, { persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence] });
  const store = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
  const opts = { includeMetadataChanges: true };
  return {
    db: {
      doc(path) {
        const ref = fb.doc(store, path);
        return {
          get: () => fb.getDoc(ref),
          set: data => fb.setDoc(ref, data),
          delete: () => fb.deleteDoc(ref),
          onSnapshot: (next, error) => fb.onSnapshot(ref, opts, next, error)
        };
      },
      collection(path) {
        return { onSnapshot: (next, error) => fb.onSnapshot(fb.collection(store, path), opts, next, error) };
      }
    },
    auth: {
      onChange: fn => fb.onAuthStateChanged(auth, fn),
      signUp: (email, password) => fb.createUserWithEmailAndPassword(auth, email, password),
      signIn: (email, password) => fb.signInWithEmailAndPassword(auth, email, password),
      signOut: () => fb.signOut(auth),
      reset: email => fb.sendPasswordResetEmail(auth, email)
    }
  };
}
