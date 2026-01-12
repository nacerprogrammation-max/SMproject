// ============================================
// Firebase Integration for Real-time Messaging
// ============================================

// تكوين Firebase - استبدل هذه القيم بقيمك من Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyDMIz5uRTazJwoQelQ9OgFcZT93ojGJkSU",
  authDomain: "nacer-8de42.firebaseapp.com",
  databaseURL: "https://nacer-8de42-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "nacer-8de42",
  storageBucket: "nacer-8de42.firebasestorage.app",
  messagingSenderId: "459608024142",
  appId: "1:459608024142:web:608687498862fd99f94f1f",
};

// تهيئة Firebase
let database = null;
let isFirebaseEnabled = false;
let initializationAttempts = 0;
const MAX_ATTEMPTS = 3;

function initializeFirebase() {
  initializationAttempts++;
  
  try {
    // تحقق إذا كان Firebase متاحاً
    if (typeof firebase === 'undefined') {
      if (initializationAttempts < MAX_ATTEMPTS) {
        console.log(`⏳ Firebase SDK not ready yet, retry ${initializationAttempts}/${MAX_ATTEMPTS}`);
        setTimeout(initializeFirebase, 200);
        return false;
      }
      console.log('❌ Firebase SDK not loaded after retries. Using localStorage only.');
      return false;
    }
    
    // تحقق من صحة التكوين
    if (firebaseConfig.apiKey === "YOUR_API_KEY_HERE") {
      console.log('❌ Firebase not configured.');
      return false;
    }
    
    // تهيئة Firebase
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
      console.log('🔥 Firebase app initialized');
    }
    
    database = firebase.database();
    isFirebaseEnabled = true;
    
    console.log('✅ Firebase initialized successfully!');
    console.log('📡 Real-time messaging is now enabled');
    console.log('🎯 Database URL:', firebaseConfig.databaseURL);
    
    // تحميل البيانات الأولية
    loadInitialDataFromFirebase();
    
    // تفعيل listeners فوراً
    window.firebaseDatabase = database;
    window.isFirebaseReady = true;
    
    return true;
  } catch (error) {
    console.error('❌ Firebase initialization error:', error);
    console.log('Falling back to localStorage only.');
    return false;
  }
}

// تحميل البيانات الأولية من Firebase
function loadInitialDataFromFirebase() {
  if (!isFirebaseEnabled) return;
  
  console.log('🔄 Loading initial data from Firebase...');
  
  // تحميل الرسائل العامة
  database.ref('messages/public').once('value').then((snapshot) => {
    const firebaseMessages = snapshot.val();
    if (firebaseMessages && firebaseMessages.length > 0) {
      localStorage.setItem("messages", JSON.stringify(firebaseMessages));
      console.log('✅ Loaded public messages from Firebase:', firebaseMessages.length);
    }
  }).catch((error) => {
    console.error('❌ Error loading public messages:', error);
    showFirebaseErrorAlert();
  });
  
  // تحميل الرسائل الخاصة
  database.ref('messages/private').once('value').then((snapshot) => {
    const firebasePrivateMessages = snapshot.val();
    if (firebasePrivateMessages) {
      localStorage.setItem("privateMessages", JSON.stringify(firebasePrivateMessages));
      console.log('✅ Loaded private messages from Firebase');
    }
  }).catch((error) => {
    console.error('Error loading private messages:', error);
  });
  
  // تحميل رسائل المجموعات
  database.ref('messages/group').once('value').then((snapshot) => {
    const firebaseGroupMessages = snapshot.val();
    if (firebaseGroupMessages) {
      localStorage.setItem("groupMessages", JSON.stringify(firebaseGroupMessages));
      console.log('✅ Loaded group messages from Firebase');
    }
  }).catch((error) => {
    console.error('Error loading group messages:', error);
  });
  
  // تحميل طلبات الصداقة
  database.ref('friendRequests').once('value').then((snapshot) => {
    const firebaseFriendRequests = snapshot.val();
    if (firebaseFriendRequests) {
      localStorage.setItem("friendRequests", JSON.stringify(firebaseFriendRequests));
      console.log('✅ Loaded friend requests from Firebase');
    }
  }).catch((error) => {
    console.error('Error loading friend requests:', error);
  });
  
  // تحميل قائمة الأصدقاء
  database.ref('friends').once('value').then((snapshot) => {
    const firebaseFriends = snapshot.val();
    if (firebaseFriends) {
      localStorage.setItem("friends", JSON.stringify(firebaseFriends));
      console.log('✅ Loaded friends from Firebase');
    }
  }).catch((error) => {
    console.error('Error loading friends:', error);
  });
  
  // تحميل المجموعات
  database.ref('groupChats').once('value').then((snapshot) => {
    const firebaseGroupChats = snapshot.val();
    if (firebaseGroupChats) {
      localStorage.setItem("groupChats", JSON.stringify(firebaseGroupChats));
      console.log('✅ Loaded group chats from Firebase');
    }
  }).catch((error) => {
    console.error('Error loading group chats:', error);
  });
  
  // تحميل بيانات المستخدمين (مهم جداً للصور والبروفايلات)
  database.ref('users').once('value').then((snapshot) => {
    const firebaseUsers = snapshot.val();
    if (firebaseUsers) {
      localStorage.setItem("users", JSON.stringify(firebaseUsers));
      console.log('✅ Loaded users data from Firebase (including profile pictures)');
    }
  }).catch((error) => {
    console.error('Error loading users:', error);
  });
}

