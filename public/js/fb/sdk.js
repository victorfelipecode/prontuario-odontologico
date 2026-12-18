// Único lugar que fixa a versão do SDK Firebase (13.5.1, a mesma do package.json).
// Os especificadores precisam ser literais, por isso a versão se repete nas 3 linhas.
export {
  initializeApp, getApp, getApps, deleteApp,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
export {
  initializeAuth, browserLocalPersistence, inMemoryPersistence, signInWithEmailAndPassword, signOut,
  onAuthStateChanged, connectAuthEmulator, createUserWithEmailAndPassword, deleteUser,
  sendPasswordResetEmail,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
export {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator,
  doc, getDoc, getDocFromCache, setDoc, writeBatch, collection, query, orderBy, limit, getDocs,
  serverTimestamp, onSnapshot, updateDoc, terminate, clearIndexedDbPersistence,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
