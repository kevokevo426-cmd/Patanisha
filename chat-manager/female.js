<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
<title>Patanisha - Male</title>
<link rel="icon" href="../logo-192.png">
<link rel="apple-touch-icon" href="../logo-180.png">
<meta name="theme-color" content="#2196F3">
<link rel="manifest" href="/manifest.json">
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
    appId: "1:363879415134:web:81b99ab93290a3e45723cf",
    measurementId: "G-GLXLGVWLHF"
  };
  try{ if(!firebase.apps.length) firebase.initializeApp(firebaseConfig); window.PatanishaDB = firebase.database(); window.PatanishaDBType='rtdb'; try{ window.PatanishaFS = firebase.firestore(); }catch(e){} }catch(e){ console.log('Firebase init',e); }
  function getDB(){ if(window.PatanishaDB) return window.PatanishaDB; try{ if(typeof firebase!=='undefined' && firebase.database){ window.PatanishaDB=firebase.database(); return window.PatanishaDB; } }catch(e){} return null; }
  function getFS(){ if(window.PatanishaFS) return window.PatanishaFS; try{ if(typeof firebase!=='undefined' && firebase.firestore){ window.PatanishaFS=firebase.firestore(); return window.PatanishaFS; } }catch(e){} return null; }
</script>
<style>
*{margin:0;padding:0;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;-webkit-tap-highlight-color:transparent}
body{background:#0D1117;padding-bottom:80px;overflow-x:hidden}
.wrapper{max-width:1200px;margin:0 auto}
.topbar{display:flex;align-items:center;gap:12px;padding:12px 12px 4px}
.topbar img{width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #2196F3;cursor:pointer;flex-shrink:0}
.topbar .t-name{font-size:16px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.topbar .t-id{font-size:12px;color:#8B949E;margin-top:2px}
.topbar .t-coins{margin-left:auto;background:#2196F3;color:#fff;padding:8px 14px;border-radius:20px;font-weight:800;font-size:13px;white-space:nowrap;cursor:pointer}
.how-box{background:#1A2A3A;padding:12px;border-radius:12px;font-size:13px;margin:10px;color:#BBDEFB}
.banner{background:linear-gradient(135deg,#2196F3,#1976D2);margin:10px;padding:12px 14px;border-radius:15px;display:flex;justify-content:space-between;align-items:center;gap:10px}
.banner-text{flex:1;min-width:0}
.banner-text b{font-size:14px;display:block;margin-bottom:5px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.banner-text p{font-size:11px;color:#BBDEFB;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.banner-btn{background:linear-gradient(135deg,#FF5252,#D32F2F);color:white;border:none;padding:9px 16px;border-radius:20px;font-weight:bold;cursor:pointer;flex-shrink:0;font-size:13px}
.tabs-wrapper{position:sticky;top:0;background:#0D1117;z-index:10;width:100%;overflow:hidden}
.tabs{display:flex;gap:4px;padding:10px 8px;border-bottom:2px solid #1E293B;overflow-x:auto;background:#161B22;scroll-behavior:smooth;align-items:center;white-space:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.tabs::-webkit-scrollbar{display:none}
.tab{color:#8B949E;font-weight:600;font-size:14px;padding:8px 10px;cursor:pointer;white-space:nowrap;position:relative;border:none;background:transparent;flex-shrink:0}
.tab.active{color:#fff;font-weight:800;font-size:14px}
.tab.active::after{content:'';position:absolute;bottom:-2px;left:0;width:100%;height:3px;background:#2196F3;border-radius:2px}
.search-btn{margin-left:auto;background:#2196F3;color:#fff;border:none;padding:8px 12px;border-radius:20px;font-weight:700;cursor:pointer;white-space:nowrap;font-size:13px;flex-shrink:0}
#searchByIdBar{width:100%;box-sizing:border-box}
#searchIdInput{min-width:0;flex:1;font-size:14px}
#userList{display:grid;grid-template-columns:1fr;gap:0;touch-action:pan-y}
@media(min-width:768px){#userList{grid-template-columns:1fr 1fr;padding:0 10px}.banner{margin:20px}.tabs{border-radius:12px;margin:10px}}
@media(min-width:1024px){#userList{grid-template-columns:1fr 1fr 1fr}}
.card{display:flex;background:#161B22;margin:10px;padding:15px;border-radius:12px;align-items:flex-start;box-shadow:0 2px 5px rgba(0,0,0,0.3);color:#C9D1D9}
.avatar{width:70px;height:70px;border-radius:50%;border:3px solid #2196F3;position:relative;margin-right:12px;cursor:pointer;flex-shrink:0}
.avatar img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.online{width:12px;height:12px;background:#4CAF50;border-radius:50%;position:absolute;bottom:2px;right:2px;border:2px solid #161B22}
.offline{width:12px;height:12px;background:#666;border-radius:50%;position:absolute;bottom:2px;right:2px;border:2px solid #161B22}
.card-info{flex:1;cursor:pointer;min-width:0}
.card-info h3{font-size:16px;margin-bottom:2px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.friends-count{font-size:11px;color:#8B949E;margin-bottom:4px}
.btn-row{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
.hi-btn,.call-btn{background:linear-gradient(135deg,#2196F3,#1976D2);border:none;border-radius:20px;padding:8px 12px;color:white;font-weight:bold;font-size:12px;cursor:pointer}
.nav{position:fixed;bottom:0;left:0;width:100%;background:#161B22;display:flex;justify-content:space-around;padding:14px 0;box-shadow:0 -2px 10px rgba(0,0,0,0.3);z-index:99}
@media(min-width:768px){.nav{max-width:600px;left:50%;transform:translateX(-50%);border-radius:20px 20px 0 0}}
.nav-item{text-align:center;font-size:14px;color:#8B949E;cursor:pointer;position:relative;flex:1}
.nav-item.active{color:#2196F3}
.nav-icon{font-size:32px;display:block}
.popup{display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.8);z-index:999;overflow-y:auto}
.popup-content{background:#161B22;margin:5% auto;border-radius:15px;text-align:center;position:relative;max-width:500px;width:90%;color:#C9D1D9}
.close-btn{position:absolute;top:10px;right:20px;font-size:30px;color:#8B949E;cursor:pointer;z-index:10}
.empty{text-align:center;padding:40px;color:#999}
.me-header{background:linear-gradient(135deg,#2196F3,#1976D2);padding:25px 20px;border-radius:15px 15px 0 0}
.me-stats{display:flex;justify-content:space-around;padding:15px 10px;background:#161B22}
.stat-item{text-align:center}
.stat-num{font-size:20px;font-weight:bold;color:#fff}
.stat-label{font-size:12px;color:#8B949E}
.me-cards{display:flex;gap:10px;padding:0 15px 15px}
.me-card{flex:1;border-radius:12px;padding:15px;display:flex;align-items:center;gap:8px;cursor:pointer}
.coin-card{background:#F59E0B;cursor:pointer}
.btn{width:100%;padding:16px;background:linear-gradient(135deg,#7C3AED,#5B21B6);color:#fff;border:none;border-radius:15px;font-size:16px;font-weight:700;cursor:pointer;margin-top:15px}
.form-group{margin-bottom:16px;text-align:left;padding:0 20px}
.form-group label{display:block;margin-bottom:8px;font-weight:600;font-size:14px;color:#C9D1D9}
.form-group input{width:100%;padding:14px;border:1px solid #30363D;border-radius:12px;font-size:15px;background:#21262D;color:#C9D1D9}
.menu-item{padding:12px 20px;border-bottom:1px solid #30363D;text-align:left;display:flex;align-items:center;gap:10px;cursor:pointer;color:#C9D1D9}
.menu-item:hover{background:#21262D}
.profile-popup-body{padding:0;text-align:left}
.profile-cover{height:250px;position:relative}
.profile-cover img{width:100%;height:100%;object-fit:cover}
.profile-avatar-big{width:100px;height:100px;border-radius:50%;border:4px solid #161B22;position:absolute;bottom:-50px;left:20px;object-fit:cover}
.profile-info{padding:70px 20px 20px}
.profile-name{font-size:22px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.profile-city{color:#8B949E;font-size:14px;margin:5px 0 15px}
.profile-bio{background:#21262D;padding:15px;border-radius:12px;color:#C9D1D9;line-height:1.6}
.profile-photos{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:15px 0}
.profile-photos img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;cursor:pointer}
.action-btns{display:flex;gap:10px;margin-top:20px}
.action-btn{flex:1;padding:14px;border-radius:12px;border:none;font-weight:700;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px}
.btn-chat{background:linear-gradient(135deg,#25D366,#128C7E);color:#fff}
.btn-voice{background:linear-gradient(135deg,#F59E0B,#D97706);color:#000}
.btn-video{background:linear-gradient(135deg,#2196F3,#1976D2);color:#fff}
.call-screen{display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:#000;z-index:1000;align-items:center;justify-content:center;flex-direction:column;color:#fff}
.call-screen-avatar{width:150px;height:150px;border-radius:50%;margin-bottom:20px;border:4px solid #25D366}
.call-screen-name{font-size:24px;font-weight:700}
.call-screen-status{color:#aaa;margin:10px 0 40px}
.call-end-btn{width:70px;height:70px;background:red;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:30px;cursor:pointer}
#appToast{position:fixed;top:20px;left:50%;transform:translateX(-50%);background:#111;color:#fff;padding:12px 18px;border-radius:12px;font-weight:600;z-index:999999;box-shadow:0 4px 12px rgba(0,0,0,0.3);max-width:90%;text-align:center;display:none}
</style>
</head>
<body>
<div id="appToast"></div>
<div class="wrapper">
<div class="topbar">
  <img id="topAvatar" src="https://via.placeholder.com/80" onclick="openMe()">
  <div style="min-width:0;flex:1"><div class="t-name" id="topName">Hi 👋</div><div class="t-id" id="topID">ID: -</div></div>
  <div class="t-coins" onclick="openCoinsPage()">🪙 <span id="topCoins">0</span></div>
</div>
<div class="how-box">💡 <b>How it works:</b> 1st message to each lady is FREE. Then 10 coins / msg. Voice 50/min • Video 100/min. <b>Chat + Gifts are HELD 60 mins</b> - lady gets them only if she replies. No reply = auto refund to you. Calls are deducted live per minute. Recharge: KES 100 = 1000 Coins.</div>
<div class="tabs-wrapper">
  <div class="tabs" id="tabs">
    <button class="tab active" onclick="switchTab('recommend', this)">Recommend</button>
    <button class="tab" onclick="switchTab('nearby', this)">Nearby</button>
    <button class="tab" onclick="switchTab('online', this)">● Online</button>
    <button class="search-btn" onclick="openSearchById()">🔍 Search</button>
  </div>
  <div id="searchByIdBar" style="display:none;padding:8px 10px;background:#161B22">
    <div style="display:flex;gap:8px;background:#0D1117;padding:8px;border-radius:25px">
      <input id="searchIdInput" placeholder="Search by ID e.g. PT585065" style="flex:1;padding:10px;border:none;background:transparent;color:#fff;outline:none">
      <button onclick="searchUserById()" style="background:#2196F3;color:#fff;border:none;padding:10px 18px;border-radius:20px;font-weight:700;cursor:pointer;flex-shrink:0">Search</button>
      <button onclick="closeSearchById()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;cursor:pointer;flex-shrink:0">✕</button>
    </div>
  </div>
</div>
<div id="userList"></div>
</div>
<div class="nav">
  <div class="nav-item active" onclick="goHome()"><span class="nav-icon">🏠</span>Home</div>
  <div class="nav-item" onclick="openCoinsPage()"><span class="nav-icon">🪙</span>Coins</div>
  <div class="nav-item" onclick="openChatList()"><span class="nav-icon">💬</span>Chat</div>
  <div class="nav-item" onclick="openMe()"><span class="nav-icon">👤</span>Me</div>
</div>
<div class="popup" id="profilePopup"><span class="close-btn" onclick="closeProfile()">×</span><div class="popup-content profile-popup-body"><div class="profile-cover"><img id="profileCover" src=""><img id="profileAvatarBig" class="profile-avatar-big" src=""></div><div class="profile-info"><div class="profile-name" id="profileName"></div><div class="profile-city" id="profileCity"></div><div class="profile-bio" id="profileBio"></div><h3 style="margin:20px 0 10px;color:#fff">Photos</h3><div class="profile-photos" id="profilePhotos"></div><p style="font-size:12px;color:#888;text-align:center">Tap a photo to view</p><div style="display:flex;gap:10px;margin-top:12px"><button id="profileFollowBtn" class="action-btn" style="background:#2196F3;color:#fff" onclick="if(typeof toggleFollow==='function' && currentProfile) toggleFollow(currentProfile).then(function(){ if(typeof updateFollowButton==='function') updateFollowButton(currentProfile.id); })">+ Follow</button><button class="action-btn" style="background:#7C3AED;color:#fff" onclick="sendFriendRequest(currentProfile)">🤝 Add Friend</button></div><div class="action-btns"><button class="action-btn btn-chat" onclick="startChat()">💬 Chat</button><button class="action-btn btn-voice" onclick="startCall('voice')">📞 Voice</button><button class="action-btn btn-video" onclick="startCall('video')">📹 Video</button></div></div></div></div>
<div class="call-screen" id="callScreen"><img id="callScreenAvatar" class="call-screen-avatar" src=""><div class="call-screen-name" id="callScreenName"></div><div class="call-screen-status" id="callScreenStatus">Calling...</div><div class="call-end-btn" onclick="endCall()">📞</div></div>
<div class="popup" id="mePopup"><div class="popup-content" style="text-align:left; padding:0">
<div style="display:flex;align-items:center;gap:10px;padding:12px 15px;background:#2196F3;border-radius:15px 15px 0 0;position:sticky;top:0;z-index:10">
  <button onclick="closePopup('mePopup')" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:10px;font-weight:900;font-size:15px;cursor:pointer">← Back</button>
  <span style="color:#fff;font-weight:700;font-size:16px">My Profile</span>
  <button onclick="closePopup('mePopup')" style="margin-left:auto;width:38px;height:38px;border:none;border-radius:50%;background:#fff;color:#000;font-size:22px;font-weight:900;cursor:pointer">✕</button>
</div>
<div class="me-header"><div style="display:flex;align-items:center;gap:15px"><img id="meAvatar" src="https://via.placeholder.com/80" style="width:80px;height:80px;border-radius:50%;border:3px solid white;object-fit:cover"><div><h2 id="meName" style="color:#fff;margin:0">Name</h2><p id="meID" onclick="copyMyId()" style="font-size:12px;margin-top:5px;cursor:pointer;color:#BBDEFB">ID:123456 <span style="background:#fff;color:#2196F3;padding:2px 8px;border-radius:10px;font-weight:800;font-size:11px;margin-left:6px">📋 Copy</span></p></div></div></div><div class="me-stats"><div class="stat-item" onclick="openSocialList('friends')" style="cursor:pointer"><div id="meFriends" class="stat-num">0</div><div class="stat-label">Friends</div></div><div class="stat-item" onclick="openSocialList('following')" style="cursor:pointer"><div id="meFollowing" class="stat-num">0</div><div class="stat-label">Following</div></div><div class="stat-item" onclick="openSocialList('followers')" style="cursor:pointer"><div id="meFollowers" class="stat-num">0</div><div class="stat-label">Followers</div></div><div class="stat-item" onclick="openSocialList('visitors')" style="cursor:pointer"><div id="meVisitors" class="stat-num">0</div><div class="stat-label">Visitors</div></div></div><div class="me-cards"><div class="me-card coin-card" onclick="openUsageHistory()"><span style="background:#000;color:#F59E0B;border-radius:50%;width:25px;height:25px;display:flex;align-items:center;justify-content:center;font-weight:bold">S</span><div><div style="font-size:11px;color:#000">My Coins</div><b id="meCoins">0</b></div></div><div class="me-card" style="background:linear-gradient(135deg,#2196F3,#1976D2);color:white;justify-content:center;cursor:pointer;font-weight:bold" onclick="openRecharge()">Recharge</div></div>
<div style="padding:0 15px 15px"><b style="color:#fff">My Photos (at least 3)</b><div style="display:flex;gap:8px;margin-top:8px">
<label style="flex:1;height:90px;border:2px dashed #888;border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden"><input type="file" accept="image/*" hidden onchange="handleAdditionalPhoto(this.files[0],0)"><img id="addPhoto0" style="width:100%;height:100%;object-fit:cover;display:none"><span id="addPhotoTxt0" style="font-size:28px">+</span></label>
<label style="flex:1;height:90px;border:2px dashed #888;border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden"><input type="file" accept="image/*" hidden onchange="handleAdditionalPhoto(this.files[0],1)"><img id="addPhoto1" style="width:100%;height:100%;object-fit:cover;display:none"><span id="addPhotoTxt1" style="font-size:28px">+</span></label>
<label style="flex:1;height:90px;border:2px dashed #888;border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden"><input type="file" accept="image/*" hidden onchange="handleAdditionalPhoto(this.files[0],2)"><img id="addPhoto2" style="width:100%;height:100%;object-fit:cover;display:none"><span id="addPhotoTxt2" style="font-size:28px">+</span></label>
<label style="flex:1;height:90px;border:2px dashed #888;border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden"><input type="file" accept="image/*" hidden onchange="handleAdditionalPhoto(this.files[0],3)"><img id="addPhoto3" style="width:100%;height:100%;object-fit:cover;display:none"><span id="addPhotoTxt3" style="font-size:28px">+</span></label>
</div><div id="addPhotoHint" style="font-size:12px;color:#888;margin-top:6px">Tap + to add photo. Ladies will see these on your profile.</div></div>
<div id="referralBox" style="background:#000;padding:16px;border-radius:16px;color:#fff;margin:0 15px 15px">
  <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px">🎁 Invite & Earn</b><span id="myReferralEarned" style="font-size:12px;color:#F59E0B;font-weight:700">0 coins earned</span></div>
  <p style="font-size:12px;color:#888;margin:6px 0 12px">Male joins with your code + first purchase = <b style="color:#fff">YOU get +100 coins</b> • <span id="myReferralCount">0 joined</span></p>
  <div style="font-size:13px;color:#888;margin-bottom:6px">Your Code</div>
  <div id="myReferralCode" onclick="copyReferralCode()" style="background:#111;border:1px solid #333;padding:12px;border-radius:10px;font-size:18px;font-weight:800;letter-spacing:1px;cursor:pointer">PT...</div>
  <div style="font-size:13px;color:#888;margin:12px 0 6px">Your Link</div>
  <div id="myReferralLink" onclick="copyReferralLink()" style="background:#111;border:1px solid #333;padding:12px;border-radius:10px;font-size:13px;word-break:break-all;cursor:pointer">...</div>
  <div style="display:flex;gap:10px;margin-top:14px"><button onclick="copyReferralLink()" style="flex:1;background:#25D366;color:#fff;border:none;padding:13px;border-radius:12px;font-weight:800;cursor:pointer">📋 Copy</button><button onclick="shareReferralLink()" style="flex:1;background:#F59E0B;color:#000;border:none;padding:13px;border-radius:12px;font-weight:800;cursor:pointer">🔗 Share</button></div>
</div>
<div id="profileDownloadBox" style="background:linear-gradient(135deg,#2196F3,#1976D2);border-radius:16px;padding:14px;margin:0 15px 15px;display:flex;gap:12px;align-items:center">
  <img src="../logo-192.png" style="width:48px;height:48px;border-radius:12px;object-fit:cover;background:#fff;flex-shrink:0">
  <div style="flex:1;min-width:0;text-align:left">
    <b id="profileDownloadTitle" style="color:#fff;font-size:15px;display:block">Download Patanisha App 📲</b>
    <span id="profileDownloadSub" style="color:#BBDEFB;font-size:12px">Faster • Full screen • No browser bar</span>
  </div>
  <button id="profileDownloadBtn" onclick="openInstallFromProfile()" style="background:#fff;color:#000;border:none;padding:11px 14px;border-radius:20px;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap;flex-shrink:0">⬇️ Download</button>
</div>
<div style="padding:0 0 20px"><div class="menu-item" onclick="openSocialList('requests')">🤝 Friend Requests</div><div class="menu-item" onclick="openRechargeHistory()">📜 Recharge History</div><div class="menu-item" onclick="openAdminChat()">💬 Contact Admin</div><div class="menu-item" onclick="window.location='../about.html#terms'">📄 Terms & Conditions</div><div class="menu-item" onclick="window.location='../about.html#privacy'">🔒 Privacy Policy</div><button class="btn" onclick="window.location='../register/index.html'" style="margin:15px;width:calc(100% - 30px)">Edit Profile</button><button onclick="askLogout()" style="width:calc(100% - 30px);margin:0 15px;padding:16px;border:none;border-radius:15px;background:linear-gradient(135deg,#FF5252,#D32F2F);color:#fff;font-size:16px;font-weight:700;cursor:pointer">🚪 Log Out</button></div></div></div>
<div class="popup" id="infoPopup"><span class="close-btn" onclick="closePopup('infoPopup')">×</span><div class="popup-content" style="text-align:left;padding:25px"><h3 style="text-align:center;margin-bottom:20px;color:#2196F3">Coin Rates</h3><div style="background:#21262D;padding:15px;border-radius:12px;margin-bottom:12px"><b>💬 Chat</b><p style="color:#8B949E;font-size:13px">1st message FREE, then 10 Coins per message • HELD 60 mins until she replies • No reply = refund</p></div><div style="background:#21262D;padding:15px;border-radius:12px;margin-bottom:12px"><b>🎁 Gifts</b><p style="color:#8B949E;font-size:13px">HELD 60 mins until she replies • No reply = refund</p></div><div style="background:#21262D;padding:15px;border-radius:12px;margin-bottom:12px"><b>📞 Voice Call</b><p style="color:#8B949E;font-size:13px">50 Coins per minute • Deducted live during call • NOT held / NOT refunded</p></div><div style="background:#21262D;padding:15px;border-radius:12px;margin-bottom:12px"><b>📹 Video Call</b><p style="color:#8B949E;font-size:13px">100 Coins per minute • Deducted live during call • NOT held / NOT refunded</p></div><div style="background:#21262D;padding:15px;border-radius:12px"><b>🔄 Recharge Rate</b><p style="color:#8B949E;font-size:13px">KES 100 = 1000 Coins</p></div></div></div>
<div class="popup" id="rechargePopup"><span class="close-btn" onclick="closePopup('rechargePopup')">×</span><div class="popup-content" style="text-align:left;padding:20px"><h3>Recharge Coins</h3><p style="font-size:12px;color:#8B949E;margin-bottom:10px">Rate: KES 100 = 1000 Coins • Minimum KES 100</p><div class="form-group"><label>Send M-Pesa to:</label><div style="display:flex;gap:8px"><input type="text" id="adminMpesa" value="0718422377" readonly onclick="copyAdminMpesa()" style="font-weight:bold;color:#4CAF50;cursor:pointer;flex:1"><button onclick="copyAdminMpesa()" style="background:#25D366;color:#fff;border:none;padding:14px 16px;border-radius:12px;font-weight:800;cursor:pointer;flex-shrink:0;white-space:nowrap">📋 Copy</button></div><div id="copyMpesaHint" style="font-size:12px;color:#4CAF50;margin-top:6px;display:none">✅ Number copied - paste in M-Pesa</div></div><div class="form-group"><label>Enter Amount KES <span style="color:#FF5252;font-size:12px">(Min 100)</span></label><input type="number" id="rechargeAmount" placeholder="100" min="100" step="10" value="100" onkeyup="calcCoins()" onchange="calcCoins()" oninput="calcCoins()"><div id="amountHint" style="font-size:12px;color:#FF5252;margin-top:6px;display:none">⚠️ Minimum amount is KES 100</div></div><div class="form-group"><label>You will get</label><input type="text" id="rechargeCoins" readonly style="background:#21262D" value="1000 Coins"></div><div class="form-group"><label>M-Pesa Code / Message (from SMS)</label><textarea id="rechargeCode" placeholder="Paste code e.g. QK7XABC123 OR paste full M-Pesa message, we extract the code" style="width:100%;height:90px;background:#21262D;border:1px solid #30363D;color:#C9D1D9;border-radius:12px;padding:12px;font-size:14px;text-transform:uppercase;resize:vertical" oninput="parseMpesaMessage()" onpaste="setTimeout(parseMpesaMessage,50)"></textarea><div id="codeExtracted" style="font-size:12px;color:#4CAF50;margin-top:6px;display:none"></div><div style="display:flex;gap:8px;margin-top:8px"><button onclick="pasteMpesaMessage()" style="flex:1;background:#333;color:#fff;border:none;padding:12px;border-radius:12px;font-weight:700;cursor:pointer">📋 Paste from Clipboard</button><button onclick="clearMpesaMessage()" style="background:#333;color:#fff;border:none;padding:12px 16px;border-radius:12px;cursor:pointer">✕ Clear</button></div></div><p style="font-size:12px;color:#8B949E;padding:0 20px">1. Copy number above → send in M-Pesa • 2. Paste the SMS here • 3. Tap I Have Sent. After Admin approves, coins appear automatically.</p><button class="btn" onclick="submitRecharge()">I Have Sent</button></div></div>
<div class="popup" id="usagePopup"><span class="close-btn" onclick="closePopup('usagePopup')">×</span><div class="popup-content" style="text-align:left;padding:20px;background:#121212;color:white"><h3>Coin Usage</h3><div id="usageList" style="margin-top:15px"></div></div></div>
<div class="popup" id="rechargeHistoryPopup"><span class="close-btn" onclick="closePopup('rechargeHistoryPopup')">×</span><div class="popup-content" style="text-align:left;padding:20px;background:#121212;color:white"><h3>Recharge History</h3><div id="rechargeList" style="margin-top:15px"></div></div></div>
<div class="popup" id="coinsPopup"><div class="popup-content" style="text-align:left;padding:0">
<div style="display:flex;align-items:center;gap:10px;padding:12px 15px;background:#2196F3;border-radius:15px 15px 0 0;position:sticky;top:0;z-index:10">
  <button onclick="closePopup('coinsPopup')" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:10px;font-weight:900;font-size:15px;cursor:pointer">← Back</button>
  <span style="color:#fff;font-weight:700;font-size:16px">🪙 My Coins</span>
  <button onclick="closePopup('coinsPopup')" style="margin-left:auto;width:38px;height:38px;border:none;border-radius:50%;background:#fff;color:#000;font-size:22px;font-weight:900;cursor:pointer">✕</button>
</div>
<div style="padding:15px">
  <div style="background:#F59E0B;border-radius:14px;padding:16px;color:#000;text-align:center"><div style="font-size:13px">My Coins Balance</div><b id="coinsBalance" style="font-size:32px">0</b></div>
  <div style="display:flex;gap:10px;margin-top:10px;text-align:center"><div style="flex:1;background:#21262D;border-radius:12px;padding:12px"><div style="font-size:12px;color:#8B949E">🎁 Bonus Income</div><b id="coinsBonusIncome" style="font-size:18px;color:#F59E0B">0</b><div style="font-size:11px;color:#888">Invite & Earn +100 / friend</div></div></div>
  <button class="btn" onclick="closePopup('coinsPopup');openRecharge()">💳 Recharge Now</button>
  <p style="font-size:12px;color:#8B949E;text-align:center;margin-top:8px">Rate: KES 100 = 1000 Coins • 1st msg FREE, then 10/msg • Voice 50/min • Video 100/min • Chat + Gifts HELD 60 mins until she replies • Calls deducted live</p>
  <h3 style="margin:18px 0 10px">📜 Recharge History</h3><div id="coinsRechargeList"></div>
  <h3 style="margin:18px 0 10px">📊 Usage History</h3><div id="coinsUsageList"></div>
</div></div></div>
<div class="popup" id="adminChatPopup"><span class="close-btn" onclick="closePopup('adminChatPopup')">×</span><div class="popup-content" style="text-align:left;padding:20px"><h3>Contact Admin</h3><p style="font-size:12px;color:#8B949E">For recharge issues or account help</p><div class="form-group"><label>Your Message</label><textarea id="adminMessage" style="width:100%;height:100px;background:#21262D;border:1px solid #30363D;color:#C9D1D9;border-radius:12px;padding:10px"></textarea></div><button class="btn" onclick="sendToAdmin()">Send to Admin</button></div></div>
<div id="logoutConfirm" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:999999;align-items:center;justify-content:center"><div style="background:#161B22;padding:25px;border-radius:20px;text-align:center;width:85%;max-width:300px;color:#fff"><h3>Log out?</h3><p style="color:#888;font-size:13px;margin:8px 0 18px">You will need to sign in again.</p><div style="display:flex;gap:10px"><button onclick="closeLogoutConfirm()" style="flex:1;padding:14px;border:none;border-radius:12px;background:#333;color:#fff;font-weight:700;cursor:pointer">Cancel</button><button onclick="logoutUser()" style="flex:1;padding:14px;border:none;border-radius:12px;background:#FF5252;color:#fff;font-weight:700;cursor:pointer">Log Out</button></div></div></div>
<script>
// ===== CLEAN MALE FINAL - 3 PARTS + SOCIAL + FOLLOWERS SORT =====
function saveMyProfile(){
  if(!myProfile) return;
  if(String(myProfile.gender||'').toLowerCase().indexOf('female')===0) return;
  try{ localStorage.setItem('patanisha_myProfile_male', JSON.stringify(myProfile)); }catch(e){}
  try{ localStorage.setItem('patanisha_myProfile', JSON.stringify(myProfile)); }catch(e){}
}
function getRealAvatar(v){
  if(!v) return '';
  var cands = [v.photo, v.avatar, v.profilePic, v.profilePhoto, v.photoURL, v.avatarUrl, v.avatarURL, v.image, v.picture, v.profileImage, v.img, v.userPhoto];
  for(var i=0;i<cands.length;i++){ if(cands[i] && String(cands[i]).length>10 && String(cands[i]).indexOf('placeholder')<0) return cands[i]; }
  if(Array.isArray(v.photos)){ for(var j=0;j<v.photos.length;j++){ if(v.photos[j] && String(v.photos[j]).indexOf('placeholder')<0) return v.photos[j]; } }
  if(Array.isArray(v.images)){ for(var k=0;k<v.images.length;k++){ if(v.images[k]) return v.images[k]; } }
  for(var m=0;m<cands.length;m++){ if(cands[m]) return cands[m]; }
  return '';
}
function getRealPhotos(v){
  var out=[];
  if(Array.isArray(v.photos)) v.photos.forEach(function(p){ if(p && String(p).indexOf('placeholder')<0) out.push(p); });
  if(Array.isArray(v.images)) v.images.forEach(function(p){ if(p && out.indexOf(p)<0) out.push(p); });
  var av = getRealAvatar(v);
  if(av && out.indexOf(av)<0) out.unshift(av);
  return out;
}
function normalizeUser(v, docId){
  if(!v) return null;
  var realId = v.userId||v.displayId||v.id||docId||'';
  var av = getRealAvatar(v);
  var photos = getRealPhotos(v);
  return {name:v.username||v.name||v.displayName||'Lady', gender:v.gender||'Female', city:v.city||v.town||'Ruiru', bio:v.bio||v.about||'', avatar:av||'https://via.placeholder.com/80', photo:av||'', profilePic:av||'', photos:photos.length?photos:(av?[av]:[]), friends:v.friends||[], id:realId, displayId:realId, activityScore:v.activityScore||0, online:v.online, lastSeen:v.lastSeen||v.onlineAt||v.lastActive||0, verificationStatus:v.verificationStatus||v.verification||''};
}
let myProfile = null;
try{
  myProfile = JSON.parse(localStorage.getItem('patanisha_myProfile_male') || 'null');
  if(!myProfile){
    var _g = JSON.parse(localStorage.getItem('patanisha_myProfile') || 'null');
    if(_g && String(_g.gender||'').toLowerCase().startsWith('male')) myProfile = _g;
  }
}catch(e){ myProfile=null; }
if(!myProfile){ window.location.href = '../register/index.html'; }
if(myProfile && String(myProfile.gender||'').toLowerCase().startsWith('female')){
  try{ localStorage.removeItem('patanisha_myProfile'); }catch(e){}
  window.location.href = '../register/index.html';
  throw new Error('Female on male page');
}
if(myProfile && myProfile.displayId && !myProfile.id) myProfile.id = myProfile.displayId;
if(myProfile && myProfile.id && !myProfile.displayId) myProfile.displayId = myProfile.id;
if(myProfile.coins==null || isNaN(Number(myProfile.coins))) myProfile.coins = 0; else myProfile.coins = Number(myProfile.coins);
if(!myProfile.welcomeBonusGiven){
  myProfile.welcomeBonusGiven = true;
  try{ if(window.PatanishaDB && myProfile.id) window.PatanishaDB.ref('users/'+myProfile.id+'/welcomeBonusGiven').set(true); }catch(e){}
}
if(!myProfile.referralCode) myProfile.referralCode = myProfile.displayId||myProfile.id;
saveMyProfile();
if(!myProfile.friends) myProfile.friends=[]; if(!myProfile.following) myProfile.following=[]; if(!myProfile.followers) myProfile.followers=[]; if(!myProfile.visitors) myProfile.visitors=[]; if(!myProfile.recharges) myProfile.recharges=[]; if(!myProfile.usage) myProfile.usage=[];
let users = [];
try{
  ['patanisha_allAccounts','patanishaUsers','patanishaUsers_male'].forEach(k=>{
    let arr = JSON.parse(localStorage.getItem(k)||'[]');
    arr.forEach(u=>{ if(u){ var nu=normalizeUser(u,u.displayId||u.id); if(nu && !users.find(x=>(x.displayId||x.id)===(nu.displayId||nu.id))) users.push(nu); } });
  });
}catch(e){}
if(users.length===0){
  users = [
    {name:"Breezy 🔥", gender:"Female", city:"Ruiru", bio:"I'm as open as much as you're willing to flip my pages", avatar:"https://i.pravatar.cc/100?img=47", photos:["https://picsum.photos/200?1"], friends:[], id:"PT585061", displayId:"PT585061", activityScore:10, lastSeen:Date.now()-5*60000},
    {name:"Aisha W.", gender:"Female", city:"Nairobi", bio:"Hello babe ^_^", avatar:"https://i.pravatar.cc/100?img=45", photos:[], friends:[], id:"PT585062", displayId:"PT585062", activityScore:25, lastSeen:Date.now()-5*3600000},
    {name:"Wanjiru K.", gender:"Female", city:"Ruiru", bio:"VIP User", avatar:"https://i.pravatar.cc/100?img=44", photos:[], friends:[], id:"PT585063", displayId:"PT585063", activityScore:5, lastSeen:Date.now()-3*86400000}
  ];
}
let currentProfile = {};
let filteredUsers = [];
let currentHomeTab = 'recommend';
function showToast(msg){ let t=document.getElementById('appToast'); t.innerText=msg; t.style.display='block'; clearTimeout(t._timer); t._timer=setTimeout(()=>t.style.display='none',2500); }
function shortName(name){ if(!name) return 'User'; let n = String(name).split(' ')[0]; if(n.length>12) n=n.substring(0,12)+'...'; return n; }
function fullName(u){ return (u && (u.name||u.displayName)) || 'User'; }
function formatLastSeen(ts){
  if(!ts) return 'Offline';
  var diff = Date.now() - Number(ts);
  if(diff < 0) diff = 0;
  var min = Math.floor(diff / 60000);
  if(min < 10) return 'Online';
  if(min < 60) return min + 'min ago';
  var hrs = Math.floor(min / 60);
  if(hrs < 24) return hrs + (hrs===1 ? 'hr ago' : 'hrs ago');
  var days = Math.floor(hrs / 24);
  if(days === 1) return '1day ago';
  if(days < 7) return days + 'days ago';
  var weeks = Math.floor(days / 7);
  return weeks + (weeks===1 ? 'week ago' : 'weeks ago');
}
function isOnlineNow(u){
  if(!u) return false;
  if(u.online===true) return true;
  var ls = u.lastSeen || u.onlineAt || u.lastActive || u.lastTs || 0;
  return ls && (Date.now() - Number(ls) < 10*60*1000);
}
function syncMyProfileToFirebase(){
  if(!myProfile || !myProfile.id || !window.PatanishaDB) return;
  try{
    window.PatanishaDB.ref('users/'+myProfile.id).update({
      id: myProfile.id, displayId: myProfile.displayId||myProfile.id, name: myProfile.name||'', email: myProfile.email||'', gender: myProfile.gender||'Male', city: myProfile.city||'', bio: myProfile.bio||'', avatar: getRealAvatar(myProfile)||myProfile.avatar||'', photo: getRealAvatar(myProfile)||myProfile.avatar||'', profilePic: getRealAvatar(myProfile)||myProfile.avatar||'', coins: Number(myProfile.coins||0), welcomeBonusGiven: true, verificationStatus: myProfile.verificationStatus||myProfile.verification||'approved', online: true, lastSeen: Date.now()
    });
  }catch(e){}
}
function startPresence(){
  if(!myProfile || !window.PatanishaDB) return;
  syncMyProfileToFirebase();
  var ref = window.PatanishaDB.ref('users/'+myProfile.id);
  function markOnline(){
    try{ ref.update({online:true, lastSeen:Date.now(), name:myProfile.name||'', gender:myProfile.gender||'Male', city:myProfile.city||'', avatar:getRealAvatar(myProfile)||myProfile.avatar||'', displayId:myProfile.displayId||myProfile.id}); }catch(e){}
    try{ myProfile.online=true; myProfile.lastSeen=Date.now(); }catch(e){}
  }
  markOnline();
  setInterval(markOnline, 15000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) markOnline(); });
  window.addEventListener('beforeunload', function(){ try{ ref.update({online:false, lastSeen:Date.now()}); }catch(e){} });
}
// Backward compat: old button name now calls new toggleFollow
function localToggleFollow(){
  if(!currentProfile) return;
  if(typeof toggleFollow==='function') toggleFollow(currentProfile).then(function(){ if(typeof updateFollowButton==='function') updateFollowButton(currentProfile.id); });
}
function creditLadyEarnings(ladyId, amount, reason){
  try{ if(typeof createPendingEarning === 'function'){ return createPendingEarning({id: ladyId, name: ''}, amount, reason); } }catch(e){}
  return null;
}
window.creditLadyEarnings = creditLadyEarnings;
function copyMyId(){
  var id = myProfile ? (myProfile.displayId||myProfile.id||'') : '';
  if(!id) return;
  try{ navigator.clipboard.writeText(id); }catch(e){}
  showToast('✅ ID copied: '+id);
}
function refreshTopHeader(){ if(!myProfile) return; var av=document.getElementById('topAvatar'); if(av) av.src=getRealAvatar(myProfile)||myProfile.avatar||'https://via.placeholder.com/80'; var nm=document.getElementById('topName'); if(nm) nm.textContent='Hi, '+shortName(myProfile.name)+' 👋'; var id=document.getElementById('topID'); if(id) id.textContent='ID: '+(myProfile.displayId||myProfile.id||'-'); var cn=document.getElementById('topCoins'); if(cn) cn.textContent=myProfile.coins||0; }
function syncTopCoins(){
  if(!myProfile) return;
  var v = myProfile.coins||0;
  var tc=document.getElementById('topCoins'); if(tc) tc.textContent=v;
  var cb=document.getElementById('coinsBalance'); if(cb) cb.textContent=v;
  var mc=document.getElementById('meCoins'); if(mc) mc.textContent=v;
}
window.syncTopCoins = syncTopCoins;
setInterval(function(){ try{ syncTopCoins(); }catch(e){} }, 2000);
function getFilteredUsers(){
  let base = users.filter(u => {
    if(!u) return false;
    if((u.displayId||u.id)===(myProfile.displayId||myProfile.id)) return false;
    let g = (u.gender||'').toString().toLowerCase().trim();
    if(g==='male' || g==='man' || g==='m') return false;
    return true;
  });
  if(currentHomeTab === 'nearby'){ let myTown = (myProfile.city||'Ruiru').trim().toLowerCase(); return base.filter(u => (u.city||'').trim().toLowerCase() === myTown); }
  if(currentHomeTab === 'online'){ return base.filter(u=>isOnlineNow(u)); }
  return base;
}
// ===== FOLLOWERS SORT: Recommend = most followers first =====
let followerCounts = {};
async function loadFollowerCounts(list){
  if(!window.PatanishaDB) return;
  var db = window.PatanishaDB;
  for(var i=0;i<list.length;i++){
    var uid = list[i].displayId||list[i].id;
    if(followerCounts[uid] != null) continue;
    try{ var s = await db.ref('followers/'+uid).once('value'); followerCounts[uid]=s.numChildren(); }catch(e){ followerCounts[uid]=Array.isArray(list[i].followers)?list[i].followers.length:0; }
  }
}
function getFollowerCount(u){
  var uid = u.displayId||u.id;
  if(followerCounts[uid] != null) return followerCounts[uid];
  if(Array.isArray(u.followers)) return u.followers.length;
  return u.followersCount||0;
}
function renderUsers(){
  filteredUsers = getFilteredUsers();
  if(currentHomeTab === 'recommend'){
    filteredUsers.sort(function(a,b){ return getFollowerCount(b)-getFollowerCount(a); });
    loadFollowerCounts(filteredUsers).then(function(){
      if(currentHomeTab==='recommend'){
        filteredUsers.sort(function(a,b){ return getFollowerCount(b)-getFollowerCount(a); });
        renderUsersSortedOnly();
      }
    });
  }
  renderUsersSortedOnly();
}
function renderUsersSortedOnly(){
  let list = document.getElementById('userList');
  if(filteredUsers.length===0){ list.innerHTML='<div class="empty">No ladies found yet<br><span style="font-size:12px">'+(currentHomeTab==='online'?'No ladies online right now':currentHomeTab==='nearby'?'No Female users in '+(myProfile.city||'Ruiru')+' yet — try Recommend':'No ladies yet — pull to refresh')+'</span></div>'; return; }
  list.innerHTML = filteredUsers.map((u,i)=>{
    var online = isOnlineNow(u);
    var seen = formatLastSeen(u.lastSeen || u.onlineAt || u.lastActive);
    var name = String(fullName(u)).replace(/</g,'&lt;');
    var city = String(u.city||'Ruiru').replace(/</g,'&lt;');
    var av = getRealAvatar(u)||u.avatar||'https://via.placeholder.com/80';
    var fc = getFollowerCount(u);
    return `<div class="card" onclick="openProfile(${i})"><div class="avatar"><img src="${av}" onerror="this.onerror=null;this.src='https://via.placeholder.com/80'"><div class="${online?'online':'offline'}"></div></div><div class="card-info"><h3 title="${name}">${name} ♀</h3><div style="font-size:13px;color:#8B949E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">📍 ${city} • 👥 ${fc} followers</div><div style="font-size:13px;color:${online?'#4CAF50':'#8B949E'};font-weight:${online?'700':'400'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${online?'● Online':'● '+seen}</div></div><div class="btn-row"><button class="hi-btn" onclick="event.stopPropagation();openProfile(${i});startChat()">💬 Chat</button></div></div>`;
  }).join('');
}
function switchTab(tab, el){ currentHomeTab = tab; document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active')); if(el) el.classList.add('active'); renderUsers(); }
function goHome(){ switchTab('recommend', document.querySelector('.tab')); window.scrollTo(0,0); }
function handleAdditionalPhoto(file, idx){
  if(!file) return;
  let r=new FileReader();
  r.onload=(e)=>{
    let img=new Image();
    img.onload=()=>{
      let maxW=800, w=img.width, h=img.height;
      if(w>maxW){ h=h*(maxW/w); w=maxW; }
      let c=document.createElement('canvas'); c.width=w; c.height=h;
      c.getContext('2d').drawImage(img,0,0,w,h);
      let data=c.toDataURL('image/jpeg',0.7);
      if(!myProfile.photos) myProfile.photos=[];
      myProfile.photos[idx]=data;
      myProfile.photo = myProfile.photos[0]||data;
      myProfile.profilePic = myProfile.photo;
      let im=document.getElementById('addPhoto'+idx); let tx=document.getElementById('addPhotoTxt'+idx);
      if(im){ im.src=data; im.style.display='block'; } if(tx) tx.style.display='none';
      saveMyProfile();
      try{ let db=window.PatanishaDB; if(db && myProfile.id) db.ref('users/'+myProfile.id).update({photos:myProfile.photos, avatar:myProfile.photos[0]||myProfile.avatar, photo:myProfile.photo, profilePic:myProfile.photo}); }catch(e){}
      let cnt=myProfile.photos.filter(Boolean).length;
      let hEl=document.getElementById('addPhotoHint'); if(hEl) hEl.innerText = cnt>=3 ? '✅ '+cnt+' photos saved' : 'Add at least 3 photos ('+cnt+'/3)';
      showToast('Photo '+(idx+1)+' saved ✅');
    };
    img.src=e.target.result;
  };
  r.readAsDataURL(file);
}
function loadAddPhotoPreviews(){
  if(!myProfile || !myProfile.photos) return;
  myProfile.photos.forEach((p,i)=>{
    let im=document.getElementById('addPhoto'+i); let tx=document.getElementById('addPhotoTxt'+i);
    if(im && p){ im.src=p; im.style.display='block'; if(tx) tx.style.display='none'; }
  });
  let cnt=myProfile.photos.filter(Boolean).length;
  let h=document.getElementById('addPhotoHint'); if(h) h.innerText = cnt>=3 ? '✅ '+cnt+' photos saved' : 'Add at least 3 photos ('+cnt+'/3)';
}
function openPhotoViewer(photos, startIdx){
  let idx=startIdx||0;
  let old=document.getElementById('photoViewer'); if(old) old.remove();
  let html=`<div id="photoViewer" style="position:fixed;inset:0;background:#000;z-index:999999;display:flex;flex-direction:column">
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;color:#fff">
      <button onclick="document.getElementById('photoViewer').remove()" style="background:#333;color:#fff;border:none;padding:10px 16px;border-radius:20px;font-weight:700;cursor:pointer">← Back</button>
      <b id="pvCount">${idx+1} / ${photos.length}</b><span style="width:70px"></span>
    </div>
    <div style="flex:1;display:flex;align-items:center;justify-content:center;position:relative">
      <button onclick="photoViewerPrev()" style="position:absolute;left:10px;background:rgba(255,255,255,0.2);color:#fff;border:none;width:44px;height:44px;border-radius:50%;font-size:22px;cursor:pointer;z-index:2">‹</button>
      <img id="pvImg" src="${photos[idx]}" style="max-width:100%;max-height:100%;object-fit:contain">
      <button onclick="photoViewerNext()" style="position:absolute;right:10px;background:rgba(255,255,255,0.2);color:#fff;border:none;width:44px;height:44px;border-radius:50%;font-size:22px;cursor:pointer;z-index:2">›</button>
    </div>
    <div style="display:flex;gap:6px;justify-content:center;padding:12px;overflow-x:auto">${photos.map((p,i)=>`<img src="${p}" onclick="photoViewerGo(${i})" style="width:50px;height:50px;object-fit:cover;border-radius:8px;border:${i===idx?'3px solid #2196F3':'2px solid #333'};cursor:pointer">`).join('')}</div>
  </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  window._pvPhotos=photos; window._pvIdx=idx;
}
function photoViewerGo(i){ window._pvIdx=i; let im=document.getElementById('pvImg'); if(im) im.src=window._pvPhotos[i]; let c=document.getElementById('pvCount'); if(c) c.innerText=(i+1)+' / '+window._pvPhotos.length; }
function photoViewerNext(){ photoViewerGo((window._pvIdx+1)%window._pvPhotos.length); }
function photoViewerPrev(){ photoViewerGo((window._pvIdx-1+window._pvPhotos.length)%window._pvPhotos.length); }
async function openProfile(idx){
  currentProfile = filteredUsers[idx]; if(!currentProfile) return;
  var av = getRealAvatar(currentProfile)||currentProfile.avatar||'https://via.placeholder.com/80';
  document.getElementById('profileCover').src = av;
  document.getElementById('profileAvatarBig').src = av;
  document.getElementById('profileName').innerText = fullName(currentProfile);
  document.getElementById('profileCity').innerText = '📍 ' + (currentProfile.city || 'Unknown') + ' • ID:' + (currentProfile.displayId||currentProfile.id||'') + ' • ' + (isOnlineNow(currentProfile)?'● Online':'● '+formatLastSeen(currentProfile.lastSeen));
  document.getElementById('profileBio').innerText = currentProfile.bio || 'No bio yet';
  let localPhotos = getRealPhotos(currentProfile);
  if(!localPhotos.length) localPhotos=[av];
  window._currentProfilePhotos = localPhotos;
  document.getElementById('profilePhotos').innerHTML = localPhotos.map((p,i)=>`<img src="${p}" onclick="openPhotoViewer(window._currentProfilePhotos,${i})">`).join('');
  document.getElementById('profilePopup').style.display = 'block';
  if(typeof recordProfileVisit==='function') recordProfileVisit(currentProfile);
  var _fb=document.getElementById('profileFollowBtn');
  if(_fb && typeof isFollowingUser==='function'){
    try{ var _f = await isFollowingUser(currentProfile.displayId||currentProfile.id); _fb.textContent=_f?'✓ Following':'+ Follow'; _fb.style.background=_f?'#666':'#2196F3'; }catch(e){}
  }
}
function closeProfile(){ document.getElementById('profilePopup').style.display = 'none'; }
function startChat(){
  let u = currentProfile;
  if(!u) return;
  u.avatar = getRealAvatar(u)||u.avatar||'';
  closeProfile();
  try{
    let k='patanisha_talkedTo_'+myProfile.id;
    let arr=JSON.parse(localStorage.getItem(k)||'[]');
    if(!arr.find(x=>x.id===u.id)) arr.unshift({id:u.id,name:u.name,avatar:u.avatar||'',lastTs:Date.now()});
    localStorage.setItem(k, JSON.stringify(arr.slice(0,100)));
  }catch(e){}
  if(window.ChatManager && window.ChatManager.openChat){ window.ChatManager.openChat(u); return; }
  showToast('Chat loading... tap Chat again');
  setTimeout(()=>{ if(window.ChatManager && window.ChatManager.openChat) window.ChatManager.openChat(u); },1000);
}
function startCall(type){ closeProfile(); if(!window.ChatManager) { showToast('Chat loading... tap again'); return; } if(type==='voice') window.ChatManager.startVoiceCall(currentProfile); else window.ChatManager.startVideoCall(currentProfile); }
function endCall(){ if(window.ChatManager) window.ChatManager.endCall(); let cs=document.getElementById('callScreen'); if(cs) cs.style.display='none'; }
function openChatList(){ if(window.ChatManager) window.ChatManager.openInbox(); else showToast('Chats loading... tap again'); }
function openChatForUser(id){ let u = users.find(x=>(x.displayId||x.id)===id) || (window.ChatManager ? window.ChatManager.getChatUsers().find(x=>x.id===id) : null); if(u && window.ChatManager) window.ChatManager.openChat(u); }
function openSearchById(){ document.getElementById('searchByIdBar').style.display='block'; let i=document.getElementById('searchIdInput'); if(i) i.focus(); }
function closeSearchById(){ document.getElementById('searchByIdBar').style.display='none'; renderUsers(); }
function searchUserById(){
  let q = document.getElementById('searchIdInput').value.trim().toUpperCase();
  if(!q){ showToast('Enter ID e.g. PT585065'); return; }
  let all = users.filter(u=>{ let g=(u.gender||'').toString().toLowerCase().trim(); return !(g==='male'||g==='man'||g==='m'); });
  let found = all.find(u => ((u.displayId||u.id||'').toUpperCase()===q) || ((u.displayId||u.id||'').toUpperCase().includes(q)) || (u.name && u.name.toUpperCase().includes(q)));
  if(found){
    filteredUsers=[found]; var avf=getRealAvatar(found)||found.avatar||'https://via.placeholder.com/80';
    document.getElementById('userList').innerHTML = filteredUsers.map((u,i)=>`<div class="card" onclick="openProfile(0)"><div class="avatar"><img src="${avf}"><div class="${isOnlineNow(u)?'online':'offline'}"></div></div><div class="card-info"><h3>${String(fullName(u)).replace(/</g,'&lt;')} ♀</h3><div style="font-size:13px;color:#8B949E">📍 ${u.city||'Ruiru'}</div><div style="font-size:13px;color:${isOnlineNow(u)?'#4CAF50':'#8B949E'}">${isOnlineNow(u)?'● Online':'● '+formatLastSeen(u.lastSeen)}</div></div></div>`).join('');
    return;
  }
  try{
    let db=getDB(); if(db){
      db.ref('users').once('value').then(function(snap){
        var v=null;
        snap.forEach(function(child){ var vv=child.val()||{}; var rid=vv.userId||vv.displayId||vv.id||child.key; if(String(rid).toUpperCase()===q){ v=vv; } });
        if(v){
          var gg=(v.gender||'').toString().toLowerCase().trim();
          if(gg==='male'||gg==='man'||gg==='m'){ showToast('No user found with ID: '+q); return; }
          var nu=normalizeUser(v,q);
          if(!users.find(x=>(x.displayId||x.id)===nu.id)) users.push(nu);
          filteredUsers=[nu]; renderUsers(); return;
        }
        let fs=getFS(); if(!fs){ showToast('No user found with ID: '+q); return; }
        fs.collection('users').get().then(snap2=>{
          let vv=null, key=null;
          snap2.forEach(function(doc){ let d=doc.data()||{}; let rid=d.userId||d.displayId||d.id||doc.id; if(String(rid).toUpperCase()===q){ vv=d; key=doc.id; } });
          if(!vv){ showToast('No user found with ID: '+q); return; }
          var nu2=normalizeUser(vv,key);
          if(!users.find(x=>(x.displayId||x.id)===nu2.id)) users.push(nu2);
          filteredUsers=[nu2]; renderUsers();
        }).catch(()=>{ showToast('No user found with ID: '+q); });
      });
      return;
    }
  }catch(e){ showToast('No user found with ID: '+q); }
}
function openMe(){
  if(!myProfile) return;
  document.getElementById('meAvatar').src = getRealAvatar(myProfile)||myProfile.avatar || 'https://via.placeholder.com/80';
  document.getElementById('meName').innerText = shortName(myProfile.name);
  document.getElementById('meID').innerHTML = 'ID:' + (myProfile.displayId||myProfile.id) + ' <span style="background:#fff;color:#2196F3;padding:2px 8px;border-radius:10px;font-weight:800;font-size:11px;margin-left:6px">📋 Copy</span>';
  document.getElementById('meCoins').innerText = myProfile.coins || 0;
  document.getElementById('mePopup').style.display = 'block';
  loadAddPhotoPreviews();
  refreshTopHeader();
  if(typeof refreshSocialCounts==='function') refreshSocialCounts();
  if(typeof renderReferralBox==='function') renderReferralBox();
  if(typeof updateProfileDownloadBtn==='function') updateProfileDownloadBtn();
}
function closePopup(id){ document.getElementById(id).style.display = 'none'; }
function openInfoRates(){ document.getElementById('infoPopup').style.display = 'block'; }
function openRecharge(){ document.getElementById('rechargePopup').style.display = 'block'; calcCoins(); }
function copyAdminMpesa(){
  var num = document.getElementById('adminMpesa').value || '0718422377';
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(num).then(function(){
        var h=document.getElementById('copyMpesaHint'); if(h) h.style.display='block';
        showToast('✅ Number copied: '+num);
        setTimeout(function(){ if(h) h.style.display='none'; }, 2500);
      });
    } else { throw new Error('no clipboard'); }
  }catch(e){
    var inp=document.getElementById('adminMpesa'); inp.select(); document.execCommand('copy');
    showToast('✅ Number copied: '+num);
  }
}
function parseMpesaMessage(){
  var el=document.getElementById('rechargeCode'); if(!el) return null;
  var raw=(el.value||'').trim();
  var out=document.getElementById('codeExtracted');
  if(!raw){ if(out) out.style.display='none'; el.dataset.parsedCode=''; return null; }
  var m = raw.toUpperCase().match(/\b([A-Z]{2,4}[0-9A-Z]{6,8})\b/);
  if(!m) m = raw.toUpperCase().match(/\b([A-Z0-9]{10})\b/);
  var code = m ? m[1] : '';
  var am = raw.match(/(?:Ksh|KES|KSH)\s*([\d,]+\.?\d*)/i);
  if(am){
    var amtVal = parseFloat(am[1].replace(/,/g,''));
    if(amtVal >= 100){
      var amtEl=document.getElementById('rechargeAmount');
      if(amtEl) amtEl.value = Math.round(amtVal);
      calcCoins();
    }
  }
  if(code && out){
    out.style.display='block'; out.style.color='#4CAF50';
    out.textContent='✅ Code found: '+code;
    el.dataset.parsedCode = code;
  } else if(out){
    out.style.display='block'; out.style.color='#FF5252';
    out.textContent='⚠️ No code found - paste the full M-Pesa SMS or just the code';
    el.dataset.parsedCode='';
  }
  return code;
}
async function pasteMpesaMessage(){
  try{
    var txt = await navigator.clipboard.readText();
    if(!txt){ showToast('Clipboard empty - long-press to paste'); return; }
    document.getElementById('rechargeCode').value = txt;
    parseMpesaMessage();
  }catch(e){
    showToast('Long-press the box → Paste');
    document.getElementById('rechargeCode').focus();
  }
}
function clearMpesaMessage(){
  var el=document.getElementById('rechargeCode'); if(el){ el.value=''; el.dataset.parsedCode=''; }
  var out=document.getElementById('codeExtracted'); if(out) out.style.display='none';
}
function calcCoins(){
  let amt = parseInt(document.getElementById('rechargeAmount').value||'0');
  var hint=document.getElementById('amountHint');
  if(amt && amt < 100){ if(hint) hint.style.display='block'; }
  else { if(hint) hint.style.display='none'; }
  document.getElementById('rechargeCoins').value = amt ? (amt*10) + ' Coins' : '';
}
function submitRecharge(){
  let amt = parseInt(document.getElementById('rechargeAmount').value||'0');
  if(!amt || amt < 100){ showToast('⚠️ Minimum amount is KES 100'); var h=document.getElementById('amountHint'); if(h) h.style.display='block'; return; }
  let mpesaName = (myProfile && myProfile.name) ? myProfile.name : 'User';
  let rawCode = (document.getElementById('rechargeCode') ? document.getElementById('rechargeCode').value.trim().toUpperCase() : '');
  let mpesaCode = document.getElementById('rechargeCode').dataset.parsedCode || parseMpesaMessage() || '';
  if(!mpesaCode){
    if(/^[A-Z0-9]{10}$/.test(rawCode.replace(/\s/g,''))) mpesaCode = rawCode.replace(/\s/g,'');
  }
  if(!mpesaCode){ showToast('Paste M-Pesa Code or full M-Pesa SMS'); return; }
  let coins = amt*10;
  if(!myProfile.recharges) myProfile.recharges=[];
  myProfile.recharges.unshift({amount:amt, amountKES:amt, coins:coins, mpesa:mpesaName, mpesaName:mpesaName, mpesaCode:mpesaCode, code:mpesaCode, mpesaMessage:rawCode, date:new Date().toLocaleString(), status:'pending', createdAt:Date.now()});
  saveMyProfile();
  let payments = JSON.parse(localStorage.getItem('payments')||'[]');
  payments.unshift({userId:myProfile.id, email:myProfile.email||'', txCode:mpesaCode, mpesaName:mpesaName, mpesaMessage:rawCode, amount:amt, coins:coins, status:'pending', createdAt:new Date().toLocaleString()});
  localStorage.setItem('payments', JSON.stringify(payments));
  try{ let db=getDB(); if(db){ db.ref('deposits').push({userId:myProfile.id, name:myProfile.name, email:myProfile.email||'', phone:mpesaName, amount:amt, amountKES:amt, coins:coins, mpesaCode:mpesaCode, code:mpesaCode, mpesaMessage:rawCode, status:'pending', createdAt:Date.now()}); db.ref('users/'+myProfile.id).update({name:myProfile.name, email:myProfile.email||'', coins:Number(myProfile.coins||0), gender:'Male'}); } }catch(e){ console.log('deposit push',e); }
  try{ if(typeof payReferralOnFirstPurchase==='function') payReferralOnFirstPurchase(myProfile); }catch(e){}
  closePopup('rechargePopup'); showToast('✅ Recharge submitted - wait for approval');
  renderRecharges();
}
function openUsageHistory(){ renderUsage(); document.getElementById('usagePopup').style.display = 'block'; }
function renderUsage(){
  let list = document.getElementById('usageList');
  if(!myProfile.usage || myProfile.usage.length===0){ list.innerHTML='<div class="empty">No usage yet<br><span style="font-size:12px">1st message is FREE</span></div>'; return; }
  list.innerHTML = myProfile.usage.map(i=>`<div style="background:#21262D;padding:12px;border-radius:12px;margin-bottom:10px;text-align:left"><b style="color:#FF5252">-${i.coins} Coins</b><div style="font-size:12px;color:#888">To: ${shortName(i.to)} • ${i.reason||''} • ${i.date}</div></div>`).join('');
}
function openRechargeHistory(){ renderRecharges(); document.getElementById('rechargeHistoryPopup').style.display = 'block'; }
function renderRecharges(){
  let list = document.getElementById('rechargeList');
  if(!myProfile.recharges || myProfile.recharges.length===0){ list.innerHTML='<div class="empty">No recharges yet</div>'; return; }
  list.innerHTML = myProfile.recharges.map(r=>`<div style="background:#21262D;padding:12px;border-radius:12px;margin-bottom:10px;text-align:left"><b>KES ${r.amount} = ${r.coins} Coins</b><div style="font-size:12px;color:#888">${r.mpesa} • ${r.date} • ${r.status}</div></div>`).join('');
}
function openCoinsPage(){
  if(!myProfile) return;
  document.getElementById('coinsBalance').textContent = myProfile.coins||0;
  var bonus = myProfile.referralEarned || myProfile.referralEarnedCoins || myProfile.bonusCoins || myProfile.referralCoins || 0;
  var be=document.getElementById('coinsBonusIncome'); if(be) be.textContent = bonus;
  var rl=document.getElementById('coinsRechargeList');
  if(!myProfile.recharges || myProfile.recharges.length===0){ rl.innerHTML='<div class="empty" style="padding:15px">No recharges yet</div>'; }
  else { rl.innerHTML = myProfile.recharges.map(r=>'<div style="background:#21262D;padding:12px;border-radius:12px;margin-bottom:10px"><b>KES '+r.amount+' = '+r.coins+' Coins</b><div style="font-size:12px;color:#888">'+(r.mpesaName||r.mpesa||'')+' • '+r.date+' • '+r.status+'</div></div>').join(''); }
  var ul=document.getElementById('coinsUsageList');
  if(!myProfile.usage || myProfile.usage.length===0){ ul.innerHTML='<div class="empty" style="padding:15px">No usage yet<br><span style="font-size:12px">1st message is FREE</span></div>'; }
  else { ul.innerHTML = myProfile.usage.map(i=>'<div style="background:#21262D;padding:12px;border-radius:12px;margin-bottom:10px"><b style="color:#FF5252">-'+i.coins+' Coins</b><div style="font-size:12px;color:#888">To: '+shortName(i.to)+' • '+(i.reason||'')+' • '+i.date+'</div></div>').join(''); }
  document.getElementById('coinsPopup').style.display='block';
}
function openAdminChat(){ document.getElementById('adminChatPopup').style.display = 'block'; }
function sendToAdmin(){
  let msg = document.getElementById('adminMessage').value.trim();
  if(!msg){ showToast('Type a message'); return; }
  let arr = JSON.parse(localStorage.getItem('adminMessages')||'[]');
  arr.unshift({from:myProfile.name, fromId:myProfile.id, message:msg, date:new Date().toLocaleString()});
  localStorage.setItem('adminMessages', JSON.stringify(arr));
  document.getElementById('adminMessage').value=''; closePopup('adminChatPopup'); showToast('✅ Sent to Admin');
}
function askLogout(){ document.getElementById('logoutConfirm').style.display='flex'; }
function closeLogoutConfirm(){ document.getElementById('logoutConfirm').style.display='none'; }
function logoutUser(){
  localStorage.removeItem('patanisha_myProfile_male');
  try{ var g=JSON.parse(localStorage.getItem('patanisha_myProfile')||'null'); if(g && String(g.gender||'').toLowerCase().startsWith('male')) localStorage.removeItem('patanisha_myProfile'); }catch(e){}
  window.location.replace('../register/index.html');
}
function loadUsersFromFirebase(){
  try{
    let db=getDB(); if(db){
      db.ref('users').once('value').then(function(snap){
        snap.forEach(function(child){
          var v=child.val()||{};
          var realId=v.userId||v.displayId||v.id||child.key;
          var gg=(v.gender||'').toString().toLowerCase().trim();
          if(gg==='male' || gg==='man' || gg==='m') return;
          if(realId===myProfile.id || realId===(myProfile.displayId||myProfile.id)) return;
          var nu=normalizeUser(v, child.key);
          var ex=users.find(x=>(x.displayId||x.id)===realId);
          if(ex){ Object.assign(ex, nu); } else users.push(nu);
        });
        renderUsers();
      }).catch(function(){});
    }
  }catch(e){}
  try{
    let fs=getFS(); if(!fs) return;
    fs.collection('users').get().then(snap=>{
      snap.forEach(doc=>{
        let v=doc.data()||{};
        let realId=v.userId||v.displayId||v.id||doc.id;
        let gg=(v.gender||'').toString().toLowerCase().trim();
        if(gg==='male' || gg==='man' || gg==='m') return;
        if(realId===myProfile.id || realId===(myProfile.displayId||myProfile.id)) return;
        let nu=normalizeUser(v, doc.id);
        let ex=users.find(x=>(x.displayId||x.id)===realId);
        if(ex){
          if(nu.avatar && nu.avatar.indexOf('placeholder')<0) ex.avatar=nu.avatar;
          if(nu.photos && nu.photos.length) ex.photos=nu.photos;
          Object.assign(ex, {name:nu.name, city:nu.city, bio:nu.bio, online:nu.online, lastSeen:nu.lastSeen});
          if(nu.avatar && nu.avatar.indexOf('placeholder')<0) ex.avatar=nu.avatar;
        } else users.push(nu);
      });
      renderUsers();
    }).catch(()=>{});
  }catch(e){}
}
renderUsers();
refreshTopHeader();
</script>
<script src="../referral.js"></script>
<script src="../social.js"></script>
<script src="chat-manager.js?v=1011"></script>
<script>
loadUsersFromFirebase();
if(typeof startPresence==='function') startPresence();
setTimeout(function(){ if(typeof checkMissedCalls==='function') checkMissedCalls(); }, 2000);
</script>
<div id="installPopup" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:999999;align-items:flex-end;justify-content:center">
  <div style="width:100%;max-width:650px;background:#161B22;color:#fff;border-radius:25px 25px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom));text-align:center">
    <div style="width:60px;height:5px;background:#333;border-radius:10px;margin:0 auto 14px"></div>
    <img src="../logo-192.png" style="width:80px;height:80px;border-radius:20px;object-fit:cover">
    <h2 style="font-size:22px;margin:12px 0 4px">Download Patanisha App 📲</h2>
    <p style="font-size:14px;color:#8B949E;line-height:1.5">Faster • Full screen • No browser bar<br>Chat, Voice & Video calls work better in the App.</p>
    <button id="installAppBtn" style="width:100%;padding:16px;border:none;border-radius:16px;background:linear-gradient(135deg,#2196F3,#1976D2);color:#fff;font-size:17px;font-weight:800;cursor:pointer;margin-top:12px">⬇️ Download App - FREE</button>
    <p id="installStatus" style="display:none;font-size:13px;color:#FFC107;margin-top:10px">⏳ Preparing install... please wait 2 seconds and tap again</p>
    <button onclick="closeInstallPopup()" style="width:100%;padding:14px;border:none;background:none;color:#8B949E;font-size:14px;font-weight:700;cursor:pointer;margin-top:4px">Maybe Later</button>
  </div>
</div>
<script>
(function(){
  var deferredPrompt = null;
  var popup = document.getElementById('installPopup');
  var isInstalled = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  function updateProfileDownloadBtn(){
    var btn = document.getElementById('profileDownloadBtn');
    var title = document.getElementById('profileDownloadTitle');
    var sub = document.getElementById('profileDownloadSub');
    var box = document.getElementById('profileDownloadBox');
    if(!btn) return;
    if(isInstalled){
      btn.textContent = '✅ Installed';
      btn.style.background = '#25D366'; btn.style.color = '#fff';
      if(title) title.textContent = 'Patanisha App Installed ✅';
      if(sub) sub.textContent = 'You are using the App version';
      if(box) box.style.background = 'linear-gradient(135deg,#25D366,#128C7E)';
    } else {
      btn.textContent = '⬇️ Download';
      if(title) title.textContent = 'Download Patanisha App 📲';
      if(sub) sub.textContent = 'Faster • Full screen • No browser bar';
      if(box) box.style.background = 'linear-gradient(135deg,#2196F3,#1976D2)';
    }
  }
  window.updateProfileDownloadBtn = updateProfileDownloadBtn;
  updateProfileDownloadBtn();
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('/sw.js', {scope: '/'}).catch(()=>{}); }
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); deferredPrompt = e; });
  window.openInstallFromProfile = function(){
    if(isInstalled){ showToast('✅ App already installed - open it from Home Screen'); return; }
    try{ localStorage.removeItem('patanisha_installed'); }catch(e){}
    if(popup) popup.style.display = 'flex';
  };
  window.closeInstallPopup = function(){ if(popup) popup.style.display = 'none'; };
  var installBtn = document.getElementById('installAppBtn');
  if(installBtn) installBtn.addEventListener('click', async function(){
    if(deferredPrompt){
      installBtn.textContent = '⏳ Installing...';
      deferredPrompt.prompt();
      var choice = await deferredPrompt.userChoice;
      if(choice.outcome === 'accepted'){ installBtn.textContent = '✅ Installing... check Home Screen'; }
      else { installBtn.textContent = '⬇️ Download App - FREE'; showToast('Tap Download again, then tap Install'); }
      deferredPrompt = null;
    } else {
      var st = document.getElementById('installStatus');
      if(st) st.style.display = 'block';
      installBtn.textContent = '⏳ Please wait... tap again in 2s';
      setTimeout(function(){ installBtn.textContent = '⬇️ Download App - FREE'; }, 2000);
      if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', {scope: '/'}).catch(()=>{});
    }
  });
  window.addEventListener('appinstalled', function(){
    isInstalled = true;
    try{ localStorage.setItem('patanisha_installed','1'); }catch(e){}
    updateProfileDownloadBtn();
    if(popup) popup.style.display = 'none';
    showToast('✅ App installed - check Home Screen');
  });
})();
</script>
</body>
</html>