// دوال لحفظ واسترجاع البيانات من Firebase

// حفظ الرسائل العامة
function saveMessagesToFirebase(messages) {
  if (!isFirebaseEnabled) return;
  
  try {
    // استخدام set بدلاً من update لضمان التحديث الفوري
    database.ref('messages/public').set(messages)
      .then(() => {
        console.log('💾 Saved public messages to Firebase - INSTANT UPDATE');
      })
      .catch((error) => {
        console.error('Error saving public messages:', error);
      });
  } catch (error) {
    console.error('Error saving public messages:', error);
  }
}

// حفظ الرسائل الخاصة
function savePrivateMessagesToFirebase(privateMessages) {
  if (!isFirebaseEnabled) return;
  
  try {
    database.ref('messages/private').set(privateMessages);
    console.log('💾 Saved private messages to Firebase');
  } catch (error) {
    console.error('Error saving private messages:', error);
  }
}

// حفظ رسائل المجموعات
function saveGroupMessagesToFirebase(groupMessages) {
  if (!isFirebaseEnabled) return;
  
  try {
    database.ref('messages/group').set(groupMessages);
    console.log('💾 Saved group messages to Firebase');
  } catch (error) {
    console.error('Error saving group messages:', error);
  }
}

// حفظ طلبات الصداقة
function saveFriendRequestsToFirebase(friendRequests) {
  if (!isFirebaseEnabled) return;
  
  try {
    database.ref('friendRequests').set(friendRequests);
    console.log('💾 Saved friend requests to Firebase');
  } catch (error) {
    console.error('Error saving friend requests:', error);
  }
}

// حفظ قائمة الأصدقاء
function saveFriendsToFirebase(friends) {
  if (!isFirebaseEnabled) return;
  
  try {
    database.ref('friends').set(friends);
    console.log('💾 Saved friends to Firebase');
  } catch (error) {
    console.error('Error saving friends:', error);
  }
}

// حفظ المجموعات
function saveGroupChatsToFirebase(groupChats) {
  if (!isFirebaseEnabled) return;
  
  try {
    database.ref('groupChats').set(groupChats);
    console.log('💾 Saved group chats to Firebase');
  } catch (error) {
    console.error('Error saving group chats:', error);
  }
}

// حفظ بيانات المستخدمين (مهم للصور والبروفايلات)
function saveUsersToFirebase(users) {
  if (!isFirebaseEnabled) return;
  
  try {
    database.ref('users').set(users);
    console.log('💾 Saved users data to Firebase (including profile pictures)');
  } catch (error) {
    console.error('Error saving users:', error);
  }
}

// الاستماع للتحديثات الفورية من Firebase

function listenToPublicMessages(callback) {
  if (!isFirebaseEnabled || !database) {
    console.log('⚠️ Cannot attach listener - Firebase not ready');
    return null;
  }
  
  try {
    const messagesRef = database.ref('messages/public');
    
    // إزالة أي listeners سابقة
    messagesRef.off('value');
    
    // إضافة listener جديد
    const listener = messagesRef.on('value', 
      (snapshot) => {
        const messages = snapshot.val() || [];
        const timestamp = new Date().toLocaleTimeString('ar-SA');
        console.log(`📨 [${timestamp}] FIREBASE UPDATE: ${messages.length} messages`);
        
        if (typeof callback === 'function') {
          callback(messages);
        }
      }, 
      (error) => {
        console.error('❌ Firebase listener error:', error);
      }
    );
    
    console.log('🎧 ✅ Public messages listener ATTACHED and ACTIVE');
    return listener;
    
  } catch (error) {
    console.error('❌ Error attaching listener:', error);
    return null;
  }
}

function listenToPrivateMessages(callback) {
  if (!isFirebaseEnabled) return;
  
  database.ref('messages/private').on('value', (snapshot) => {
    const privateMessages = snapshot.val() || {};
    console.log('📨 Received private messages update from Firebase');
    
    if (typeof callback === 'function') {
      callback(privateMessages);
    }
  }, (error) => {
    console.error('❌ Error listening to private messages:', error);
  });
  
  console.log('🎧 Real-time listener for private messages is now active');
}

