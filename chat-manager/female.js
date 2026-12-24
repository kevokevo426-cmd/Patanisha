<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
<title>Patanisha - Male</title>
<link rel="icon" href="../logo-192.png">
<meta name="theme-color" content="#2196F3">
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"></script>
<script>
const firebaseConfig = {
  apiKey: "AIzaSyAXwKw7n28LiJx2W4PBkQG7_glL0sVog8M",
  authDomain: "patanisha-49561.firebaseapp.com",
  databaseURL: "https://patanisha-49561-default-rtdb.firebaseio.com",
  projectId: "patanisha-49561",
  storageBucket: "patanisha-49561.firebasestorage.app",
  messagingSenderId: "363879415134",
  appId: "1:363879415134:web:81b99ab93290a3e45723cf"
};
try {
  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  window.PatanishaDB = firebase.database();
  try { window.PatanishaFS = firebase.firestore(); } catch (e) {}
} catch (e) {}
function getDB() {
  if (window.PatanishaDB) return window.PatanishaDB;
  try { if (firebase.database) { window.PatanishaDB = firebase.database(); return window.PatanishaDB; } } catch (e) {}
  return null;
}
function getFS() {
  if (window.PatanishaFS) return window.PatanishaFS;
  try { if (firebase.firestore) { window.PatanishaFS = firebase.firestore(); return window.PatanishaFS; } } catch (e) {}
  return null;
}
</script>
<style>
*{margin:0;padding:0;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;-webkit-tap-highlight-color:transparent}
body{background:#0D1117;padding-bottom:80px;overflow-x:hidden;color:#C9D1D9}
.wrapper{max-width:1200px;margin:0 auto}
.topbar{display:flex;align-items:center;gap:12px;padding:12px 12px 4px}
.topbar img{width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #2196F3;cursor:pointer}
.t-name{font-size:16px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.t-id{font-size:12px;color:#8B949E}
.t-coins{margin-left:auto;background:#2196F3;color:#fff;padding:8px 14px;border-radius:20px;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap}
.how-box{background:#1A2A3A;padding:12px;border-radius:12px;font-size:13px;margin:10px;color:#BBDEFB;line-height:1.5}
.tabs{display:flex;gap:4px;padding:10px 8px;background:#161B22;align-items:center;white-space:nowrap;overflow-x:auto}
.tab{color:#8B949E;font-weight:600;font-size:14px;padding:8px 10px;cursor:pointer;border:none;background:transparent;white-space:nowrap}
.tab.active{color:#fff;font-weight:800}
.search-btn{margin-left:auto;background:#2196F3;color:#fff;border:none;padding:8px 12px;border-radius:20px;font-weight:700;cursor:pointer;font-size:13px}
#userList{display:grid;grid-template-columns:1fr}
@media(min-width:768px){#userList{grid-template-columns:1fr 1fr;padding:0 10px}}
@media(min-width:1024px){#userList{grid-template-columns:1fr 1fr 1fr}}
.card{display:flex;background:#161B22;margin:10px;padding:15px;border-radius:12px;align-items:flex-start;cursor:pointer}
.avatar{width:70px;height:70px;border-radius:50%;border:3px solid #2196F3;position:relative;margin-right:12px;flex-shrink:0}
.avatar img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.online{width:12px;height:12px;background:#4CAF50;border-radius:50%;position:absolute;bottom:2px;right:2px;border:2px solid #161B22}
.offline{width:12px;height:12px;background:#666;border-radius:50%;position:absolute;bottom:2px;right:2px;border:2px solid #161B22}
.card-info{flex:1;min-width:0}
.card-info h3{font-size:16px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hi-btn{background:linear-gradient(135deg,#2196F3,#1976D2);border:none;border-radius:20px;padding:8px 12px;color:#fff;font-weight:700;font-size:12px;cursor:pointer}
.nav{position:fixed;bottom:0;left:0;width:100%;background:#161B22;display:flex;justify-content:space-around;padding:14px 0;z-index:99}
.nav-item{text-align:center;font-size:14px;color:#8B949E;cursor:pointer;flex:1}
.nav-item.active{color:#2196F3}
.nav-icon{font-size:32px;display:block}
.popup{display:none;position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:999;overflow-y:auto}
.popup-content{background:#161B22;margin:5% auto;border-radius:15px;position:relative;max-width:500px;width:90%}
.close-btn{position:absolute;top:10px;right:20px;font-size:30px;color:#8B949E;cursor:pointer;z-index:10}
.empty{text-align:center;padding:40px;color:#999}
.me-header{background:linear-gradient(135deg,#2196F3,#1976D2);padding:25px 20px;border-radius:15px 15px 0 0;text-align:center}
.me-stats{display:flex;justify-content:space-around;padding:15px 10px;background:#161B22}
.stat-item{text-align:center;cursor:pointer}
.stat-num{font-size:20px;font-weight:700;color:#fff}
.stat-label{font-size:12px;color:#8B949E}
.btn{width:100%;padding:16px;background:linear-gradient(135deg,#7C3AED,#5B21B6);color:#fff;border:none;border-radius:15px;font-size:16px;font-weight:700;cursor:pointer;margin-top:15px}
.form-group{margin-bottom:16px;text-align:left;padding:0 20px}
.form-group label{display:block;margin-bottom:8px;font-weight:600;font-size:14px}
.form-group input{width:100%;padding:14px;border:1px solid #30363D;border-radius:12px;font-size:15px;background:#21262D;color:#C9D1D9}
.menu-item{padding:12px 20px;border-bottom:1px solid #30363D;text-align:left;cursor:pointer}
.profile-cover{height:250px;position:relative}
.profile-cover img{width:100%;height:100%;object-fit:cover}
.profile-avatar-big{width:100px;height:100px;border-radius:50%;border:4px solid #161B22;position:absolute;bottom:-50px;left:20px;object-fit:cover}
.profile-info{padding:70px 20px 20px}
.profile-name{font-size:22px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.profile-city{color:#8B949E;font-size:14px;margin:5px 0 15px}
.profile-bio{background:#21262D;padding:15px;border-radius:12px;line-height:1.6}
.profile-photos{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:15px 0}
.profile-photos img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;cursor:pointer}
.action-btns{display:flex;gap:10px;margin-top:20px}
.action-btn{flex:1;padding:14px;border-radius:12px;border:none;font-weight:700;font-size:14px;cursor:pointer}
.btn-chat{background:linear-gradient(135deg,#25D366,#128C7E);color:#fff}
.btn-voice{background:linear-gradient(135deg,#F59E0B,#D97706);color:#000}
.btn-video{background:linear-gradient(135deg,#2196F3,#1976D2);color:#fff}
#appToast{position:fixed;top:20px;left:50%;transform:translateX(-50%);background:#111;color:#fff;padding:12px 18px;border-radius:12px;font-weight:600;z-index:999999;max-width:90%;text-align:center;display:none}
.del-btn{background:#333;color:#fff;border:none;padding:7px 10px;border-radius:20px;cursor:pointer}
.del-all{background:#D32F2F;color:#fff;border:none;padding:7px 12px;border-radius:20px;font-weight:700;cursor:pointer;font-size:12px}
</style>
</head>
<body>
<div id="appToast"></div>
<div class="wrapper">
<div class="topbar">
<img id="topAvatar" src="https://via.placeholder.com/80" onclick="openMe()">
<div style="min-width:0;flex:1"><div class="t-name" id="topName">Hi 👋</div><div class="t-id" id="topID">ID: -</div></div>
<button onclick="showUsageHistory()" style="background:#333;color:#fff;border:none;padding:8px 12px;border-radius:20px;font-weight:800;font-size:12px;cursor:pointer">📋 Usage</button>
<div class="t-coins" onclick="openCoinsPage()">🪙 <span id="topCoins">0</span></div>
</div>
<div class="how-box">💡 <b>How it works:</b> 1st message FREE. Then 10 coins / msg. Voice note 30 (max 1 min) • Voice Call 50/min • Video Call 100/min • Photo 10 • Video 20 (max 30 sec). <b>Chat HELD 60 mins</b> - lady gets it only if she replies. No reply = auto refund. <b>Gifts INSTANT.</b> KES 100 = 1000 Coins.</div>
<div class="tabs">
<button class="tab active" onclick="switchTab('recommend',this)">Recommend</button>
<button class="tab" onclick="switchTab('nearby',this)">Nearby</button>
<button class="tab" onclick="switchTab('online',this)">● Online</button>
<button class="search-btn" onclick="openSearchById()">🔍 Search</button>
</div>
<div id="searchByIdBar" style="display:none;padding:8px 10px;background:#161B22">
<div style="display:flex;gap:8px;background:#0D1117;padding:8px;border-radius:25px">
<input id="searchIdInput" placeholder="Search by ID e.g. PT585065" style="flex:1;padding:10px;border:none;background:transparent;color:#fff;outline:none">
<button onclick="searchUserById()" style="background:#2196F3;color:#fff;border:none;padding:10px 18px;border-radius:20px;font-weight:700;cursor:pointer">Search</button>
<button onclick="closeSearchById()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;cursor:pointer">✕</button>
</div></div>
<div id="userList"></div>
</div>
<div class="nav">
<div class="nav-item active" onclick="goHome()"><span class="nav-icon">🏠</span>Home</div>
<div class="nav-item" onclick="openCoinsPage()"><span class="nav-icon">🪙</span>Coins</div>
<div class="nav-item" onclick="openChatList()" style="position:relative"><span class="nav-icon">💬</span>Chat<span id="chatBadge" style="display:none;position:absolute;top:2px;right:22%;background:#FF3B30;color:#fff;font-size:11px;font-weight:800;min-width:20px;height:20px;line-height:20px;text-align:center;border-radius:10px;padding:0 5px">0</span></div>
<div class="nav-item" onclick="openMe()"><span class="nav-icon">👤</span>Me</div>
</div>
<!-- PROFILE -->
<div id="profilePopup" class="popup"><div class="popup-content">
<span class="close-btn" onclick="closeProfile()">×</span>
<div class="profile-cover"><img id="profileCoverImg" src="https://via.placeholder.com/600x250"><img id="profileAvatarBig" class="profile-avatar-big" src="https://via.placeholder.com/80"></div>
<div class="profile-info">
<div class="profile-name" id="profileName">Lady</div>
<div class="profile-city" id="profileCity">Ruiru</div>
<div class="profile-bio" id="profileBio">Say Hi 👋</div>
<div id="profileHobbiesWrap" style="display:none;margin-top:12px"><div style="font-size:12px;color:#8B949E">🎯 Hobbies</div><div id="profileHobbies" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px"></div></div>
<div class="profile-photos" id="profilePhotos"></div>
<div style="display:flex;justify-content:space-around;text-align:center;margin:10px 0">
<div><b id="profileFollowers" style="color:#fff">0</b><div style="font-size:11px;color:#8B949E">Followers</div></div>
<div><b id="profileFollowing" style="color:#fff">0</b><div style="font-size:11px;color:#8B949E">Following</div></div>
<div><b id="profileVisitors" style="color:#fff">0</b><div style="font-size:11px;color:#8B949E">Visitors</div></div>
</div>
<button id="profileFollowBtn" onclick="toggleFollowProfile()" style="width:100%;background:#2196F3;color:#fff;border:none;padding:13px;border-radius:25px;font-weight:800;cursor:pointer">+ Follow</button>
<div class="action-btns">
<button class="action-btn btn-chat" onclick="openChatFromProfile(currentProfile.displayId||currentProfile.id)">💬 Chat</button>
<button class="action-btn btn-voice" onclick="startCall('voice')">📞 Voice</button>
<button class="action-btn btn-video" onclick="startCall('video')">📹 Video</button>
</div></div></div></div>
<!-- ME -->
<div id="mePopup" class="popup"><div class="popup-content">
<span class="close-btn" onclick="closePopup('mePopup')">×</span>
<div class="me-header"><img id="meAvatar" src="https://via.placeholder.com/80" style="width:100px;height:100px;border-radius:50%;border:3px solid #fff;object-fit:cover"><div id="meName" style="font-size:20px;font-weight:800;color:#fff;margin-top:8px">Me</div><div id="meID" style="font-size:13px;color:#BBDEFB">ID: -</div><div style="font-size:16px;font-weight:800;color:#FFD700;margin-top:6px">🪙 <span id="meCoins">0</span> coins</div></div>
<div class="me-stats">
<div class="stat-item" onclick="openSocialList('following')"><div class="stat-num" id="meFollowing">0</div><div class="stat-label">Following</div></div>
<div class="stat-item" onclick="openSocialList('followers')"><div class="stat-num" id="meFollowers">0</div><div class="stat-label">Followers</div></div>
<div class="stat-item" onclick="openSocialList('visitors')"><div class="stat-num" id="meVisitors">0</div><div class="stat-label">Visitors</div></div>
</div>
<div id="meView" style="padding:15px;text-align:center">
<p id="meViewBio" style="color:#8B949E;margin:8px 0"></p>
<div id="meViewPhotos" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0"></div>
<button class="btn" style="background:linear-gradient(135deg,#2196F3,#1976D2)" onclick="showMeEdit()">✏️ Edit Profile</button>
</div>
<div id="meEdit" style="display:none">
<div style="padding:0 15px;text-align:left"><label style="font-size:13px;font-weight:700">📸 My Photos — tap + to change</label>
<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px">
<label style="aspect-ratio:1;border:2px dashed #333;border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden;background:#0D1117"><input type="file" accept="image/*" hidden onchange="handleAdditionalPhoto(this.files[0],0)"><img id="addPhoto0" style="width:100%;height:100%;object-fit:cover;display:none"><span id="addPhotoTxt0" style="font-size:26px;color:#888">+</span></label>
<label style="aspect-ratio:1;border:2px dashed #333;border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden;background:#0D1117"><input type="file" accept="image/*" hidden onchange="handleAdditionalPhoto(this.files[0],1)"><img id="addPhoto1" style="width:100%;height:100%;object-fit:cover;display:none"><span id="addPhotoTxt1" style="font-size:26px;color:#888">+</span></label>
<label style="aspect-ratio:1;border:2px dashed #333;border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden;background:#0D1117"><input type="file" accept="image/*" hidden onchange="handleAdditionalPhoto(this.files[0],2)"><img id="addPhoto2" style="width:100%;height:100%;object-fit:cover;display:none"><span id="addPhotoTxt2" style="font-size:26px;color:#888">+</span></label>
<label style="aspect-ratio:1;border:2px dashed #333;border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden;background:#0D1117"><input type="file" accept="image/*" hidden onchange="handleAdditionalPhoto(this.files[0],3)"><img id="addPhoto3" style="width:100%;height:100%;object-fit:cover;display:none"><span id="addPhotoTxt3" style="font-size:26px;color:#888">+</span></label>
</div><p id="addPhotoHint" style="font-size:12px;color:#8B949E;margin-top:6px">Add at least 3 photos</p></div>
<div style="padding:15px">
<div class="form-group" style="padding:0"><label>Full Name</label><input id="editNameM"></div>
<div class="form-group" style="padding:0"><label>City / Estate</label><input id="editCityM"></div>
<div class="form-group" style="padding:0"><label>Age</label><input id="editAgeM" type="number"></div>
<div class="form-group" style="padding:0"><label>About Me</label><input id="editBioM"></div>
<button class="btn" onclick="saveMaleProfile()">💾 Save Profile</button>
</div>
</div>
<div style="padding:0 15px 15px">
<button class="btn" style="background:linear-gradient(135deg,#2196F3,#1976D2);margin-top:0" onclick="closePopup('mePopup');openRecharge()">🪙 Recharge</button>
<div style="background:#000;padding:14px;border-radius:12px;margin-top:14px;text-align:left;color:#fff"><b>🎁 Invite & Earn</b><div id="myReferralCode" style="background:#111;border:1px solid #333;padding:10px;border-radius:8px;margin-top:8px;font-weight:800">PT...</div><div id="myReferralLink" style="background:#111;border:1px solid #333;padding:10px;border-radius:8px;margin-top:8px;font-size:12px;word-break:break-all">...</div><div style="display:flex;gap:8px;margin-top:10px"><button onclick="copyReferralLink()" style="flex:1;background:#25D366;color:#fff;border:none;padding:12px;border-radius:10px;font-weight:800;cursor:pointer">📋 Copy</button><button onclick="shareReferralLink()" style="flex:1;background:#F59E0B;color:#000;border:none;padding:12px;border-radius:10px;font-weight:800;cursor:pointer">🔗 Share</button></div></div>
<div class="menu-item" onclick="openInfoRates()">📄 Rates & Info</div>
<div class="menu-item" onclick="window.location='../about.html#terms'">📄 Terms</div>
<div class="menu-item" onclick="window.location='../about.html#privacy'">🔒 Privacy</div>
<div class="menu-item" onclick="openAdminChatMale()">💬 Contact Admin</div>
<button class="btn" style="background:#D32F2F" onclick="logoutMale()">🚪 Log Out</button>
</div></div></div>
<!-- RECHARGE -->
<div id="rechargePopup" class="popup"><div class="popup-content">
<span class="close-btn" onclick="closePopup('rechargePopup')">×</span>
<div style="padding:20px;text-align:left">
<h2 style="color:#fff">🪙 Recharge</h2>
<div style="background:#0D1117;padding:12px;border-radius:12px;margin:10px 0">
<div style="font-size:13px;color:#FFD700;font-weight:800">1. Send money to Admin first</div>
<div style="display:flex;gap:8px;margin-top:6px"><input id="adminMpesa" readonly value="0718422377" style="flex:1;padding:11px;border:1px solid #30363D;border-radius:10px;background:#21262D;color:#fff"><button onclick="copyAdminMpesa()" style="background:#2196F3;color:#fff;border:none;padding:11px 14px;border-radius:10px;font-weight:700;cursor:pointer">Copy</button></div>
<div id="copyMpesaHint" style="display:none;color:#4CAF50;font-size:12px;margin-top:4px">✅ Copied</div>
</div>
<p style="color:#8B949E;font-size:13px">KES 100 = 1000 Coins. Min KES 100.</p>
<label style="font-size:13px;font-weight:700">Amount (KES)</label>
<input id="rechargeAmount" type="number" min="100" placeholder="100" oninput="calcCoins()" style="width:100%;padding:13px;border:1px solid #30363D;border-radius:12px;background:#21262D;color:#fff;margin:6px 0">
<div id="amountHint" style="display:none;color:#FF5252;font-size:12px">Min KES 100</div>
<label style="font-size:13px;font-weight:700">You get</label>
<input id="rechargeCoins" readonly style="width:100%;padding:13px;border:1px solid #30363D;border-radius:12px;background:#21262D;color:#FFD700;margin:6px 0">
<label style="font-size:13px;font-weight:700">M-Pesa Code / SMS</label>
<input id="rechargeCode" placeholder="Paste M-Pesa SMS or code" oninput="parseMpesaMessage()" style="width:100%;padding:13px;border:1px solid #30363D;border-radius:12px;background:#21262D;color:#fff;margin:6px 0">
<div id="codeExtracted" style="display:none;font-size:13px;margin:4px 0"></div>
<div style="display:flex;gap:8px;margin:8px 0"><button onclick="pasteMpesaMessage()" style="flex:1;background:#333;color:#fff;border:none;padding:11px;border-radius:12px;font-weight:700;cursor:pointer">📋 Paste SMS</button><button onclick="clearMpesaMessage()" style="background:#333;color:#fff;border:none;padding:11px 14px;border-radius:12px;cursor:pointer">Clear</button></div>
<button id="submitRechargeBtn" type="button" class="btn" style="background:linear-gradient(135deg,#2196F3,#1976D2)" onclick="submitRecharge()">✅ Submit Recharge</button>
<div style="margin-top:14px"><b style="color:#fff">My Recharges</b><div id="rechargeList" style="margin-top:8px"></div></div>
</div></div></div>
<!-- INFO / USAGE / ADMIN -->
<div id="infoPopup" class="popup"><div class="popup-content"><span class="close-btn" onclick="closePopup('infoPopup')">×</span><div style="padding:20px;text-align:left"><h2 style="color:#fff">📄 Rates</h2><p style="line-height:1.7;margin-top:10px">1st message FREE<br>Then 10 coins / msg<br>Voice note 30<br>Voice Call 50/min • Video Call 100/min<br>Photo 10 • Video 20<br>Gift = instant<br>KES 100 = 1000 Coins</p></div></div></div>
<div id="usagePopup" class="popup"><div class="popup-content"><span class="close-btn" onclick="closePopup('usagePopup')">×</span><div style="padding:20px;text-align:left"><h2 style="color:#fff">📋 Usage</h2><div id="usageList" style="margin-top:10px"></div></div></div></div>
<div id="adminChatPopupMale" class="popup"><div class="popup-content"><span class="close-btn" onclick="closePopup('adminChatPopupMale')">×</span><div style="padding:20px;text-align:left"><h2 style="color:#fff">Contact Admin</h2><div id="adminChatHistoryMale" style="max-height:180px;overflow-y:auto;margin:10px 0"></div><input id="adminMessageMale" placeholder="Type message to Admin..." style="width:100%;padding:13px;border:1px solid #30363D;border-radius:12px;background:#21262D;color:#fff"><button class="btn" style="background:linear-gradient(135deg,#2196F3,#1976D2)" onclick="sendToAdminMale()">Send to Admin</button></div></div></div>
<script>
function getRealAvatar(v) {
  if (!v) return '';
  var c = [v.photo, v.avatar, v.profilePic, v.profilePhoto, v.photoURL, v.image, v.picture, v.profileImage, v.img, v.userPhoto];
  for (var i = 0; i < c.length; i++) if (c[i] && String(c[i]).length > 10 && String(c[i]).indexOf('placeholder') < 0) return c[i];
  if (Array.isArray(v.photos)) for (var j = 0; j < v.photos.length; j++) if (v.photos[j] && String(v.photos[j]).indexOf('placeholder') < 0) return v.photos[j];
  for (var m = 0; m < c.length; m++) if (c[m]) return c[m];
  return '';
}
function getRealPhotos(v) {
  var out = [];
  if (Array.isArray(v.photos)) v.photos.forEach(function (p) { if (p && String(p).indexOf('placeholder') < 0) out.push(p); });
  if (Array.isArray(v.images)) v.images.forEach(function (p) { if (p && out.indexOf(p) < 0) out.push(p); });
  var av = getRealAvatar(v);
  if (av && out.indexOf(av) < 0) out.unshift(av);
  return out;
}
function getHobbiesText(u) {
  if (!u) return [];
  var h = u.hobbies || u.hobby || u.interests || '';
  if (Array.isArray(h)) return h.filter(Boolean);
  if (typeof h === 'string' && h.trim()) return h.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  return [];
}
function resolveFbKeyForDisplay(displayId){
  return new Promise(function(resolve){
    try{
      if(!displayId) return resolve(null);
      var db = getDB(); if(!db) return resolve(null);
      db.ref('users/'+displayId).once('value').then(function(s){
        if(s.exists()) return resolve(String(displayId));
        return db.ref('users').orderByChild('displayId').equalTo(String(displayId)).once('value').then(function(snap){
          var k=null; if(snap.exists()) snap.forEach(function(c){ if(!k) k=c.key; });
          resolve(k);
        }).catch(function(){ resolve(null); });
      }).catch(function(){ resolve(null); });
    }catch(e){ resolve(null); }
  });
}
function fbKeyOf(u){
  if(!u) return null;
  return u._fbKey || u.fbKey || u.firebaseKey || null;
}
function normalizeUser(v, docId) {
  if (!v) return null;
  var displayId = v.displayId || v.userId || v.id || docId || '';
  var fbKey = docId || v._fbKey || v.fbKey || v.firebaseKey || displayId;
  var av = getRealAvatar(v);
  var ph = getRealPhotos(v);
  return { name: v.username || v.name || v.displayName || 'Lady', gender: v.gender || '', city: v.city || v.town || 'Ruiru', bio: v.bio || v.about || '', avatar: av || 'https://via.placeholder.com/80', photos: ph.length ? ph : (av ? [av] : []), id: fbKey, displayId: displayId, _fbKey: fbKey, online: v.online, lastSeen: v.lastSeen || v.onlineAt || v.lastActive || 0, hobbies: v.hobbies || [], following: v.following || [], followers: v.followers || [] };
}
let myProfile = null;
try {
  myProfile = JSON.parse(localStorage.getItem('patanisha_myProfile_male') || 'null');
  if (!myProfile) {
    var _g = JSON.parse(localStorage.getItem('patanisha_myProfile') || 'null');
    if (_g && String(_g.gender || '').toLowerCase().startsWith('male')) myProfile = _g;
  }
} catch (e) { myProfile = null; }
if (!myProfile || !myProfile.id || !myProfile.name) {
  window.location.href = '../register/index.html';
  throw new Error('no profile - redirect');
}
if (String(myProfile.gender || '').toLowerCase().startsWith('female')) {
  try { localStorage.setItem('patanisha_myProfile_female', JSON.stringify(myProfile)); } catch (e) {}
  window.location.href = '../index.html';
  throw new Error('Female on male page');
}
if (myProfile.displayId && !myProfile.id) myProfile.id = myProfile.displayId;
if (myProfile.id && !myProfile.displayId) myProfile.displayId = myProfile.id;
if (myProfile.coins == null || isNaN(Number(myProfile.coins))) myProfile.coins = 0; else myProfile.coins = Number(myProfile.coins);
if (!myProfile.referralCode) myProfile.referralCode = myProfile.displayId || myProfile.id;
function saveMyProfile() {
  if (!myProfile) return;
  myProfile.gender = 'Male';
  try { localStorage.setItem('patanisha_myProfile_male', JSON.stringify(myProfile)); localStorage.setItem('patanisha_myProfile', JSON.stringify(myProfile)); } catch (e) {}
}
saveMyProfile();
(function(){
  try{
    var disp = myProfile.displayId || myProfile.id;
    var known = myProfile._fbKey || myProfile.fbKey || null;
    if(known && String(known)!==String(disp)){ myProfile._fbKey = String(known); saveMyProfile(); return; }
    resolveFbKeyForDisplay(disp).then(function(k){
      if(k){ myProfile._fbKey = String(k); saveMyProfile(); if(typeof listenCoins==='function') listenCoins(); }
    });
  }catch(e){}
})();
function myFbKey(){ return (myProfile && (myProfile._fbKey || myProfile.fbKey)) || (myProfile && myProfile.id) || null; }
// v1098 FIX: repair corrupted Object -> Array for recharges/usage/following/followers
function _fixArr(v){ if(Array.isArray(v)) return v; try{ return v ? Object.values(v) : []; }catch(e){ return []; } }
if (!Array.isArray(myProfile.following)) myProfile.following = _fixArr(myProfile.following);
if (!Array.isArray(myProfile.followers)) myProfile.followers = _fixArr(myProfile.followers);
if (!Array.isArray(myProfile.visitors)) myProfile.visitors = _fixArr(myProfile.visitors);
if (!Array.isArray(myProfile.recharges)) myProfile.recharges = _fixArr(myProfile.recharges);
if (!Array.isArray(myProfile.usage)) myProfile.usage = _fixArr(myProfile.usage);
let users = [];
try {
  ['patanisha_allAccounts', 'patanishaUsers'].forEach(function (k) {
    var arr = JSON.parse(localStorage.getItem(k) || '[]');
    arr.forEach(function (u) { if (u) { var nu = normalizeUser(u, u._fbKey || u.displayId || u.id); if (nu && !users.find(function (x) { return (x.displayId || x.id) === (nu.displayId || nu.id); })) users.push(nu); } });
  });
} catch (e) {}
let currentProfile = {}, filteredUsers = [], currentHomeTab = 'recommend', _homeLoadTries = 0, followerCounts = {};
function showToast(m) { var t = document.getElementById('appToast'); if (!t) return; t.innerText = m; t.style.display = 'block'; clearTimeout(t._timer); t._timer = setTimeout(function () { t.style.display = 'none'; }, 2500); }
function shortName(n) { if (!n) return 'User'; var s = String(n).split(' ')[0]; return s.length > 12 ? s.substring(0, 12) + '...' : s; }
function fullName(u) { return (u && (u.name || u.displayName)) || 'User'; }
function formatLastSeen(ts) {
  if (!ts) return 'Offline';
  var d = Date.now() - Number(ts); if (d < 0) d = 0;
  var min = Math.floor(d / 60000);
  if (min < 10) return 'Online';
  if (min < 60) return min + 'min ago';
  var h = Math.floor(min / 60); if (h < 24) return h + 'hr ago';
  var dy = Math.floor(h / 24); if (dy < 7) return dy + 'days ago';
  return Math.floor(dy / 7) + 'weeks ago';
}
function isOnlineNow(u) { if (!u) return false; if (u.online === true) return true; var ls = u.lastSeen || 0; return ls && (Date.now() - Number(ls) < 10 * 60 * 1000); }
function getFilteredUsers() {
  var base = users.filter(function (u) {
    if (!u) return false;
    if ((u.displayId || u.id) === (myProfile.displayId || myProfile.id)) return false;
    var g = String(u.gender || '').toLowerCase().trim();
    return !(g === 'male' || g === 'man' || g === 'm');
  });
  if (currentHomeTab === 'nearby') { var t = String(myProfile.city || 'Ruiru').toLowerCase(); return base.filter(function (u) { return String(u.city || '').toLowerCase() === t; }); }
  if (currentHomeTab === 'online') return base.filter(isOnlineNow);
  return base;
}
async function loadFollowerCounts(list) {
  if (!window.PatanishaDB) return;
  for (var i = 0; i < list.length; i++) {
    var uid = list[i]._fbKey || list[i].displayId || list[i].id;
    if (followerCounts[uid] != null) continue;
    try { var s = await window.PatanishaDB.ref('followers/' + uid).once('value'); followerCounts[uid] = s.numChildren(); } catch (e) { followerCounts[uid] = Array.isArray(list[i].followers) ? list[i].followers.length : 0; }
  }
}
function getFollowerCount(u) { var uid = u._fbKey || u.displayId || u.id; if (followerCounts[uid] != null) return followerCounts[uid]; return Array.isArray(u.followers) ? u.followers.length : 0; }
function renderUsers() {
  filteredUsers = getFilteredUsers();
  if (currentHomeTab === 'recommend') { filteredUsers.sort(function (a, b) { return getFollowerCount(b) - getFollowerCount(a); }); loadFollowerCounts(filteredUsers); }
  renderList();
}
function renderList() {
  var list = document.getElementById('userList');
  if (!list) return;
  if (!filteredUsers.length) {
    if (_homeLoadTries < 3) { _homeLoadTries++; list.innerHTML = '<div class="empty">⏳ Loading ladies...</div>'; setTimeout(loadUsersFromFirebase, 800); return; }
    list.innerHTML = '<div class="empty">No ladies found yet<br><button onclick="_homeLoadTries=0;loadUsersFromFirebase();renderUsers();" style="background:#2196F3;color:#fff;border:none;padding:10px 20px;border-radius:20px;font-weight:700;cursor:pointer;margin-top:10px">↻ Retry</button></div>';
    return;
  }
  list.innerHTML = filteredUsers.map(function (u, i) {
    var on = isOnlineNow(u);
    var av = getRealAvatar(u) || u.avatar || 'https://via.placeholder.com/80';
    return '<div class="card" data-idx="' + i + '"><div class="avatar"><img src="' + av + '" onerror="this.src=\'https://via.placeholder.com/80\'"><div class="' + (on ? 'online' : 'offline') + '"></div></div>'
      + '<div class="card-info"><h3>' + String(fullName(u)).replace(/</g, '&lt;') + ' ♀</h3><div style="font-size:13px;color:#8B949E">📍 ' + (u.city || 'Ruiru') + ' • 👥 ' + getFollowerCount(u) + ' followers</div>'
      + '<div style="font-size:13px;color:' + (on ? '#4CAF50' : '#8B949E') + '">' + (on ? '● Online' : '● ' + formatLastSeen(u.lastSeen)) + '</div></div>'
      + '<button class="hi-btn" data-chat="' + i + '">💬 Chat</button></div>';
  }).join('');
  list.querySelectorAll('.card').forEach(function (card) {
    card.addEventListener('click', function (e) {
      if (e.target.closest('[data-chat]')) return;
      openProfile(Number(card.getAttribute('data-idx')));
    });
  });
  list.querySelectorAll('[data-chat]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); var u = filteredUsers[Number(b.getAttribute('data-chat'))]; if (u) openChatFromProfile(u.displayId || u.id); });
  });
}
function switchTab(t, el) { currentHomeTab = t; document.querySelectorAll('.tab').forEach(function (x) { x.classList.remove('active'); }); if (el) el.classList.add('active'); renderUsers(); }
function goHome() { switchTab('recommend', document.querySelector('.tab')); window.scrollTo(0, 0); }
function openProfile(idx) {
  var u = filteredUsers[idx] || users[idx];
  if (!u) return;
  currentProfile = u;
  var pop = document.getElementById('profilePopup');
  if (!pop) return;
  pop.style.display = 'block';
  document.getElementById('profileName').textContent = fullName(u) + ' ♀';
  document.getElementById('profileCity').textContent = '📍 ' + (u.city || 'Ruiru') + ' • ID: ' + (u.displayId || u.id);
  document.getElementById('profileBio').textContent = u.bio || 'Say Hi 👋';
  var ph = getRealPhotos(u);
  if (!ph.length && u.avatar) ph = [u.avatar];
  document.getElementById('profileCoverImg').src = ph[0] || u.avatar || 'https://via.placeholder.com/600x250';
  document.getElementById('profileAvatarBig').src = ph[0] || u.avatar || 'https://via.placeholder.com/80';
  var hb = getHobbiesText(u);
  var wrap = document.getElementById('profileHobbiesWrap');
  if (wrap) { wrap.style.display = hb.length ? 'block' : 'none'; document.getElementById('profileHobbies').innerHTML = hb.map(function (h) { return '<span style="background:#21262D;padding:6px 12px;border-radius:20px;font-size:13px">' + String(h) + '</span>'; }).join(''); }
  var pe = document.getElementById('profilePhotos');
  if (pe) {
    if (!ph.length) pe.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:#888;font-size:13px">No photos yet</p>';
    else pe.innerHTML = ph.map(function (p, i) { return '<img src="' + p + '" data-pi="' + i + '">'; }).join('');
    pe.querySelectorAll('img').forEach(function (img) { img.addEventListener('click', function () { if (typeof openPhotoViewer === 'function') openPhotoViewer(ph, Number(img.getAttribute('data-pi'))); }); });
  }
  var btn = document.getElementById('profileFollowBtn');
  if (btn) { var isF = (myProfile.following || []).indexOf(u.displayId || u.id) >= 0; btn.textContent = isF ? '✓ Following' : '+ Follow'; btn.style.background = isF ? '#666' : '#2196F3'; }
  try { if (typeof recordProfileVisit === 'function') recordProfileVisit(u); } catch (e) {}
  try { updateProfileFollowUI(); } catch (e) {}
}
function closeProfile() { document.getElementById('profilePopup').style.display = 'none'; }
async function updateProfileFollowUI() {
  if (!currentProfile) return;
  var btn = document.getElementById('profileFollowBtn');
  if (btn) { var isF = (myProfile.following || []).indexOf(currentProfile.displayId || currentProfile.id) >= 0; btn.textContent = isF ? '✓ Following' : '+ Follow'; btn.style.background = isF ? '#666' : '#2196F3'; }
  try {
    var db = getDB(); if (!db) return;
    var f = await db.ref('followers/' + (currentProfile._fbKey || currentProfile.displayId || currentProfile.id)).once('value');
    document.getElementById('profileFollowers').textContent = f.numChildren();
    var fg = await db.ref('follows/' + (currentProfile._fbKey || currentProfile.displayId || currentProfile.id)).once('value');
    document.getElementById('profileFollowing').textContent = fg.numChildren();
    var v = await db.ref('profileViews/' + (currentProfile._fbKey || currentProfile.displayId || currentProfile.id)).once('value');
    document.getElementById('profileVisitors').textContent = v.numChildren();
  } catch (e) {}
}
async function toggleFollowProfile() {
  if (typeof toggleFollow === 'function') { await toggleFollow(currentProfile); updateProfileFollowUI(); return; }
  var id = currentProfile.displayId || currentProfile.id;
  var ix = (myProfile.following || []).indexOf(id);
  if (ix >= 0) myProfile.following.splice(ix, 1); else myProfile.following.push(id);
  saveMyProfile(); updateProfileFollowUI();
}
async function startCall(t) {
  var target = currentProfile;
  try{
    var realKey = fbKeyOf(currentProfile) || await resolveFbKeyForDisplay(currentProfile.displayId || currentProfile.id);
    if(realKey) target = Object.assign({}, currentProfile, {id: realKey, _fbKey: realKey});
  }catch(e){}
  closeProfile();
  if (!window.ChatManager) { showToast('Chat loading... tap again'); return; }
  if (t === 'voice') window.ChatManager.startVoiceCall(target); else window.ChatManager.startVideoCall(target);
}
function openChatList() { setChatBadge(0); if (window.ChatManager) window.ChatManager.openInbox(); else showToast('Chats loading... tap again'); }
function openSearchById() { document.getElementById('searchByIdBar').style.display = 'block'; }
function closeSearchById() { document.getElementById('searchByIdBar').style.display = 'none'; renderUsers(); }
function searchUserById() {
  var q = document.getElementById('searchIdInput').value.trim().toUpperCase();
  if (!q) { showToast('Enter ID e.g. PT585065'); return; }
  var found = users.filter(function (u) { var g = String(u.gender || '').toLowerCase(); return !(g === 'male' || g === 'man' || g === 'm'); }).find(function (u) { return String(u.displayId || u.id || '').toUpperCase() === q || String(u.displayId || u.id || '').toUpperCase().includes(q) || String(u.name || '').toUpperCase().includes(q); });
  if (found) { filteredUsers = [found]; renderList(); return; }
  showToast('Searching Firebase...');
  try {
    getDB().ref('users').once('value').then(function (snap) {
      var v = null; snap.forEach(function (c) { var vv = c.val() || {}; if (String(vv.displayId || vv.id || c.key).toUpperCase() === q) { v = vv; v.id = c.key; } });
      if (!v) { showToast('No user found: ' + q); return; }
      var nu = normalizeUser(v, v.id); if (!users.find(function (x) { return x.id === nu.id; })) users.push(nu); filteredUsers = [nu]; renderList();
    });
  } catch (e) { showToast('No user found: ' + q); }
}
function handleAdditionalPhoto(file, idx) {
  if (!file) return;
  var r = new FileReader();
  r.onload = function (e) {
    var img = new Image();
    img.onload = function () {
      var maxW = 800, w = img.width, h = img.height;
      if (w > maxW) { h = h * (maxW / w); w = maxW; }
      var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      var data = c.toDataURL('image/jpeg', 0.7);
      if (!myProfile.photos) myProfile.photos = [];
      myProfile.photos[idx] = data; myProfile.photo = myProfile.photos[0] || data; myProfile.profilePic = myProfile.photo;
      var im = document.getElementById('addPhoto' + idx), tx = document.getElementById('addPhotoTxt' + idx);
      if (im) { im.src = data; im.style.display = 'block'; }
      if (tx) tx.style.display = 'none';
      saveMyProfile();
      try { if (window.PatanishaDB && myFbKey()) window.PatanishaDB.ref('users/' + myFbKey()).update({ photos: myProfile.photos, avatar: myProfile.photos[0] || myProfile.avatar, photo: myProfile.photo, profilePic: myProfile.photo }); } catch (e) {}
      var cnt = myProfile.photos.filter(Boolean).length;
      var he = document.getElementById('addPhotoHint'); if (he) he.innerText = cnt >= 3 ? '✅ ' + cnt + ' photos saved' : 'Add at least 3 photos (' + cnt + '/3)';
      showToast('Photo ' + (idx + 1) + ' saved ✅');
    };
    img.src = e.target.result;
  };
  r.readAsDataURL(file);
}
function loadAddPhotoPreviews() {
  if (!myProfile || !myProfile.photos) return;
  myProfile.photos.forEach(function (p, i) { var im = document.getElementById('addPhoto' + i), tx = document.getElementById('addPhotoTxt' + i); if (im && p) { im.src = p; im.style.display = 'block'; if (tx) tx.style.display = 'none'; } });
}
function showMeView(){
  var ev = document.getElementById('meEdit'); if(ev) ev.style.display='none';
  var vw = document.getElementById('meView'); if(vw) vw.style.display='block';
  var bio = document.getElementById('meViewBio'); if(bio) bio.textContent = myProfile.bio || 'Say Hi 👋';
  var box = document.getElementById('meViewPhotos');
  if(box){ var ph=(myProfile.photos||[]).filter(Boolean); box.innerHTML = ph.length ? ph.map(function(p){ return '<img src="'+p+'" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px">'; }).join('') : '<p style="color:#888;font-size:13px">No photos yet — tap Edit to add</p>'; }
}
function showMeEdit(){
  var vw = document.getElementById('meView'); if(vw) vw.style.display='none';
  var ev = document.getElementById('meEdit'); if(ev) ev.style.display='block';
}
function openMe() {
  if (!myProfile) return;
  document.getElementById('meAvatar').src = getRealAvatar(myProfile) || myProfile.avatar || 'https://via.placeholder.com/80';
  document.getElementById('meName').innerText = shortName(myProfile.name);
  document.getElementById('meID').innerHTML = 'ID:' + (myProfile.displayId || myProfile.id);
  document.getElementById('meCoins').innerText = myProfile.coins || 0;
  document.getElementById('editNameM').value = myProfile.name || '';
  document.getElementById('editCityM').value = myProfile.city || '';
  document.getElementById('editAgeM').value = myProfile.age || '';
  document.getElementById('editBioM').value = myProfile.bio || '';
  document.getElementById('mePopup').style.display = 'block';
  loadAddPhotoPreviews(); refreshTopHeader(); showMeView();
  if (typeof refreshSocialCounts === 'function') refreshSocialCounts();
  if (typeof renderReferralBox === 'function') renderReferralBox();
  listenAdminMessages();
}
function closePopup(id) { document.getElementById(id).style.display = 'none'; }
function openInfoRates() { document.getElementById('infoPopup').style.display = 'block'; }
function openRecharge() { document.getElementById('rechargePopup').style.display = 'block'; calcCoins(); renderRecharges(); }
function openCoinsPage() { openRecharge(); }
function openSocialList(t){
  var db = getDB(); if(!db || !myProfile) return;
  var path = t==='following' ? 'follows/'+myFbKey() : t==='followers' ? 'followers/'+myFbKey() : 'profileViews/'+myFbKey();
  db.ref(path).once('value').then(function(snap){
    var ids = []; snap.forEach(function(c){ ids.push(c.key); });
    if(!ids.length){ showToast('No '+t+' yet'); return; }
    var list = ids.map(function(id){ return users.find(function(u){ return (u.displayId||u.id)===id; }) || {id:id, displayId:id, name:id, city:'', avatar:'https://via.placeholder.com/80'}; });
    var old = document.getElementById('socialListPopup'); if(old) old.remove();
    var html = '<div id="socialListPopup" style="position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:9999;overflow-y:auto"><div style="background:#161B22;margin:10% auto;border-radius:15px;max-width:500px;width:90%;padding:16px"><div style="display:flex;justify-content:space-between"><b style="color:#fff;font-size:18px">'+t+'</b><button onclick="document.getElementById(\'socialListPopup\').remove()" style="background:none;border:none;color:#888;font-size:28px;cursor:pointer">×</button></div>'
      + list.map(function(u){ return '<div onclick="document.getElementById(\'socialListPopup\').remove();var _idx=users.findIndex(function(x){return (x.displayId||x.id)===\''+(u.displayId||u.id)+'\';});if(_idx>=0){filteredUsers=users.filter(function(z){return !(String(z.gender||\'\').toLowerCase()===\'male\');});var _f=filteredUsers.findIndex(function(x){return (x.displayId||x.id)===\''+(u.displayId||u.id)+'\';});if(_f>=0)openProfile(_f);}" style="display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #30363D;cursor:pointer"><img src="'+(u.avatar||'https://via.placeholder.com/80')+'" style="width:50px;height:50px;border-radius:50%;object-fit:cover"><div style="flex:1"><b style="color:#fff">'+(u.name||u.id)+'</b><div style="font-size:12px;color:#8B949E">ID: '+(u.displayId||u.id)+'</div></div><span style="color:#2196F3;font-weight:800">View →</span></div>'; }).join('')
      + '</div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
  });
}
function logoutMale() { if (confirm('Log out?')) { localStorage.removeItem('patanisha_myProfile'); localStorage.removeItem('patanisha_myProfile_male'); location.href = '../register/index.html'; } }
function saveMaleProfile() {
  myProfile.name = document.getElementById('editNameM').value.trim() || myProfile.name;
  myProfile.city = document.getElementById('editCityM').value.trim();
  myProfile.age = document.getElementById('editAgeM').value;
  myProfile.bio = document.getElementById('editBioM').value.trim();
  myProfile.gender = 'Male'; saveMyProfile();
  try { if (window.PatanishaDB && myFbKey()) window.PatanishaDB.ref('users/' + myFbKey()).update({ name: myProfile.name, city: myProfile.city, age: myProfile.age, bio: myProfile.bio, photos: myProfile.photos || [], avatar: myProfile.photos && myProfile.photos[0] ? myProfile.photos[0] : myProfile.avatar, gender: 'Male' }); } catch (e) {}
  refreshTopHeader(); showToast('✅ Profile saved'); showMeView();
}
function refreshTopHeader() {
  if (!myProfile) return;
  document.getElementById('topName').textContent = 'Hi, ' + shortName(myProfile.name) + ' 👋';
  document.getElementById('topID').textContent = 'ID: ' + (myProfile.displayId || myProfile.id);
  document.getElementById('topCoins').textContent = myProfile.coins || 0;
  document.getElementById('topAvatar').src = getRealAvatar(myProfile) || myProfile.avatar || 'https://via.placeholder.com/80';
}
var WEEK_MS = 7 * 24 * 60 * 60 * 1000;
function itemTime(it) { if (it.createdAt) return Number(it.createdAt); if (it.ts) return Number(it.ts); if (it.date) { var t = Date.parse(it.date); if (!isNaN(t)) return t; } return Date.now(); }
function autoDeleteOld() {
  try {
    var now = Date.now(), ch = false;
    if (!Array.isArray(myProfile.recharges)) myProfile.recharges = _fixArr(myProfile.recharges);
    if (!Array.isArray(myProfile.usage)) myProfile.usage = _fixArr(myProfile.usage);
    if (Array.isArray(myProfile.recharges)) { var b = myProfile.recharges.length; myProfile.recharges = myProfile.recharges.filter(function (r) { return (now - itemTime(r)) < WEEK_MS; }); if (myProfile.recharges.length !== b) ch = true; }
    if (Array.isArray(myProfile.usage)) { var b2 = myProfile.usage.length; myProfile.usage = myProfile.usage.filter(function (u) { return (now - itemTime(u)) < WEEK_MS; }); if (myProfile.usage.length !== b2) ch = true; }
    if (ch) saveMyProfile();
  } catch (e) {}
}
function copyAdminMpesa() {
  var num = document.getElementById('adminMpesa').value || '';
  try { navigator.clipboard.writeText(num).then(function () { var h = document.getElementById('copyMpesaHint'); if (h) h.style.display = 'block'; showToast('✅ Number copied'); }); } catch (e) { var inp = document.getElementById('adminMpesa'); inp.select(); document.execCommand('copy'); showToast('✅ Number copied'); }
}
function parseMpesaMessage() {
  var el = document.getElementById('rechargeCode'); if (!el) return null;
  var raw = (el.value || '').trim(), out = document.getElementById('codeExtracted');
  if (!raw) { if (out) out.style.display = 'none'; el.dataset.parsedCode = ''; return null; }
  var m = raw.toUpperCase().match(/\b([A-Z]{2,4}[0-9A-Z]{6,8})\b/) || raw.toUpperCase().match(/\b([A-Z0-9]{10})\b/);
  var code = m ? m[1] : '';
  var am = raw.match(/(?:Ksh|KES|KSH)\s*([\d,]+\.?\d*)/i);
  if (am) { var av = parseFloat(am[1].replace(/,/g, '')); if (av >= 100) { document.getElementById('rechargeAmount').value = Math.round(av); calcCoins(); } }
  if (code && out) { out.style.display = 'block'; out.style.color = '#4CAF50'; out.textContent = '✅ Code found: ' + code; el.dataset.parsedCode = code; }
  else if (out) { out.style.display = 'block'; out.style.color = '#FF5252'; out.textContent = '⚠️ No code found'; el.dataset.parsedCode = ''; }
  return code;
}
function pasteMpesaMessage() { navigator.clipboard.readText().then(function (t) { document.getElementById('rechargeCode').value = t; parseMpesaMessage(); }).catch(function () { showToast('Long-press → Paste'); }); }
function clearMpesaMessage() { var el = document.getElementById('rechargeCode'); if (el) { el.value = ''; el.dataset.parsedCode = ''; } var o = document.getElementById('codeExtracted'); if (o) o.style.display = 'none'; }
function calcCoins() {
  var amt = parseInt(document.getElementById('rechargeAmount').value || '0');
  var hint = document.getElementById('amountHint'); if (hint) hint.style.display = (amt && amt < 100) ? 'block' : 'none';
  document.getElementById('rechargeCoins').value = amt ? (amt * 10) + ' Coins' : '';
}
// v1098 FIX: repair recharges before .some(), button -> Submitted, save local FIRST, push to Admin in 3 nodes
async function submitRecharge(){
  var btn=document.getElementById('submitRechargeBtn');
  try{
    var amt=parseInt(document.getElementById('rechargeAmount').value||'0');
    if(!amt || amt<100){ showToast('⚠️ Min KES 100'); return; }
    var raw=(document.getElementById('rechargeCode').value||'').trim().toUpperCase();
    var code=document.getElementById('rechargeCode').dataset.parsedCode || parseMpesaMessage() || '';
    if(!code) code=raw.replace(/[^A-Z0-9]/g,'');
    if(!code || code.length<6){ showToast('⚠️ Paste M-Pesa Code (6+ chars)'); return; }
    if(btn){ btn.disabled=true; btn.style.background='#4CAF50'; btn.textContent='⏳ Submitting...'; }
    if(!Array.isArray(myProfile.recharges)) myProfile.recharges=_fixArr(myProfile.recharges);
    if(myProfile.recharges.some(function(r){ return r && String(r.mpesaCode||'').toUpperCase()===code; })){
      showToast('⚠️ This code was already submitted'); if(btn){ btn.disabled=false; btn.style.background='#2196F3'; btn.textContent='✅ Submit Recharge'; } return;
    }
    var coins=amt*10;
    var entry={amount:amt,coins:coins,mpesaCode:code,date:new Date().toLocaleString(),status:'pending',createdAt:Date.now(),userId:myProfile.displayId||myProfile.id||'',name:myProfile.name||''};
    myProfile.recharges.unshift(entry);
    saveMyProfile();
    try{ var pays=JSON.parse(localStorage.getItem('payments')||'[]'); if(!Array.isArray(pays)) pays=[]; pays.unshift({userId:entry.userId,txCode:code,amount:amt,coins:coins,status:'pending',createdAt:Date.now()}); localStorage.setItem('payments',JSON.stringify(pays)); }catch(e){}
    try{
      var db=getDB();
      if(db){
        var payload={userId:entry.userId,userFbKey:(typeof myFbKey==='function'?myFbKey():(myProfile._fbKey||'')),name:myProfile.name||'',amount:amt,coins:coins,mpesaCode:code,txCode:code,status:'pending',createdAt:Date.now(),date:entry.date};
        await Promise.all([
          db.ref('deposits').push(payload).catch(function(e){ console.log('deposits fail',e); }),
          db.ref('rechargeRequests').push(payload).catch(function(e){ console.log('rechargeRequests fail',e); }),
          db.ref('payments').push(payload).catch(function(e){ console.log('payments fail',e); })
        ]);
      }
    }catch(e){ console.log('admin push failed',e); }
    if(btn){ btn.style.background='#4CAF50'; btn.textContent='✅ Submitted'; }
    showToast('✅ Submitted to Admin - pending');
    renderRecharges();
    document.getElementById('rechargeCode').value='';
    document.getElementById('rechargeCode').dataset.parsedCode='';
    if(document.getElementById('codeExtracted')) document.getElementById('codeExtracted').style.display='none';
    setTimeout(function(){ if(btn){ btn.disabled=false; btn.style.background='#2196F3'; btn.textContent='✅ Submit Recharge'; } },3000);
  }catch(e){
    console.log('submitRecharge error',e);
    showToast('❌ Submit failed - try again: '+e.message);
    if(btn){ btn.disabled=false; btn.style.background='#2196F3'; btn.textContent='✅ Submit Recharge'; }
  }
}
async function syncRechargesFromFirebase(){
  try{
    var db = getDB(); if(!db) return;
    var snap = await db.ref('deposits').once('value');
    if(!snap) return;
    var byCode = {};
    snap.forEach(function(c){
      var v = c.val()||{};
      var uid = String(v.userId||v.uid||v.id||'');
      var fbk = String(v.userFbKey||'');
      if(uid===String(myProfile.displayId||myProfile.id) || uid===String(myFbKey()) || fbk===String(myFbKey())){
        if(v.mpesaCode) byCode[String(v.mpesaCode).toUpperCase()] = String(v.status||'pending').toLowerCase();
      }
    });
    var changed = false;
    if(!Array.isArray(myProfile.recharges)) myProfile.recharges=_fixArr(myProfile.recharges);
    (myProfile.recharges||[]).forEach(function(r){
      var s = byCode[String(r.mpesaCode||'').toUpperCase()];
      if(s && r.status!==s){ r.status = s; changed = true; }
    });
    if(changed) saveMyProfile();
  }catch(e){}
}
function renderRecharges() {
  autoDeleteOld();
  var box = document.getElementById('rechargeList'); if (!box) return;
  if(!Array.isArray(myProfile.recharges)) myProfile.recharges=_fixArr(myProfile.recharges);
  var list = myProfile.recharges || [];
  if (!list.length) { box.innerHTML = '<p style="color:#8B949E;font-size:13px">No recharges yet. Auto-deletes after 7 days.</p>'; return; }
  box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span style="font-size:12px;color:#8B949E">Auto-deletes after 7 days</span><button class="del-all" onclick="deleteAllRecharges()">🗑️ Delete All</button></div>'
    + list.slice(0, 20).map(function (r, i) { return '<div style="background:#0D1117;padding:10px;border-radius:10px;margin-bottom:8px;font-size:13px;display:flex;gap:8px;align-items:center"><div style="flex:1">KES ' + (r.amount || 0) + ' → ' + (r.coins || 0) + ' coins • ' + (r.status || 'pending') + '<div style="font-size:11px;color:#8B949E">' + (r.date || '') + '</div></div><button class="del-btn" onclick="deleteOneRecharge(' + i + ')">🗑️</button></div>'; }).join('');
  syncRechargesFromFirebase().then(function(){ var b2=document.getElementById('rechargeList'); if(!b2) return; if(!Array.isArray(myProfile.recharges)) myProfile.recharges=_fixArr(myProfile.recharges); var l2=myProfile.recharges||[]; if(l2.length){ b2.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span style="font-size:12px;color:#8B949E">Auto-deletes after 7 days</span><button class="del-all" onclick="deleteAllRecharges()">🗑️ Delete All</button></div>' + l2.slice(0,20).map(function(r,i){ return '<div style="background:#0D1117;padding:10px;border-radius:10px;margin-bottom:8px;font-size:13px;display:flex;gap:8px;align-items:center"><div style="flex:1">KES '+(r.amount||0)+' → '+(r.coins||0)+' coins • '+(r.status||'pending')+'<div style="font-size:11px;color:#8B949E">'+(r.date||'')+'</div></div><button class="del-btn" onclick="deleteOneRecharge('+i+')">🗑️</button></div>'; }).join(''); } });
}
function deleteOneRecharge(i) { if (!confirm('Delete this recharge?')) return; if(!Array.isArray(myProfile.recharges)) myProfile.recharges=_fixArr(myProfile.recharges); myProfile.recharges.splice(i, 1); saveMyProfile(); renderRecharges(); }
function deleteAllRecharges() { if (!confirm('Delete ALL recharge history?')) return; myProfile.recharges = []; saveMyProfile(); renderRecharges(); }
function showUsageHistory() {
  autoDeleteOld();
  var box = document.getElementById('usageList');
  if (box) {
    if(!Array.isArray(myProfile.usage)) myProfile.usage=_fixArr(myProfile.usage);
    var u = myProfile.usage || [];
    box.innerHTML = !u.length ? '<p style="color:#8B949E">No usage yet. Auto-deletes after 7 days.</p>'
      : '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span style="font-size:12px;color:#8B949E">Auto-deletes after 7 days</span><button class="del-all" onclick="deleteAllUsage()">🗑️ Delete All</button></div>'
      + u.slice(0, 20).map(function (x, i) { return '<div style="background:#0D1117;padding:10px;border-radius:10px;margin-bottom:8px;font-size:13px;display:flex;gap:8px;align-items:center"><div style="flex:1">' + (x.reason || 'Chat') + ' • -' + (x.coins || 0) + ' coins<div style="font-size:11px;color:#8B949E">' + (x.date || '') + '</div></div><button class="del-btn" onclick="deleteOneUsage(' + i + ')">🗑️</button></div>'; }).join('');
  }
  document.getElementById('usagePopup').style.display = 'block';
}
function deleteOneUsage(i) { if (!confirm('Delete this usage?')) return; if(!Array.isArray(myProfile.usage)) myProfile.usage=_fixArr(myProfile.usage); myProfile.usage.splice(i, 1); saveMyProfile(); showUsageHistory(); }
function deleteAllUsage() { if (!confirm('Delete ALL usage?')) return; myProfile.usage = []; saveMyProfile(); showUsageHistory(); }
function _mergeUser(v, docId) {
  if (!v) return false;
  var nu = normalizeUser(v, docId); if (!nu) return false;
  var ex = users.find(function (x) { return (x._fbKey || x.displayId || x.id) === (nu._fbKey || nu.displayId || nu.id); });
  if (ex) { Object.assign(ex, nu); return true; }
  users.push(nu); return true;
}
function loadUsersFromFirebase() {
  try { var db = getDB(); if (db) db.ref('users').once('value').then(function (snap) { var a = false; snap.forEach(function (c) { if (_mergeUser(c.val() || {}, c.key)) a = true; }); if (a) renderUsers(); }).catch(function () {}); } catch (e) {}
}
var _coinsListenerOn = false;
function listenCoins() {
  if (!myProfile || !window.PatanishaDB) return;
  var key = myFbKey(); if(!key) return;
  if(_coinsListenerOn) return; _coinsListenerOn = true;
  try { window.PatanishaDB.ref('users/' + key + '/coins').on('value', function (s) {
    var fb = Number(s.val() || 0);
    if (fb !== Number(myProfile.coins || 0)) {
      myProfile.coins = fb; saveMyProfile(); refreshTopHeader();
    }
  }); } catch (e) { _coinsListenerOn = false; }
}
var _chatUnread = 0;
function setChatBadge(n){
  _chatUnread = Number(n||0);
  var b = document.getElementById('chatBadge');
  if(!b) return;
  if(_chatUnread > 0){ b.style.display='block'; b.textContent = _chatUnread > 99 ? '99+' : _chatUnread; }
  else b.style.display='none';
}
function listenChatNotifications(){
  if(!myProfile || !window.PatanishaDB) return;
  function check(){
    try{
      if(window.ChatManager && typeof window.ChatManager.getUnreadCount === 'function'){ setChatBadge(window.ChatManager.getUnreadCount()); return; }
      window.PatanishaDB.ref('chats/'+myFbKey()).once('value').then(function(snap){
        var count = 0;
        snap.forEach(function(m){ var v=m.val()||{}; if(!v.read && !v.seen && v.status!=='read' && (v.text||v.message||v.gift||v.photo||v.image||v.voice||v.video)) count++; });
        setChatBadge(count);
      }).catch(function(){});
    }catch(e){}
  }
  check();
  setInterval(check, 5000);
}
function listenAdminMessages() {
  if (!myProfile || !window.PatanishaDB) return;
  window.PatanishaDB.ref('adminMessages/' + myFbKey()).on('value', function (snap) {
    var list = []; snap.forEach(function (c) { list.push(c.val() || {}); }); list.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    var hist = document.getElementById('adminChatHistoryMale');
    if (hist) hist.innerHTML = list.length ? list.slice(-20).map(function (m) { return '<div style="background:#0D1117;padding:8px;border-radius:10px;margin:6px 0"><b>' + (m.fromId === myProfile.id || m.fromId === myProfile.displayId ? 'You' : 'Admin') + ':</b> ' + String(m.text || m.message || '') + '</div>'; }).join('') : '<p style="color:#8B949E;font-size:13px">No messages yet</p>';
  });
  try{
    if(String(myFbKey())!==String(myProfile.displayId)){
      window.PatanishaDB.ref('adminMessages/' + myProfile.displayId).on('value', function (snap) {
        var list = []; snap.forEach(function (c) { list.push(c.val() || {}); }); list.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
        var hist = document.getElementById('adminChatHistoryMale');
        if (hist && list.length) hist.innerHTML = list.slice(-20).map(function (m) { return '<div style="background:#0D1117;padding:8px;border-radius:10px;margin:6px 0"><b>' + (m.fromId === myProfile.id || m.fromId === myProfile.displayId ? 'You' : 'Admin') + ':</b> ' + String(m.text || m.message || '') + '</div>'; }).join('');
      });
    }
  }catch(e){}
}
function openAdminChatMale() { document.getElementById('adminChatPopupMale').style.display = 'block'; listenAdminMessages(); }
function sendToAdminMale() {
  var msg = (document.getElementById('adminMessageMale').value || '').trim();
  if (!msg) { showToast('Type a message'); return; }
  try { var p = { from: myProfile.name || 'User', fromId: myProfile.displayId || myProfile.id, to: 'admin', text: msg, message: msg, date: new Date().toLocaleString(), ts: Date.now(), status: 'unread' }; window.PatanishaDB.ref('adminMessages/' + myFbKey()).push(p); window.PatanishaDB.ref('adminInbox').push(p); } catch (e) {}
  document.getElementById('adminMessageMale').value = ''; showToast('✅ Sent to Admin'); listenAdminMessages();
}
let _pvPhotos = [], _pvIdx = 0;
function openPhotoViewer(photos, idx) {
  _pvPhotos = photos || []; _pvIdx = idx || 0;
  var old = document.getElementById('photoViewer'); if (old) old.remove();
  var html = '<div id="photoViewer" style="position:fixed;inset:0;background:#000;z-index:999999;display:flex;flex-direction:column">'
    + '<div style="display:flex;justify-content:space-between;padding:12px;color:#fff"><button onclick="document.getElementById(\'photoViewer\').remove()" style="background:#333;color:#fff;border:none;padding:10px 16px;border-radius:20px;font-weight:700;cursor:pointer">← Back</button><b>' + (_pvIdx + 1) + ' / ' + _pvPhotos.length + '</b><span style="width:70px"></span></div>'
    + '<div style="flex:1;display:flex;align-items:center;justify-content:center"><img src="' + _pvPhotos[_pvIdx] + '" style="max-width:92vw;max-height:70vh;object-fit:contain;border-radius:12px"></div></div>';
  document.body.insertAdjacentHTML('beforeend', html);
}
function startPresence() {
  if (!myProfile || !window.PatanishaDB) return;
  function mark() { try { window.PatanishaDB.ref('users/' + myFbKey()).update({ online: true, lastSeen: Date.now(), name: myProfile.name || '', gender: 'Male', city: myProfile.city || '', avatar: getRealAvatar(myProfile) || myProfile.avatar || '', displayId: myProfile.displayId || myProfile.id }); } catch (e) {} }
  mark(); setInterval(mark, 15000);
}
renderUsers();
refreshTopHeader();
listenCoins();
listenChatNotifications();
autoDeleteOld();
</script>
<script src="../referral.js"></script>
<script src="../social.js"></script>
<script src="chat-manager.js?v=1096"></script>
<script>
loadUsersFromFirebase();
if (typeof startPresence === 'function') startPresence();
if (typeof listenAdminMessages === 'function') listenAdminMessages();
setTimeout(function () { if (typeof checkMissedCalls === 'function') checkMissedCalls(); }, 2000);
setTimeout(function () { loadUsersFromFirebase(); }, 500);
</script>
<script>
(function () {
  function closeAllPopups(){
    var ids = ['photoViewer','profilePopup','mePopup','rechargePopup','infoPopup','usagePopup','adminChatPopupMale','socialListPopup','chatPopup','chatInboxPopup','chatWindow','chatScreen','callScreen'];
    ids.forEach(function(id){ var el=document.getElementById(id); if(el){ if(id==='photoViewer') el.remove(); else el.style.display='none'; } });
    try{ document.querySelectorAll('#callScreen').forEach(function(el){ el.style.display='none'; }); }catch(e){}
    try{ if(window.ChatManager && window.ChatManager.closeChat) window.ChatManager.closeChat(); }catch(e){}
    try{ if(typeof closeProfile==='function') closeProfile(); }catch(e){}
  }
  try { history.pushState({patanishaHome:1},''); } catch(e){}
  window.addEventListener('popstate', function () {
    try { history.pushState({patanishaHome:1},''); } catch(e){}
    closeAllPopups();
    try{ if(typeof goHome==='function') goHome(); }catch(e){}
    window.scrollTo(0,0);
  });
})();
</script>
</body>
</html>
