// ===== social.js - TikTok style: Visitors / Followers / Following / Friends - FIXED v2 + v1109 =====
// Place in ROOT: patanisha/social.js  + copy to female/social.js if you have 2 copies
// Male: <script src="../social.js"></script>  Female: <script src="social.js"></script>
// v1109: ONLY change vs v1108 = male branch hides mePopup BEFORE openProfile(), so profile is never covered by Me.
//        Everything else untouched. Do NOT define openSocialList/openSocialProfile in index.html - this file owns them.

function _sdb(){ return window.PatanishaDB || null; }
function _me(){ return (typeof myProfile !== 'undefined' && myProfile) ? myProfile : null; }
function _keyOf(u){
  if(!u) return '';
  if(typeof u==='string') return String(u);
  return String(u._fbKey || u.fbKey || u.firebaseKey || u.id || u.displayId || '');
}
function _myKey(){ return _keyOf(_me()); }
function _esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function _realAvatar(v){
  if(!v) return 'https://via.placeholder.com/80';
  var c = [v.photo, v.avatar, v.profilePic, v.avatarUrl, v.photoURL, v.image, v.picture];
  for(var i=0;i<c.length;i++){ if(c[i] && String(c[i]).indexOf('placeholder')<0 && String(c[i]).length>10) return c[i]; }
  if(Array.isArray(v.photos) && v.photos[0]) return v.photos[0];
  return 'https://via.placeholder.com/80';
}
function recordProfileVisit(owner){
  let me = _me(), db = _sdb();
  if(!me || !db || !owner) return;
  let ownerKey = _keyOf(owner), meKey = _myKey();
  if(!ownerKey || !meKey || ownerKey === meKey) return;
  db.ref('profileViews/' + ownerKey + '/' + meKey).set({
    name: me.name || 'User',
    avatar: me.avatar || me.photo || '',
    city: me.city || '',
    gender: me.gender || '',
    ts: Date.now()
  }).catch(()=>{});
  try{
    let k = 'patanisha_visitors_' + ownerKey;
    let arr = JSON.parse(localStorage.getItem(k) || '[]');
    if(!arr.find(x => _keyOf(x) === meKey)) arr.unshift({id: meKey, displayId: me.displayId||meKey, name: me.name, avatar: me.avatar || '', ts: Date.now()});
    localStorage.setItem(k, JSON.stringify(arr.slice(0, 200)));
  }catch(e){}
}
var _followBusy = false;
async function toggleFollow(target){
  let me = _me(), db = _sdb();
  if(!me || !target || !_keyOf(target)){
    if(typeof showToast !== 'undefined') showToast('Select a person first');
    return false;
  }
  if(_keyOf(target) === _myKey()){
    if(typeof showToast !== 'undefined') showToast('This is you');
    return false;
  }
  if(!db){
    if(typeof showToast !== 'undefined') showToast('Firebase not loaded - reload page');
    return false;
  }
  if(_followBusy) return false;
  _followBusy = true;
  try{
    let meKey = _myKey(), tKey = _keyOf(target);
    let snap = await db.ref('follows/' + meKey + '/' + tKey).once('value');
    let isFollowing = !!snap.val();
    if(isFollowing){
      await db.ref('follows/' + meKey + '/' + tKey).remove();
      await db.ref('followers/' + tKey + '/' + meKey).remove();
      await db.ref('friends/' + meKey + '/' + tKey).remove();
      await db.ref('friends/' + tKey + '/' + meKey).remove();
      try{ if(Array.isArray(me.following)){ let ix = me.following.indexOf(target.displayId||tKey); if(ix>=0) me.following.splice(ix,1); if(typeof saveMyProfile==='function') saveMyProfile(); } }catch(e){}
      if(typeof showToast !== 'undefined') showToast('Unfollowed ' + target.name);
      refreshSocialCounts();
      return false;
    } else {
      await db.ref('follows/' + meKey + '/' + tKey).set(true);
      await db.ref('followers/' + tKey + '/' + meKey).set(true);
      try{ if(Array.isArray(me.following) && me.following.indexOf(target.displayId||tKey)<0){ me.following.push(target.displayId||tKey); if(typeof saveMyProfile==='function') saveMyProfile(); } }catch(e){}
      let back = await db.ref('follows/' + tKey + '/' + meKey).once('value');
      if(back.val()){
        await db.ref('friends/' + meKey + '/' + tKey).set({name: target.name, avatar: target.avatar || '', ts: Date.now()});
        await db.ref('friends/' + tKey + '/' + meKey).set({name: me.name, avatar: me.avatar || '', ts: Date.now()});
        if(typeof showToast !== 'undefined') showToast('🎉 You are now Friends with ' + target.name);
      } else {
        if(typeof showToast !== 'undefined') showToast('✅ Following ' + target.name);
      }
      refreshSocialCounts();
      return true;
    }
  }catch(e){
    console.log('toggleFollow error', e);
    if(typeof showToast !== 'undefined') showToast('Could not follow - try again');
    return false;
  } finally { _followBusy = false; }
}
async function isFollowingUser(targetId){
  let me = _me(), db = _sdb();
  if(!me || !db || !targetId) return false;
  try{
    let s = await db.ref('follows/' + _myKey() + '/' + _keyOf(targetId)).once('value');
    return !!s.val();
  }catch(e){ return false; }
}
async function updateFollowButton(targetId){
  let btn = document.getElementById('followBtn_' + targetId);
  if(!btn) btn = document.getElementById('profileFollowBtn');
  if(!btn) return;
  let f = await isFollowingUser(targetId);
  btn.textContent = f ? '✓ Following' : '+ Follow';
  btn.style.background = f ? '#666' : '#2196F3';
}
async function sendFriendRequest(target){
  let me = _me(), db = _sdb();
  if(!me || !db || !target || !_keyOf(target)) return false;
  if(_keyOf(target) === _myKey()){
    if(typeof showToast !== 'undefined') showToast('This is you');
    return false;
  }
  try{
    let tKey = _keyOf(target), meKey = _myKey();
    let alreadyFriend = await db.ref('friends/' + meKey + '/' + tKey).once('value');
    if(alreadyFriend.val()){ if(typeof showToast!=='undefined') showToast('Already friends 🤝'); return false; }
    let alreadySent = await db.ref('friendRequests/' + tKey + '/' + meKey).once('value');
    if(alreadySent.val()){ if(typeof showToast!=='undefined') showToast('Request already sent'); return false; }
    await db.ref('friendRequests/' + tKey + '/' + meKey).set({
      name: me.name, avatar: me.avatar || '', city: me.city||'', gender: me.gender||'', ts: Date.now()
    });
    if(typeof showToast !== 'undefined') showToast('Friend request sent to ' + target.name);
    return true;
  }catch(e){
    if(typeof showToast !== 'undefined') showToast('Could not send request');
    return false;
  }
}
async function acceptFriendRequest(from){
  let me = _me(), db = _sdb();
  if(!me || !db || !from || !_keyOf(from)) return false;
  try{
    let meKey = _myKey(), fKey = _keyOf(from);
    await db.ref('friendRequests/' + meKey + '/' + fKey).remove();
    await db.ref('friends/' + meKey + '/' + fKey).set({name: from.name, avatar: from.avatar || '', ts: Date.now()});
    await db.ref('friends/' + fKey + '/' + meKey).set({name: me.name, avatar: me.avatar || '', ts: Date.now()});
    await db.ref('follows/' + meKey + '/' + fKey).set(true);
    await db.ref('followers/' + fKey + '/' + meKey).set(true);
    await db.ref('follows/' + fKey + '/' + meKey).set(true);
    await db.ref('followers/' + meKey + '/' + fKey).set(true);
    if(typeof showToast !== 'undefined') showToast('🤝 You are now Friends with ' + from.name);
    refreshSocialCounts();
    return true;
  }catch(e){ return false; }
}
async function declineFriendRequest(from){
  let me = _me(), db = _sdb();
  if(!me || !db || !from || !_keyOf(from)) return false;
  try{ await db.ref('friendRequests/' + _myKey() + '/' + _keyOf(from)).remove(); }catch(e){}
  if(typeof showToast !== 'undefined') showToast('Request declined');
  return true;
}
async function refreshSocialCounts(){
  let me = _me(), db = _sdb();
  if(!me) return {friends: 0, following: 0, followers: 0, visitors: 0};
  let counts = {friends: 0, following: 0, followers: 0, visitors: 0};
  if(db){
    try{
      let k = _myKey();
      let f = await db.ref('friends/' + k).once('value'); counts.friends = f.numChildren();
      let fg = await db.ref('follows/' + k).once('value'); counts.following = fg.numChildren();
      let fr = await db.ref('followers/' + k).once('value'); counts.followers = fr.numChildren();
      let v = await db.ref('profileViews/' + k).once('value'); counts.visitors = v.numChildren();
    }catch(e){}
  }
  let set = (id, val) => { let el = document.getElementById(id); if(el) el.textContent = val; };
  set('meFriends', counts.friends); set('countFriends', counts.friends);
  set('meFollowing', counts.following); set('countFollowing', counts.following);
  set('meFollowers', counts.followers); set('countFollowers', counts.followers);
  set('meVisitors', counts.visitors); set('countVisitors', counts.visitors);
  set('viewFriends', counts.friends); set('viewFollowing', counts.following);
  set('viewFollowers', counts.followers); set('viewVisitors', counts.visitors);
  return counts;
}
async function getUserSocialCounts(userId){
  let db = _sdb();
  if(!db || !userId) return {friends: 0, following: 0, followers: 0, visitors: 0};
  let k = _keyOf(userId);
  try{
    let f = await db.ref('friends/' + k).once('value');
    let fg = await db.ref('follows/' + k).once('value');
    let fr = await db.ref('followers/' + k).once('value');
    let v = await db.ref('profileViews/' + k).once('value');
    return {friends: f.numChildren(), following: fg.numChildren(), followers: fr.numChildren(), visitors: v.numChildren()};
  }catch(e){ return {friends: 0, following: 0, followers: 0, visitors: 0}; }
}
async function getFollowersCountFor(userId){
  let db = _sdb(); if(!db || !userId) return 0;
  try{ let s = await db.ref('followers/' + _keyOf(userId)).once('value'); return s.numChildren(); }catch(e){ return 0; }
}
async function openSocialList(type){
  let me = _me(), db = _sdb();
  if(!me || !db) return;
  let k = _myKey();
  let path = type === 'friends' ? 'friends/' + k
    : type === 'following' ? 'follows/' + k
    : type === 'followers' ? 'followers/' + k
    : type === 'requests' ? 'friendRequests/' + k
    : 'profileViews/' + k;
  let snap = await db.ref(path).once('value');
  let list = [];
  snap.forEach(c => {
    var val = c.val();
    if(val === true) val = {};
    if(typeof val !== 'object' || val === null) val = {};
    list.push({id: c.key, _fbKey: c.key, displayId: val.displayId || c.key, ...val});
  });
  list.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  for(let k2=0;k2<list.length;k2++){
    let u = list[k2];
    if(u.name && u.name !== 'User') continue;
    try{
      if(typeof users !== 'undefined' && Array.isArray(users)){
        let found = users.find(function(x){ return String(x.displayId||x.id)===String(u.id) || String(_keyOf(x))===String(u.id); });
        if(found){ u.name = found.name||found.username||u.name; u.avatar = found.avatar||found.photo||u.avatar; u.city = found.city||u.city; u.gender = found.gender||u.gender; u.bio = found.bio||u.bio; u._fbKey = _keyOf(found); continue; }
      }
    }catch(e){}
    try{
      let s2 = await db.ref('users/'+u.id).once('value');
      if(s2.exists()){ let v = s2.val()||{}; u.name = v.name||v.username||u.name||'User'; u.avatar = v.avatar||v.photo||u.avatar||''; u.city = v.city||u.city; u.gender = v.gender||u.gender; u.bio = v.bio||u.bio; }
    }catch(e){}
    if(!u.name) u.name = 'User '+String(u.id||'').slice(0,6);
  }
  let old = document.getElementById('socialListPopup'); if(old) old.remove();
  let title = type === 'friends' ? '👥 Friends'
    : type === 'following' ? '➡️ Following'
    : type === 'followers' ? '👀 Followers'
    : type === 'requests' ? '🤝 Friend Requests'
    : '👁️ Visitors';
  let isRequests = (type === 'requests');
  var subText = '';
  if(type === 'visitors') subText = 'Viewed your profile • Tap to view';
  else if(type === 'friends') subText = 'Friend 🤝 • Tap to view';
  else if(type === 'requests') subText = 'Wants to be your friend • Tap to view';
  else subText = 'Tap to view profile';
  var listHtml = '';
  if(list.length){
    listHtml = list.map(function(u, i){
      var btnHtml = '';
      if(isRequests){
        btnHtml = '<button onclick="event.stopPropagation();acceptFriendRequestFromList('+i+')" style="background:#25D366;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:700;cursor:pointer">Accept</button><button onclick="event.stopPropagation();declineFriendRequestFromList('+i+')" style="background:#333;color:#fff;border:none;padding:8px 12px;border-radius:20px;cursor:pointer">✕</button>';
      } else {
        btnHtml = '<button onclick="event.stopPropagation();openSocialProfileByIndex('+i+')" style="background:#2196F3;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:700;cursor:pointer">View →</button>';
      }
      return '<div onclick="openSocialProfileByIndex('+i+')" style="display:flex;align-items:center;gap:12px;padding:10px;background:#21262D;border-radius:12px;margin-bottom:8px;cursor:pointer"><img src="'+_esc(_realAvatar(u))+'" onerror="this.onerror=null;this.src=\'https://via.placeholder.com/80\'" style="width:48px;height:48px;border-radius:50%;object-fit:cover;flex-shrink:0"><div style="flex:1;min-width:0"><b>'+_esc(u.name || 'User')+'</b><div style="font-size:11px;color:#888">'+_esc(subText)+'</div></div>' + btnHtml + '</div>';
    }).join('');
  } else {
    listHtml = '<div style="text-align:center;color:#888;padding:30px">No '+_esc(type)+' yet</div>';
  }
  let html = '<div id="socialListPopup" style="position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:999999;display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:600px;max-height:85vh;background:#161B22;color:#fff;border-radius:20px 20px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:16px;display:flex;justify-content:space-between;align-items:center"><b>'+_esc(title)+' ('+list.length+')</b><button onclick="document.getElementById(\'socialListPopup\').remove()" style="background:#333;color:#fff;border:none;width:36px;height:36px;border-radius:50%;font-size:20px;cursor:pointer">×</button></div><div style="padding:0 14px 8px;font-size:12px;color:#8B949E">Tap any person to open their profile</div><div style="flex:1;overflow-y:auto;padding:0 14px 20px">' + listHtml + '</div></div></div>';
  document.body.insertAdjacentHTML('beforeend', html);
  window._lastSocialList = list;
  window._lastSocialType = type;
}
async function acceptFriendRequestFromList(i){
  let u = window._lastSocialList && window._lastSocialList[i];
  if(!u) return;
  await acceptFriendRequest(u);
  var p = document.getElementById('socialListPopup'); if(p) p.remove();
  openSocialList('friends');
}
async function declineFriendRequestFromList(i){
  let u = window._lastSocialList && window._lastSocialList[i];
  if(!u) return;
  await declineFriendRequest(u);
  var p = document.getElementById('socialListPopup'); if(p) p.remove();
  openSocialList('requests');
}
function openSocialProfileByIndex(i){
  let u = window._lastSocialList && window._lastSocialList[i];
  if(!u) return;
  return openSocialProfile(u);
}
async function openSocialProfile(idOrUser){
  let id = (idOrUser && typeof idOrUser==='object') ? _keyOf(idOrUser) : _keyOf(idOrUser);
  if(!id) return;
  var pop = document.getElementById('socialListPopup'); if(pop) pop.remove();
  var db = _sdb();
  var full = null;
  if(idOrUser && typeof idOrUser==='object' && (idOrUser.name || idOrUser.avatar)) full = idOrUser;
  try{
    if(!full && typeof users !== 'undefined' && Array.isArray(users)){
      full = users.find(function(x){ return String(x.displayId||x.id)===String(id) || String(_keyOf(x))===String(id); });
    }
  }catch(e){}
  if(!full && db){
    try{
      var s = await db.ref('users/'+id).once('value');
      if(s.exists()){ var v = s.val()||{}; v.id = id; v._fbKey = id; v.displayId = v.displayId||id; full = v; }
    }catch(e){}
  }
  if(!full){ if(typeof showToast!=='undefined') showToast('Profile not found'); return; }
  var u = {
    id: _keyOf(full), _fbKey: _keyOf(full), displayId: full.displayId||full.id||id,
    name: full.name||full.username||'User', gender: full.gender||'',
    city: full.city||'Ruiru', bio: full.bio||'', age: full.age||'',
    avatar: _realAvatar(full), photo: _realAvatar(full), profilePic: _realAvatar(full),
    photos: Array.isArray(full.photos) && full.photos.length ? full.photos.filter(Boolean) : [_realAvatar(full)],
    friends: full.friends||[], online: full.online, lastSeen: full.lastSeen||full.onlineAt||0
  };
  try{ if(typeof recordProfileVisit==='function') recordProfileVisit(u); }catch(e){}
  var isFemalePage = (typeof openBoyProfile === 'function') && !!document.getElementById('page-home');
  // ===== v1109 MALE FIX - hide Me BEFORE openProfile, so profile is never covered =====
  var isMalePage = (typeof openProfile === 'function') && !!document.getElementById('profilePopup') && !isFemalePage;
  if(isMalePage){
    try{
      var _mePop = document.getElementById('mePopup'); if(_mePop) _mePop.style.display = 'none';
      if(typeof users !== 'undefined' && Array.isArray(users)){
        var exM = users.find(function(x){ return String(_keyOf(x))===String(u.id) || String(x.displayId||x.id)===String(u.displayId); });
        if(exM) Object.assign(exM, u); else users.push(u);
      }
      if(typeof filteredUsers !== 'undefined' && Array.isArray(filteredUsers)){
        var fxM = filteredUsers.findIndex(function(x){ return String(x.displayId||x.id)===String(u.displayId) || String(_keyOf(x))===String(u.id); });
        if(fxM < 0){ filteredUsers.push(u); fxM = filteredUsers.length - 1; } else filteredUsers[fxM] = u;
        openProfile(fxM); return;
      }
    }catch(e){}
  }
  // ===== END v1109 MALE FIX - everything below is original =====
  if(isFemalePage){
    try{
      if(typeof users !== 'undefined' && Array.isArray(users)){
        var ex = users.find(function(x){ return String(_keyOf(x))===String(u.id) || String(x.displayId||x.id)===String(u.displayId); });
        if(ex) Object.assign(ex, u); else users.push(u);
        var idx = users.findIndex(function(x){ return String(_keyOf(x))===String(u.id); });
        openBoyProfile(idx); return;
      }
    }catch(e){}
  }
  if(typeof openOtherProfile==='function'){ openOtherProfile(u); return; }
  if(typeof showUserProfileModal==='function'){ showUserProfileModal(u); return; }
  var overlay = document.getElementById('otherProfileOverlay');
  if(!overlay){
    overlay = document.createElement('div');
    overlay.id = 'otherProfileOverlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
    overlay.onclick = function(e){ if(e.target===overlay) overlay.remove(); };
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = '<div style="width:100%;max-width:600px;background:#161B22;color:#fff;border-radius:20px 20px 0 0;padding:20px;max-height:85vh;overflow-y:auto"><div style="display:flex;justify-content:space-between"><b>' + _esc(u.name) + '</b><button onclick="document.getElementById(\'otherProfileOverlay\').remove()" style="background:#333;color:#fff;border:none;width:36px;height:36px;border-radius:50%;font-size:20px">X</button></div><div style="text-align:center;margin:14px 0"><img src="' + _esc(u.avatar) + '" style="width:110px;height:110px;border-radius:50%;object-fit:cover"><div style="margin-top:8px">' + _esc(u.city) + ' • ' + _esc(u.age) + '</div><div style="font-size:13px;color:#aaa;margin-top:6px">' + _esc(u.bio) + '</div></div><div style="display:flex;gap:8px"><button onclick="window._socialOverlayUser && toggleFollow(window._socialOverlayUser)" style="flex:1;background:#2196F3;color:#fff;border:none;padding:12px;border-radius:12px;font-weight:700">Follow</button><button onclick="window._socialOverlayUser && sendFriendRequest(window._socialOverlayUser)" style="flex:1;background:#25D366;color:#fff;border:none;padding:12px;border-radius:12px;font-weight:700">Add Friend</button></div></div>';
  window._socialOverlayUser = u;
  overlay.style.display = 'flex';
}
function openUserProfileById(uid){ return openSocialProfile(uid); }
window.recordProfileVisit = recordProfileVisit;
window.toggleFollow = toggleFollow;
window.isFollowingUser = isFollowingUser;
window.updateFollowButton = updateFollowButton;
window.sendFriendRequest = sendFriendRequest;
window.acceptFriendRequest = acceptFriendRequest;
window.declineFriendRequest = declineFriendRequest;
window.refreshSocialCounts = refreshSocialCounts;
window.getUserSocialCounts = getUserSocialCounts;
window.getFollowersCountFor = getFollowersCountFor;
window.openSocialList = openSocialList;
window.openSocialProfile = openSocialProfile;
window.openSocialProfileByIndex = openSocialProfileByIndex;
window.openUserProfileById = openUserProfileById;
window.acceptFriendRequestFromList = acceptFriendRequestFromList;
window.declineFriendRequestFromList = declineFriendRequestFromList;
