// ============================================
// Firebase Real-time System - نظام بسيط ومضمون
// ============================================

const firebaseConfig = {
  apiKey: "AIzaSyDMIz5uRTazJwoQelQ9OgFcZT93ojGJkSU",
  authDomain: "nacer-8de42.firebaseapp.com",
  databaseURL: "https://nacer-8de42-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "nacer-8de42",
  storageBucket: "nacer-8de42.firebasestorage.app",
  messagingSenderId: "459608024142",
  appId: "1:459608024142:web:608687498862fd99f94f1f",
};

// متغيرات عامة
window.firebaseDB = null;
window.firebaseActive = false;

// تهيئة Firebase
(function initFirebase() {
  if (typeof firebase === 'undefined') {
    console.error('❌ Firebase SDK not loaded');
    return;
  }
  
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    
    window.firebaseDB = firebase.database();
    window.firebaseActive = true;
    
    console.log('✅ Firebase READY');
    console.log('🔗 Database:', firebaseConfig.databaseURL);
    
    // إطلاق حدث جاهزية
    window.dispatchEvent(new CustomEvent('firebaseReady', { 
      detail: { database: window.firebaseDB } 
    }));
    
  } catch (error) {
    console.error('❌ Firebase init error:', error);
  }
})();

// دالة بسيطة للاستماع للرسائل العامة
function startListeningToMessages(callback) {
  if (!window.firebaseActive || !window.firebaseDB) {
    console.error('❌ Firebase not ready');
    return null;
  }
  
  const ref = window.firebaseDB.ref('messages/public');
  
  // إزالة أي listener سابق
  ref.off('value');
  
  // إضافة listener جديد
  ref.on('value', (snapshot) => {
    const messages = snapshot.val() || [];
    console.log(`📨 Firebase update: ${messages.length} messages`);
    
    if (callback) {
      callback(messages);
    }
  }, (error) => {
    console.error('❌ Listener error:', error);
  });
  
  console.log('🎧 Listener ACTIVE');
  return ref;
}

// دالة بسيطة لحفظ الرسائل
function saveMessagesToFirebase(messages) {
  if (!window.firebaseActive || !window.firebaseDB) {
    console.log('⚠️ Firebase not active, saving to localStorage only');
    return;
  }
  
  window.firebaseDB.ref('messages/public')
    .set(messages)
    .then(() => console.log('💾 Saved to Firebase'))
    .catch((error) => console.error('❌ Save error:', error));
}

// تصدير الدوال
window.startListeningToMessages = startListeningToMessages;
window.saveMessagesToFirebase = saveMessagesToFirebase;