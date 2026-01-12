// ============================================
// 🔥 Firebase Real-time Messaging - ENABLED
// ============================================
// التحديثات:
// ✅ Firebase SDK مضاف في جميع صفحات HTML
// ✅ firebase-integration.js محدّث لتحميل البيانات الأولية
// ✅ الرسائل تُحفظ في localStorage + Firebase معاً
// ✅ المزامنة الفورية بين جميع الأجهزة المفتوحة
//
// للتفعيل الكامل:
// 1. ضبط قواعد Firebase (راجع: خطوات_سريعة.md)
// 2. اختبر باستخدام: test-firebase.html
//
// ============================================

// ==== بيانات المستخدمين والجلسة ====
const users = JSON.parse(localStorage.getItem("users")) || [];
let currentUser = JSON.parse(localStorage.getItem("currentUser")) || null;

// ==== بيانات طلبات الصداقة والأصدقاء ====
// نظام الرسائل الفورية:
// - يتم التحقق من الرسائل الجديدة كل ثانية
// - عند اكتشاف رسالة جديدة، تظهر فوراً مع صوت تنبيه
// - يعمل بين نوافذ متعددة باستخدام Storage Events
// - علامة "شوهدت" تتحدث تلقائياً عند قراءة الرسالة
let friendRequests = JSON.parse(localStorage.getItem("friendRequests")) || [];
let friends = JSON.parse(localStorage.getItem("friends")) || [];
let privateMessages = JSON.parse(localStorage.getItem("privateMessages")) || {};
let groupChats = JSON.parse(localStorage.getItem("groupChats")) || [];
let groupMessages = JSON.parse(localStorage.getItem("groupMessages")) || {};
let currentChat = { type: 'public', userId: null, groupId: null }; // home, public, private, or group

function saveFriendRequests() {
  localStorage.setItem("friendRequests", JSON.stringify(friendRequests));
  if (typeof saveFriendRequestsToFirebase !== 'undefined') {
    saveFriendRequestsToFirebase(friendRequests);
  }
}

function saveFriends() {
  localStorage.setItem("friends", JSON.stringify(friends));
  if (typeof saveFriendsToFirebase !== 'undefined') {
    saveFriendsToFirebase(friends);
  }
}

function savePrivateMessages() {
  localStorage.setItem("privateMessages", JSON.stringify(privateMessages));
  if (typeof savePrivateMessagesToFirebase !== 'undefined') {
    savePrivateMessagesToFirebase(privateMessages);
  }
}

function saveGroupChats() {
  localStorage.setItem("groupChats", JSON.stringify(groupChats));
  if (typeof saveGroupChatsToFirebase !== 'undefined') {
    saveGroupChatsToFirebase(groupChats);
  }
}

function saveGroupMessages() {
  localStorage.setItem("groupMessages", JSON.stringify(groupMessages));
  if (typeof saveGroupMessagesToFirebase !== 'undefined') {
    saveGroupMessagesToFirebase(groupMessages);
  }
}

// ==== إنشاء المستخدم الخاص (Super Admin) إذا لم يكن موجوداً ====
if (!users.find(u => u.username === "SuperAdmin")) {
  users.push({
    username: "SuperAdmin",
    email: "admin@chat.com",
    password: "Admin@2025",
    profilePicture: null,
    role: "superadmin"
  });
  localStorage.setItem("users", JSON.stringify(users));
}

// ==== دوال إدارة الرتب ====
function isOwner(username) {
  const user = users.find(u => u.username === username);
  return user && (user.role === "owner" || user.role === "superadmin");
}

function isSuperAdmin(username) {
  const user = users.find(u => u.username === username);
  return user && user.role === "superadmin";
}

function toggleOwnerRole(username) {
  const userIndex = users.findIndex(u => u.username === username);
  if (userIndex !== -1 && users[userIndex].role !== "superadmin") {
    if (users[userIndex].role === "owner") {
      delete users[userIndex].role;
    } else {
      users[userIndex].role = "owner";
    }
    saveUsers();
    return true;
  }
  return false;
}

// ==== إعدادات اللغة ====
const languages = {
  ar: {
    name: "العربية",
    dir: "rtl",
    translations: {
      chats: "المحادثات",
      friends: "الأصدقاء",
      groups: "المجموعات",
      home: "الصفحة الرئيسية",
      publicChat: "محادثة عامة",
      settings: "الإعدادات",
      friendRequests: "طلبات الصداقة",
      selectTheme: "اختر الثيم",
      selectLanguage: "اختر اللغة",
      logout: "تسجيل الخروج",
      sendMessage: "أرسل رسالة إلى",
      send: "إرسال",
      searchFriends: "البحث عن أصدقاء",
      createGroup: "إنشاء مجموعة جديدة",
      you: "أنت",
      online: "متصل",
      friend: "صديق"
    }
  },
  en: {
    name: "English",
    dir: "ltr",
    translations: {
      chats: "Chats",
      friends: "Friends",
      groups: "Groups",
      home: "Home",
      publicChat: "Public Chat",
      settings: "Settings",
      friendRequests: "Friend Requests",
      selectTheme: "Select Theme",
      selectLanguage: "Select Language",
      logout: "Logout",
      sendMessage: "Send message to",
      send: "Send",
      searchFriends: "Search Friends",
      createGroup: "Create New Group",
      you: "You",
      online: "Online",
      friend: "Friend"
    }
  }
};

let currentLanguage = localStorage.getItem("currentLanguage") || "ar";

function applyLanguage(lang = currentLanguage) {
  const language = languages[lang];
  if (!language) return;
  
  // تغيير اتجاه الصفحة
  document.documentElement.setAttribute('lang', lang);
  document.documentElement.setAttribute('dir', language.dir);
  document.body.setAttribute('dir', language.dir);
  
  currentLanguage = lang;
  localStorage.setItem("currentLanguage", lang);
}

function t(key) {
  return (languages[currentLanguage] && languages[currentLanguage].translations[key]) || key;
}

// تطبيق اتجاه اللغة عند تحميل الصفحة
if (document.body) {
  const language = languages[currentLanguage];
  if (language) {
    document.documentElement.setAttribute('lang', currentLanguage);
    document.documentElement.setAttribute('dir', language.dir);
    document.body.setAttribute('dir', language.dir);
  }
}

// ==== إعدادات الثيمات الاحترافية ====
const themes = {
  discord: {
    name: "Discord الكلاسيكي",
    colors: {
      primary: "#5865F2",
      dark: "#23272A",
      darker: "#2C2F33",
      darkest: "#1E2124",
      input: "#202225",
      gray: "#36393F",
      lightGray: "#4E5058",
      text: "#DCDDDE",
      textMuted: "#96989D"
    }
  },
  midnight: {
    name: "منتصف الليل",
    colors: {
      primary: "#7C3AED",
      dark: "#0F172A",
      darker: "#1E293B",
      darkest: "#020617",
      input: "#1E293B",
      gray: "#334155",
      lightGray: "#475569",
      text: "#E2E8F0",
      textMuted: "#94A3B8"
    }
  },
  ocean: {
    name: "المحيط الأزرق",
    colors: {
      primary: "#0EA5E9",
      dark: "#0C4A6E",
      darker: "#075985",
      darkest: "#082f49",
      input: "#0c4a6e",
      gray: "#0369a1",
      lightGray: "#0284c7",
      text: "#E0F2FE",
      textMuted: "#7DD3FC"
    }
  },
  forest: {
    name: "الغابة الخضراء",
    colors: {
      primary: "#10B981",
      dark: "#064E3B",
      darker: "#065F46",
      darkest: "#022c22",
      input: "#064e3b",
      gray: "#047857",
      lightGray: "#059669",
      text: "#D1FAE5",
      textMuted: "#6EE7B7"
    }
  },
  sunset: {
    name: "غروب الشمس",
    colors: {
      primary: "#F59E0B",
      dark: "#78350F",
      darker: "#92400E",
      darkest: "#451a03",
      input: "#78350f",
      gray: "#B45309",
      lightGray: "#D97706",
      text: "#FEF3C7",
      textMuted: "#FCD34D"
    }
  },
  rose: {
    name: "الوردي الناعم",
    colors: {
      primary: "#EC4899",
      dark: "#831843",
      darker: "#9F1239",
      darkest: "#4c0519",
      input: "#831843",
      gray: "#BE185D",
      lightGray: "#DB2777",
      text: "#FCE7F3",
      textMuted: "#F9A8D4"
    }
  },
  light: {
    name: "الوضع الفاتح",
    colors: {
      primary: "#5865F2",
      dark: "#FFFFFF",
      darker: "#F2F3F5",
      darkest: "#E3E5E8",
      input: "#E3E5E8",
      gray: "#FFFFFF",
      lightGray: "#B9BBBE",
      text: "#2E3338",
      textMuted: "#4E5058"
    }
  }
};

let currentTheme = localStorage.getItem("currentTheme") || "discord";

function applyTheme(themeName = currentTheme) {
  const theme = themes[themeName];
  if (!theme) return;
  
  const root = document.documentElement;
  root.style.setProperty('--discord-blurple', theme.colors.primary);
  root.style.setProperty('--discord-dark', theme.colors.dark);
  root.style.setProperty('--discord-darker', theme.colors.darker);
  root.style.setProperty('--discord-darkest', theme.colors.darkest);
  root.style.setProperty('--discord-input', theme.colors.input);
  root.style.setProperty('--discord-gray', theme.colors.gray);
  root.style.setProperty('--discord-light-gray', theme.colors.lightGray);
  root.style.setProperty('--discord-text', theme.colors.text);
  root.style.setProperty('--discord-text-muted', theme.colors.textMuted);
  
  // إضافة أو إزالة كلاس الوضع الفاتح
  if (themeName === 'light') {
    document.body.classList.add('light-mode');
  } else {
    document.body.classList.remove('light-mode');
  }
  
  currentTheme = themeName;
  localStorage.setItem("currentTheme", themeName);
}

// تطبيق الثيم عند تحميل الصفحة
if (document.body) {
  applyTheme();
}

// ==== حفظ البيانات في التخزين المحلي ====
function saveUsers() {
  localStorage.setItem("users", JSON.stringify(users));
  // حفظ في Firebase أيضاً لمزامنة الصور والبروفايلات
  if (typeof saveUsersToFirebase !== 'undefined') {
    saveUsersToFirebase(users);
  }
}

function saveCurrentUser() {
  localStorage.setItem("currentUser", JSON.stringify(currentUser));
}