function listenToGroupMessages(callback) {
  if (!isFirebaseEnabled) return;
  
  database.ref('messages/group').on('value', (snapshot) => {
    const groupMessages = snapshot.val() || {};
    console.log('📨 Received group messages update from Firebase');
    
    if (typeof callback === 'function') {
      callback(groupMessages);
    }
  }, (error) => {
    console.error('❌ Error listening to group messages:', error);
  });
  
  console.log('🎧 Real-time listener for group messages is now active');
}

function listenToFriendRequests(callback) {
  if (!isFirebaseEnabled) return;
  
  database.ref('friendRequests').on('value', (snapshot) => {
    const friendRequests = snapshot.val() || [];
    console.log('📨 Received friend requests update from Firebase');
    callback(friendRequests);
  });
}

function listenToFriends(callback) {
  if (!isFirebaseEnabled) return;
  
  database.ref('friends').on('value', (snapshot) => {
    const friends = snapshot.val() || [];
    console.log('📨 Received friends update from Firebase');
    callback(friends);
  });
}

function listenToGroupChats(callback) {
  if (!isFirebaseEnabled) return;
  
  database.ref('groupChats').on('value', (snapshot) => {
    const groupChats = snapshot.val() || [];
    console.log('📨 Received group chats update from Firebase');
    callback(groupChats);
  });
}

// الاستماع لتحديثات بيانات المستخدمين (للصور والبروفايلات)
function listenToUsers(callback) {
  if (!isFirebaseEnabled) return;
  
  database.ref('users').on('value', (snapshot) => {
    const users = snapshot.val() || [];
    console.log('📨 Received users update from Firebase (profile pictures updated)');
    
    if (typeof callback === 'function') {
      callback(users);
    }
  }, (error) => {
    console.error('❌ Error listening to users:', error);
  });
  
  console.log('🎧 Real-time listener for users data is now active');
}

// عرض تنبيه للمستخدم بخصوص قواعد Firebase
function showFirebaseErrorAlert() {
  // انتظر ثانية حتى تتحمل الصفحة
  setTimeout(() => {
    if (document.body) {
      const alertDiv = document.createElement('div');
      alertDiv.id = 'firebase-warning-alert';
      alertDiv.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
        color: white;
        padding: 20px 30px;
        border-radius: 15px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
        z-index: 999999;
        max-width: 90%;
        width: 600px;
        font-family: Arial, sans-serif;
        text-align: center;
        animation: slideDown 0.5s ease-out;
      `;
      
      alertDiv.innerHTML = `
        <div style="font-size: 48px; margin-bottom: 10px;">⚠️</div>
        <h3 style="margin: 10px 0; font-size: 22px;">الرسائل ما توصل للمستخدمين الآخرين!</h3>
        <p style="margin: 15px 0; font-size: 16px; line-height: 1.6;">
          يجب ضبط قواعد Firebase حتى تعمل الرسائل الفورية بين المستخدمين.
        </p>
        <div style="background: rgba(255,255,255,0.2); padding: 15px; border-radius: 10px; margin: 15px 0;">
          <p style="margin: 5px 0; font-size: 14px; font-weight: bold;">📍 الحل السريع (دقيقتين):</p>
          <p style="margin: 5px 0; font-size: 13px;">
            1. افتح Firebase Console<br>
            2. Realtime Database → Rules<br>
            3. الصق القواعد البسيطة → Publish
          </p>
        </div>
        <div style="display: flex; gap: 10px; justify-content: center; margin-top: 15px;">
          <a href="https://console.firebase.google.com/project/nacer-8de42/database/nacer-8de42-default-rtdb/rules" 
             target="_blank"
             style="background: white; color: #f5576c; padding: 12px 25px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
            🔧 افتح Firebase Console
          </a>
          <button onclick="this.parentElement.parentElement.remove()" 
                  style="background: rgba(255,255,255,0.3); color: white; padding: 12px 25px; border: none; border-radius: 8px; cursor: pointer; font-weight: bold;">
            ✕ إغلاق
          </button>
        </div>
        <p style="margin-top: 15px; font-size: 12px; opacity: 0.9;">
          📖 للتفاصيل: افتح ملف <strong>خطوات_سريعة.md</strong>
        </p>
      `;
      
      // Add CSS animation
      const style = document.createElement('style');
      style.textContent = `
        @keyframes slideDown {
          from {
            transform: translateX(-50%) translateY(-100px);
            opacity: 0;
          }
          to {
            transform: translateX(-50%) translateY(0);
            opacity: 1;
          }
        }
      `;
      document.head.appendChild(style);
      
      document.body.appendChild(alertDiv);
    }
  }, 2000);
}

// تهيئة فورية
(function() {
  console.log('🚀 Starting Firebase initialization...');
  
  // محاولة فورية
  const initialized = initializeFirebase();
  
  if (initialized) {
    console.log('✅ Firebase ready on first attempt');
  } else {
    console.log('⏳ Will retry Firebase initialization...');
  }
})();