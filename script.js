const firebaseConfig = {
  apiKey: "AIzaSyB5XNBS-HlsT5WT2NhRoz8G7A6adh7wxwE",
  authDomain: "manar-218ea.firebaseapp.com",
  projectId: "manar-218ea",
  storageBucket: "manar-218ea.firebasestorage.app",
  messagingSenderId: "383985722780",
  appId: "1:383985722780:web:1781d2b0f944a25f371459",
  measurementId: "G-48J9NFFDDM",
  databaseURL: "https://manar-218ea-default-rtdb.firebaseio.com"
};

if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const db = firebase.database();

let currentRole = 'girl';
let userLocation = { lat: 0, lng: 0 };
let emergencySiren = new Audio('https://www.soundjay.com/buttons/beep-01a.mp3');

// دالة تنظيف الإيميل لاستخدامه كمسار
function getSafePath(email) { return email.toLowerCase().replace(/[.#$\[\]]/g, "_"); }

// اختيار الدور عند تسجيل الدخول
window.selectRole = function(role) {
    currentRole = role;
    document.getElementById('optGirl').classList.toggle('active', role === 'girl');
    document.getElementById('optParent').classList.toggle('active', role === 'parent');
};

// دالة تأكيد الدخول وحفظ البيانات
window.confirmLogin = function() {
    const email = document.getElementById('userEmail').value;
    if(!email) return alert("يرجى إدخال البريد الإلكتروني");
    
    // حفظ البيانات في المتصفح ليبقى مسجلاً
    localStorage.setItem('role', currentRole);
    localStorage.setItem('email', email);
    
    showAppPage(currentRole, email);
};

// دالة لإظهار الصفحة المناسبة بناءً على الدور
function showAppPage(role, email) {
    document.getElementById('loginPage').classList.remove('active');
    
    if(role === 'girl') {
        document.getElementById('girlPage').classList.add('active');
        document.getElementById('mailLabel').innerText = email;
        startGPS();
    } else {
        document.getElementById('parentPage').classList.add('active');
        listenForEmergency();
    }
}

// دالة فحص الجلسة عند تحميل الصفحة (هذا هو الحل لمشكلة الـ Refresh)
window.onload = function() {
    const savedRole = localStorage.getItem('role');
    const savedEmail = localStorage.getItem('email');
    
    if(savedRole && savedEmail) {
        showAppPage(savedRole, savedEmail);
    }
};

function startGPS() {
    if (navigator.geolocation) {
        navigator.geolocation.watchPosition(pos => {
            userLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        }, null, { enableHighAccuracy: true });
    }
}

window.pushData = function(status, msg) {
    const email = localStorage.getItem('email');
    if(!email) return;
    const safePath = getSafePath(email);
    const data = { status, msg, lat: userLocation.lat, lng: userLocation.lng, time: new Date().toLocaleTimeString('ar-EG'), sender: email };
    db.ref('users/' + safePath + '/emergency').set(data);
};

window.sendSOS = function() { pushData("DANGER", "⚠️ SOS: استغاثة فورية!"); };
window.sendLocationOnly = function() { pushData("LOCATION", "📍 تم تحديث الموقع"); };

function listenForEmergency() {
    const email = localStorage.getItem('email');
    if(!email) return;
    db.ref('users/' + getSafePath(email) + '/emergency').on('value', (snap) => {
        const data = snap.val();
        if(data) updateUI(data);
    });
}

function updateUI(data) {
    const board = document.getElementById('statusBoard');
    const title = document.getElementById('statusTitle');
    const desc = document.getElementById('statusDesc');
    const mapArea = document.getElementById('mapArea');
    const icon = document.getElementById('mainIcon');

    if (data.status === "SAFE") {
        board.className = "monitor-card safe";
        title.innerText = "الوضع آمن";
        desc.innerHTML = `<strong>${data.msg}</strong><br>${data.time}`;
        icon.className = "fas fa-check-circle";
        emergencySiren.pause();
        emergencySiren.currentTime = 0;
        return;
    }

    if(data.status === "DANGER" || data.status === "INFO") {
        title.innerText = "تنبيه من: " + data.sender;
        desc.innerHTML = `<strong>${data.msg}</strong><br>${data.time}`;
        icon.className = "fas fa-bell";
        mapArea.classList.remove('hidden');
        document.getElementById('mapIframe').src = `https://maps.google.com/maps?q=${data.lat},${data.lng}&z=15&output=embed`;
        
        if(data.status === "DANGER") {
            emergencySiren.loop = true;
            emergencySiren.play().catch(() => console.log("الصوت بانتظار تفاعل المستخدم"));
        }
    }
}

window.toggleSiren = function() {
    emergencySiren.loop = true;
    emergencySiren.paused ? emergencySiren.play() : emergencySiren.pause();
};

window.openGoogleMaps = function() {
    const email = localStorage.getItem('email');
    db.ref('users/' + getSafePath(email) + '/emergency').once('value').then(s => {
        const d = s.val();
        if(d) window.open(`https://www.google.com/maps?q=${d.lat},${d.lng}`, '_blank');
    });
};

window.logout = function() {
    localStorage.clear(); // حذف البيانات المسجلة
    location.reload();    // إعادة تحميل الصفحة للعودة لشاشة الدخول
};