// ==== صفحة التسجيل ====
if (document.getElementById("register-form")) {
  const regForm = document.getElementById("register-form");
  const regError = document.getElementById("reg-error");
  const profilePictureInput = document.getElementById("profile-picture-input");
  const profilePicturePreview = document.getElementById("profile-picture-preview");
  const profilePictureImg = document.getElementById("profile-picture-img");
  const profilePicturePlaceholder = document.querySelector(".profile-picture-placeholder");
  
  let profilePictureData = null;

  // ملء قوائم تاريخ الميلاد
  const yearSelect = document.getElementById("reg-year");
  const monthSelect = document.getElementById("reg-month");
  const daySelect = document.getElementById("reg-day");

  // ملء السنوات (من 1920 إلى السنة الحالية)
  const currentYear = new Date().getFullYear();
  for (let year = currentYear; year >= 1920; year--) {
    const option = document.createElement("option");
    option.value = year;
    option.textContent = year;
    yearSelect.appendChild(option);
  }

  // ملء الأشهر
  const months = [
    "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
  ];
  months.forEach((month, index) => {
    const option = document.createElement("option");
    option.value = index + 1;
    option.textContent = month;
    monthSelect.appendChild(option);
  });

  // ملء الأيام (من 1 إلى 31)
  for (let day = 1; day <= 31; day++) {
    const option = document.createElement("option");
    option.value = day;
    option.textContent = day;
    daySelect.appendChild(option);
  }

  // تحديث الأيام عند تغيير الشهر أو السنة
  function updateDays() {
    const year = parseInt(yearSelect.value);
    const month = parseInt(monthSelect.value);
    
    if (year && month) {
      // حساب عدد الأيام في الشهر المحدد
      const daysInMonth = new Date(year, month, 0).getDate();
      const currentDay = parseInt(daySelect.value);
      
      // حذف الأيام الزائدة
      while (daySelect.options.length > daysInMonth + 1) {
        daySelect.remove(daySelect.options.length - 1);
      }
      
      // إضافة الأيام الناقصة
      for (let day = daySelect.options.length; day <= daysInMonth; day++) {
        const option = document.createElement("option");
        option.value = day;
        option.textContent = day;
        daySelect.appendChild(option);
      }
      
      // إذا كان اليوم المحدد أكبر من عدد الأيام، إعادة تعيينه
      if (currentDay > daysInMonth) {
        daySelect.value = "";
      }
    }
  }

  yearSelect.addEventListener("change", updateDays);
  monthSelect.addEventListener("change", updateDays);

  // Handle profile picture selection
  if (profilePictureInput) {
    // Click on preview to open file picker
    profilePicturePreview.addEventListener("click", () => {
      profilePictureInput.click();
    });

    profilePictureInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) {
        // Check file size (max 2MB)
        if (file.size > 2 * 1024 * 1024) {
          regError.style.display = "block";
          regError.textContent = "حجم الصورة يجب أن يكون أقل من 2 ميجابايت";
          return;
        }

        // Check file type
        if (!file.type.startsWith('image/')) {
          regError.style.display = "block";
          regError.textContent = "يرجى اختيار صورة صحيحة";
          return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
          profilePictureData = event.target.result;
          profilePictureImg.src = profilePictureData;
          profilePictureImg.style.display = "block";
          if (profilePicturePlaceholder) {
            profilePicturePlaceholder.style.display = "none";
          }
        };
        reader.readAsDataURL(file);
      }
    });
  }

  regForm.addEventListener("submit", e => {
    e.preventDefault();

    const username = document.getElementById("reg-username").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value.trim();
    const year = document.getElementById("reg-year").value;
    const month = document.getElementById("reg-month").value;
    const day = document.getElementById("reg-day").value;

    // إخفاء رسائل الخطأ السابقة
    regError.style.display = "none";

    if (!username || !email || !password) {
      regError.style.display = "block";
      regError.textContent = "يرجى ملء كل الحقول المطلوبة";
      return;
    }

    // التحقق من صحة البريد الإلكتروني
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      regError.style.display = "block";
      regError.textContent = "يرجى إدخال بريد إلكتروني صحيح";
      return;
    }

    // التحقق من طول كلمة المرور
    if (password.length < 6) {
      regError.style.display = "block";
      regError.textContent = "كلمة المرور يجب أن تكون 6 أحرف على الأقل";
      return;
    }

    if (!year || !month || !day) {
      regError.style.display = "block";
      regError.textContent = "يرجى اختيار تاريخ الميلاد كاملاً";
      return;
    }

    // التحقق من عدم تكرار اسم المستخدم
    if (users.find(u => u.username === username)) {
      regError.style.display = "block";
      regError.textContent = "اسم المستخدم موجود بالفعل";
      return;
    }

    // التحقق من عدم تكرار البريد الإلكتروني
    if (users.find(u => u.email === email)) {
      regError.style.display = "block";
      regError.textContent = "البريد الإلكتروني مسجل بالفعل";
      return;
    }

    // Create user object with profile picture and date of birth
    const newUser = { 
      username, 
      email, 
      password,
      profilePicture: profilePictureData || null,
      dateOfBirth: {
        year: parseInt(year),
        month: parseInt(month),
        day: parseInt(day)
      }
    };
    
    users.push(newUser);
    saveUsers();
    window.location.href = "signin_users.html";
  });
}

// ==== صفحة تسجيل الدخول ====
if (document.getElementById("signin-form")) {
  const signinForm = document.getElementById("signin-form");
  const signinError = document.getElementById("signin-error");

  signinForm.addEventListener("submit", e => {
    e.preventDefault();

    const usernameOrEmail = document.getElementById("signin-username").value.trim();
    const password = document.getElementById("signin-password").value.trim();

    // إخفاء رسائل الخطأ السابقة
    signinError.style.display = "none";

    // التحقق من ملء الحقول
    if (!usernameOrEmail || !password) {
      signinError.style.display = "block";
      signinError.textContent = "يرجى ملء جميع الحقول";
      return;
    }

    // البحث بالبريد الإلكتروني أو اسم المستخدم
    const user = users.find(u => 
      (u.username === usernameOrEmail || u.email === usernameOrEmail) && 
      u.password === password
    );

    if (user) {
      currentUser = user;
      saveCurrentUser();
      window.location.href = "chat.html";
    } else {
      signinError.style.display = "block";
      signinError.textContent = "البريد الإلكتروني أو اسم المستخدم أو كلمة المرور غير صحيحة";
    }
  });
}

// ==== صفحة الملف الشخصي users_profiles.html ====
if (document.getElementById("profile-form")) {
  if (!currentUser) {
    window.location.href = "signin_users.html";
    throw new Error("User not authenticated");
  }

  // Initialize profile customization
  if (!currentUser.profileCustomization) {
    currentUser.profileCustomization = {
      bannerType: 'gradient',
      bannerValue: 'linear-gradient(135deg, #5865F2 0%, #3B5998 100%)'
    };
  }

  const profileForm = document.getElementById("profile-form");
  const profileMsg = document.getElementById("profile-msg");
  const backToChatBtn = document.getElementById("back-to-chat");
  const profilePictureInput = document.getElementById("profile-picture-input");
  const profilePicturePreview = document.getElementById("profile-picture-preview");
  const profilePictureImg = document.getElementById("profile-picture-img");
  const profilePicturePlaceholder = document.getElementById("profile-picture-placeholder");
  const uploadBannerBtn = document.getElementById("upload-banner-btn");
  const removeBannerBtn = document.getElementById("remove-banner-btn");
  const bannerInput = document.getElementById("banner-input");
  const bannerGradients = document.getElementById("banner-gradients");
  
  // Preview elements
  const previewBanner = document.getElementById("preview-banner");
  const previewAvatar = document.getElementById("preview-avatar");
  const previewAvatarImg = document.getElementById("preview-avatar-img");
  const previewAvatarPlaceholder = document.getElementById("preview-avatar-placeholder");
  const previewUsername = document.getElementById("preview-username");
  const previewMemberSince = document.getElementById("preview-member-since");
  
  let profilePictureData = currentUser.profilePicture || null;
  let bannerType = currentUser.profileCustomization.bannerType || 'gradient';
  let bannerValue = currentUser.profileCustomization.bannerValue || 'linear-gradient(135deg, #5865F2 0%, #3B5998 100%)';

  // تعبئة الحقول بقيم المستخدم الحالية
  const usernameInput = document.getElementById("profile-username");
  
  usernameInput.value = currentUser.username;
  previewUsername.textContent = currentUser.username;

  // Update member since
  if (currentUser.dateOfBirth) {
    const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    const month = months[currentUser.dateOfBirth.month - 1];
    const year = currentUser.dateOfBirth.year;
    previewMemberSince.textContent = `${month} ${year}`;
  }

  // عرض الصورة الشخصية الحالية إن وجدت
  function updateAvatarDisplay() {
    if (profilePictureData) {
      profilePictureImg.src = profilePictureData;
      profilePictureImg.style.display = "block";
      profilePicturePlaceholder.style.display = "none";
      
      previewAvatarImg.src = profilePictureData;
      previewAvatarImg.style.display = "block";
      previewAvatarPlaceholder.style.display = "none";
    } else {
      profilePictureImg.style.display = "none";
      profilePicturePlaceholder.style.display = "block";
      
      previewAvatarImg.style.display = "none";
      previewAvatarPlaceholder.style.display = "block";
    }
  }

  updateAvatarDisplay();

  // Update banner preview
  function updateBannerPreview() {
    if (bannerType === 'image') {
      previewBanner.style.background = `url(${bannerValue})`;
      previewBanner.style.backgroundSize = "cover";
      previewBanner.style.backgroundPosition = "center";
      removeBannerBtn.style.display = "flex";
    } else {
      previewBanner.style.background = bannerValue;
      previewBanner.style.backgroundSize = "";
      previewBanner.style.backgroundPosition = "";
      removeBannerBtn.style.display = "none";
    }
  }

  updateBannerPreview();

  // Live update username in preview
  usernameInput.addEventListener("input", () => {
    const newUsername = usernameInput.value.trim() || "اسم المستخدم";
    previewUsername.textContent = newUsername;
  });

  // Setup gradient options
  const gradientOptions = document.querySelectorAll(".banner-gradient-option");
  gradientOptions.forEach(option => {
    const gradient = option.dataset.gradient;
    option.style.background = gradient;
    
    if (bannerType === 'gradient' && bannerValue === gradient) {
      option.classList.add("active");
    }

    option.addEventListener("click", () => {
      gradientOptions.forEach(o => o.classList.remove("active"));
      option.classList.add("active");
      bannerType = 'gradient';
      bannerValue = gradient;
      updateBannerPreview();
    });
  });

  // Handle profile picture selection
  if (profilePictureInput) {
    // Click on preview to open file picker
    profilePicturePreview.addEventListener("click", () => {
      profilePictureInput.click();
    });

    profilePictureInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) {
        // Check file size (max 2MB)
        if (file.size > 2 * 1024 * 1024) {
          profileMsg.style.display = "block";
          profileMsg.style.color = "var(--discord-red)";
          profileMsg.textContent = "حجم الصورة يجب أن يكون أقل من 2 ميجابايت";
          return;
        }

        // Check file type
        if (!file.type.startsWith('image/')) {
          profileMsg.style.display = "block";
          profileMsg.style.color = "var(--discord-red)";
          profileMsg.textContent = "يرجى اختيار صورة صحيحة";
          return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
          profilePictureData = event.target.result;
          updateAvatarDisplay();
          profileMsg.style.display = "none";
        };
        reader.readAsDataURL(file);
      }
    });
  }

  // Upload banner
  uploadBannerBtn.addEventListener("click", () => {
    bannerInput.click();
  });

  bannerInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        profileMsg.style.display = "block";
        profileMsg.style.color = "var(--discord-red)";
        profileMsg.textContent = "حجم الصورة يجب أن يكون أقل من 5 ميجابايت";
        return;
      }

      if (!file.type.startsWith('image/')) {
        profileMsg.style.display = "block";
        profileMsg.style.color = "var(--discord-red)";
        profileMsg.textContent = "يرجى اختيار صورة صحيحة";
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        bannerType = 'image';
        bannerValue = event.target.result;
        gradientOptions.forEach(o => o.classList.remove("active"));
        updateBannerPreview();
      };
      reader.readAsDataURL(file);
    }
  });

  // Remove banner
  removeBannerBtn.addEventListener("click", () => {
    bannerType = 'gradient';
    bannerValue = 'linear-gradient(135deg, #5865F2 0%, #3B5998 100%)';
    gradientOptions.forEach(option => {
      if (option.dataset.gradient === bannerValue) {
        option.classList.add("active");
      }
    });
    updateBannerPreview();
  });

  profileForm.addEventListener("submit", e => {
    e.preventDefault();

    const newUsername = document.getElementById("profile-username").value.trim();

    if (!newUsername) {
      profileMsg.style.display = "block";
      profileMsg.style.color = "var(--discord-red)";
      profileMsg.textContent = "يرجى إدخال اسم المستخدم";
      return;
    }

    // التحقق من وجود اسم مستخدم مكرر (غير المستخدم الحالي)
    if (users.some(u => u.username === newUsername && u.username !== currentUser.username)) {
      profileMsg.style.display = "block";
      profileMsg.style.color = "var(--discord-red)";
      profileMsg.textContent = "اسم المستخدم مستخدم من قبل";
      return;
    }

    // تحديث بيانات المستخدم في المصفوفة
    const userIndex = users.findIndex(u => u.username === currentUser.username);
    if (userIndex !== -1) {
      users[userIndex].username = newUsername;
      users[userIndex].profilePicture = profilePictureData;
      users[userIndex].profileCustomization = {
        bannerType: bannerType,
        bannerValue: bannerValue
      };
      saveUsers();

      currentUser.username = newUsername;
      currentUser.profilePicture = profilePictureData;
      currentUser.profileCustomization = {
        bannerType: bannerType,
        bannerValue: bannerValue
      };
      saveCurrentUser();

      profileMsg.style.display = "block";
      profileMsg.style.color = "var(--discord-green)";
      profileMsg.textContent = "تم التحديث بنجاح! ✓";
      
      // إخفاء الرسالة بعد 3 ثواني
      setTimeout(() => {
        profileMsg.style.display = "none";
      }, 3000);
    }
  });

  if (backToChatBtn) {
    backToChatBtn.addEventListener("click", () => {
      window.location.href = "chat.html";
    });
  }
}

