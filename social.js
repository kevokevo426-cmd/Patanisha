// ===== social.js - TikTok style: Visitors / Followers / Following / Friends =====
// Place in ROOT: patanisha/social.js  + copy to female/social.js if you have 2 copies
// Male: <script src="../social.js"></script>  Female: <script src="social.js"></script>

function _sdb(){ return window.PatanishaDB || null; }
function _me(){ return (typeof myProfile !== 'undefined' && myProfile) ? myProfile : null; }
function _realAvatar(v){
  if(!v) return 'https://via.placeholder.com/80';
  var c = [v.photo, v.avatar, v.profilePic, v.avatarUrl, v.photoURL, v.image, v.picture];
  for(var i=0;i<c.length;i++){ if(c[i] && String(c[i]).indexOf('placeholder')<0 && String(c[i]).length>10) return c[i]; }
  if(Array.isArray(v.photos) && v.photos[0]) return v.photos[0];
  return 'https://via.placeholder.com/80';
}
function recordProfileVisit(owner){
  let me = _me(), db = _sdb();
  if(!me || !db || !owner || !owner.id || owner.id === me.id) return;
  db.ref('profileViews/' + owner.id + '/' + me.id).set({
    name: me.name || 'User',
    avatar: me.avatar || me.photo || '',
    city: me.city || '',
    gender: me.gender || '',
    ts: Date.now()
  }).catch(()=>{});
  try{
    let k = 'patanisha_visitors_' + owner.id;
    let arr = JSON.parse(localStorage.getItem(k) || '[]');
    if(!arr.find(x => x.id === me.id)) arr.unshift({id: me.id, name: me.name, avatar: me.avatar || '', ts: Date.now()});
    localStorage.setItem(k, JSON.stringify(arr.slice(0, 200)));
  }catch(e){}
}
async function toggleFollow(target){
  let me = _me(), db = _sdb();
  if(!me || !target || !target.id){
    if(typeof showToast !== 'undefined') showToast('Select a person first');
    return false;
  }
  if(target.id === me.id){
    if(typeof showToast !== 'undefined') showToast('This is you');
    return false;
  }
  if(!db){
    if(typeof showToast !== 'undefined') showToast('Firebase not loaded - reload page');
    return false;
  }
  try{
    let snap = await db.ref('follows/' + me.id + '/' + target.id).once('value');
    let isFollowing = !!snap.val();
    if(isFollowing){
      await db.ref('follows/' + me.id + '/' + target.id).remove();
      await db.ref('followers/' + target.id + '/' + me.id).remove();
      await db.ref('friends/' + me.id + '/' + target.id).remove();
      await db.ref('friends/' + target.id + '/' + me.id).remove();
      if(typeof showToast !== 'undefined') showToast('Unfollowed ' + target.name);
      refreshSocialCounts();
      return false;
    } else {
      await db.ref('follows/' + me.id + '/' + target.id).set(true);
      await db.ref('followers/' + target.id + '/' + me.id).set(true);
      let back = await db.ref('follows/' + target.id + '/' + me.id).once('value');
      if(back.val()){
        await db.ref('friends/' + me.id + '/' + target.id).set({name: target.name, avatar: target.avatar || '', ts: Date.now()});
        await db.ref('friends/' + target.id + '/' + me.id).set({name: me.name, avatar: me.avatar || '', ts: Date.now()});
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
  }
}
async function isFollowingUser(targetId){
  let me = _me(), db = _sdb();
  if(!me || !db || !targetId) return false;
  try{
    let s = await db.ref('follows/' + me.id + '/' + targetId).once('value');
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
  if(!me || !db || !target || !target.id) return false;
  if(target.id === me.id){
    if(typeof showToast !== 'undefined') showToast('This is you');
    return false;
  }
  try{
    await db.ref('friendRequests/' + target.id + '/' + me.id).set({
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
  if(!me || !db || !from || !from.id) return false;
  try{
    await db.ref('friendRequests/' + me.id + '/' + from.id).remove();
    await db.ref('friends/' + me.id + '/' + from.id).set({name: from.name, avatar: from.avatar || '', ts: Date.now()});
    await db.ref('friends/' + from.id + '/' + me.id).set({name: me.name, avatar: me.avatar || '', ts: Date.now()});
    await db.ref('follows/' + me.id + '/' + from.id).set(true);
    await db.ref('followers/' + from.id + '/' + me.id).set(true);
    await db.ref('follows/' + from.id + '/' + me.id).set(true);
    await db.ref('followers/' + me.id + '/' + from.id).set(true);
    if(typeof showToast !== 'undefined') showToast('🤝 You are now Friends with ' + from.name);
    refreshSocialCounts();
    return true;
  }catch(e){ return false; }
}
async function declineFriendRequest(from){
  let me = _me(), db = _sdb();
  if(!me || !db || !from || !from.id) return false;
  await db.ref('friendRequests/' + me.id + '/' + from.id).remove();
  if(typeof showToast !== 'undefined') showToast('Request declined');
  return true;
}
async function refreshSocialCounts(){
  let me = _me(), db = _sdb();
  if(!me) return {friends: 0, following: 0, followers: 0, visitors: 0};
  let counts = {friends: 0, following: 0, followers: 0, visitors: 0};
  if(db){
    try{
      let f = await db.ref('friends/' + me.id).once('value'); counts.friends = f.numChildren();
      let fg = await db.ref('follows/' + me.id).once('value'); counts.following = fg.numChildren();
      let fr = await db.ref('followers/' + me.id).once('value'); counts.followers = fr.numChildren();
      let v = await db.ref('profileViews/' + me.id).once('value'); counts.visitors = v.numChildren();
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
  try{
    let f = await db.ref('friends/' + userId).once('value');
    let fg = await db.ref('follows/' + userId).once('value');
    let fr = await db.ref('followers/' + userId).once('value');
    let v = await db.ref('profileViews/' + userId).once('value');
    return {friends: f.numChildren(), following: fg.numChildren(), followers: fr.numChildren(), visitors: v.numChildren()};
  }catch(e){ return {friends: 0, following: 0, followers: 0, visitors: 0}; }
}
async function getFollowersCountFor(userId){
  let db = _sdb(); if(!db || !userId) return 0;
  try{ let s = await db.ref('followers/' + userId).once('value'); return s.numChildren(); }catch(e){ return 0; }
}
async function openSocialList(type){
  let me = _me(), db = _sdb();
  if(!me || !db) return;
  let path = type === 'friends' ? 'friends/' + me.id
    : type === 'following' ? 'follows/' + me.id
    : type === 'followers' ? 'followers/' + me.id
    : type === 'requests' ? 'friendRequests/' + me.id
    : 'profileViews/' + me.id;
  let snap = await db.ref(path).once('value');
  let list = [];
  snap.forEach(c => {
    var val = c.val();
    if(val === true) val = {};
    if(typeof val !== 'object' || val === null) val = {};
    list.push({id: c.key, ...val});
  });
  list.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  for(let k=0;k<list.length;k++){
    let u = list[k];
    if(u.name && u.name !== 'User') continue;
    try{
      if(typeof users !== 'undefined' && Array.isArray(users)){
        let found = users.find(function(x){ return String(x.displayId||x.id)===String(u.id); });
        if(found){ u.name = found.name||found.username||u.name; u.avatar = found.avatar||found.photo||u.avatar; u.city = found.city||u.city; u.gender = found.gender||u.gender; u.bio = found.bio||u.bio; continue; }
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
        btnHtml = '<button onclick="event.stopPropagation();openSocialProfile(\''+u.id+'\')" style="background:#2196F3;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:700;cursor:pointer">View →</button>';
      }
      return '<div onclick="openSocialProfile(\''+u.id+'\')" style="display:flex;align-items:center;gap:12px;padding:10px;background:#21262D;border-radius:12px;margin-bottom:8px;cursor:pointer"><img src="'+_realAvatar(u)+'" onerror="this.onerror=null;this.src=\'https://via.placeholder.com/80\'" style="width:48px;height:48px;border-radius:50%;object-fit:cover;flex-shrink:0"><div style="flex:1;min-width:0"><b>'+String(u.name || 'User').replace(/</g, '')+'</b><div style="font-size:11px;color:#888">'+subText+'</div></div>' + btnHtml + '</div>';
    }).join('');
  } else {
    listHtml = '<div style="text-align:center;color:#888;padding:30px">No '+type+' yet</div>';
  }
  let html = '<div id="socialListPopup" style="position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:999999;display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:600px;max-height:85vh;background:#161B22;color:#fff;border-radius:20px 20px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:16px;display:flex;justify-content:space-between;align-items:center"><b>'+title+' ('+list.length+')</b><button onclick="document.getElementById(\'socialListPopup\').remove()" style="background:#333;color:#fff;border:none;width:36px;height:36px;border-radius:50%;font-size:20px;cursor:pointer">×</button></div><div style="padding:0 14px 8px;font-size:12px;color:#8B949E">Tap any person to open their profile</div><div style="flex:1;overflow-y:auto;padding:0 14px 20px">' + listHtml + '</div></div></div>';
  document.body.insertAdjacentHTML('beforeend', html);
  window._lastSocialList = list;
  window._lastSocialType = type;
}
async function acceptFriendRequestFromList(i){
  let u = window._lastSocialList && window._lastSocialList[i];
  if(!u) return;
  await acceptFriendRequest(u);
  document.getElementById('socialListPopup')?.remove();
  openSocialList('friends');
}
async function declineFriendRequestFromList(i){
  let u = window._lastSocialList && window._lastSocialList[i];
  if(!u) return;
  await declineFriendRequest(u);
  document.getElementById('socialListPopup')?.remove();
  openSocialList('requests');
}
async function openSocialProfile(id){
  if(!id) return;
  var pop = document.getElementById('socialListPopup'); if(pop) pop.remove();
  var db = _sdb();
  var full = null;
  try{
    if(typeof users !== 'undefined' && Array.isArray(users)){
      full = users.find(function(x){ return String(x.displayId||x.id)===String(id); });
    }
  }catch(e){}
  if(!full && db){
    try{
      var s = await db.ref('users/'+id).once('value');
      if(s.exists()){ var v = s.val()||{}; v.id = id; v.displayId = v.displayId||id; full = v; }
    }catch(e){}
  }
  if(!full){ if(typeof showToast!=='undefined') showToast('Profile not found'); return; }
  var u = {
    id: full.displayId||full.id||id, displayId: full.displayId||full.id||id,
    name: full.name||full.username||'User', gender: full.gender||'',
    city: full.city||'Ruiru', bio: full.bio||'', age: full.age||'',
    avatar: _realAvatar(full), photo: _realAvatar(full), profilePic: _realAvatar(full),
    photos: Array.isArray(full.photos) && full.photos.length ? full.photos.filter(Boolean) : [_realAvatar(full)],
    friends: full.friends||[], online: full.online, lastSeen: full.lastSeen||full.onlineAt||0
  };
  try{ if(typeof recordProfileVisit==='function') recordProfileVisit({id: u.id}); }catch(e){}
  var isFemalePage = (typeof openBoyProfile === 'function') && !!document.getElementById('page-home');
  if(isFemalePage){
    try{
      if(typeof users !== 'undefined' && Array.isArray(users)){
        var ex = users.find(function(x){ return String(x.displayId||x.id)===String(u.id); });
        if(ex) Object.assign(ex, u); else users.push(u);
        var idx = users.findIndex(function(x){ return String(x.displayId||x.id)===String(u.id); });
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
  var safeName = String(u.name).replace(/</g,'').replace(/'/g,'');
  var safeBio = String(u.bio||'').replace(/</g,'').replace(/'/g,'');
  var safeCity = String(u.city||'').replace(/'/g,'');
  overlay.innerHTML = '<div style="width:100%;max-width:600px;background:#161B22;color:#fff;border-radius:20px 20px 0 0;padding:20px;max-height:85vh;overflow-y:auto"><div style="display:flex;justify-content:space-between"><b>' + safeName + '</b><button onclick="document.getElementById(\'otherProfileOverlay\').remove()" style="background:#333;color:#fff;border:none;width:36px;height:36px;border-radius:50%;font-size:20px">X</button></div><div style="text-align:center;margin:14px 0"><img src="' + u.avatar + '" style="width:110px;height:110px;border-radius:50%;object-fit:cover"><div style="margin-top:8px">' + safeCity + ' • ' + String(u.age||'') + '</div><div style="font-size:13px;color:#aaa;margin-top:6px">' + safeBio + '</div></div><div style="display:flex;gap:8px"><button onclick="toggleFollow({id:\'' + u.id + '\',name:\'' + safeName + '\',avatar:\'' + u.avatar + '\'})" style="flex:1;background:#2196F3;color:#fff;border:none;padding:12px;border-radius:12px;font-weight:700">Follow</button><button onclick="sendFriendRequest({id:\'' + u.id + '\',name:\'' + safeName + '\',avatar:\'' + u.avatar + '\'})" style="flex:1;background:#25D366;color:#fff;border:none;padding:12px;border-radius:12px;font-weight:700">Add Friend</button></div></div>';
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
window.openUserProfileById = openUserProfileById;
window.acceptFriendRequestFromList = acceptFriendRequestFromList;
window.declineFriendRequestFromList = declineFriendRequestFromList;
