  import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
  import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
  import { getFirestore, doc, setDoc, getDoc, collection, getDocs, onSnapshot, addDoc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

  const firebaseConfig = {
    apiKey: "AIzaSyDmqJ19l7wfEcBqk8DujoArZ_7y0xenHjE",
    authDomain: "smash-bros-6893b.firebaseapp.com",
    projectId: "smash-bros-6893b",
    storageBucket: "smash-bros-6893b.firebasestorage.app",
    messagingSenderId: "371811478610",
    appId: "1:371811478610:web:912561db1c7995b76dc38b",
    measurementId: "G-M7GJ96FF42"
  };

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  window.firebaseAuth = auth;
  window.firebaseDb = db;
  window.currentUserData = null; // { uid, email, nickname }

  // ?꾩뿭 ?묎렐??紐⑤뱢 ?좊떦
  window.getDocs = getDocs;
  window.collection = collection;
  window.doc = doc;
  window.getDoc = getDoc;
  window.setDoc = setDoc;
  window.addDoc = addDoc;
  window.updateDoc = updateDoc;
  window.deleteDoc = deleteDoc;
  window.onSnapshot = onSnapshot;

  // Auth State Observer
  onAuthStateChanged(auth, async (user) => {
    const accountBtn = document.getElementById('btn-account-manage');
    if (user) {
      try {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.banned) {
            alert("?뺤???계정?낅땲??");
            await signOut(auth);
            return;
          }
          window.currentUserData = { uid: user.uid, email: user.email, ...data };
          if(accountBtn) accountBtn.innerText = "로그아웃"; 
        } else {
          window.currentUserData = { uid: user.uid, email: user.email, nickname: "이름없음" };
          if(accountBtn) accountBtn.innerText = "로그아웃"; 
        }
      } catch (e) {
        console.error("Failed to load user data", e);
        alert("초기화 실패: " + e.message);
      }
    } else {
      window.currentUserData = null;
      if(accountBtn) accountBtn.innerText = "로그아웃"; 
    }
  });

  window.doRegister = async (email, password, nickname) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      await setDoc(doc(db, "users", user.uid), {
        email: email,
        nickname: nickname,
        createdAt: new Date().toISOString(),
        stats: {
          totalDamageDealt: 0,
          totalDamageTaken: 0,
          stampAttacks: 0,
          stocksTaken: 0,
          stocksLost: 0,
          characterUsage: {
            mario: 0,
            ricardo: 0,
            miyako: 0,
            bella: 0
          }
        }
      });
      alert("?뚯썝媛???깃났!");
      return true;
    } catch (error) {
      alert("?뚯썝媛???ㅽ뙣: " + error.message);
      return false;
    }
  };

  window.doLogin = async (email, password) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      alert("로그인 성공!");
      return true;
    } catch (error) {
      alert("로그인 실패: " + error.message);
      return false;
    }
  };

  window.doLogout = async () => {
    try {
      await signOut(auth);
      alert("로그아웃 되었습니다.");
      return true;
    } catch (error) {
      alert("로그아웃 실패: " + error.message);
      return false;
    }
  };

  window.syncStatsToFirebase = async () => {
    if (!window.currentUserData || !window.matchStats) return;
    try {
      const uid = window.currentUserData.uid;
      const docRef = doc(db, "users", uid);
      const docSnap = await getDoc(docRef);
      
      let stats;
      if (docSnap.exists() && docSnap.data().stats) {
        stats = docSnap.data().stats;
      } else {
        stats = {
          totalDamageDealt: 0, totalDamageTaken: 0, stampAttacks: 0, stocksTaken: 0, stocksLost: 0, characterUsage: {}
        };
      }
      
      stats.achievements = stats.achievements || {};
      stats.gamesPlayed = stats.gamesPlayed || 0;
      stats.gamesWon = stats.gamesWon || 0;

      stats.totalDamageDealt += window.matchStats.totalDamageDealt;
      stats.totalDamageTaken += window.matchStats.totalDamageTaken;
      stats.stampAttacks += window.matchStats.stampAttacks;
      stats.stocksTaken += window.matchStats.stocksTaken;
      stats.stocksLost += window.matchStats.stocksLost;

      const char = window.matchStats.characterPlayed;
      if (!stats.characterUsage[char]) stats.characterUsage[char] = 0;
      stats.characterUsage[char] += 1;

      // Update games played and won
      stats.gamesPlayed += 1;
      
      const is1vs1 = window.matchStats.is1vs1;
      const matchWon = window.matchStats.matchWon;
      const died = window.matchStats.diedInMatch;

      if (matchWon) {
          stats.gamesWon += 1;
      }
      
      // Basic Achievements Check
      if (stats.gamesPlayed >= 5) stats.achievements.start5 = true;
      if (stats.gamesWon >= 5) stats.achievements.win5 = true;
      if (stats.stocksTaken >= 15) stats.achievements.kill15 = true;
      if (matchWon && !died) stats.achievements.killerAi = true;

      await setDoc(docRef, { 
        email: window.currentUserData.email,
        nickname: window.currentUserData.nickname,
        stats: stats 
      }, { merge: true });
      
      window.currentUserData.stats = stats;
      console.log("Stats synced to Firebase!");
    } catch (e) {
      console.error("Failed to sync stats", e);
    }
    window.matchStats = null;
  };