// ==== صفحة الملف الشخصي البسيطة (للتوافق) ====
if (document.querySelector(".simple-profile-container")) {
  if (!currentUser) {
    window.location.href = "signin_users.html";
    throw new Error("User not authenticated");
  }

  // Initialize user data
  if (!currentUser.profileCustomization) {
    currentUser.profileCustomization = {
      bannerType: 'gradient',
      bannerValue: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    };
  }

  let profilePictureData = currentUser.profilePicture || null;
  let bannerType = currentUser.profileCustomization.bannerType || 'gradient';
  let bannerValue = currentUser.profileCustomization.bannerValue || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';

  const simpleAvatar = document.getElementById("simple-avatar");
  const simpleAvatarImg = document.getElementById("simple-avatar-img");
  const simpleAvatarPlaceholder = document.getElementById("simple-avatar-placeholder");
  const avatarOverlay = document.getElementById("avatar-overlay");
  const simpleAvatarInput = document.getElementById("simple-avatar-input");
  const simpleUsername = document.getElementById("simple-username");
  const simpleEmail = document.getElementById("simple-email");
  const simpleBannerPreview = document.getElementById("simple-banner-preview");
  const uploadCustomBanner = document.getElementById("upload-custom-banner");
  const chooseGradient = document.getElementById("choose-gradient");
  const simpleBannerInput = document.getElementById("simple-banner-input");
  const simpleGradients = document.getElementById("simple-gradients");
  const saveSimpleProfile = document.getElementById("save-simple-profile");
  const simpleMessage = document.getElementById("simple-message");
  const logoutSimple = document.getElementById("logout-simple");
  const backToChatSimple = document.getElementById("back-to-chat-simple");

  // Fill current user data
  simpleUsername.value = currentUser.username;
  simpleEmail.value = currentUser.email;

  // Update avatar display
  function updateAvatar() {
    if (profilePictureData) {
      simpleAvatarImg.src = profilePictureData;
      simpleAvatarImg.style.display = "block";
      simpleAvatarPlaceholder.style.display = "none";
    } else {
      simpleAvatarImg.style.display = "none";
      simpleAvatarPlaceholder.style.display = "block";
    }
  }

  updateAvatar();

  // Update banner display
  function updateBanner() {
    if (bannerType === 'image') {
      simpleBannerPreview.style.background = `url(${bannerValue})`;
      simpleBannerPreview.style.backgroundSize = "cover";
      simpleBannerPreview.style.backgroundPosition = "center";
      uploadCustomBanner.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
        إزالة الصورة
      `;
      chooseGradient.style.display = "flex";
    } else {
      simpleBannerPreview.style.background = bannerValue;
      simpleBannerPreview.style.backgroundSize = "";
      simpleBannerPreview.style.backgroundPosition = "";
      uploadCustomBanner.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="17 8 12 3 7 8"></polyline>
          <line x1="12" y1="3" x2="12" y2="15"></line>
        </svg>
        رفع صورة
      `;
      chooseGradient.style.display = "none";
      simpleGradients.style.display = "none";
    }
  }

  updateBanner();

  // Avatar click to upload
  simpleAvatar.addEventListener("click", () => {
    simpleAvatarInput.click();
  });

  avatarOverlay.addEventListener("click", () => {
    simpleAvatarInput.click();
  });

  simpleAvatarInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showSimpleMessage("حجم الصورة يجب أن يكون أقل من 2 ميجابايت", "error");
        return;
      }

      if (!file.type.startsWith('image/')) {
        showSimpleMessage("يرجى اختيار صورة صحيحة", "error");
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        profilePictureData = event.target.result;
        updateAvatar();
      };
      reader.readAsDataURL(file);
    }
  });

  // Banner upload/remove
  uploadCustomBanner.addEventListener("click", () => {
    if (bannerType === 'image') {
      // Remove custom banner
      bannerType = 'gradient';
      bannerValue = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
      updateBanner();
    } else {
      // Upload custom banner
      simpleBannerInput.click();
    }
  });

  simpleBannerInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showSimpleMessage("حجم الصورة يجب أن يكون أقل من 5 ميجابايت", "error");
        return;
      }

      if (!file.type.startsWith('image/')) {
        showSimpleMessage("يرجى اختيار صورة صحيحة", "error");
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        bannerType = 'image';
        bannerValue = event.target.result;
        updateBanner();
      };
      reader.readAsDataURL(file);
    }
  });

  // Toggle gradient picker
  chooseGradient.addEventListener("click", () => {
    if (simpleGradients.style.display === "none") {
      simpleGradients.style.display = "grid";
      chooseGradient.textContent = "إخفاء التدرجات";
    } else {
      simpleGradients.style.display = "none";
      chooseGradient.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <circle cx="8.5" cy="8.5" r="1.5"></circle>
          <polyline points="21 15 16 10 5 21"></polyline>
        </svg>
        اختيار تدرج لوني
      `;
    }
  });

  // Gradient selection
  const gradientOptions = document.querySelectorAll(".gradient-option");
  gradientOptions.forEach(option => {
    const gradient = option.dataset.gradient;
    option.style.background = gradient;
    
    if (bannerType === 'gradient' && bannerValue === gradient) {
      option.classList.add("active");
    }

    option.addEventListener("click", () => {
      gradientOptions.forEach(o => o.classList.remove("active"));
      option.classList.add("active");
      bannerType = 'gradient';
      bannerValue = gradient;
      updateBanner();
    });
  });

  // Save profile
  saveSimpleProfile.addEventListener("click", () => {
    const newUsername = simpleUsername.value.trim();
    const newEmail = simpleEmail.value.trim();

    if (!newUsername || !newEmail) {
      showSimpleMessage("يرجى ملء جميع الحقول", "error");
      return;
    }

    if (users.some(u => u.username === newUsername && u.username !== currentUser.username)) {
      showSimpleMessage("اسم المستخدم مستخدم من قبل", "error");
      return;
    }

    const userIndex = users.findIndex(u => u.username === currentUser.username);
    if (userIndex !== -1) {
      users[userIndex].username = newUsername;
      users[userIndex].email = newEmail;
      users[userIndex].profilePicture = profilePictureData;
      users[userIndex].profileCustomization = {
        bannerType: bannerType,
        bannerValue: bannerValue
      };
      saveUsers();

      currentUser.username = newUsername;
      currentUser.email = newEmail;
      currentUser.profilePicture = profilePictureData;
      currentUser.profileCustomization = {
        bannerType: bannerType,
        bannerValue: bannerValue
      };
      saveCurrentUser();

      showSimpleMessage("تم حفظ التغييرات بنجاح ✓", "success");
    }
  });

  function showSimpleMessage(text, type) {
    simpleMessage.textContent = text;
    simpleMessage.className = `simple-message ${type}`;
    simpleMessage.style.display = "block";

    setTimeout(() => {
      simpleMessage.style.display = "none";
    }, 3000);
  }

  // Logout
  logoutSimple.addEventListener("click", () => {
    localStorage.removeItem("currentUser");
    window.location.href = "signin_users.html";
  });

  // Back to chat
  backToChatSimple.addEventListener("click", () => {
    window.location.href = "chat.html";
  });
}

// ==== صفحة الملف الشخصي القديمة (للتوافق) ====
if (document.querySelector(".profile-customization-container")) {
  if (!currentUser) {
    window.location.href = "signin_users.html";
    throw new Error("User not authenticated");
  }

  // Initialize profile customization data
  if (!currentUser.profileCustomization) {
    currentUser.profileCustomization = {
      bannerTheme: 'default',
      profileColor: '#5865F2',
      customBanner: null
    };
  }

  let profilePictureData = currentUser.profilePicture || null;
  let selectedBannerTheme = currentUser.profileCustomization.bannerTheme || 'default';
  let selectedProfileColor = currentUser.profileCustomization.profileColor || '#5865F2';
  let customBannerData = currentUser.profileCustomization.customBanner || null;

  const profilePictureInput = document.getElementById("profile-picture-input");
  const uploadAvatarBtn = document.getElementById("upload-avatar-btn");
  const profileAvatarImg = document.getElementById("profile-avatar-img");
  const profileAvatarPlaceholder = document.getElementById("profile-avatar-placeholder");
  const profilePictureImgSmall = document.getElementById("profile-picture-img-small");
  const profilePicturePlaceholderSmall = document.getElementById("profile-picture-placeholder-small");
  const profileBanner = document.getElementById("profile-banner");
  const previewUsername = document.getElementById("preview-username");
  const profileUsernameInput = document.getElementById("profile-username");
  const profileEmailInput = document.getElementById("profile-email");
  const saveProfileBtn = document.getElementById("save-profile-btn");
  const profileMsg = document.getElementById("profile-msg");
  const logoutBtn = document.getElementById("logout-btn");
  const backToChatBtn = document.getElementById("back-to-chat");
  const bannerInput = document.getElementById("banner-input");
  const uploadBannerBtn = document.getElementById("upload-banner-btn");
  const removeBannerBtn = document.getElementById("remove-banner-btn");

  // تعبئة الحقول بقيم المستخدم الحالية
  profileUsernameInput.value = currentUser.username;
  profileEmailInput.value = currentUser.email;
  previewUsername.textContent = currentUser.username;

  // عرض الصورة الشخصية الحالية
  function updateProfilePicture() {
    if (profilePictureData) {
      profileAvatarImg.src = profilePictureData;
      profileAvatarImg.style.display = "block";
      profileAvatarPlaceholder.style.display = "none";
      profilePictureImgSmall.src = profilePictureData;
      profilePictureImgSmall.style.display = "block";
      profilePicturePlaceholderSmall.style.display = "none";
    } else {
      profileAvatarImg.style.display = "none";
      profileAvatarPlaceholder.style.display = "block";
      profilePictureImgSmall.style.display = "none";
      profilePicturePlaceholderSmall.style.display = "block";
    }
  }

  updateProfilePicture();

  // تحديث تاريخ العضوية
  function updateMemberSince() {
    const memberSinceEl = document.getElementById("member-since");
    if (currentUser.dateOfBirth) {
      const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
      const month = months[currentUser.dateOfBirth.month - 1];
      const year = currentUser.dateOfBirth.year;
      memberSinceEl.textContent = `${month} ${year}`;
    } else {
      memberSinceEl.textContent = "يناير 2025";
    }
  }

  updateMemberSince();

  // رفع الصورة الشخصية
  uploadAvatarBtn.addEventListener("click", () => {
    profilePictureInput.click();
  });

  profilePictureInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showMessage("حجم الصورة يجب أن يكون أقل من 2 ميجابايت", "error");
        return;
      }

      if (!file.type.startsWith('image/')) {
        showMessage("يرجى اختيار صورة صحيحة", "error");
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        profilePictureData = event.target.result;
        updateProfilePicture();
      };
      reader.readAsDataURL(file);
    }
  });

  // اختيار ثيم البانر
  const bannerThemes = document.querySelectorAll(".banner-theme");
  bannerThemes.forEach(theme => {
    if (theme.dataset.theme === selectedBannerTheme) {
      theme.classList.add("active");
    }

    theme.addEventListener("click", () => {
      bannerThemes.forEach(t => t.classList.remove("active"));
      theme.classList.add("active");
      selectedBannerTheme = theme.dataset.theme;
      updateBannerPreview();
    });
  });

  function updateBannerPreview() {
    profileBanner.className = "profile-banner";
    
    // إذا كان هناك بانر مخصص، استخدمه
    if (customBannerData) {
      profileBanner.style.background = `url(${customBannerData})`;
      profileBanner.style.backgroundSize = "cover";
      profileBanner.style.backgroundPosition = "center";
      removeBannerBtn.style.display = "flex";
    } else {
      // استخدام الثيمات المحددة مسبقاً
      profileBanner.style.backgroundSize = "";
      profileBanner.style.backgroundPosition = "";
      removeBannerBtn.style.display = "none";
      
      switch(selectedBannerTheme) {
        case 'music':
          profileBanner.style.background = "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)";
          break;
        case 'grunge':
          profileBanner.style.background = "linear-gradient(135deg, #2c3e50 0%, #34495e 50%, #2c3e50 100%)";
          break;
        case 'sunset':
          profileBanner.style.background = "linear-gradient(135deg, #ff6b6b 0%, #ffa07a 50%, #ff8c94 100%)";
          break;
        case 'blossom':
          profileBanner.style.background = "linear-gradient(135deg, #ffc0cb 0%, #ffb6c1 50%, #ff69b4 100%)";
          break;
        default:
          profileBanner.style.background = "linear-gradient(135deg, #667eea 0%, #764ba2 100%)";
      }
    }
  }

  updateBannerPreview();

  // رفع بانر مخصص
  uploadBannerBtn.addEventListener("click", () => {
    bannerInput.click();
  });

  bannerInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      // التحقق من حجم الملف (أقصى 5 ميجابايت)
      if (file.size > 5 * 1024 * 1024) {
        showMessage("حجم الصورة يجب أن يكون أقل من 5 ميجابايت", "error");
        return;
      }

      // التحقق من نوع الملف
      if (!file.type.startsWith('image/')) {
        showMessage("يرجى اختيار صورة صحيحة", "error");
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        customBannerData = event.target.result;
        selectedBannerTheme = 'custom';
        
        // إزالة التحديد من جميع الثيمات
        bannerThemes.forEach(t => t.classList.remove("active"));
        
        updateBannerPreview();
      };
      reader.readAsDataURL(file);
    }
  });

  // إزالة البانر المخصص
  removeBannerBtn.addEventListener("click", () => {
    customBannerData = null;
    selectedBannerTheme = 'default';
    
    // تحديد الثيم الافتراضي
    bannerThemes.forEach(theme => {
      if (theme.dataset.theme === 'default') {
        theme.classList.add("active");
      }
    });
    
    updateBannerPreview();
  });

  // اختيار لون البروفايل
  const colorOptions = document.querySelectorAll(".color-option");
  colorOptions.forEach(option => {
    if (option.dataset.color === selectedProfileColor) {
      option.classList.add("active");
    }

    option.addEventListener("click", () => {
      colorOptions.forEach(o => o.classList.remove("active"));
      option.classList.add("active");
      selectedProfileColor = option.dataset.color;
      updateProfileColor();
    });
  });

  function updateProfileColor() {
    const profileCard = document.getElementById("profile-card");
    profileCard.style.setProperty('--profile-accent', selectedProfileColor);
  }

  updateProfileColor();

  // تحديث اسم المستخدم في المعاينة
  profileUsernameInput.addEventListener("input", () => {
    previewUsername.textContent = profileUsernameInput.value || "اسم المستخدم";
  });

  // حفظ التغييرات
  saveProfileBtn.addEventListener("click", () => {
    const newUsername = profileUsernameInput.value.trim();
    const newEmail = profileEmailInput.value.trim();

    if (!newUsername || !newEmail) {
      showMessage("يرجى ملء كل الحقول", "error");
      return;
    }

    if (users.some(u => u.username === newUsername && u.username !== currentUser.username)) {
      showMessage("اسم المستخدم مستخدم من قبل", "error");
      return;
    }

    const userIndex = users.findIndex(u => u.username === currentUser.username);
    if (userIndex !== -1) {
      users[userIndex].username = newUsername;
      users[userIndex].email = newEmail;
      users[userIndex].profilePicture = profilePictureData;
      users[userIndex].profileCustomization = {
        bannerTheme: selectedBannerTheme,
        profileColor: selectedProfileColor,
        customBanner: customBannerData
      };
      saveUsers();

      currentUser.username = newUsername;
      currentUser.email = newEmail;
      currentUser.profilePicture = profilePictureData;
      currentUser.profileCustomization = {
        bannerTheme: selectedBannerTheme,
        profileColor: selectedProfileColor,
        customBanner: customBannerData
      };
      saveCurrentUser();

      showMessage("تم حفظ التغييرات بنجاح! ✓", "success");
    }
  });

  function showMessage(text, type) {
    profileMsg.textContent = text;
    profileMsg.className = `profile-message ${type}`;
    profileMsg.style.display = "block";

    setTimeout(() => {
      profileMsg.style.display = "none";
    }, 3000);
  }

  // تسجيل الخروج
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("currentUser");
    window.location.href = "signin_users.html";
  });

  // العودة للمحادثة
  backToChatBtn.addEventListener("click", () => {
    window.location.href = "chat.html";
  });
}

// ==== صفحة المحادثة chat.html ====
const messages = JSON.parse(localStorage.getItem("messages")) || [];

if (document.getElementById("chat-window")) {
  if (!currentUser) {
    window.location.href = "signin_users.html";
    throw new Error("User not authenticated");
  }

  document.body.classList.add("chat-page");

  const messagesDiv = document.getElementById("messages");
  const messageInput = document.getElementById("message-input");
  const sendBtn = document.getElementById("send-btn");
  const usersList = document.getElementById("users-list");
  
  // ==== نظام المزامنة التلقائية للرسائل ====
  let lastMessageCount = {
    public: messages.length,
    private: {},
    group: {}
  };
  
  let lastFriendRequestCount = friendRequests.filter(req => 
    req.to === currentUser.username && req.status === 'pending'
  ).length;
  
  // دالة للتحقق من الرسائل الجديدة
  function checkForNewMessages() {
    const currentMessages = JSON.parse(localStorage.getItem("messages")) || [];
    const currentPrivateMessages = JSON.parse(localStorage.getItem("privateMessages")) || {};
    const currentGroupMessages = JSON.parse(localStorage.getItem("groupMessages")) || {};
    const currentFriendRequests = JSON.parse(localStorage.getItem("friendRequests")) || [];
    
    let hasNewContent = false;
    
    // التحقق من الرسائل العامة الجديدة
    if (currentMessages.length > lastMessageCount.public) {
      lastMessageCount.public = currentMessages.length;
      if (currentChat.type === 'public') {
        hasNewContent = true;
      } else {
        // إظهار إشعار
        showNotificationBadge('public');
      }
    }
    
    // التحقق من الرسائل الخاصة الجديدة
    Object.keys(currentPrivateMessages).forEach(chatKey => {
      const msgs = currentPrivateMessages[chatKey];
      const oldCount = lastMessageCount.private[chatKey] || 0;
      
      if (msgs.length > oldCount) {
        lastMessageCount.private[chatKey] = msgs.length;
        
        // التحقق إذا كانت الرسالة الجديدة موجهة للمستخدم الحالي
        const newMessages = msgs.slice(oldCount);
        const hasMessagesForMe = newMessages.some(msg => msg.username !== currentUser.username);
        
        if (hasMessagesForMe) {
          const [user1, user2] = chatKey.split('_');
          const otherUser = user1 === currentUser.username ? user2 : user1;
          
          if (currentChat.type === 'private' && currentChat.userId === otherUser) {
            hasNewContent = true;
          } else {
            // إظهار إشعار
            showNotificationBadge('private', otherUser);
            playNotificationSound();
          }
        }
      }
    });
    
    // التحقق من رسائل المجموعات الجديدة
    Object.keys(currentGroupMessages).forEach(groupId => {
      const msgs = currentGroupMessages[groupId];
      const oldCount = lastMessageCount.group[groupId] || 0;
      
      if (msgs.length > oldCount) {
        lastMessageCount.group[groupId] = msgs.length;
        
        const newMessages = msgs.slice(oldCount);
        const hasMessagesForMe = newMessages.some(msg => msg.username !== currentUser.username);
        
        if (hasMessagesForMe) {
          if (currentChat.type === 'group' && currentChat.groupId === groupId) {
            hasNewContent = true;
          } else {
            showNotificationBadge('group', groupId);
            playNotificationSound();
          }
        }
      }
    });
    
    // التحقق من طلبات الصداقة الجديدة
    const pendingRequests = currentFriendRequests.filter(req => 
      req.to === currentUser.username && req.status === 'pending'
    );
    
    if (pendingRequests.length > lastFriendRequestCount) {
      lastFriendRequestCount = pendingRequests.length;
      // تحديث لوحة المستخدم لعرض العداد الجديد
      renderUserPanel();
      playNotificationSound();
    }
    
    // تحديث الواجهة إذا كانت هناك رسائل جديدة في المحادثة الحالية
    if (hasNewContent) {
      renderMessages();
    }
  }
  
  // دالة لإظهار شارة الإشعار
  function showNotificationBadge(type, identifier) {
    // يمكن تطوير هذه الدالة لإظهار شارة على الأصدقاء أو المجموعات
    console.log(`إشعار جديد: ${type} - ${identifier}`);
  }
  
  // دالة لتشغيل صوت الإشعار
  function playNotificationSound() {
    // صوت بسيط باستخدام Web Audio API
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch (e) {
      // تجاهل الأخطاء
    }
  }
  
  // التحقق من التحديثات كل ثانية
  setInterval(checkForNewMessages, 1000);
  
  // الاستماع لتغييرات localStorage من علامات تبويب أخرى
  window.addEventListener('storage', function(e) {
    if (e.key === 'messages' || e.key === 'privateMessages' || 
        e.key === 'groupMessages' || e.key === 'friendRequests' || 
        e.key === 'friends') {
      
      console.log(`📡 Storage event: ${e.key} changed`);
      
      // تحديث البيانات المحلية
      if (e.key === 'messages') {
        const newMessages = JSON.parse(e.newValue || '[]');
        messages.length = 0;
        messages.push(...newMessages);
        
        // تحديث الواجهة فوراً
        if (currentChat.type === 'public') {
          renderMessages();
        }
      } else if (e.key === 'privateMessages') {
        Object.assign(privateMessages, JSON.parse(e.newValue || '{}'));
        if (currentChat.type === 'private') {
          renderMessages();
        }
      } else if (e.key === 'groupMessages') {
        Object.assign(groupMessages, JSON.parse(e.newValue || '{}'));
        if (currentChat.type === 'group') {
          renderMessages();
        }
      } else if (e.key === 'friendRequests') {
        friendRequests.length = 0;
        friendRequests.push(...JSON.parse(e.newValue || '[]'));
        renderNotifications();
      } else if (e.key === 'friends') {
        friends.length = 0;
        friends.push(...JSON.parse(e.newValue || '[]'));
        renderFriendsList();
      }
      
      // تحديث العداد
      checkForNewMessages();
    }
  });

  // دالة للحصول على الأحرف الأولى من الاسم
  function getInitials(username) {
    const words = username.trim().split(' ');
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return username.substring(0, 2).toUpperCase();
  }

  // دالة للحصول على لون عشوائي للأفاتار
  function getAvatarColor(username) {
    const colors = ['#5865F2', '#3BA55D', '#FAA81A', '#EB459E', '#ED4245', '#00AFF4', '#9B59B6'];
    const index = username.charCodeAt(0) % colors.length;
    return colors[index];
  }

  // دالة لإنشاء HTML للأفاتار (مع دعم الصورة الشخصية)
  function getAvatarHTML(username) {
    const user = users.find(u => u.username === username);
    if (user && user.profilePicture) {
      return `<img src="${user.profilePicture}" alt="${username}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;" />`;
    }
    return getInitials(username);
  }

  // دالة للحصول على شارة الرتبة
  function getRoleBadge(username) {
    const user = users.find(u => u.username === username);
    if (user) {
      if (user.role === "superadmin") {
        return '<span class="role-badge superadmin" title="Super Admin">⚡</span>';
      } else if (user.role === "owner") {
        return '<span class="role-badge owner" title="Owner">👑</span>';
      } else {
        // مستخدم عادي
        return '<span class="role-badge member" title="عضو">👤</span>';
      }
    }
    return '<span class="role-badge member" title="عضو">👤</span>';
  }

  // دالة لفتح نافذة إدارة الرتبة
  function openRoleModal(username) {
    const user = users.find(u => u.username === username);
    if (!user || user.role === "superadmin") return;
    
    // إنشاء النافذة المنبثقة
    const modal = document.createElement("div");
    modal.className = "role-modal";
    modal.innerHTML = `
      <div class="role-modal-content">
        <div class="role-modal-header">
          <h3>إدارة رتبة المستخدم</h3>
          <button class="role-modal-close">✕</button>
        </div>
        <div class="role-modal-body">
          <div class="role-modal-user">
            <div class="user-avatar" style="width: 60px; height: 60px; font-size: 24px;">
              ${getAvatarHTML(username)}
            </div>
            <div class="role-modal-user-info">
              <div class="role-modal-username ${isOwner(username) ? 'owner-name' : ''}">
                ${username}
                ${getRoleBadge(username)}
              </div>
              <div class="role-modal-email">${user.email}</div>
            </div>
          </div>
          <div class="role-modal-actions">
            <div class="role-status">
              <span class="role-status-label">الرتبة الحالية:</span>
              <span class="role-status-value ${user.role === 'owner' ? 'owner-badge' : 'member-badge'}">
                ${user.role === 'owner' ? '👑 Owner' : '👤 عضو عادي'}
              </span>
            </div>
            <button class="role-action-btn ${user.role === 'owner' ? 'remove' : 'grant'}" id="toggle-role-btn">
              ${user.role === 'owner' ? '🚫 نزع رتبة Owner' : '👑 منح رتبة Owner'}
            </button>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // إغلاق النافذة
    const closeModal = () => {
      modal.remove();
    };
    
    modal.querySelector(".role-modal-close").addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    
    // زر تبديل الرتبة
    modal.querySelector("#toggle-role-btn").addEventListener("click", () => {
      if (toggleOwnerRole(username)) {
        closeModal();
        renderUsers();
        renderMessages();
      }
    });
    
    // إضافة انيميشن
    setTimeout(() => modal.classList.add("show"), 10);
  }

  // عرض الإشعارات
  function renderNotifications() {
    const notificationsContent = document.getElementById("notifications-content");
    const pendingRequests = friendRequests.filter(
      req => req.to === currentUser.username && req.status === 'pending'
    );
    
    if (pendingRequests.length === 0) {
      notificationsContent.innerHTML = '<div class="no-notifications">لا توجد طلبات صداقة</div>';
      return;
    }
    
    notificationsContent.innerHTML = '';
    pendingRequests.forEach((req, index) => {
      const actualIndex = friendRequests.indexOf(req);
      const div = document.createElement("div");
      div.className = "notification-item";
      div.innerHTML = `
        <div class="notification-user">
          <div class="user-avatar" style="width: 32px; height: 32px; font-size: 14px; margin-left: 8px;">
            ${getAvatarHTML(req.from)}
          </div>
          <div class="notification-info">
            <div class="notification-username">${req.from}</div>
            <div class="notification-text">أرسل لك طلب صداقة</div>
          </div>
        </div>
        <div class="notification-actions">
          <button class="notification-btn accept" data-index="${actualIndex}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </button>
          <button class="notification-btn reject" data-index="${actualIndex}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      `;
      
      div.querySelector('.accept').addEventListener('click', () => {
        acceptFriendRequest(actualIndex);
      });
      
      div.querySelector('.reject').addEventListener('click', () => {
        rejectFriendRequest(actualIndex);
      });
      
      notificationsContent.appendChild(div);
    });
  }


  // عرض قائمة الأصدقاء في الشريط الأوسط
  function renderFriendsList() {
    const friendsList = document.getElementById("friends-list");
    if (!friendsList) return;
    
    friendsList.innerHTML = "";

    // قسم الأصدقاء
    const myFriends = friends.filter(
      f => f.user1 === currentUser.username || f.user2 === currentUser.username
    );
    
    if (myFriends.length > 0) {
      myFriends.forEach(f => {
        const friendUsername = f.user1 === currentUser.username ? f.user2 : f.user1;
        const div = document.createElement("div");
        div.className = "user-item" + (currentChat.type === 'private' && currentChat.userId === friendUsername ? ' active-chat' : '');
        const roleClass = isOwner(friendUsername) ? "owner-name" : "";
        div.innerHTML = `
          <div class="user-avatar">
            ${getAvatarHTML(friendUsername)}
          </div>
          <div class="user-name ${roleClass}">
            ${friendUsername}
            ${getRoleBadge(friendUsername)}
          </div>
        `;
        div.addEventListener("click", () => {
          switchToPrivateChat(friendUsername);
          renderServerIcons();
          renderFriendsList();
        });
        friendsList.appendChild(div);
      });
    } else {
      friendsList.innerHTML = `
        <div style="padding: 20px; text-align: center; color: var(--discord-text-muted);">
          ${currentLanguage === 'ar' ? 'لا يوجد أصدقاء بعد' : 'No friends yet'}
        </div>
      `;
    }
  }

  // عرض أيقونات الخوادم والمجموعات في الشريط الجانبي الأيمن
  function renderServerIcons() {
    // تحديث حالة الأيقونات النشطة
    document.querySelectorAll('.server-icon').forEach(icon => {
      icon.classList.remove('active');
    });
    
    if (currentChat.type === 'home') {
      const homeIcon = document.getElementById('home-icon');
      if (homeIcon) homeIcon.classList.add('active');
    } else if (currentChat.type === 'public') {
      const publicIcon = document.getElementById('public-chat-icon');
      if (publicIcon) publicIcon.classList.add('active');
    } else if (currentChat.type === 'voice') {
      const voiceIcon = document.getElementById('voice-icon');
      if (voiceIcon) voiceIcon.classList.add('active');
    }
    
    // عرض المجموعات
    const groupsContainer = document.getElementById("server-groups-container");
    if (!groupsContainer) return;
    
    groupsContainer.innerHTML = "";
    
    const myGroups = groupChats.filter(g => 
      g.members.includes(currentUser.username)
    );
    
    myGroups.forEach(group => {
      const groupIcon = document.createElement("div");
      groupIcon.className = "server-icon" + (currentChat.type === 'group' && currentChat.groupId === group.id ? ' active' : '');
      groupIcon.title = group.name;
      groupIcon.innerHTML = `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
          <circle cx="9" cy="7" r="4"></circle>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
        </svg>
      `;
      groupIcon.addEventListener("click", () => {
        switchToGroupChat(group.id);
        renderServerIcons();
        renderFriendsList();
      });
      groupsContainer.appendChild(groupIcon);
    });
  }

  // ربط أحداث الأيقونات في الشريط الجانبي
  function initializeServerSidebar() {
    // Home icon
    const homeIcon = document.getElementById('home-icon');
    if (homeIcon) {
      homeIcon.addEventListener('click', () => {
        switchToHome();
        renderServerIcons();
        renderFriendsList();
      });
    }
    
    // Public chat icon
    const publicChatIcon = document.getElementById('public-chat-icon');
    if (publicChatIcon) {
      publicChatIcon.addEventListener('click', () => {
        switchToPublicChat();
        renderServerIcons();
        renderFriendsList();
      });
    }
    
    // Voice icon
    const voiceIcon = document.getElementById('voice-icon');
    if (voiceIcon) {
      voiceIcon.addEventListener('click', () => {
        currentChat = { type: 'voice', userId: null, groupId: null };
        renderChatContent();
        document.querySelector('.chat-header-title').textContent = currentLanguage === 'ar' ? 'Voice عام' : 'Public Voice';
        renderServerIcons();
        renderFriendsList();
      });
    }
    
    // Add group icon
    const addGroupIcon = document.getElementById('add-group-icon');
    if (addGroupIcon) {
      addGroupIcon.addEventListener('click', () => {
        openCreateGroupModal();
      });
    }
    
    // Search friends button in header
    const searchFriendsBtn = document.getElementById('search-friends-btn-header');
    if (searchFriendsBtn) {
      searchFriendsBtn.addEventListener('click', () => {
        openAddFriendModal();
      });
    }
  }

  // دوال إدارة طلبات الصداقة
  function sendFriendRequest(toUsername) {
    // التحقق من عدم وجود طلب سابق
    const existingRequest = friendRequests.find(
      req => req.from === currentUser.username && req.to === toUsername && req.status === 'pending'
    );
    if (existingRequest) {
      alert('لقد أرسلت طلب صداقة بالفعل لهذا المستخدم');
      return;
    }
    
    // التحقق من عدم كونهم أصدقاء بالفعل
    const areFriends = friends.some(
      f => (f.user1 === currentUser.username && f.user2 === toUsername) ||
           (f.user2 === currentUser.username && f.user1 === toUsername)
    );
    if (areFriends) {
      alert('أنتما أصدقاء بالفعل');
      return;
    }
    
    friendRequests.push({
      from: currentUser.username,
      to: toUsername,
      status: 'pending',
      timestamp: Date.now()
    });
    saveFriendRequests();
    alert('تم إرسال طلب الصداقة بنجاح');
  }
  
  function acceptFriendRequest(requestIndex) {
    const request = friendRequests[requestIndex];
    if (request && request.status === 'pending') {
      request.status = 'accepted';
      friends.push({
        user1: request.from,
        user2: request.to,
        timestamp: Date.now()
      });
      saveFriendRequests();
      saveFriends();
      renderNotifications();
      renderUsers();
      alert('تم قبول طلب الصداقة');
    }
  }
  
  function rejectFriendRequest(requestIndex) {
    const request = friendRequests[requestIndex];
    if (request && request.status === 'pending') {
      request.status = 'rejected';
      saveFriendRequests();
      renderNotifications();
      alert('تم رفض طلب الصداقة');
    }
  }
  
  function getPendingRequestsCount() {
    return friendRequests.filter(
      req => req.to === currentUser.username && req.status === 'pending'
    ).length;
  }
  
  function isFriend(username) {
    return friends.some(
      f => (f.user1 === currentUser.username && f.user2 === username) ||
           (f.user2 === currentUser.username && f.user1 === username)
    );
  }
  
  function getChatKey(user1, user2) {
    return [user1, user2].sort().join('_');
  }
  
  function switchToPrivateChat(username) {
    currentChat = { type: 'private', userId: username, groupId: null };
    renderChatContent();
    const chatTitle = currentLanguage === 'ar' ? `محادثة خاصة مع ${username}` : `Private chat with ${username}`;
    document.querySelector('.chat-header-title').textContent = chatTitle;
  }
  
  function switchToPublicChat() {
    currentChat = { type: 'public', userId: null, groupId: null };
    renderChatContent();
    document.querySelector('.chat-header-title').textContent = t('publicChat');
    updateChatInputPlaceholder();
  }
  
  function switchToGroupChat(groupId) {
    currentChat = { type: 'group', userId: null, groupId: groupId };
    renderChatContent();
    const group = groupChats.find(g => g.id === groupId);
    if (group) {
      document.querySelector('.chat-header-title').textContent = `${group.name}`;
    }
  }
  
  function switchToHome() {
    currentChat = { type: 'home', userId: null, groupId: null };
    renderChatContent();
    document.querySelector('.chat-header-title').textContent = t('home');
  }
  
  function updateChatInputPlaceholder() {
    const messageInput = document.getElementById("message-input");
    const sendBtn = document.getElementById("send-btn");
    
    if (messageInput && sendBtn) {
      sendBtn.textContent = t('send');
      
      if (currentChat.type === 'public') {
        messageInput.placeholder = `${t('sendMessage')} #${t('publicChat')}`;
      } else if (currentChat.type === 'private') {
        messageInput.placeholder = `${t('sendMessage')} ${currentChat.userId}`;
      } else if (currentChat.type === 'group') {
        const group = groupChats.find(g => g.id === currentChat.groupId);
        if (group) {
          messageInput.placeholder = `${t('sendMessage')} ${group.name}`;
        }
      }
    }
  }

  // عرض لوحة المستخدم في الأسفل
  function renderUserPanel() {
    const userPanel = document.getElementById("user-panel");
    if (!userPanel) return;
    
    const pendingCount = getPendingRequestsCount();
    
    userPanel.innerHTML = `
      <div class="user-panel-info" id="user-panel-info">
        <div class="user-panel-avatar">
          ${getAvatarHTML(currentUser.username)}
        </div>
        <div class="user-panel-name">${currentUser.username}</div>
      </div>
      <div class="user-panel-actions">
        <button id="notifications-btn" title="الإشعارات" class="icon-btn" style="position: relative;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
          </svg>
          ${pendingCount > 0 ? `<span class="notification-badge">${pendingCount}</span>` : ''}
        </button>
        <button id="settings-btn" title="الإعدادات" class="icon-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
        </button>
        <button id="logout-btn" title="تسجيل الخروج" class="icon-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="12" x2="9" y2="12"></line>
          </svg>
        </button>
      </div>
      
      <!-- Notifications Dropdown -->
      <div id="notifications-dropdown" class="settings-dropdown" style="display: none;">
        <div class="settings-header">طلبات الصداقة</div>
        <div id="notifications-content" class="notifications-content"></div>
      </div>
      
      <!-- Settings Dropdown -->
      <div id="settings-dropdown" class="settings-dropdown" style="display: none;">
        <div class="settings-header">${t('settings')}</div>
        
        <!-- Language Selector -->
        <div class="settings-item theme-selector-item">
          <span class="settings-label">${t('selectLanguage')}</span>
        </div>
        <div class="theme-options">
          ${Object.keys(languages).map(key => `
            <div class="theme-option language-option ${currentLanguage === key ? 'active' : ''}" data-language="${key}">
              <div class="language-flag">
                ${key === 'ar' ? '🇸🇦' : '🇬🇧'}
              </div>
              <span class="theme-name">${languages[key].name}</span>
              ${currentLanguage === key ? '<span class="theme-check">✓</span>' : ''}
            </div>
          `).join('')}
        </div>
        
        <!-- Theme Selector -->
        <div class="settings-item theme-selector-item">
          <span class="settings-label">${t('selectTheme')}</span>
        </div>
        <div class="theme-options">
          ${Object.keys(themes).map(key => `
            <div class="theme-option ${currentTheme === key ? 'active' : ''}" data-theme="${key}">
              <div class="theme-preview" style="background: ${themes[key].colors.primary};">
                <div class="theme-preview-dot" style="background: ${themes[key].colors.dark};"></div>
              </div>
              <span class="theme-name">${themes[key].name}</span>
              ${currentTheme === key ? '<span class="theme-check">✓</span>' : ''}
            </div>
          `).join('')}
        </div>
      </div>
    `;
    
    // ربط النقر على معلومات المستخدم للانتقال إلى صفحة الملف الشخصي
    const userPanelInfo = document.getElementById("user-panel-info");
    userPanelInfo.addEventListener("click", () => {
      window.location.href = "users_profiles.html";
    });
    
    // ربط زر الإشعارات
    const notificationsBtn = document.getElementById("notifications-btn");
    const notificationsDropdown = document.getElementById("notifications-dropdown");
    
    notificationsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const settingsDropdown = document.getElementById("settings-dropdown");
      settingsDropdown.style.display = "none";
      const isVisible = notificationsDropdown.style.display === "block";
      notificationsDropdown.style.display = isVisible ? "none" : "block";
      if (!isVisible) {
        renderNotifications();
      }
    });
    
    // ربط زر الإعدادات
    const settingsBtn = document.getElementById("settings-btn");
    const settingsDropdown = document.getElementById("settings-dropdown");
    
    settingsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      notificationsDropdown.style.display = "none";
      const isVisible = settingsDropdown.style.display === "block";
      settingsDropdown.style.display = isVisible ? "none" : "block";
    });
    
    // ربط اختيار اللغات
    const languageOptions = document.querySelectorAll(".language-option");
    languageOptions.forEach(option => {
      option.addEventListener("click", () => {
        const lang = option.getAttribute("data-language");
        applyLanguage(lang);
        
        // إعادة رسم الواجهة بالكامل
        initializeServerSidebar();
        renderServerIcons();
        renderFriendsList();
        renderUserPanel();
        renderChatContent();
        updateChatInputPlaceholder();
        
        // تحديث عنوان الشات الحالي
        if (currentChat.type === 'public') {
          document.querySelector('.chat-header-title').textContent = t('publicChat');
        } else if (currentChat.type === 'home') {
          document.querySelector('.chat-header-title').textContent = t('home');
        } else if (currentChat.type === 'private') {
          const chatTitle = currentLanguage === 'ar' ? `محادثة خاصة مع ${currentChat.userId}` : `Private chat with ${currentChat.userId}`;
          document.querySelector('.chat-header-title').textContent = chatTitle;
        }
      });
    });
    
    // ربط زر تسجيل الخروج
    const logoutBtn = document.getElementById("logout-btn");
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("currentUser");
      window.location.href = "signin_users.html";
    });
    
    // ربط اختيار الثيمات
    const themeOptions = document.querySelectorAll(".theme-option:not(.language-option)");
    themeOptions.forEach(option => {
      option.addEventListener("click", () => {
        const themeName = option.getAttribute("data-theme");
        if (themeName) {
          applyTheme(themeName);
          
          // تحديث الواجهة
          themeOptions.forEach(opt => opt.classList.remove("active"));
          option.classList.add("active");
          
          // إضافة علامة الصح
          document.querySelectorAll(".theme-option:not(.language-option) .theme-check").forEach(check => check.remove());
          const checkMark = document.createElement("span");
          checkMark.className = "theme-check";
          checkMark.textContent = "✓";
          option.appendChild(checkMark);
        }
      });
    });
  }

  // دالة لتنسيق الوقت
  function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    // إذا كانت الرسالة اليوم
    if (diff < 86400000) {
      return date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    }
    
    // إذا كانت بالأمس
    if (diff < 172800000) {
      return 'أمس ' + date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    }
    
    // تاريخ كامل
    return date.toLocaleDateString('ar-SA', { day: 'numeric', month: 'short' }) + ' ' +
           date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
  }

  // دالة لحذف رسالة
  function deleteMessage(index) {
    if (confirm('هل أنت متأكد من حذف هذه الرسالة؟')) {
      if (currentChat.type === 'public') {
        messages.splice(index, 1);
        localStorage.setItem("messages", JSON.stringify(messages));
        if (typeof saveMessagesToFirebase !== 'undefined') {
          saveMessagesToFirebase(messages);
        }
      } else if (currentChat.type === 'private') {
        const chatKey = getChatKey(currentUser.username, currentChat.userId);
        privateMessages[chatKey].splice(index, 1);
        savePrivateMessages();
      } else if (currentChat.type === 'group') {
        groupMessages[currentChat.groupId].splice(index, 1);
        saveGroupMessages();
      }
      renderMessages();
    }
  }

  // دالة للتحقق من صلاحية حذف الرسالة
  function canDeleteMessage(msg) {
    // Owner و SuperAdmin يستطيعون حذف أي رسالة
    if (isOwner(currentUser.username)) {
      return true;
    }
    // المستخدم العادي يستطيع حذف رسائله فقط
    return msg.username === currentUser.username;
  }

  // دالة للتحقق من صلاحية تعديل الرسالة
  function canEditMessage(msg) {
    // السوبر أدمين يستطيع تعديل جميع الرسائل
    if (isSuperAdmin(currentUser.username)) {
      return true;
    }
    // المستخدم العادي والأونر يستطيعون تعديل رسائلهم فقط
    return msg.username === currentUser.username;
  }

  // دالة لتعديل رسالة
  function editMessage(index) {
    let messagesToShow;
    if (currentChat.type === 'public') {
      messagesToShow = messages;
    } else if (currentChat.type === 'private') {
      messagesToShow = privateMessages[getChatKey(currentUser.username, currentChat.userId)];
    } else if (currentChat.type === 'group') {
      messagesToShow = groupMessages[currentChat.groupId];
    }
    const msg = messagesToShow[index];
    
    if (!msg || !canEditMessage(msg)) return;
    
    // إنشاء نافذة التعديل
    const modal = document.createElement("div");
    modal.className = "edit-modal";
    modal.innerHTML = `
      <div class="edit-modal-content">
        <div class="edit-modal-header">
          <h3>تعديل الرسالة</h3>
          <button class="edit-modal-close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="edit-modal-body">
          <textarea id="edit-message-input" class="edit-message-input" placeholder="اكتب رسالتك...">${msg.text}</textarea>
        </div>
        <div class="edit-modal-footer">
          <button class="edit-cancel-btn">إلغاء</button>
          <button class="edit-save-btn">حفظ</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    const textarea = modal.querySelector('#edit-message-input');
    const closeBtn = modal.querySelector('.edit-modal-close');
    const cancelBtn = modal.querySelector('.edit-cancel-btn');
    const saveBtn = modal.querySelector('.edit-save-btn');
    
    // تركيز على النص وتحديده
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    
    // إغلاق النافذة
    const closeModal = () => {
      modal.remove();
    };
    
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    
    // حفظ التعديل
    saveBtn.addEventListener('click', () => {
      const newText = textarea.value.trim();
      if (newText && newText !== msg.text) {
        msg.text = newText;
        msg.edited = true;
        msg.editedAt = Date.now();
        
        if (currentChat.type === 'public') {
          localStorage.setItem("messages", JSON.stringify(messages));
          if (typeof saveMessagesToFirebase !== 'undefined') {
            saveMessagesToFirebase(messages);
          }
        } else if (currentChat.type === 'private') {
          savePrivateMessages();
        } else if (currentChat.type === 'group') {
          saveGroupMessages();
        }
        
        renderMessages();
      }
      closeModal();
    });
    
    // حفظ بالضغط على Ctrl+Enter
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.ctrlKey) {
        saveBtn.click();
      } else if (e.key === 'Escape') {
        closeModal();
      }
    });
    
    // إضافة انيميشن
    setTimeout(() => modal.classList.add("show"), 10);
  }

  // دالة لتحديث حالة المشاهدة للرسائل
  function markMessagesAsSeen() {
    let messagesToShow = [];
    let needsSave = false;
    
    if (currentChat.type === 'public') {
      messagesToShow = messages;
      messages.forEach(msg => {
        if (msg.username !== currentUser.username) {
          if (!msg.seenBy) {
            msg.seenBy = [];
          }
          if (!msg.seenBy.includes(currentUser.username)) {
            msg.seenBy.push(currentUser.username);
            needsSave = true;
          }
        }
      });
      if (needsSave) {
        localStorage.setItem("messages", JSON.stringify(messages));
        if (typeof saveMessagesToFirebase !== 'undefined') {
          saveMessagesToFirebase(messages);
        }
      }
    } else if (currentChat.type === 'private') {
      // رسائل خاصة
      const chatKey = getChatKey(currentUser.username, currentChat.userId);
      if (privateMessages[chatKey]) {
        messagesToShow = privateMessages[chatKey];
        messagesToShow.forEach(msg => {
          if (msg.username !== currentUser.username) {
            if (!msg.seenBy) {
              msg.seenBy = [];
            }
            if (!msg.seenBy.includes(currentUser.username)) {
              msg.seenBy.push(currentUser.username);
              needsSave = true;
            }
          }
        });
        if (needsSave) {
          savePrivateMessages();
        }
      }
    } else if (currentChat.type === 'group') {
      // رسائل المجموعة
      if (groupMessages[currentChat.groupId]) {
        messagesToShow = groupMessages[currentChat.groupId];
        messagesToShow.forEach(msg => {
          if (msg.username !== currentUser.username) {
            if (!msg.seenBy) {
              msg.seenBy = [];
            }
            if (!msg.seenBy.includes(currentUser.username)) {
              msg.seenBy.push(currentUser.username);
              needsSave = true;
            }
          }
        });
        if (needsSave) {
          saveGroupMessages();
        }
      }
    }
  }
  
  // دالة للحصول على نص المشاهدة
  function getSeenText(msg) {
    if (!msg.seenBy || msg.seenBy.length === 0) {
      return '';
    }
    
    // فقط صاحب الرسالة يرى من شاهد رسالته
    if (msg.username !== currentUser.username) {
      return '';
    }
    
    if (currentChat.type === 'public') {
      // في المحادثة العامة، نعرض عدد المشاهدات
      const count = msg.seenBy.length;
      if (count === 1) {
        return `شوهدت بواسطة ${msg.seenBy[0]}`;
      } else if (count === 2) {
        return `شوهدت بواسطة ${msg.seenBy.join(' و ')}`;
      } else if (count > 2) {
        return `شوهدت بواسطة ${msg.seenBy[0]} و ${count - 1} آخرين`;
      }
    } else {
      // في المحادثة الخاصة
      if (msg.seenBy.length > 0) {
        return `شوهدت`;
      }
    }
    
    return '';
  }

  // عرض الرسائل بستايل Discord
  function renderMessages() {
    console.log('renderMessages called, currentChat:', currentChat);
    console.log('messagesDiv exists:', !!messagesDiv);
    
    if (!messagesDiv) {
      console.error('messagesDiv not found!');
      return;
    }
    
    messagesDiv.innerHTML = "";
    
    let messagesToShow = [];
    
    if (currentChat.type === 'public') {
      messagesToShow = messages;
    } else if (currentChat.type === 'private') {
      // رسائل خاصة
      const chatKey = getChatKey(currentUser.username, currentChat.userId);
      messagesToShow = privateMessages[chatKey] || [];
    } else if (currentChat.type === 'group') {
      // رسائل المجموعة
      messagesToShow = groupMessages[currentChat.groupId] || [];
    }
    
    // تحديث حالة المشاهدة
    markMessagesAsSeen();
    
    messagesToShow.forEach((msg, index) => {
      console.log(`Rendering message ${index}:`, msg);
      
      const div = document.createElement("div");
      div.className = "message" + (msg.username === currentUser.username ? " me" : "");
      
      const timestamp = msg.timestamp || Date.now();
      const canDelete = canDeleteMessage(msg);
      const canEdit = canEditMessage(msg);
      const authorRoleClass = isOwner(msg.username) ? "owner-name" : "";
      const seenText = getSeenText(msg);
      
      try {
        let messageContent = '';
        
        // رسالة نصية
        if (msg.text) {
          messageContent = `<div class="message-text">${msg.text}</div>`;
        }
        
        // رسالة صورة
        if (msg.image) {
          messageContent += `<div class="message-image-container">
            <img src="${msg.image}" alt="صورة" class="message-image" />
          </div>`;
        }
        
        // رسالة موقع
        if (msg.location) {
          messageContent += `<div class="message-location">
            <div class="location-header">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>موقع جغرافي</span>
            </div>
            <div class="location-map" id="map-${index}" data-lat="${msg.location.lat}" data-lng="${msg.location.lng}"></div>
            <a href="https://www.google.com/maps?q=${msg.location.lat},${msg.location.lng}" target="_blank" class="location-link">
              عرض في خرائط جوجل
            </a>
          </div>`;
        }
        
        div.innerHTML = `
          <div class="message-avatar">
            ${getAvatarHTML(msg.username)}
          </div>
          <div class="message-content">
            <div class="message-header">
              <span class="message-author ${authorRoleClass}">
                ${msg.username}
                ${getRoleBadge(msg.username)}
              </span>
              <span class="message-timestamp">
                ${formatTime(timestamp)}
                ${msg.edited ? '<span class="edited-badge" title="تم التعديل في ' + formatTime(msg.editedAt || timestamp) + '">معدلة</span>' : ''}
              </span>
            </div>
            ${messageContent}
            ${seenText ? `<div class="message-seen">${seenText}</div>` : ''}
          </div>
          <div class="message-actions">
            ${canEdit ? `<button class="message-edit-btn" data-index="${index}" title="تعديل الرسالة">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            </button>` : ''}
            ${canDelete ? `<button class="message-delete-btn" data-index="${index}" title="حذف الرسالة">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>` : ''}
          </div>
        `;
        
        messagesDiv.appendChild(div);
        console.log(`Message ${index} rendered successfully`);
        
        // تهيئة الخريطة إذا كانت الرسالة تحتوي على موقع
        if (msg.location) {
          setTimeout(() => {
            initMessageMap(index, msg.location.lat, msg.location.lng);
          }, 100);
        }
        
        // ربط زر التعديل
        if (canEdit) {
          const editBtn = div.querySelector('.message-edit-btn');
          if (editBtn) {
            editBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              editMessage(index);
            });
          }
        }
        
        // ربط زر الحذف
        if (canDelete) {
          const deleteBtn = div.querySelector('.message-delete-btn');
          if (deleteBtn) {
            deleteBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              deleteMessage(index);
            });
          }
        }
      } catch (error) {
        console.error(`Error rendering message ${index}:`, error);
      }
    });
    
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
    console.log('All messages rendered, scrolled to bottom');
  }

  sendBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const text = messageInput.value.trim();
    console.log('Send button clicked, text:', text);
    
    if (text) {
      const newMessage = { 
        username: currentUser.username, 
        text: text,
        timestamp: Date.now()
      };
      
      if (currentChat.type === 'public') {
        // استخدام النظام الجديد المضمون
        if (window.messagingSystem) {
          window.messagingSystem.sendMessage(newMessage);
          console.log('⚡ Message sent via new system');
        } else {
          // fallback للطريقة القديمة
          messages.push(newMessage);
          localStorage.setItem("messages", JSON.stringify(messages));
          console.log('⚠️ Using fallback method');
        }
        
        // تحديث الواجهة فوراً
        renderMessages();
        
      } else if (currentChat.type === 'private') {
        // رسالة خاصة
        const chatKey = getChatKey(currentUser.username, currentChat.userId);
        if (!privateMessages[chatKey]) {
          privateMessages[chatKey] = [];
        }
        privateMessages[chatKey].push(newMessage);
        savePrivateMessages();
      } else if (currentChat.type === 'group') {
        // رسالة مجموعة
        if (!groupMessages[currentChat.groupId]) {
          groupMessages[currentChat.groupId] = [];
        }
        groupMessages[currentChat.groupId].push(newMessage);
        saveGroupMessages();
      }
      
      messageInput.value = "";
      console.log('Message added');
      console.log('Calling renderMessages...');
      
      renderMessages();
    }
  });

  messageInput.addEventListener("keypress", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendBtn.click();
    }
  });
  
  // ربط أزرار الصورة والموقع
  const imageBtn = document.getElementById("image-btn");
  const locationBtn = document.getElementById("location-btn");
  
  if (imageBtn) {
    imageBtn.addEventListener("click", (e) => {
      e.preventDefault();
      sendImage();
    });
  }
  
  if (locationBtn) {
    locationBtn.addEventListener("click", (e) => {
      e.preventDefault();
      sendLocation();
    });
  }

  // دالة لإنشاء مجموعة جديدة
  function openCreateGroupModal() {
    const myFriends = friends.filter(
      f => f.user1 === currentUser.username || f.user2 === currentUser.username
    );
    
    if (myFriends.length === 0) {
      alert('يجب أن يكون لديك أصدقاء لإنشاء مجموعة');
      return;
    }
    
    const modal = document.createElement("div");
    modal.className = "group-modal";
    
    const friendsCheckboxes = myFriends.map(f => {
      const friendUsername = f.user1 === currentUser.username ? f.user2 : f.user1;
      return `
        <label class="friend-checkbox-item">
          <input type="checkbox" value="${friendUsername}" class="friend-checkbox">
          <div class="friend-checkbox-info">
            <div class="user-avatar" style="width: 32px; height: 32px; font-size: 14px;">
              ${getAvatarHTML(friendUsername)}
            </div>
            <span>${friendUsername}</span>
          </div>
        </label>
      `;
    }).join('');
    
    modal.innerHTML = `
      <div class="group-modal-content">
        <div class="group-modal-header">
          <h3>إنشاء مجموعة جديدة</h3>
          <button class="group-modal-close">✕</button>
        </div>
        <div class="group-modal-body">
          <div class="form-group">
            <label>اسم المجموعة</label>
            <input type="text" id="group-name-input" placeholder="أدخل اسم المجموعة" class="group-name-input">
          </div>
          <div class="form-group">
            <label>اختر الأصدقاء (على الأقل صديق واحد)</label>
            <div class="friends-list-checkboxes">
              ${friendsCheckboxes}
            </div>
          </div>
        </div>
        <div class="group-modal-footer">
          <button class="group-cancel-btn">إلغاء</button>
          <button class="group-create-btn">إنشاء المجموعة</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    const closeModal = () => {
      modal.remove();
    };
    
    modal.querySelector(".group-modal-close").addEventListener("click", closeModal);
    modal.querySelector(".group-cancel-btn").addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    
    modal.querySelector(".group-create-btn").addEventListener("click", () => {
      const groupName = document.getElementById("group-name-input").value.trim();
      const selectedFriends = Array.from(document.querySelectorAll(".friend-checkbox:checked"))
        .map(cb => cb.value);
      
      if (!groupName) {
        alert('يرجى إدخال اسم المجموعة');
        return;
      }
      
      if (selectedFriends.length === 0) {
        alert('يرجى اختيار صديق واحد على الأقل');
        return;
      }
      
      const newGroup = {
        id: 'group_' + Date.now(),
        name: groupName,
        members: [currentUser.username, ...selectedFriends],
        createdBy: currentUser.username,
        createdAt: Date.now()
      };
      
      groupChats.push(newGroup);
      saveGroupChats();
      
      closeModal();
      renderUsers();
      alert('تم إنشاء المجموعة بنجاح');
    });
    
    setTimeout(() => modal.classList.add("show"), 10);
  }
  
  // دالة لإرسال صورة
  function sendImage() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        if (file.size > 5 * 1024 * 1024) {
          alert('حجم الصورة يجب أن يكون أقل من 5 ميجابايت');
          return;
        }
        
        const reader = new FileReader();
        reader.onload = (event) => {
          const imageData = event.target.result;
          
          const newMessage = {
            username: currentUser.username,
            image: imageData,
            timestamp: Date.now()
          };
          
          if (currentChat.type === 'public') {
            messages.push(newMessage);
            localStorage.setItem("messages", JSON.stringify(messages));
            if (typeof saveMessagesToFirebase !== 'undefined') {
              saveMessagesToFirebase(messages);
            }
          } else if (currentChat.type === 'private') {
            const chatKey = getChatKey(currentUser.username, currentChat.userId);
            if (!privateMessages[chatKey]) {
              privateMessages[chatKey] = [];
            }
            privateMessages[chatKey].push(newMessage);
            savePrivateMessages();
          } else if (currentChat.type === 'group') {
            if (!groupMessages[currentChat.groupId]) {
              groupMessages[currentChat.groupId] = [];
            }
            groupMessages[currentChat.groupId].push(newMessage);
            saveGroupMessages();
          }
          
          renderMessages();
        };
        reader.readAsDataURL(file);
      }
    };
    
    input.click();
  }
  
  // دالة لإرسال الموقع
  function sendLocation() {
    if (!navigator.geolocation) {
      alert('المتصفح لا يدعم تحديد الموقع الجغرافي');
      return;
    }
    
    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'loading-location';
    loadingMsg.textContent = 'جاري الحصول على موقعك...';
    document.body.appendChild(loadingMsg);
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        loadingMsg.remove();
        
        const newMessage = {
          username: currentUser.username,
          location: {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          },
          timestamp: Date.now()
        };
        
        if (currentChat.type === 'public') {
          messages.push(newMessage);
          localStorage.setItem("messages", JSON.stringify(messages));
          if (typeof saveMessagesToFirebase !== 'undefined') {
            saveMessagesToFirebase(messages);
          }
        } else if (currentChat.type === 'private') {
          const chatKey = getChatKey(currentUser.username, currentChat.userId);
          if (!privateMessages[chatKey]) {
            privateMessages[chatKey] = [];
          }
          privateMessages[chatKey].push(newMessage);
          savePrivateMessages();
        } else if (currentChat.type === 'group') {
          if (!groupMessages[currentChat.groupId]) {
            groupMessages[currentChat.groupId] = [];
          }
          groupMessages[currentChat.groupId].push(newMessage);
          saveGroupMessages();
        }
        
        renderMessages();
      },
      (error) => {
        loadingMsg.remove();
        alert('فشل الحصول على الموقع. يرجى التأكد من تفعيل خدمات الموقع.');
      }
    );
  }
  
  // دالة لتهيئة الخريطة في الرسالة
  function initMessageMap(messageIndex, lat, lng) {
    const mapElement = document.getElementById(`map-${messageIndex}`);
    if (!mapElement || !window.L) return;
    
    const map = L.map(mapElement, {
      center: [lat, lng],
      zoom: 15,
      scrollWheelZoom: false,
      dragging: false,
      zoomControl: false
    });
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    
    L.marker([lat, lng]).addTo(map);
  }

  // دالة لعرض الصفحة الرئيسية
  function renderHomePage() {
    messagesDiv.innerHTML = `
      <div class="home-page">
        <div class="home-welcome">
          <div class="home-avatar">
            ${getAvatarHTML(currentUser.username)}
          </div>
          <h2>مرحباً، ${currentUser.username}!</h2>
          <p>ابدأ محادثة جديدة أو أنشئ مجموعة</p>
        </div>
        
        <div class="home-actions">
          <div class="home-action-card" id="home-add-friend">
            <div class="home-action-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="8.5" cy="7" r="4"></circle>
                <line x1="20" y1="8" x2="20" y2="14"></line>
                <line x1="23" y1="11" x2="17" y2="11"></line>
              </svg>
            </div>
            <h3>إضافة صديق</h3>
            <p>ابحث عن أصدقاء جدد وأضفهم</p>
          </div>
          
          <div class="home-action-card" id="home-search-group">
            <div class="home-action-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
            </div>
            <h3>البحث عن مجموعة</h3>
            <p>ابحث عن المجموعات الموجودة</p>
          </div>
          
          <div class="home-action-card" id="home-create-group">
            <div class="home-action-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </div>
            <h3>إنشاء مجموعة</h3>
            <p>أنشئ مجموعة جديدة مع أصدقائك</p>
          </div>
        </div>
      </div>
    `;
    
    const homeAddFriend = document.getElementById('home-add-friend');
    if (homeAddFriend) homeAddFriend.addEventListener('click', openAddFriendModal);
    
    const homeSearchGroup = document.getElementById('home-search-group');
    if (homeSearchGroup) homeSearchGroup.addEventListener('click', openSearchGroupModal);
    
    const homeCreateGroup = document.getElementById('home-create-group');
    if (homeCreateGroup) homeCreateGroup.addEventListener('click', openCreateGroupModal);
  }

  // دالة موحدة لعرض المحتوى
  function renderChatContent() {
    if (!messagesDiv) return;
    
    const chatInput = document.querySelector('.chat-input');
    if (currentChat.type === 'home') {
      chatInput.style.display = 'none';
      renderHomePage();
      return;
    } else {
      chatInput.style.display = 'flex';
    }
    
    renderMessages();
  }

  // دالة لفتح نافذة إضافة صديق
  function openAddFriendModal() {
    const nonFriends = users.filter(u => 
      u.username !== currentUser.username && !isFriend(u.username)
    );
    
    if (nonFriends.length === 0) {
      alert('جميع المستخدمين أصدقاء بالفعل!');
      return;
    }
    
    const modal = document.createElement("div");
    modal.className = "search-modal";
    
    modal.innerHTML = `
      <div class="search-modal-content">
        <div class="search-modal-header">
          <h3>إضافة صديق</h3>
          <button class="search-modal-close">✕</button>
        </div>
        <div class="search-modal-body">
          <div class="search-input-container">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.35-4.35"></path>
            </svg>
            <input type="text" id="search-friend-input" placeholder="ابحث عن مستخدم..." class="search-input">
          </div>
          <div class="search-results" id="search-friend-results"></div>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    const closeModal = () => modal.remove();
    const searchInput = document.getElementById('search-friend-input');
    const searchResults = document.getElementById('search-friend-results');
    
    const renderSearchResults = (query = '') => {
      const filtered = nonFriends.filter(u => 
        u.username.toLowerCase().includes(query.toLowerCase())
      );
      
      if (filtered.length === 0) {
        searchResults.innerHTML = '<div class="no-results">لا توجد نتائج</div>';
        return;
      }
      
      searchResults.innerHTML = filtered.map(u => `
        <div class="search-result-item">
          <div class="user-avatar">${getAvatarHTML(u.username)}</div>
          <div class="search-result-info">
            <div class="user-name">${u.username}</div>
            <div class="user-email">${u.email}</div>
          </div>
          <button class="search-add-btn" data-username="${u.username}">إضافة</button>
        </div>
      `).join('');
      
      searchResults.querySelectorAll('.search-add-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          sendFriendRequest(btn.dataset.username);
          closeModal();
        });
      });
    };
    
    searchInput.addEventListener('input', (e) => renderSearchResults(e.target.value));
    modal.querySelector('.search-modal-close').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    
    renderSearchResults();
    setTimeout(() => modal.classList.add('show'), 10);
  }
  
  // دالة لفتح نافذة البحث عن مجموعة
  function openSearchGroupModal() {
    if (groupChats.length === 0) {
      alert('لا توجد مجموعات حالياً');
      return;
    }
    
    const modal = document.createElement("div");
    modal.className = "search-modal";
    
    modal.innerHTML = `
      <div class="search-modal-content">
        <div class="search-modal-header">
          <h3>البحث عن مجموعة</h3>
          <button class="search-modal-close">✕</button>
        </div>
        <div class="search-modal-body">
          <div class="search-input-container">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.35-4.35"></path>
            </svg>
            <input type="text" id="search-group-input" placeholder="ابحث عن مجموعة..." class="search-input">
          </div>
          <div class="search-results" id="search-group-results"></div>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    const closeModal = () => modal.remove();
    const searchInput = document.getElementById('search-group-input');
    const searchResults = document.getElementById('search-group-results');
    
    const renderSearchResults = (query = '') => {
      const filtered = groupChats.filter(g => 
        g.name.toLowerCase().includes(query.toLowerCase())
      );
      
      if (filtered.length === 0) {
        searchResults.innerHTML = '<div class="no-results">لا توجد نتائج</div>';
        return;
      }
      
      searchResults.innerHTML = filtered.map(g => {
        const isMember = g.members.includes(currentUser.username);
        return `
          <div class="search-result-item">
            <div class="user-avatar chat-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </div>
            <div class="search-result-info">
              <div class="user-name">${g.name}</div>
              <div class="user-email">${g.members.length} عضو</div>
            </div>
            ${isMember ? 
              `<button class="search-view-btn" data-group-id="${g.id}">عرض</button>` :
              `<span class="member-badge">عضو</span>`
            }
          </div>
        `;
      }).join('');
      
      searchResults.querySelectorAll('.search-view-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          switchToGroupChat(btn.dataset.groupId);
          renderUsers();
          closeModal();
        });
      });
    };
    
    searchInput.addEventListener('input', (e) => renderSearchResults(e.target.value));
    modal.querySelector('.search-modal-close').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    
    renderSearchResults();
    setTimeout(() => modal.classList.add('show'), 10);
  }

  initializeServerSidebar();
  renderServerIcons();
  renderFriendsList();
  renderUserPanel();
  
  // تهيئة الشات العام كصفحة افتراضية
  switchToPublicChat();
  renderChatContent();
  updateChatInputPlaceholder();
  
  // ==== Mobile Menu Toggle ====
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const friendsSidebar = document.getElementById('friends-sidebar');
  const mobileOverlay = document.getElementById('mobile-overlay');
  
  if (mobileMenuToggle && friendsSidebar && mobileOverlay) {
    // فتح القائمة
    mobileMenuToggle.addEventListener('click', () => {
      friendsSidebar.classList.add('active');
      mobileOverlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    });
    
    // إغلاق القائمة عند النقر على الخلفية
    mobileOverlay.addEventListener('click', () => {
      friendsSidebar.classList.remove('active');
      mobileOverlay.classList.remove('active');
      document.body.style.overflow = '';
    });
    
    // إغلاق القائمة عند اختيار محادثة على الجوال
    const closeMobileMenuOnSelect = () => {
      if (window.innerWidth <= 600) {
        friendsSidebar.classList.remove('active');
        mobileOverlay.classList.remove('active');
        document.body.style.overflow = '';
      }
    };
    
    // إضافة listener لجميع عناصر قائمة الأصدقاء
    document.addEventListener('click', (e) => {
      if (e.target.closest('.user-item') || e.target.closest('.server-icon')) {
        closeMobileMenuOnSelect();
      }
    });
  }
  
  // تهيئة عدادات الرسائل
  Object.keys(privateMessages).forEach(chatKey => {
    lastMessageCount.private[chatKey] = (privateMessages[chatKey] || []).length;
  });
  
  Object.keys(groupMessages).forEach(groupId => {
    lastMessageCount.group[groupId] = (groupMessages[groupId] || []).length;
  });
  
  // إغلاق القوائم المنسدلة عند النقر في أي مكان خارجها
  document.addEventListener("click", (e) => {
    const settingsDropdown = document.getElementById("settings-dropdown");
    const settingsBtn = document.getElementById("settings-btn");
    const notificationsDropdown = document.getElementById("notifications-dropdown");
    const notificationsBtn = document.getElementById("notifications-btn");
    const userPanel = document.getElementById("user-panel");
    
    if (settingsDropdown && settingsBtn && userPanel) {
      if (!settingsDropdown.contains(e.target) && !settingsBtn.contains(e.target)) {
        settingsDropdown.style.display = "none";
      }
    }
    
    if (notificationsDropdown && notificationsBtn && userPanel) {
      if (!notificationsDropdown.contains(e.target) && !notificationsBtn.contains(e.target)) {
        notificationsDropdown.style.display = "none";
      }
    }
  });
  
  // ==== تفعيل الاستماع الفوري من Firebase ====
  
  // فحص Firebase وعرض تحذير إذا لزم
  function checkFirebaseRules() {
    if (typeof database !== 'undefined' && database) {
      // محاولة قراءة البيانات للتحقق من القواعد
      database.ref('messages/public').once('value')
        .then(() => {
          // القواعد تعمل بشكل صحيح
          console.log('✅ Firebase rules are working correctly');
        })
        .catch((error) => {
          // القواعد مقفلة - عرض التحذير
          console.error('❌ Firebase rules need to be fixed:', error);
          const warningBanner = document.getElementById('firebase-warning');
          if (warningBanner) {
            warningBanner.style.display = 'block';
          }
        });
    }
  }
  
  // فحص القواعد بعد 3 ثواني من تحميل الصفحة
  setTimeout(checkFirebaseRules, 3000);
  
  // ==== تفعيل نظام الرسائل الفورية المضمون ====
  
  let previousMessageCount = 0;
  let isFirstLoad = true;
  
  // استخدام النظام الجديد المضمون
  if (window.messagingSystem) {
    window.messagingSystem.subscribe((firebaseMessages) => {
      if (!firebaseMessages) return;
      
      const newCount = firebaseMessages.length;
      const hasNew = newCount > previousMessageCount && !isFirstLoad;
      
      console.log(`📨 MESSAGES UPDATE: ${newCount} messages (previous: ${previousMessageCount})`);
      
      // تحديث المتغير العالمي messages
      messages.length = 0;
      messages.push(...firebaseMessages);
      
      // تحديث localStorage للتأكد
      localStorage.setItem('messages', JSON.stringify(firebaseMessages));
      
      // رسم الرسائل إذا في الشات العام
      if (currentChat.type === 'public') {
        renderMessages();
        
        // تشغيل الصوت فقط للرسائل الجديدة
        if (hasNew) {
          playNotificationSound();
        }
      }
      
      // تحديث العداد
      previousMessageCount = newCount;
      lastMessageCount.public = newCount;
      checkForNewMessages();
      
      // بعد التحميل الأول
      if (isFirstLoad) {
        isFirstLoad = false;
        console.log('✅ First load complete');
      }
    });
    
    console.log('✅ Messaging system activated - 3 methods active');
  } else {
    console.error('❌ Messaging system not found!');
  }
  
  // الاستماع للرسائل الخاصة
  if (typeof listenToPrivateMessages !== 'undefined') {
    listenToPrivateMessages((firebasePrivateMessages) => {
      if (firebasePrivateMessages && Object.keys(firebasePrivateMessages).length > 0) {
        // تحديث localStorage
        localStorage.setItem("privateMessages", JSON.stringify(firebasePrivateMessages));
        
        // تحديث المتغير المحلي
        Object.keys(privateMessages).forEach(key => delete privateMessages[key]);
        Object.assign(privateMessages, firebasePrivateMessages);
        
        // إعادة رسم الرسائل إذا كنا في دردشة خاصة
        if (currentChat.type === 'private') {
          renderMessages();
        }
        
        // تحديث العداد
        checkForNewMessages();
      }
    });
    console.log('✅ الاستماع الفوري للرسائل الخاصة مُفعّل');
  }
  
  // الاستماع لرسائل المجموعات
  if (typeof listenToGroupMessages !== 'undefined') {
    listenToGroupMessages((firebaseGroupMessages) => {
      if (firebaseGroupMessages && Object.keys(firebaseGroupMessages).length > 0) {
        // تحديث localStorage
        localStorage.setItem("groupMessages", JSON.stringify(firebaseGroupMessages));
        
        // تحديث المتغير المحلي
        Object.keys(groupMessages).forEach(key => delete groupMessages[key]);
        Object.assign(groupMessages, firebaseGroupMessages);
        
        // إعادة رسم الرسائل إذا كنا في دردشة مجموعة
        if (currentChat.type === 'group') {
          renderMessages();
        }
        
        // تحديث العداد
        checkForNewMessages();
      }
    });
    console.log('✅ الاستماع الفوري لرسائل المجموعات مُفعّل');
  }
  
  // الاستماع لطلبات الصداقة
  if (typeof listenToFriendRequests !== 'undefined') {
    listenToFriendRequests((firebaseFriendRequests) => {
      if (firebaseFriendRequests && firebaseFriendRequests.length > 0) {
        // تحديث localStorage
        localStorage.setItem("friendRequests", JSON.stringify(firebaseFriendRequests));
        
        // تحديث المتغير المحلي
        friendRequests.length = 0;
        friendRequests.push(...firebaseFriendRequests);
        
        // تحديث العداد والواجهة
        checkForNewMessages();
        renderNotifications();
      }
    });
    console.log('✅ الاستماع الفوري لطلبات الصداقة مُفعّل');
  }
  
  // الاستماع لقائمة الأصدقاء
  if (typeof listenToFriends !== 'undefined') {
    listenToFriends((firebaseFriends) => {
      if (firebaseFriends && firebaseFriends.length > 0) {
        // تحديث localStorage
        localStorage.setItem("friends", JSON.stringify(firebaseFriends));
        
        // تحديث المتغير المحلي
        friends.length = 0;
        friends.push(...firebaseFriends);
        
        // تحديث الواجهة
        renderFriendsList();
      }
    });
    console.log('✅ الاستماع الفوري لقائمة الأصدقاء مُفعّل');
  }
  
  // الاستماع للمجموعات
  if (typeof listenToGroupChats !== 'undefined') {
    listenToGroupChats((firebaseGroupChats) => {
      if (firebaseGroupChats && firebaseGroupChats.length > 0) {
        // تحديث localStorage
        localStorage.setItem("groupChats", JSON.stringify(firebaseGroupChats));
        
        // تحديث المتغير المحلي
        groupChats.length = 0;
        groupChats.push(...firebaseGroupChats);
        
        // تحديث الواجهة
        renderFriendsList();
      }
    });
    console.log('✅ الاستماع الفوري للمجموعات مُفعّل');
  }
  
  // الاستماع لتحديثات بيانات المستخدمين (للصور والبروفايلات)
  if (typeof listenToUsers !== 'undefined') {
    listenToUsers((firebaseUsers) => {
      if (firebaseUsers && firebaseUsers.length > 0) {
        // تحديث localStorage
        localStorage.setItem("users", JSON.stringify(firebaseUsers));
        
        // تحديث المتغير المحلي
        users.length = 0;
        users.push(...firebaseUsers);
        
        // تحديث currentUser إذا تغيرت بياناته
        if (currentUser) {
          const updatedCurrentUser = firebaseUsers.find(u => u.username === currentUser.username);
          if (updatedCurrentUser) {
            currentUser = updatedCurrentUser;
            localStorage.setItem("currentUser", JSON.stringify(currentUser));
          }
        }
        
        // تحديث الواجهة
        renderMessages(); // لتحديث صور البروفايل في الرسائل
        renderFriendsList(); // لتحديث صور الأصدقاء
        renderUserPanel(); // لتحديث صورة المستخدم الحالي
        
        console.log('🔄 Updated users data - profile pictures refreshed!');
      }
    });
    console.log('✅ الاستماع الفوري لبيانات المستخدمين مُفعّل (للصور والبروفايلات)');
  }
}