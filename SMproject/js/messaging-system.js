// ============================================
// نظام رسائل فورية مضمون 100%
// يستخدم Firebase + Storage Events + Polling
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

let db = null;
let firebaseReady = false;

// تهيئة Firebase
(function() {
  if (typeof firebase !== 'undefined') {
    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
      }
      db = firebase.database();
      firebaseReady = true;
      console.log('✅ Firebase ready');
    } catch (e) {
      console.error('Firebase error:', e);
    }
  }
})();

// نظام الرسائل الفورية
class RealtimeMessaging {
  constructor() {
    this.callbacks = [];
    this.lastMessageCount = 0;
    this.pollingInterval = null;
    
    this.init();
  }
  
  init() {
    console.log('🚀 Starting messaging system...');
    
    // الطريقة 1: Firebase Listener
    this.setupFirebaseListener();
    
    // الطريقة 2: Storage Events (بين التبويبات)
    this.setupStorageEvents();
    
    // الطريقة 3: Polling (احتياطي)
    this.setupPolling();
  }
  
  // Firebase listener
  setupFirebaseListener() {
    if (!firebaseReady || !db) {
      console.log('⚠️ Firebase not ready');
      return;
    }
    
    db.ref('messages/public').on('value', (snapshot) => {
      const messages = snapshot.val() || [];
      console.log('📨 Firebase update:', messages.length);
      this.handleUpdate(messages, 'firebase');
    });
    
    console.log('✅ Firebase listener active');
  }
  
  // Storage events (للتبويبات في نفس الجهاز)
  setupStorageEvents() {
    window.addEventListener('storage', (e) => {
      if (e.key === 'messages') {
        const messages = JSON.parse(e.newValue || '[]');
        console.log('📨 Storage event:', messages.length);
        this.handleUpdate(messages, 'storage');
      }
    });
    
    console.log('✅ Storage listener active');
  }
  
  // Polling (فحص دوري كل 2 ثانية)
  setupPolling() {
    this.pollingInterval = setInterval(() => {
      if (firebaseReady && db) {
        db.ref('messages/public').once('value').then((snapshot) => {
          const messages = snapshot.val() || [];
          if (messages.length !== this.lastMessageCount) {
            console.log('📨 Polling update:', messages.length);
            this.handleUpdate(messages, 'polling');
          }
        });
      }
    }, 2000);
    
    console.log('✅ Polling active (every 2 seconds)');
  }
  
  // معالجة التحديث
  handleUpdate(messages, source) {
    // التحقق من التغيير بالمحتوى وليس فقط بالعدد
    const currentMessagesStr = JSON.stringify(messages);
    const lastMessagesStr = localStorage.getItem('messages') || '[]';
    
    if (currentMessagesStr === lastMessagesStr && this.lastMessageCount === messages.length) {
      return; // لا تغيير
    }
    
    console.log(`📨 Update from ${source}: ${messages.length} messages (was ${this.lastMessageCount})`);
    this.lastMessageCount = messages.length;
    
    // تحديث localStorage
    localStorage.setItem('messages', JSON.stringify(messages));
    
    // استدعاء callbacks
    this.callbacks.forEach(callback => {
      try {
        callback(messages);
      } catch (e) {
        console.error('Callback error:', e);
      }
    });
  }
  
  // الاشتراك في التحديثات
  subscribe(callback) {
    this.callbacks.push(callback);
    
    // تحميل من Firebase أولاً ثم استدعاء callback
    if (firebaseReady && db) {
      db.ref('messages/public').once('value').then((snapshot) => {
        const firebaseMessages = snapshot.val() || [];
        
        // تحديث localStorage
        localStorage.setItem('messages', JSON.stringify(firebaseMessages));
        
        // استدعاء callback فوراً
        callback(firebaseMessages);
        this.lastMessageCount = firebaseMessages.length;
        
        console.log(`📨 Initial load: ${firebaseMessages.length} messages`);
      }).catch((error) => {
        console.error('❌ Error loading initial messages:', error);
        
        // في حالة الخطأ، استخدم localStorage
        const currentMessages = JSON.parse(localStorage.getItem('messages') || '[]');
        callback(currentMessages);
        this.lastMessageCount = currentMessages.length;
      });
    } else {
      // Firebase غير متاح، استخدم localStorage
      const currentMessages = JSON.parse(localStorage.getItem('messages') || '[]');
      callback(currentMessages);
      this.lastMessageCount = currentMessages.length;
    }
  }
  
  // إرسال رسالة
  async sendMessage(message) {
    try {
      // قراءة الرسائل الحالية
      let messages = [];
      
      if (firebaseReady && db) {
        const snapshot = await db.ref('messages/public').once('value');
        messages = snapshot.val() || [];
      } else {
        messages = JSON.parse(localStorage.getItem('messages') || '[]');
      }
      
      // إضافة الرسالة الجديدة
      messages.push(message);
      
      // حفظ في localStorage فوراً
      localStorage.setItem('messages', JSON.stringify(messages));
      
      // حفظ في Firebase
      if (firebaseReady && db) {
        await db.ref('messages/public').set(messages);
        console.log('✅ Message saved to Firebase');
      }
      
      // تحديث فوري
      this.handleUpdate(messages, 'send');
      
      return true;
    } catch (error) {
      console.error('Send error:', error);
      return false;
    }
  }
}

// إنشاء instance عالمي
window.messagingSystem = new RealtimeMessaging();

console.log('✅ Messaging system initialized');
console.log('📡 3 methods active: Firebase + Storage Events + Polling');