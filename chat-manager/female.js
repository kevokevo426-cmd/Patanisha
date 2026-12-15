// ============================================================
// male/chat-manager.js - v1025 CLEAN COMPLETE
// Male pays. Female earns via pending (released on reply).
// Fixes: dual-write + dual-read, awaited send, fast open,
// autocrop video, notif + ring anywhere
// ============================================================

// ---------- Helpers ----------
function getDB() { return window.PatanishaDB || null; }
function getChatId(a, b) { return [String(a), String(b)].sort().join('_'); }
function getDisplayName(u) { return (u && (u.name || u.displayName)) || 'User'; }
function getAvatarUrl(u) { return (u && (u.avatar || u.photoURL || u.photo)) || 'https://via.placeholder.com/80'; }
function _safeFbId(id) { return String(id || '').replace(/[.$#\[\]\/]/g, '_'); }
function _normId(id) { return String(id || '').trim(); }
function _myId() { return _normId((typeof myProfile !== 'undefined' && myProfile && (myProfile.displayId || myProfile.id || myProfile.userId)) || ''); }
function _myRawId() { return _normId((typeof myProfile !== 'undefined' && myProfile && (myProfile.id || myProfile.displayId)) || ''); }
function _otherId(u) { return _normId(typeof u === 'string' ? u : (u && (u.displayId || u.id || u.userId) || '')); }
function _otherRawId(u) { return _normId(typeof u === 'string' ? u : (u && (u.id || u.displayId) || '')); }

function _allChatIds(toUser) {
  var myIds = [_myId(), _myRawId()].filter(Boolean);
  var otherIds = [_otherId(toUser), _otherRawId(toUser)].filter(Boolean);
  var seen = {}, out = [];
  myIds.forEach(function(m) {
    otherIds.forEach(function(o) {
      if (m === o) return;
      var c = getChatId(m, o);
      if (!seen[c]) { seen[c] = 1; out.push(c); }
    });
  });
  if (!out.length && toUser && toUser.id) out.push(getChatId(_myId(), toUser.id));
  return out;
}

async function writeAll(toUser, msg) {
  var db = getDB();
  if (!db) throw new Error('Firebase not loaded');
  var ids = _allChatIds(toUser);
  if (!ids.length) ids.push(getChatId(_myId(), _otherId(toUser)));
  var firstKey = null;
  for (var i = 0; i < ids.length; i++) {
    var ref = db.ref('chats/' + ids[i] + '/messages').push();
    if (i === 0) firstKey = ref.key;
    await ref.set(msg);
    try { _bumpUnread(ids[i], toUser, msg.text || 'Message'); } catch (e) {}
  }
  return firstKey;
}

async function _fetchUsersFromFirebase() {
  try {
    var db = getDB(); if (!db) return [];
    var s = await db.ref('users').once('value');
    var out = [];
    s.forEach(function(c) {
      var v = c.val() || {};
      v.id = v.id || c.key; v.displayId = v.displayId || v.id;
      out.push(v);
    });
    try { localStorage.setItem('patanisha_allAccounts', JSON.stringify(out)); } catch (e) {}
    return out;
  } catch (e) { return []; }
}

// ---------- Profile / cache ----------
function saveMyProfileMale() {
  if (typeof myProfile === 'undefined' || !myProfile) return;
  myProfile.gender = 'Male';
  try { localStorage.setItem('patanisha_myProfile_male', JSON.stringify(myProfile)); } catch (e) {}
  try { localStorage.setItem('patanisha_myProfile', JSON.stringify(myProfile)); } catch (e) {}
}
function saveTalkedTo(o) {
  if (!myProfile || !_myId() || !o || !o.id) return;
  try {
    var k = 'patanisha_talkedTo_' + _myId();
    var a = JSON.parse(localStorage.getItem(k) || '[]');
    var ex = a.find(function(x) { return String(_otherId(x)) === String(_otherId(o)); });
    if (ex) { ex.name = o.name; ex.avatar = o.avatar || ex.avatar; ex.lastTs = Date.now(); }
    else a.unshift({ id: _otherId(o), name: o.name, avatar: o.avatar || '', lastTs: Date.now() });
    localStorage.setItem(k, JSON.stringify(a.slice(0, 100)));
  } catch (e) {}
}
function getTalkedTo() {
  if (!myProfile || !_myId()) return [];
  try { return JSON.parse(localStorage.getItem('patanisha_talkedTo_' + _myId()) || '[]'); } catch (e) { return []; }
}
function getCachedMsgs(id) {
  try { return JSON.parse(localStorage.getItem('patanisha_msgs_' + id) || '[]'); } catch (e) { return []; }
}
function saveCachedMsgs(id, msgs) {
  try {
    var toCache = (msgs || []).slice(-30).map(function(m) {
      if (m && (m.type === 'video' || m.type === 'videoMsg') && m.video && String(m.video).length > 2000) return Object.assign({}, m, { video: '', _videoTooBigForCache: 1 });
      if (m && m.type === 'voice' && m.audio && String(m.audio).length > 2000) return Object.assign({}, m, { audio: '', _audioTooBigForCache: 1 });
      return m;
    });
    localStorage.setItem('patanisha_msgs_' + id, JSON.stringify(toCache));
  } catch (e) {}
}

// ---------- Costs ----------
var CHAT_COST = 10, ESCROW_MS = 60 * 60 * 1000, PHOTO_VIEW_COST = 20, VIDEO_VIEW_COST = 30;
var PHOTO_SEND_COST_MALE = 20, VIDEO_SEND_COST_MALE = 30, INBOX_MAX = 20, MSG_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

function hasSentBefore(otherId) {
  if (getCachedMsgs(getChatId(_myId(), otherId)).length > 0) return true;
  try { return localStorage.getItem('patanisha_firstMsg_' + _myId() + '_' + otherId) === '1'; } catch (e) { return false; }
}
function markSent(otherId) {
  try { localStorage.setItem('patanisha_firstMsg_' + _myId() + '_' + otherId, '1'); } catch (e) {}
}
function deductCoins(amount, reason, toUser) {
  if (!myProfile) return false;
  myProfile.coins = myProfile.coins || 0;
  if (myProfile.coins < amount) return false;
  myProfile.coins -= amount;
  if (!myProfile.usage) myProfile.usage = [];
  myProfile.usage.unshift({ coins: amount, reason: reason || 'Chat', to: toUser ? toUser.name : '', date: new Date().toLocaleString(), ts: Date.now() });
  myProfile.usage = myProfile.usage.slice(0, 20);
  saveMyProfileMale();
  try { var db = getDB(); if (db && _myId()) db.ref('users/' + _safeFbId(_myRawId()) + '/coins').set(myProfile.coins); } catch (e) {}
  var el = document.getElementById('meCoins'); if (el) el.innerText = myProfile.coins;
  var hc = document.getElementById('chatHeaderCoins'); if (hc) hc.textContent = '🪙 ' + (myProfile.coins || 0);
  if (typeof syncTopCoins === 'function') syncTopCoins();
  return true;
}
function refundCoins(amount, reason) {
  if (!myProfile) return;
  myProfile.coins = (myProfile.coins || 0) + amount;
  if (!myProfile.usage) myProfile.usage = [];
  myProfile.usage.unshift({ coins: amount, reason: reason || 'Refund', date: new Date().toLocaleString(), ts: Date.now() });
  myProfile.usage = myProfile.usage.slice(0, 20);
  saveMyProfileMale();
  try { var db = getDB(); if (db && _myId()) db.ref('users/' + _safeFbId(_myRawId()) + '/coins').set(myProfile.coins); } catch (e) {}
  var el = document.getElementById('meCoins'); if (el) el.innerText = myProfile.coins;
  var hc = document.getElementById('chatHeaderCoins'); if (hc) hc.textContent = '🪙 ' + (myProfile.coins || 0);
  if (typeof syncTopCoins === 'function') syncTopCoins();
}
function pruneMaleUsage() {
  if (!myProfile || !myProfile.usage) return;
  try {
    var cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    var kept = myProfile.usage.filter(function(x) { return !x.ts || x.ts >= cutoff; }).slice(0, 20);
    if (kept.length !== myProfile.usage.length) { myProfile.usage = kept; saveMyProfileMale(); }
  } catch (e) {}
}
window.pruneMaleUsage = pruneMaleUsage;

function showUsageHistory() {
  if (document.getElementById('usagePopup')) return;
  pruneMaleUsage();
  var list = (myProfile && myProfile.usage) ? myProfile.usage.slice(0, 20) : [];
  var total = list.reduce(function(s, x) { return s + (Number(x.coins) || 0); }, 0);
  var rows = list.length ? list.map(function(x) {
    return '<div style="background:#fff;border-radius:12px;margin-bottom:8px;padding:12px;display:flex;gap:10px;align-items:center"><div style="flex:1"><b style="font-size:14px;color:#111">' + String(x.reason || 'Chat').replace(/</g, '&lt;') + (x.to ? ' • ' + String(x.to).replace(/</g, '&lt;') : '') + '</b><br><span style="font-size:12px;color:#888">' + (x.date || '') + '</span></div><b style="color:#F44336">-' + (Number(x.coins) || 0) + '</b></div>';
  }).join('') : '<div style="text-align:center;padding:30px;color:#888">No usage in last 7 days</div>';
  var div = document.createElement('div');
  div.id = 'usagePopup';
  div.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
  div.innerHTML = '<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:19px;color:#111">💰 Usage History</b><button onclick="document.getElementById(\'usagePopup\').remove()" style="border:none;background:none;font-size:28px;cursor:pointer">×</button></div><div style="background:#2196F3;color:#fff;padding:12px;border-radius:12px;text-align:center;margin:10px 0"><b>Total Spent: -' + total + ' coins</b></div>' + rows + '<button onclick="document.getElementById(\'usagePopup\').remove()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;cursor:pointer;margin-top:8px">Close</button></div>';
  document.body.appendChild(div);
}
window.showUsageHistory = showUsageHistory;

// ---------- Top popup / notifications ----------
function showTopPopup(t, bg) {
  var o = document.getElementById('globalTopPopup'); if (o) o.remove();
  var d = document.createElement('div');
  d.id = 'globalTopPopup';
  d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999999;background:' + (bg || '#25D366') + ';color:#fff;padding:14px 16px;text-align:center;font-weight:800;font-size:14px;cursor:pointer';
  d.textContent = t;
  d.onclick = function() { d.remove(); };
  document.body.appendChild(d);
  setTimeout(function() { if (d.parentNode) d.remove(); }, 8000);
}
window.showTopPopup = showTopPopup;

function _notifyNewMsg(fromName, lastMsg) {
  try {
    showTopPopup('💬 ' + (fromName || 'Someone') + ': ' + (lastMsg || 'sent you a message'), '#2196F3');
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
    if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
      try { new Notification('Patanisha - ' + fromName, { body: lastMsg || 'sent you a message' }); } catch (e) {}
    }
  } catch (e) {}
}
function _listenForNewMessages() {
  try {
    var db = getDB(); if (!db || !myProfile || !_myId()) return;
    if (window._newMsgListening) return;
    window._newMsgListening = true;
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(function() {}); } catch (e) {}
    var onMsg = function(s) {
      var v = s.val() || {};
      if (!v.id || String(v.id) === String(_myId())) return;
      if (window.ChatManager && ChatManager.currentChatUser && String(_otherId(ChatManager.currentChatUser)) === String(_otherId(v))) return;
      if (document.getElementById('chatPopup')) return;
      _notifyNewMsg(v.name, v.lastMsg);
    };
    db.ref('userInbox/' + _safeFbId(_myId())).on('child_changed', onMsg);
    db.ref('userInbox/' + _safeFbId(_myId())).on('child_added', function(s) {
      var v = s.val() || {};
      if (v.lastTs && (Date.now() - Number(v.lastTs) < 30000)) onMsg(s);
    });
  } catch (e) {}
}
window._listenForNewMessages = _listenForNewMessages;

function _listenGlobalNotifs() {
  var db = getDB(); if (!db || !myProfile || !_myId()) return;
  if (window._globalNotifsOn) return;
  window._globalNotifsOn = true;
  try {
    db.ref('refundNotifications/' + _safeFbId(_myId())).on('child_added', function(s) {
      var v = s.val() || {}; if (v._seen) return;
      db.ref('refundNotifications/' + _safeFbId(_myId()) + '/' + s.key + '/_seen').set(1).catch(function() {});
      if (v.type === 'refund') showTopPopup('⏰ ' + (v.toName || 'She') + " didn't reply, your " + v.amount + ' coins is back 💰', '#FF9800');
    });
    db.ref('missedCalls/' + _safeFbId(_myId())).on('child_added', function(s) {
      var v = s.val() || {};
      if (document.getElementById('callScreen') || document.getElementById('chatPopup')) return;
      if (v._topShown) return;
      db.ref('missedCalls/' + _safeFbId(_myId()) + '/' + s.key + '/_topShown').set(1).catch(function() {});
      showTopPopup('📞 Missed ' + (v.type === 'video' ? 'Video' : 'Voice') + ' Call from ' + (v.fromName || 'Someone'), '#2196F3');
    });
  } catch (e) {}
}
window._listenGlobalNotifs = _listenGlobalNotifs;

// ---------- Pending earnings (escrow) ----------
async function createPendingEarning(toUser, amount, reason) {
  try {
    var db = getDB(); if (!db || !toUser || !toUser.id || !amount) return null;
    var chatId = getChatId(_myId(), _otherId(toUser));
    var ref = db.ref('pendingEarnings/' + _safeFbId(_otherId(toUser))).push();
    var expiresAt = Date.now() + ESCROW_MS;
    await ref.set({ fromId: _myId(), fromName: myProfile.name, toId: _otherId(toUser), chatId: chatId, amount: Number(amount), reason: reason, status: 'pending', ts: Date.now(), expiresAt: expiresAt });
    setTimeout(function() { refundExpiredPending(toUser, ref.key, amount, reason); }, ESCROW_MS + 1000);
    try {
      var k = 'patanisha_pending_' + _myId();
      var arr = JSON.parse(localStorage.getItem(k) || '[]');
      arr.push({ key: ref.key, toId: _otherId(toUser), toName: toUser.name || '', amount: Number(amount), reason: reason, expiresAt: expiresAt });
      localStorage.setItem(k, JSON.stringify(arr.slice(-50)));
    } catch (e) {}
    return ref.key;
  } catch (e) { return null; }
}
window.createPendingEarning = createPendingEarning;

async function refundExpiredPending(toUser, pendingKey, amount, reason) {
  try {
    var db = getDB(); if (!db || !toUser) return;
    var snap = await db.ref('pendingEarnings/' + _safeFbId(_otherId(toUser)) + '/' + pendingKey).once('value');
    var v = snap.val(); if (!v || v.status !== 'pending') return;
    await db.ref('pendingEarnings/' + _safeFbId(_otherId(toUser)) + '/' + pendingKey + '/status').set('refunded');
    refundCoins(Number(amount) || 0, 'Refund - no reply: ' + (reason || 'Chat'));
    if (typeof showToast !== 'undefined') showToast('⏳ ' + (Number(amount) || 0) + ' coins refunded - ' + toUser.name + ' did not reply in 60 min');
  } catch (e) {}
}
async function checkExpiredPendingsOnLoad() {
  try {
    if (!myProfile || !_myId()) return;
    var k = 'patanisha_pending_' + _myId();
    var arr = JSON.parse(localStorage.getItem(k) || '[]');
    if (!arr.length) return;
    var now = Date.now(), kept = [];
    for (var i = 0; i < arr.length; i++) {
      var p = arr[i];
      if (p.expiresAt && p.expiresAt <= now) await refundExpiredPending({ id: p.toId, name: p.toName || '' }, p.key, p.amount, p.reason);
      else kept.push(p);
    }
    localStorage.setItem(k, JSON.stringify(kept));
  } catch (e) {}
}

// ---------- Unread ----------
function _bumpUnread(chatId, toUser, lastMsg) {
  try {
    var db = getDB(); if (!db || !toUser || !toUser.id) return;
    if (String(_otherId(toUser)) === String(_myId())) return;
    var now = Date.now();
    db.ref('chats/' + chatId + '/meta').update({ aId: _myId(), bId: _otherId(toUser), aName: myProfile.name, bName: toUser.name, lastMsg: lastMsg, lastTs: now }).catch(function() {});
    db.ref('chats/' + chatId + '/meta/unread_' + _otherId(toUser)).transaction(function(c) { return (Number(c) || 0) + 1; }).catch(function() {});
    db.ref('chats/' + chatId + '/meta/unread_' + _myId()).set(0).catch(function() {});
    db.ref('userInbox/' + _safeFbId(_otherId(toUser)) + '/' + _safeFbId(_myId())).set({ id: _myId(), name: myProfile.name, avatar: myProfile.avatar || '', lastMsg: lastMsg, lastTs: now }).catch(function() {});
    db.ref('userInbox/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(toUser))).set({ id: _otherId(toUser), name: toUser.name, avatar: toUser.avatar || '', lastMsg: lastMsg, lastTs: now }).catch(function() {});
  } catch (e) {}
}
function _clearUnread(chatId) {
  try {
    var db = getDB(); if (!db || !chatId) return;
    db.ref('chats/' + chatId + '/meta/unread_' + _myId()).set(0).catch(function() {});
    db.ref('chats/' + chatId + '/meta/unread_' + _myRawId()).set(0).catch(function() {});
  } catch (e) {}
}
async function pruneOldChats() {
  try {
    var db = getDB(); if (!db || !myProfile) return;
    var t = getTalkedTo();
    if (t.length > INBOX_MAX) {
      t.sort(function(a, b) { return (b.lastTs || 0) - (a.lastTs || 0); });
      try { localStorage.setItem('patanisha_talkedTo_' + _myId(), JSON.stringify(t.slice(0, INBOX_MAX))); } catch (e) {}
    }
    if (ChatManager.currentChatId) {
      var cutoff = Date.now() - MSG_RETENTION_MS;
      var snap = await db.ref('chats/' + ChatManager.currentChatId + '/messages').orderByChild('ts').endAt(cutoff).once('value');
      var u = {}; snap.forEach(function(c) { u[c.key] = null; });
      if (Object.keys(u).length) await db.ref('chats/' + ChatManager.currentChatId + '/messages').update(u);
    }
  } catch (e) {}
}

// ---------- Media lock / unlock ----------
function _msgKeyFor(m) { return m._key || m.key || m.id || ('ts_' + (m.ts || 0) + '_' + (m.fromId || '')); }
function _isMediaUnlockedForMe(m) {
  if (!m) return true;
  if (!m.lockedForMale) return true;
  if (typeof myProfile !== 'undefined' && myProfile && String(myProfile.gender || '').toLowerCase().startsWith('female')) return true;
  try {
    var vb = m.viewedBy || {};
    if (Array.isArray(vb)) return vb.indexOf(_myId()) >= 0;
    if (typeof vb === 'object') return !!vb[_myId()] || !!vb[_myRawId()];
  } catch (e) {}
  return false;
}
async function unlockMedia(msgKey, cost, typeLabel) {
  try {
    var db = getDB(); if (!db || !ChatManager.currentChatId) return false;
    if (typeof myProfile !== 'undefined' && myProfile && String(myProfile.gender || '').toLowerCase().startsWith('female')) return true;
    cost = Number(cost || 0);
    var myCoins = Number(myProfile.coins || 0);
    try { var s = await db.ref('users/' + _safeFbId(_myRawId()) + '/coins').once('value'); if (s.val() != null) myCoins = Number(s.val()); } catch (e) {}
    if (myCoins < cost) {
      if (typeof showToast !== 'undefined') showToast('❌ Not enough coins - need ' + cost + ' to view this ' + typeLabel);
      if (confirm('Not enough coins (' + cost + '). Recharge now?')) {
        if (typeof openTopUp === 'function') openTopUp();
        else if (typeof openRecharge === 'function') openRecharge();
      }
      return false;
    }
    var ok = false;
    await db.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(function(cur) {
      cur = Number(cur || 0); if (cur < cost) return cur; ok = true; return cur - cost;
    });
    if (!ok) return false;
    myProfile.coins = myCoins - cost; saveMyProfileMale();
    try {
      var target = (ChatManager._msgs || []).find(function(x) { return _msgKeyFor(x) === String(msgKey); });
      var senderId = target ? target.fromId : (ChatManager.currentChatUser ? _otherId(ChatManager.currentChatUser) : null);
      if (senderId && senderId !== _myId()) {
        await db.ref('users/' + _safeFbId(senderId) + '/earnings').transaction(function(c) { return (Number(c) || 0) + cost; });
        await db.ref('users/' + _safeFbId(senderId) + '/coins').transaction(function(c) { return (Number(c) || 0) + cost; });
        var vn = myProfile.name || 'Viewer';
        await db.ref('earnings/' + _safeFbId(senderId)).push({ amount: cost, reason: (typeLabel === 'video' ? 'Video' : 'Photo') + ' view - paid by ' + vn, fromId: _myId(), fromName: vn, ts: Date.now() });
        await db.ref('coinHistory/' + _safeFbId(senderId)).push({ amount: cost, reason: (typeLabel === 'video' ? 'Video' : 'Photo') + ' view - paid by ' + vn, fromId: _myId(), fromName: vn, ts: Date.now() });
      }
    } catch (e) {}
    try {
      var all = (typeof _allChatIds === 'function' && ChatManager.currentChatUser) ? _allChatIds(ChatManager.currentChatUser) : [ChatManager.currentChatId];
      for (var i = 0; i < all.length; i++) { await db.ref('chats/' + all[i] + '/messages/' + msgKey + '/viewedBy/' + _myId()).set(true); }
    } catch (e) {}
    try {
      var mm = (ChatManager._msgs || []).find(function(x) { return _msgKeyFor(x) === String(msgKey); });
      if (mm) { if (!mm.viewedBy || typeof mm.viewedBy !== 'object') mm.viewedBy = {}; mm.viewedBy[_myId()] = true; saveCachedMsgs(ChatManager.currentChatId, ChatManager._msgs); }
    } catch (e) {}
    if (typeof showToast !== 'undefined') showToast('✅ -' + cost + ' coins - ' + typeLabel + ' unlocked');
    ChatManager.renderMessages(ChatManager._msgs || []);
    return true;
  } catch (e) { return false; }
}
window.unlockMedia = unlockMedia;

function _mediaHtml(m, mine) {
  var isPhoto = (m.type === 'photo');
  var isVideo = (m.type === 'video' || m.type === 'videoMsg');
  if (!isPhoto && !isVideo) return null;
  var key = _msgKeyFor(m);
  var unlocked = _isMediaUnlockedForMe(m);
  if (isPhoto) {
    var src = m.photo || m.url || m.media || '';
    if (!m.lockedForMale || unlocked || mine) return '<div style="position:relative;display:inline-block;max-width:200px"><img src="' + src + '" draggable="false" style="max-width:200px;border-radius:10px;pointer-events:none;user-select:none"><div style="position:absolute;bottom:6px;right:6px;background:rgba(0,0,0,0.6);color:#fff;font-size:10px;padding:2px 6px;border-radius:8px">🔒 Private</div></div>';
    return '<div style="position:relative;width:200px;height:140px;border-radius:10px;overflow:hidden;background:#222;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px"><div style="font-size:36px">📷</div><b style="font-size:13px;margin-top:6px">🔒 Locked Photo</b><span style="font-size:11px;color:#ccc">Pay ' + PHOTO_VIEW_COST + ' coins to view</span><button onclick="unlockMedia(\'' + key + '\',' + PHOTO_VIEW_COST + ',\'photo\')" style="margin-top:8px;background:#2196F3;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">👁️ View - ' + PHOTO_VIEW_COST + ' coins</button></div>';
  }
  if (isVideo) {
    var vsrc = m.video || m.url || m.media || '';
    if (!m.lockedForMale || unlocked || mine) return '<video controls controlsList="nodownload" src="' + vsrc + '" style="max-width:220px;border-radius:10px"></video>';
    return '<div style="position:relative;width:220px;height:140px;border-radius:10px;overflow:hidden;background:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px"><div style="font-size:36px">🎬</div><b style="font-size:13px;margin-top:6px">🔒 Locked Video</b><span style="font-size:11px;color:#ccc">Pay ' + VIDEO_VIEW_COST + ' coins to watch</span><button onclick="unlockMedia(\'' + key + '\',' + VIDEO_VIEW_COST + ',\'video\')" style="margin-top:8px;background:#2196F3;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">▶️ Watch - ' + VIDEO_VIEW_COST + ' coins</button></div>';
  }
  return null;
}

// ---------- Block ----------
async function isBlocked(otherId) {
  if (!myProfile || !otherId) return false;
  try { var db = getDB(); if (!db) return false; var s = await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(otherId)).once('value'); return !!s.val(); } catch (e) { return false; }
}
async function isBlockedByOther(otherId) {
  if (!myProfile || !otherId) return false;
  try { var db = getDB(); if (!db) return false; var s = await db.ref('blocks/' + _safeFbId(otherId) + '/' + _safeFbId(_myId())).once('value'); return !!s.val(); } catch (e) { return false; }
}
async function updateBlockUI() {
  var btn = document.getElementById('chatBlockBtn');
  var u = (window.ChatManager && ChatManager.currentChatUser);
  if (!btn || !u) return;
  var blocked = await isBlocked(_otherId(u));
  btn.textContent = blocked ? 'Unblock' : 'Block';
  btn.style.background = blocked ? '#D32F2F' : '#333';
  var inp = document.getElementById('chatInput');
  if (inp) { inp.disabled = blocked; inp.placeholder = blocked ? 'You blocked this user - Unblock to chat' : inp.placeholder; }
}
async function toggleBlockUser() {
  var u = (window.ChatManager && ChatManager.currentChatUser); if (!u) return;
  var db = getDB(); if (!db) return;
  var blocked = await isBlocked(_otherId(u));
  if (blocked) { await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).remove(); showToast('✅ Unblocked ' + u.name); }
  else { if (!confirm('Block ' + u.name + '?')) return; await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).set({ blockedId: _otherId(u), blockedName: u.name, ts: Date.now() }); showToast('🚫 Blocked ' + u.name); }
  updateBlockUI();
}
window.toggleBlockUser = toggleBlockUser;

// ---------- Call events ----------
function formatCallTime(s) { s = Math.floor(s || 0); if (s < 60) return s + ' sec'; return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
var _recordedCallEvents = new Set();
function recordCallEvent(toUser, type, status, seconds, callerId) {
  if (!myProfile || !toUser || !toUser.id) return;
  var callId = window._activeCallIdForEvent || _currentCallId || 'unknown';
  var key = callId + '_' + status + '_' + _otherId(toUser);
  if (_recordedCallEvents.has(key)) return;
  _recordedCallEvents.add(key);
  if (_recordedCallEvents.size > 50) { var f = _recordedCallEvents.values().next().value; _recordedCallEvents.delete(f); }
  if (window._lastCallEventKey === callId + '_' + status) return;
  window._lastCallEventKey = callId + '_' + status;
  var caller = callerId || _myId();
  var isOutgoing = (String(caller) === String(_myId()));
  var labels = {
    missed: isOutgoing ? 'You called ' + (toUser.name || '') + ' • No answer' : 'Missed ' + (type === 'video' ? 'Video' : 'Voice') + ' call from ' + (toUser.name || ''),
    rejected: isOutgoing ? (type === 'video' ? 'Video' : 'Voice') + ' call declined by ' + (toUser.name || '') : 'You declined ' + (type === 'video' ? 'Video' : 'Voice') + ' call from ' + (toUser.name || ''),
    insufficient: '⚠️ Call ended - Insufficient coins (<50)',
    ended: '✅ Call ended • ' + (type === 'video' ? 'Video' : 'Voice') + ' • ' + formatCallTime(seconds || 0),
    cancelled: isOutgoing ? 'You called ' + (toUser.name || '') + ' • No answer' : 'Missed ' + (type === 'video' ? 'Video' : 'Voice') + ' call from ' + (toUser.name || '')
  };
  var text = labels[status] || labels.missed;
  var entry = { fromId: caller, fromName: isOutgoing ? myProfile.name : toUser.name, fromAvatar: isOutgoing ? (myProfile.avatar || '') : toUser.avatar || '', toId: isOutgoing ? _otherId(toUser) : _myId(), toName: isOutgoing ? toUser.name : myProfile.name, type: type || 'voice', status: status || 'missed', seconds: seconds || 0, text: text, ts: Date.now(), callId: callId, callerId: caller };
  try {
    if (window.PatanishaDB) {
      window.PatanishaDB.ref('missedCalls/' + _safeFbId(_otherId(toUser))).push(entry);
      var chatId = getChatId(_myId(), _otherId(toUser));
      var msgKey = (callId + '_' + status).replace(/[.$#\[\]\/]/g, '_');
      var allIds = (typeof _allChatIds === 'function') ? _allChatIds(toUser) : [chatId];
      allIds.forEach(function(cid) {
        window.PatanishaDB.ref('chats/' + cid + '/messages/' + msgKey).set({ fromId: caller, from: 'System', toId: isOutgoing ? _otherId(toUser) : _myId(), text: text, type: 'call-event', callType: type, callStatus: status, seconds: seconds || 0, ts: Date.now(), time: new Date().toLocaleTimeString(), callId: callId, callerId: caller }).catch(function() {});
        window.PatanishaDB.ref('chats/' + cid + '/meta').update({ lastMsg: text, lastTs: Date.now() }).catch(function() {});
      });
      if (status === 'missed' && isOutgoing) _bumpUnread(chatId, toUser, text);
    }
  } catch (e) {}
  try {
    var k = 'patanisha_missed_' + _otherId(toUser);
    var arr = JSON.parse(localStorage.getItem(k) || '[]');
    if (!arr.find(function(x) { return x.callId === callId && x.status === status; })) { arr.unshift(entry); localStorage.setItem(k, JSON.stringify(arr.slice(0, 30))); }
  } catch (e) {}
  try {
    if (window.ChatManager && ChatManager.currentChatUser && (String(_otherId(ChatManager.currentChatUser)) === String(_otherId(toUser)))) {
      var sysMsg = { fromId: caller, from: 'System', toId: isOutgoing ? _otherId(toUser) : _myId(), text: text, type: 'call-event', callType: type, callStatus: status, seconds: seconds || 0, ts: Date.now(), time: new Date().toLocaleTimeString(), callId: callId, callerId: caller };
      ChatManager._msgs = (ChatManager._msgs || []).concat([sysMsg]);
      if (ChatManager.currentChatId) saveCachedMsgs(ChatManager.currentChatId, ChatManager._msgs);
      ChatManager.renderMessages(ChatManager._msgs);
    }
  } catch (e) {}
}
function recordMissedCall(toUser, type) { return recordCallEvent(toUser, type, 'missed', 0, _myId()); }
function getMissedCalls() { if (!myProfile) return []; try { return JSON.parse(localStorage.getItem('patanisha_missed_' + _myId()) || '[]'); } catch (e) { return []; } }
function clearMissedCalls() {
  if (!myProfile) return;
  try { localStorage.removeItem('patanisha_missed_' + _myId()); } catch (e) {}
  try { if (window.PatanishaDB) window.PatanishaDB.ref('missedCalls/' + _safeFbId(_myId())).remove(); } catch (e) {}
}
function callEventIcon(e) {
  if (e.status === 'rejected' || e.callStatus === 'rejected') return '📵';
  if (e.status === 'insufficient' || e.callStatus === 'insufficient') return '⚠️';
  if (e.status === 'ended' || e.callStatus === 'ended') return '✅';
  return (e.type === 'video' || e.callType === 'video') ? '📹' : '📞';
}
function callEventTitle(e) {
  if (e.status === 'rejected' || e.callStatus === 'rejected') return 'Rejected';
  if (e.status === 'insufficient' || e.callStatus === 'insufficient') return 'Insufficient Coins';
  if (e.status === 'ended' || e.callStatus === 'ended') return 'Call Ended';
  return 'Missed ' + (e.type === 'video' || e.callType === 'video' ? 'Video' : 'Voice') + ' Call';
}
function showMissedCallsPopup(list) {
  if (!list || !list.length) return;
  if (document.getElementById('missedPopup')) return;
  var seen = new Set(), cleaned = [];
  list.forEach(function(m) {
    if (!m) return;
    var dk = (m.callId || '') + '_' + (m.status || m.callStatus || '');
    if (m.callId && seen.has(dk)) return;
    if (m.callId) seen.add(dk);
    cleaned.push(m);
  });
  cleaned.sort(function(a, b) { return (b.ts || 0) - (a.ts || 0); });
  var show = cleaned.slice(0, 5);
  if (!show.length) return;
  var html = show.map(function(m, i) {
    var when = new Date(m.ts || Date.now()).toLocaleString();
    return '<div style="display:flex;gap:10px;align-items:center;background:#fff;padding:12px;border-radius:12px;margin-bottom:8px"><div style="font-size:28px">' + callEventIcon(m) + '</div><div style="flex:1;min-width:0"><b style="display:block">' + callEventIcon(m) + ' ' + callEventTitle(m) + ' - ' + (m.type === 'video' ? 'Video' : 'Voice') + '</b><span style="font-size:13px;color:#333">' + String(m.text || '').replace(/</g, '&lt;') + '</span><br><span style="font-size:12px;color:#888">' + when + '</span></div><button onclick="callBackMissed(' + i + ')" style="background:#25D366;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:800;cursor:pointer;white-space:nowrap">Call Back</button></div>';
  }).join('');
  var div = document.createElement('div');
  div.id = 'missedPopup';
  div.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
  div.innerHTML = '<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><b style="font-size:19px">📞 Call Log (' + show.length + ')</b><button onclick="closeMissedPopup()" style="border:none;background:none;font-size:28px;cursor:pointer">×</button></div>' + html + '<button onclick="closeMissedPopup()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;cursor:pointer;margin-top:4px">Dismiss</button></div>';
  document.body.appendChild(div);
  window._missedList = show;
}
function closeMissedPopup() { var el = document.getElementById('missedPopup'); if (el) el.remove(); clearMissedCalls(); }
function callBackMissed(i) {
  var m = (window._missedList || [])[i]; if (!m) return;
  closeMissedPopup();
  if (window.ChatManager) {
    var otherId = (String(m.fromId) === String(_myId())) ? m.toId : m.fromId;
    var otherName = (String(m.fromId) === String(_myId())) ? m.toName : m.fromName;
    var all = ChatManager.getChatUsers ? ChatManager.getChatUsers() : [];
    var u = all.find(function(x) { return String(_otherId(x)) === String(otherId); }) || { id: otherId, name: otherName, avatar: m.fromAvatar || '' };
    ChatManager.openChat(u);
    setTimeout(function() { if (m.type === 'video') ChatManager.startVideoCall(u); else ChatManager.startVoiceCall(u); }, 600);
  }
}
function checkMissedCalls() {
  if (!myProfile) return;
  if (window.PatanishaDB) {
    try {
      window.PatanishaDB.ref('missedCalls/' + _safeFbId(_myId())).once('value').then(function(s) {
        var list = []; s.forEach(function(c) { list.push(c.val()); });
        list.sort(function(a, b) { return (b.ts || 0) - (a.ts || 0); });
        if (list.length) { showMissedCallsPopup(list); return; }
        var local = getMissedCalls(); if (local.length) showMissedCallsPopup(local);
      }).catch(function() { var l = getMissedCalls(); if (l.length) showMissedCallsPopup(l); });
      return;
    } catch (e) {}
  }
  var local2 = getMissedCalls(); if (local2.length) showMissedCallsPopup(local2);
}

// ---------- Users / Follow / Unread ----------
function getMaleChatUsers() {
  var list = [];
  try { list = JSON.parse(localStorage.getItem('patanisha_allAccounts') || '[]'); } catch (e) { list = []; }
  if (list.length === 0) { try { list = JSON.parse(localStorage.getItem('patanishaUsers') || '[]'); } catch (e) {} }
  try {
    var pu = (typeof users !== 'undefined' ? users : []);
    pu.forEach(function(x) { if (x && !list.find(function(y) { return String(_otherId(y)) === String(_otherId(x)); })) list.push(x); });
  } catch (e) {}
  try { getTalkedTo().forEach(function(t) { if (!list.find(function(x) { return String(_otherId(x)) === String(_otherId(t)); })) list.push(t); }); } catch (e) {}
  try { (window.ChatManager && window.ChatManager._firebaseChatUsers || []).forEach(function(t) { if (!list.find(function(x) { return String(_otherId(x)) === String(_otherId(t)); })) list.push(t); }); } catch (e) {}
  if (list.length === 0) _fetchUsersFromFirebase().then(function(u) { if (u.length && typeof showPage === 'function') { try { showPage('home'); } catch (e) {} } });
  return list.filter(function(u) {
    if (!u || !u.id) return false;
    if (getTalkedTo().find(function(x) { return String(_otherId(x)) === String(_otherId(u)); })) return true;
    try { if ((window.ChatManager && window.ChatManager._firebaseChatUsers || []).find(function(x) { return String(_otherId(x)) === String(_otherId(u)); })) return true; } catch (e) {}
    if (u.gender && u.gender.toLowerCase().trim() !== 'female') return false;
    if (typeof myProfile !== 'undefined' && myProfile) {
      if (u.email && myProfile.email && u.email.toLowerCase() === myProfile.email.toLowerCase()) return false;
      if (u.id && _myId() && String(_otherId(u)) === String(_myId())) return false;
    }
    return true;
  });
}
async function updateChatFollowUI() {
  var btn = document.getElementById('chatFollowBtn');
  var u = (window.ChatManager && ChatManager.currentChatUser);
  if (!btn || !u || !myProfile) return;
  var db = getDB(); if (!db) return;
  try {
    var s = await db.ref('follows/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).once('value');
    var isF = !!s.val();
    btn.textContent = isF ? '✓ Following' : '+ Follow';
    btn.style.background = isF ? '#666' : '#2196F3';
  } catch (e) {}
}
async function toggleFollowInChat() {
  var u = (window.ChatManager && ChatManager.currentChatUser); if (!u) return;
  if (typeof toggleFollow === 'function') { await toggleFollow(u); updateChatFollowUI(); return; }
  if (typeof showToast !== 'undefined') showToast('Reload page - social.js missing');
}
async function sendFriendRequestInChat() {
  var u = (window.ChatManager && ChatManager.currentChatUser); if (!u) return;
  if (typeof sendFriendRequest === 'function') { sendFriendRequest(u); return; }
}
function getLastReadTs(id) { try { return Number(localStorage.getItem('patanisha_read_' + id) || 0); } catch (e) { return 0; } }
function setLastReadTs(id) { try { localStorage.setItem('patanisha_read_' + id, String(Date.now())); } catch (e) {} }
async function loadUnreadCounts(list) {
  var db = getDB(); if (!db || !myProfile || !list) return list;
  for (var i = 0; i < list.length; i++) {
    var u = list[i];
    try {
      var allIds = (typeof _allChatIds === 'function') ? _allChatIds(u) : [getChatId(_myId(), _otherId(u))];
      var chatId = allIds[0];
      var meta = null;
      for (var ci = 0; ci < allIds.length; ci++) {
        var snap = await db.ref('chats/' + allIds[ci] + '/meta').once('value');
        var m = snap.val() || null;
        if (m && (!meta || (m.lastTs || 0) > (meta.lastTs || 0))) meta = m;
      }
      meta = meta || {};
      var c = meta['unread_' + _myId()];
      if (c == null) c = meta['unread_' + _myRawId()];
      if (c != null) { u.unread = Number(c) || 0; }
      else {
        var cnt = 0;
        for (var cj = 0; cj < allIds.length; cj++) {
          var s2 = await db.ref('chats/' + allIds[cj] + '/messages').once('value');
          s2.forEach(function(ch) {
            var mm = ch.val() || {};
            var fromOther = mm.fromId && String(mm.fromId) !== String(_myId()) && String(mm.fromId) !== String(_myRawId());
            var toMe = !mm.toId || String(mm.toId) === String(_myId()) || String(mm.toId) === String(_myRawId());
            if (fromOther && toMe && mm.status !== 'read' && mm.type !== 'call-event') cnt++;
          });
        }
        u.unread = cnt;
        try { db.ref('chats/' + chatId + '/meta/unread_' + _myId()).set(cnt).catch(function() {}); } catch (e) {}
      }
      if (meta.lastMsg) u.lastMsg = meta.lastMsg;
      if (meta.lastTs) u.lastTs = meta.lastTs;
    } catch (e) { u.unread = u.unread || 0; }
  }
  return list;
}

// ---------- Calls ----------
var _peerConn = null, _localStream = null, _currentCallId = null, _currentCallType = 'voice', _isMuted = false, _callListening = false, _callTimer = null, _callSeconds = 0;
var _ringtoneTimer = null, _ringCtx = null, _callConnected = false, _callAnswered = false, _callEventRecorded = false, _billingStarted = false, _callBilledCoins = 0, _currentCallOther = null, _callStatusListener = null, _incomingPollTimer = null;
function _callDB() { return getDB(); }
function _playRingtone() {
  try {
    if (_ringCtx) return;
    _ringCtx = new (window.AudioContext || window.webkitAudioContext)();
    var i = 0;
    _ringtoneTimer = setInterval(function() {
      if (i % 2 === 0) {
        try { var o = _ringCtx.createOscillator(), g = _ringCtx.createGain(); o.connect(g); g.connect(_ringCtx.destination); o.frequency.value = 880; g.gain.value = 0.15; o.start(); o.stop(_ringCtx.currentTime + 0.4); } catch (e) {}
      }
      i++;
    }, 800);
  } catch (e) {}
}
function _stopRingtone() {
  try { if (_ringtoneTimer) clearInterval(_ringtoneTimer); } catch (e) {}
  _ringtoneTimer = null;
  try { if (_ringCtx) _ringCtx.close(); } catch (e) {}
  _ringCtx = null;
}
function _hdConstraints(t) {
  return { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: t === 'video' ? { width: { ideal: 1280, max: 1920 }, height: { ideal: 720, max: 1080 }, frameRate: { ideal: 30, max: 30 }, facingMode: 'user' } : false };
}
function _applyHDBitrate() {
  try {
    _peerConn.getSenders().forEach(function(s) {
      if (s.track && s.track.kind === 'video') {
        var p = s.getParameters();
        if (!p.encodings) p.encodings = [{}];
        p.encodings[0].maxBitrate = 2500000; p.encodings[0].maxFramerate = 30; p.degradationPreference = 'maintain-resolution';
        s.setParameters(p).catch(function() {});
      }
    });
  } catch (e) {}
}
function _showCallUI(user, status, isIncoming) {
  _stopRingtone(); _playRingtone();
  document.querySelectorAll('#callScreen').forEach(function(el) { el.remove(); });
  var cs = document.createElement('div');
  cs.id = 'callScreen';
  cs.style.cssText = 'position:fixed;inset:0;background:#000;z-index:999999;display:flex;flex-direction:column;color:#fff;overflow:hidden';
  document.body.appendChild(cs);
  cs.innerHTML = '<video id="remoteVideo" autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;display:none"></video>' +
    '<div style="position:absolute;top:0;left:0;right:0;padding:18px;text-align:center;z-index:3;background:linear-gradient(to bottom,rgba(0,0,0,0.7),transparent)">' +
    '<img src="' + getAvatarUrl(user) + '" onerror="this.onerror=null;this.src=\'https://via.placeholder.com/80\'" style="width:80px;height:80px;border-radius:50%;border:3px solid #25D366;object-fit:cover;margin:0 auto">' +
    '<div style="font-size:22px;font-weight:700;margin-top:8px">' + getDisplayName(user) + '</div>' +
    '<div id="callStatusText" style="color:#fff;font-size:15px;margin-top:4px">' + status + '</div>' +
    '<div id="callCoinText" style="color:#F59E0B;font-size:15px;font-weight:800;margin-top:4px">Balance: ' + (myProfile ? myProfile.coins || 0 : 0) + ' 🪙 • This call: -0 coins • 0 sec</div></div>' +
    '<video id="localVideo" autoplay muted playsinline style="position:absolute;bottom:110px;right:14px;width:120px;height:170px;object-fit:cover;border-radius:14px;border:2px solid #fff;display:none;z-index:4;background:#222"></video>' +
    '<div style="position:absolute;bottom:0;left:0;right:0;padding:18px;display:flex;gap:16px;justify-content:center;z-index:5;background:linear-gradient(to top,rgba(0,0,0,0.8),transparent)">' +
    (isIncoming ? '<button onclick="ChatManager.acceptCall()" style="width:70px;height:70px;background:green;border:none;border-radius:50%;font-size:30px;cursor:pointer">📞</button>' : '') +
    '<button onclick="ChatManager.toggleMute()" style="width:60px;height:60px;background:#333;color:#fff;border:none;border-radius:50%;font-size:20px;cursor:pointer">🎤</button>' +
    '<button onclick="ChatManager.endCall()" style="width:70px;height:70px;background:red;border:none;border-radius:50%;font-size:30px;cursor:pointer">📵</button></div>' +
    '<div style="position:absolute;bottom:96px;left:0;right:0;text-align:center;font-size:12px;color:#ccc;z-index:4">You pay • Voice 50/min • Video 100/min • Auto-cut if &lt;50 coins</div>';
  cs.style.display = 'flex';
}
function _cleanupCall() {
  _stopRingtone();
  if (_callTimer) { clearInterval(_callTimer); _callTimer = null; }
  if (_peerConn) { try { _peerConn.close(); } catch (e) {} _peerConn = null; }
  if (_localStream) { try { _localStream.getTracks().forEach(function(t) { t.stop(); }); } catch (e) {} _localStream = null; }
  if (_callStatusListener && _currentCallId) { try { getDB().ref('calls/' + _currentCallId + '/status').off('value', _callStatusListener); } catch (e) {} }
  _callStatusListener = null;
  document.querySelectorAll('#callScreen').forEach(function(el) { el.style.display = 'none'; el.remove(); });
  window._activeCallIdForEvent = _currentCallId;
  _currentCallId = null; _callConnected = false; _callAnswered = false; _billingStarted = false; _currentCallOther = null; _callBilledCoins = 0;
}
function _startCallBilling() {
  if (_billingStarted) return;
  _billingStarted = true; _callSeconds = 0; _callBilledCoins = 0;
  if (_callTimer) clearInterval(_callTimer);
  _callTimer = setInterval(function() {
    _callSeconds++;
    var rate = (_currentCallType === 'video') ? 100 : 50;
    var shouldBe = Math.ceil(_callSeconds * rate / 60);
    var delta = shouldBe - _callBilledCoins;
    if (delta > 0) {
      _callBilledCoins = shouldBe;
      myProfile.coins = Math.max(0, (myProfile.coins || 0) - delta);
      saveMyProfileMale();
      try { var db = getDB(); if (db) db.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(function(cur) { return Math.max(0, Number(cur || 0) - delta); }); } catch (e) {}
      var el = document.getElementById('meCoins'); if (el) el.innerText = myProfile.coins;
      var hc = document.getElementById('chatHeaderCoins'); if (hc) hc.textContent = '🪙 ' + (myProfile.coins || 0);
    }
    var ct = document.getElementById('callCoinText');
    if (ct) ct.textContent = 'Balance: ' + (myProfile.coins || 0) + ' 🪙 • This call: -' + _callBilledCoins + ' coins • ' + formatCallTime(_callSeconds);
    if ((myProfile.coins || 0) < 50 && _callConnected) { if (typeof showToast !== 'undefined') showToast('⚠️ Coins below 50 - call ending'); ChatManager.endCall(); }
  }, 1000);
}
async function _settleCallBilling(otherUser, type, seconds) {
  try {
    if (!_currentCallId || !seconds || seconds < 1) return 0;
    var db = getDB(); if (!db) return 0;
    var rate = (type === 'video') ? 100 : 50;
    var amount = Math.ceil(seconds * rate / 60);
    var snap = await db.ref('calls/' + _currentCallId + '/billing').once('value');
    if (snap.val() && snap.val().settled) return 0;
    await db.ref('calls/' + _currentCallId + '/billing').set({ settled: true, seconds: seconds, amount: amount, type: type, ts: Date.now() });
    var already = _callBilledCoins || 0;
    var remainder = Math.max(0, amount - already);
    if (remainder > 0) {
      await db.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(function(cur) { cur = Number(cur || 0); if (cur < remainder) remainder = cur; return cur - remainder; });
      myProfile.coins = Math.max(0, (myProfile.coins || 0) - remainder);
    }
    var total = already + remainder;
    saveMyProfileMale();
    if (otherUser && _otherId(otherUser)) {
      var oid = _otherId(otherUser);
      await db.ref('users/' + _safeFbId(oid) + '/coins').transaction(function(c) { return (Number(c) || 0) + total; });
      await db.ref('users/' + _safeFbId(oid) + '/earnings').transaction(function(c) { return (Number(c) || 0) + total; });
      await db.ref('earnings/' + _safeFbId(oid)).push({ amount: total, reason: (type === 'video' ? 'Video' : 'Voice') + ' Call - ' + seconds + ' sec', fromId: _myId(), fromName: myProfile.name || '', ts: Date.now() });
      await db.ref('coinHistory/' + _safeFbId(oid)).push({ amount: total, reason: (type === 'video' ? 'Video' : 'Voice') + ' Call - ' + seconds + ' sec', fromId: _myId(), fromName: myProfile.name || '', ts: Date.now() });
    }
    if (typeof showToast !== 'undefined' && total > 0) showToast('Call settled: -' + total + ' coins (' + seconds + ' sec)');
    return total;
  } catch (e) { return 0; }
}
window._settleCallBilling = _settleCallBilling;
function _attachCallStatusListener(user, type) {
  var db = _callDB(); if (!db || !_currentCallId) return;
  if (_callStatusListener) { try { db.ref('calls/' + _currentCallId + '/status').off('value', _callStatusListener); } catch (e) {} }
  _callStatusListener = function(snap) {
    if (snap.val() === 'ended') {
      (async function() {
        if ((_callConnected || _callAnswered) && _callSeconds > 0) await _settleCallBilling(_currentCallOther || user, type || _currentCallType || 'voice', _callSeconds);
        _cleanupCall();
      })();
    }
    if (snap.val() === 'missed' && !_callAnswered) _cleanupCall();
  };
  db.ref('calls/' + _currentCallId + '/status').on('value', _callStatusListener);
}
function _showGlobalIncomingCall(call, callId) {
  if (document.getElementById('callScreen')) return;
  try { if (typeof showTopPopup === 'function') showTopPopup('📞 ' + (call.fromName || 'Someone') + ' is calling you - TAP TO ANSWER', '#2196F3'); } catch (e) {}
  try {
    _currentCallId = callId; window._activeCallIdForEvent = callId;
    _currentCallType = call.type || 'voice'; _callConnected = false; _callAnswered = false;
    _currentCallOther = { id: call.from, name: call.fromName || 'Someone', avatar: call.fromAvatar || '' };
    _showCallUI({ name: call.fromName || 'Someone', avatar: call.fromAvatar || '' }, call.type === 'video' ? '📹 Incoming Video Call...' : '📞 Incoming Voice Call...', true);
    _attachCallStatusListener(_currentCallOther, call.type);
  } catch (e) {}
}
window._showGlobalIncomingCall = _showGlobalIncomingCall;
function _startGlobalCallWatcher() {
  try {
    var db = getDB(); if (!db || !myProfile || !_myId()) { setTimeout(_startGlobalCallWatcher, 2000); return; }
    if (window._globalCallWatcherOn) return;
    window._globalCallWatcherOn = true;
    db.ref('calls').on('child_added', function(snap) {
      var call = snap.val() || {}; if (call.status !== 'ringing') return;
      var myIds = [_myId(), _myRawId(), myProfile.displayId].filter(Boolean);
      var toIds = [call.to, call.toDisplayId].filter(Boolean);
      var fromIds = [call.from, call.fromDisplayId].filter(Boolean);
      if (fromIds.some(function(x) { return myIds.indexOf(x) >= 0; })) return;
      if (!toIds.some(function(x) { return myIds.indexOf(x) >= 0; })) return;
      if (document.getElementById('callScreen')) return;
      _showGlobalIncomingCall(call, snap.key);
    });
    setInterval(function() {
      if (document.getElementById('callScreen')) return;
      if (!myProfile || !_myId()) return;
      db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(function(s) {
        s.forEach(function(c) {
          var call = c.val() || {};
          var myIds2 = [_myId(), _myRawId(), myProfile.displayId].filter(Boolean);
          var toIds2 = [call.to, call.toDisplayId].filter(Boolean);
          if (toIds2.some(function(x) { return myIds2.indexOf(x) >= 0; })) _showGlobalIncomingCall(call, c.key);
        });
      }).catch(function() {});
    }, 3000);
  } catch (e) { setTimeout(_startGlobalCallWatcher, 2000); }
}
window._startGlobalCallWatcher = _startGlobalCallWatcher;

async function _startRealCall(user, type) {
  if (!user || !_otherId(user)) { if (typeof showToast !== 'undefined') showToast('Select a person first'); return false; }
  if ((myProfile.coins || 0) < 50) { if (typeof showToast !== 'undefined') showToast('⚠️ You need at least 50 coins to call'); return false; }
  _currentCallType = type; _isMuted = false; _callConnected = false; _callAnswered = false; _callEventRecorded = false; _billingStarted = false;
  window._lastCallEventKey = null;
  var db = _callDB(); if (!db) { if (typeof showToast !== 'undefined') showToast('Firebase not loaded'); return false; }
  _currentCallId = getChatId(_myId(), _otherId(user)) + '_' + Date.now();
  window._activeCallIdForEvent = _currentCallId;
  _currentCallOther = { id: _otherId(user), name: user.name || '', avatar: user.avatar || '' };
  _showCallUI(user, type === 'video' ? '📹 Video Calling...' : '📞 Voice Calling...', false);
  try {
    _localStream = await navigator.mediaDevices.getUserMedia(_hdConstraints(type));
    if (type === 'video') {
      var lv = document.getElementById('localVideo'); if (lv) { lv.srcObject = _localStream; lv.style.display = 'block'; }
      var rv = document.getElementById('remoteVideo'); if (rv) rv.style.display = 'block';
    }
  } catch (e) { if (typeof showToast !== 'undefined') showToast('Allow Microphone / Camera to call'); _cleanupCall(); return false; }
  _peerConn = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  _localStream.getTracks().forEach(function(t) { _peerConn.addTrack(t, _localStream); });
  _applyHDBitrate();
  _peerConn.ontrack = function(e) {
    _stopRingtone(); _callConnected = true; _callAnswered = true;
    var rv = document.getElementById('remoteVideo'); if (rv) { rv.srcObject = e.streams[0]; rv.style.display = 'block'; }
    var st = document.getElementById('callStatusText'); if (st) st.textContent = '✅ Connected';
    _startCallBilling();
  };
  _peerConn.onicecandidate = function(e) { if (e.candidate) db.ref('calls/' + _currentCallId + '/callerCandidates').push(e.candidate.toJSON()); };
  var offer = await _peerConn.createOffer();
  await _peerConn.setLocalDescription(offer);
  await db.ref('calls/' + _currentCallId).set({ from: _myId(), fromDisplayId: myProfile.displayId || _myId(), to: _otherId(user), toDisplayId: user.displayId || _otherId(user), fromName: myProfile.name, fromAvatar: myProfile.avatar || '', type: type, offer: { type: offer.type, sdp: offer.sdp }, status: 'ringing', createdAt: Date.now() });
  _attachCallStatusListener(user, type);
  var tid = _currentCallId;
  setTimeout(async function() {
    if (tid !== window._activeCallIdForEvent) return;
    try {
      var s = await db.ref('calls/' + tid + '/status').once('value');
      if (s.val() === 'ringing' && !_callAnswered && !_callConnected) {
        await db.ref('calls/' + tid + '/status').set('missed');
        window._activeCallIdForEvent = tid;
        if (typeof recordCallEvent === 'function') recordCallEvent(user, type, 'missed', 0, _myId());
        if (typeof showToast !== 'undefined') showToast('No answer - Missed call left 📞');
        _cleanupCall();
      }
    } catch (e) {}
  }, 60000);
  db.ref('calls/' + _currentCallId + '/answer').on('value', async function(snap) {
    var ans = snap.val(); if (!ans || !_peerConn || _peerConn.signalingState !== 'have-local-offer') return;
    try { _stopRingtone(); _callConnected = true; _callAnswered = true; await _peerConn.setRemoteDescription(new RTCSessionDescription(ans)); var st = document.getElementById('callStatusText'); if (st) st.textContent = '✅ Connected'; _startCallBilling(); } catch (e) {}
  });
  db.ref('calls/' + _currentCallId + '/calleeCandidates').on('child_added', function(snap) { if (_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(snap.val())).catch(function() {}); });
  return true;
}
function _handleIncomingCall(snap) {
  var call = snap.val(); if (!call || call.status !== 'ringing') return;
  var old = document.getElementById('callScreen');
  if (old && !_currentCallId) old.remove(); else if (old) return;
  var myIds = [_myId(), _myRawId(), myProfile.displayId].filter(Boolean);
  var fromIds = [call.from, call.fromDisplayId].filter(Boolean);
  if (fromIds.some(function(x) { return myIds.indexOf(x) >= 0; })) return;
  var toIds = [call.to, call.toDisplayId].filter(Boolean);
  if (!toIds.some(function(x) { return myIds.indexOf(x) >= 0; })) return;
  if ((myProfile.coins || 0) < 50) {
    getDB().ref('calls/' + snap.key + '/status').set('ended').catch(function() {});
    getDB().ref('calls/' + snap.key + '/rejectReason').set('insufficient_coins').catch(function() {});
    window._activeCallIdForEvent = snap.key;
    recordCallEvent({ id: call.from, name: call.fromName, avatar: call.fromAvatar }, call.type || 'voice', 'insufficient', 0, call.from);
    if (typeof showToast !== 'undefined') showToast('⚠️ Missed call - you have <50 coins, top up');
    return;
  }
  _currentCallId = snap.key; window._activeCallIdForEvent = snap.key;
  _currentCallType = call.type; _callConnected = false; _callAnswered = false; _callEventRecorded = false;
  window._lastCallEventKey = null;
  _currentCallOther = { id: call.from, name: call.fromName || 'Someone', avatar: call.fromAvatar || '' };
  _showCallUI({ name: call.fromName || 'Someone', avatar: call.fromAvatar || '' }, call.type === 'video' ? '📹 Incoming Video Call...' : '📞 Incoming Voice Call...', true);
  _attachCallStatusListener(_currentCallOther, call.type);
}
window._handleIncomingCall = _handleIncomingCall;
function _listenForIncomingCalls() {
  try {
    var db = _callDB();
    if (!db || typeof myProfile === 'undefined' || !myProfile || !_myId()) { setTimeout(function() { _callListening = false; _listenForIncomingCalls(); }, 2000); return; }
    if (_callListening) return;
    _callListening = true;
    try {
      db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(function(s) { s.forEach(function(c) { _handleIncomingCall(c); }); }).catch(function() {});
      db.ref('calls').on('child_added', function(snap) { _handleIncomingCall(snap); });
      if (_incomingPollTimer) clearInterval(_incomingPollTimer);
      _incomingPollTimer = setInterval(function() {
        if (document.getElementById('callScreen')) return;
        if (!myProfile || !_myId()) return;
        db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(function(s) { s.forEach(function(c) { _handleIncomingCall(c); }); }).catch(function() {});
      }, 5000);
    } catch (e) { _callListening = false; }
  } catch (e) { _callListening = false; }
}

// ---------- Video autocrop ----------
async function autoCropVideo(file) {
  return new Promise(function(resolve) {
    try {
      var url = URL.createObjectURL(file);
      var v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
      v.onloadedmetadata = function() {
        try {
          var dur = v.duration || 0;
          if (dur > 10 && typeof showToast !== 'undefined') showToast('✂️ Video ' + Math.round(dur) + 's - autocropping to 10s');
          var ow = v.videoWidth || 640, oh = v.videoHeight || 360;
          var side = Math.min(ow, oh);
          var sx = (ow - side) / 2, sy = (oh - side) / 2;
          var outW = 360, outH = 360;
          var canvas = document.createElement('canvas'); canvas.width = outW; canvas.height = outH;
          var ctx = canvas.getContext('2d');
          var stream = canvas.captureStream(15);
          var mime = '';
          ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'].forEach(function(m) { if (!mime && window.MediaRecorder && MediaRecorder.isTypeSupported(m)) mime = m; });
          var rec;
          try { rec = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 400000 }) : new MediaRecorder(stream, { videoBitsPerSecond: 400000 }); } catch (e) { URL.revokeObjectURL(url); resolve(null); return; }
          var chunks = [];
          rec.ondataavailable = function(e) { if (e.data.size > 0) chunks.push(e.data); };
          rec.onstop = function() {
            URL.revokeObjectURL(url);
            var blob = new Blob(chunks, { type: rec.mimeType || 'video/webm' });
            if (!blob.size) { resolve(null); return; }
            var r = new FileReader(); r.onload = function(e) { resolve(e.target.result); }; r.readAsDataURL(blob);
          };
          var timer = setInterval(function() { try { ctx.drawImage(v, sx, sy, side, side, 0, 0, outW, outH); } catch (e) {} }, 66);
          v.currentTime = 0;
          v.play().then(function() {
            rec.start(250);
            setTimeout(function() { clearInterval(timer); try { if (rec.state === 'recording') rec.stop(); } catch (e) {} try { v.pause(); } catch (e) {} }, Math.min(dur, 10) * 1000 + 200);
          }).catch(function() { clearInterval(timer); URL.revokeObjectURL(url); resolve(null); });
        } catch (e) { URL.revokeObjectURL(url); resolve(null); }
      };
      v.onerror = function() { URL.revokeObjectURL(url); resolve(null); };
      setTimeout(function() { if (!v.videoWidth) resolve(null); }, 6000);
    } catch (e) { resolve(null); }
  });
}

window.openChatFromProfile = function(id) {
  try {
    ['profilePopup', 'userProfilePopup', 'viewProfilePopup'].forEach(function(pid) { var el = document.getElementById(pid); if (el) el.remove(); });
    document.querySelectorAll('[id*="ProfilePopup"], [id*="profilePopup"]').forEach(function(el) { el.remove(); });
  } catch (e) {}
  if (window.ChatManager && ChatManager.openChatById) ChatManager.openChatById(id);
  else if (window.ChatManager && ChatManager.openChat) {
    var u = (ChatManager.getChatUsers() || []).find(function(x) { return String(_otherId(x)) === String(id); });
    if (u) ChatManager.openChat(u);
    else if (typeof showToast !== 'undefined') showToast('❌ User not found - reload');
  }
};

// ============================================================
// ChatManager
// ============================================================
var ChatManager = {
  getChatUsers: function() { return getMaleChatUsers(); },
  _firebaseChatUsers: [],

  _renderInboxList: function(list) {
    var content = document.getElementById('inboxContent'); if (!content) return;
    this._inboxList = list;
    if (!list.length) {
      content.innerHTML = '<div style="text-align:center;padding:40px;color:#888">No chats yet<br><span style="font-size:12px">Ladies will message you here</span><br><br><button onclick="ChatManager.openInbox()" style="background:#2196F3;color:#fff;border:none;padding:10px 20px;border-radius:20px;font-weight:700;cursor:pointer">↻ Retry</button></div>';
      return;
    }
    list.sort(function(a, b) {
      var ua = Number(a.unread || 0), ub = Number(b.unread || 0);
      if (ub !== ua) return ub - ua;
      return (b.lastTs || 0) - (a.lastTs || 0);
    });
    content.innerHTML = list.map(function(u) {
      var unread = Number(u.unread || 0);
      var timeStr = u.lastTs ? new Date(u.lastTs).toLocaleDateString([], { month: 'numeric', day: 'numeric' }) + ' ' + new Date(u.lastTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      var badge = unread > 0 ? '<span style="display:flex;align-items:center;justify-content:center;min-width:24px;height:24px;padding:0 6px;background:#F44336;color:#fff;border-radius:12px;font-size:13px;font-weight:800;flex-shrink:0">' + (unread > 99 ? '99+' : unread) + '</span>' : '';
      var newTag = (unread > 0 && !u.everOpened) ? '<span style="background:#2196F3;color:#fff;font-size:10px;padding:2px 7px;border-radius:10px;font-weight:800;margin-right:6px;vertical-align:middle">NEW</span>' : '';
      return '<div onclick="ChatManager.openInboxChatById(\'' + String(_otherId(u)).replace(/\'/g, '') + '\')" style="display:flex;align-items:center;gap:12px;background:#161B22;padding:12px;border-radius:12px;margin-bottom:10px;cursor:pointer"><img src="' + getAvatarUrl(u) + '" onerror="this.onerror=null;this.src=\'https://via.placeholder.com/80\'" style="width:55px;height:55px;border-radius:50%;object-fit:cover;border:2px solid ' + (unread > 0 ? '#F44336' : '#2196F3') + '"><div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;color:#fff">' + newTag + getDisplayName(u) + ' ♀</b><span style="font-size:11px;color:#8B949E;white-space:nowrap;flex-shrink:0">' + timeStr + '</span></div><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-top:2px"><span style="font-size:12px;color:' + (unread > 0 ? '#fff' : '#8B949E') + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:' + (unread > 0 ? '700' : '400') + '">' + (u.lastMsg ? String(u.lastMsg).replace(/</g, '&lt;') : '📍 ' + (u.city || 'Ruiru')) + '</span>' + badge + '</div></div></div>';
    }).join('');
    try {
      var totalUnread = list.reduce(function(s, x) { return s + Number(x.unread || 0); }, 0);
      var navBadge = document.getElementById('chatNavBadge');
      if (navBadge) { navBadge.textContent = totalUnread > 0 ? (totalUnread > 99 ? '99+' : totalUnread) : ''; navBadge.style.display = totalUnread > 0 ? 'flex' : 'none'; }
    } catch (e) {}
  },

  openInbox: function() {
    try { history.pushState({ patanisha: 'inbox' }, ''); } catch (e) {}
    pruneOldChats();
    var old = document.getElementById('chatInboxPopup'); if (old) old.remove();
    var html = '<div id="chatInboxPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;overflow-y:auto;color:#fff"><div style="display:flex;align-items:center;gap:10px;padding:15px;background:#2196F3;position:sticky;top:0"><button onclick="ChatManager.closeInbox()" style="background:#fff;color:#000;border:none;padding:10px 15px;border-radius:10px;font-weight:700;cursor:pointer">← Back</button><h3 style="flex:1;margin:0;color:#fff">💬 Chats - Ladies</h3><button onclick="ChatManager.openInbox()" style="background:#fff;border:none;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer">↻</button></div><div id="inboxContent" style="padding:15px"></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
    var talked = getTalkedTo();
    var all = this.getChatUsers();
    var instant = talked.map(function(t) {
      var u = all.find(function(x) { return String(_otherId(x)) === String(_otherId(t)); }) || {};
      return { id: _otherId(t), name: t.name || u.name || 'User', avatar: u.avatar || t.avatar || 'https://via.placeholder.com/80', city: u.city || '', lastMsg: '', lastTs: t.lastTs || 0 };
    }).slice(0, INBOX_MAX);
    this._renderInboxList(instant);
    loadUnreadCounts(instant).then(function(updated) { ChatManager._renderInboxList(updated); });
    var db = getDB(); if (!db || !myProfile || !_myId()) return;
    db.ref('userInbox/' + _safeFbId(_myId())).once('value').then(function(s) {
      var fromInbox = [];
      s.forEach(function(c) { var v = c.val() || {}; if (v.id && String(v.id) !== String(_myId())) fromInbox.push({ id: _otherId(v), name: v.name || 'Lady', avatar: v.avatar || '', lastMsg: v.lastMsg || '', lastTs: v.lastTs || 0 }); });
      if (!fromInbox.length) return;
      ChatManager._firebaseChatUsers = fromInbox;
      var list = ChatManager._inboxList || [];
      fromInbox.forEach(function(f) {
        var u = all.find(function(x) { return String(_otherId(x)) === String(_otherId(f)); });
        if (u) { f.avatar = u.avatar || f.avatar; f.city = u.city || ''; f.name = u.name || f.name; }
        saveTalkedTo({ id: _otherId(f), name: f.name, avatar: f.avatar || '' });
        if (!list.find(function(x) { return String(_otherId(x)) === String(_otherId(f)); })) list.push(f);
        else { var ex = list.find(function(x) { return String(_otherId(x)) === String(_otherId(f)); }); ex.lastMsg = f.lastMsg || ex.lastMsg; ex.lastTs = Math.max(ex.lastTs || 0, f.lastTs || 0); }
      });
      list.sort(function(a, b) { return (b.lastTs || 0) - (a.lastTs || 0); });
      loadUnreadCounts(list.slice(0, INBOX_MAX)).then(function(updated) { ChatManager._renderInboxList(updated); });
    }).catch(function() {});
  },

  openInboxChat: function(idx) { var u = this._inboxList && this._inboxList[idx]; if (u) this.openChat(u); },
  openInboxChatById: function(id) {
    var list = this._inboxList || [];
    var u = list.find(function(x) { return String(_otherId(x)) === String(id); }) || this.getChatUsers().find(function(x) { return String(_otherId(x)) === String(id); });
    if (u) this.openChat(u);
    else _fetchUsersFromFirebase().then(function(users) {
      var uu = users.find(function(x) { return String(_otherId(x)) === String(id); });
      if (uu) ChatManager.openChat(uu);
      else if (typeof showToast !== 'undefined') showToast('❌ User not found - reload');
    });
  },
  openChatById: function(id) {
    var u = this.getChatUsers().find(function(x) { return String(_otherId(x)) === String(id); });
    if (u) this.openChat(u);
    else _fetchUsersFromFirebase().then(function(users) {
      var uu = users.find(function(x) { return String(_otherId(x)) === String(id); });
      if (uu) ChatManager.openChat(uu);
      else if (typeof showToast !== 'undefined') showToast('❌ User not found - reload');
    });
  },
  closeInbox: function() { var el = document.getElementById('chatInboxPopup'); if (el) el.remove(); if (typeof showPage === 'function') showPage('home'); },
  openChatByIndex: function(idx) { var u = this.getChatUsers()[idx]; if (u) this.openChat(u); },

  currentChatUser: null, currentChatId: null, _listener: null, _listeners: [], _msgs: [],

  openChat: async function(user) {
    try { _listenForIncomingCalls(); } catch (e) {}
    if (!user || !user.id) { if (typeof showToast !== 'undefined') showToast('❌ Could not open chat - reload page'); return; }
    if (typeof myProfile === 'undefined' || !myProfile || !_myId()) { if (typeof showToast !== 'undefined') showToast('❌ Please login / reload - profile not loaded'); return; }
    user.id = _otherId(user); user.displayId = _otherId(user);
    try {
      var all0 = (typeof _allChatIds === 'function') ? _allChatIds(user) : [getChatId(_myId(), _otherId(user))];
      all0.forEach(function(cid) { try { setLastReadTs(cid); _clearUnread(cid); } catch (e) {} });
    } catch (e) {}
    saveTalkedTo(user);
    if (typeof recordProfileVisit === 'function') { try { recordProfileVisit(user); } catch (e) {} }
    this.currentChatUser = user;
    var ib = document.getElementById('chatInboxPopup'); if (ib) ib.style.display = 'none';
    try { history.pushState({ patanisha: 'chat', id: user.id }, ''); } catch (e) {}
    var old = document.getElementById('chatPopup'); if (old) old.remove();
    if (this._listeners && this._listeners.length) {
      try { var db0 = getDB(); if (db0) this._listeners.forEach(function(L) { db0.ref('chats/' + L.cid + '/messages').off('value', L.fn); }); } catch (e) {}
      this._listeners = [];
    }
    this.currentChatId = getChatId(_myId(), _otherId(user));
    var cached = getCachedMsgs(this.currentChatId);
    this._msgs = cached;

    var emojiBtns = ['😊', '😂', '❤️', '😍', '👋', '🔥', '😘', '🥰', '😉', '👍', '🙏', '💋', '😢', '😎', '🎉', '💖', '🌹', '😇', '🤗', '😜'].map(function(e) { return '<button onclick="ChatManager.insertEmoji(\'' + e + '\')" style="background:none;border:none;font-size:26px;cursor:pointer;padding:4px">' + e + '</button>'; }).join('');
    var blocked = await isBlocked(_otherId(user));
    var blockedBy = await isBlockedByOther(_otherId(user));

    var html = '<div id="chatPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;display:flex;flex-direction:column;color:#fff;height:100dvh">' +
      '<div style="display:flex;align-items:center;gap:6px;padding:8px;background:#2196F3;flex-shrink:0;width:100%;box-sizing:border-box;overflow:hidden">' +
      '<button onclick="ChatManager.closeChat()" style="background:#fff;color:#000;border:none;padding:8px 10px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap;flex:0 0 auto">← Back</button>' +
      '<img src="' + getAvatarUrl(user) + '" onerror="this.onerror=null;this.src=\'https://via.placeholder.com/80\'" style="width:42px;height:42px;min-width:42px;border-radius:50%;object-fit:cover;border:2px solid #fff;flex:0 0 42px;background:#fff">' +
      '<div style="flex:1 1 auto;min-width:0;line-height:1.25"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;font-size:15px">' + getDisplayName(user).replace(/</g, '&lt;') + '</b><div style="font-size:11px;color:#E3F2FD;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">● Online • 1st msg FREE • Then 10 coins/msg</div><div id="chatHeaderCoins" style="font-size:12px;color:#FFD700;font-weight:800;white-space:nowrap">🪙 ' + (myProfile ? myProfile.coins || 0 : 0) + '</div></div>' +
      '<button id="chatFollowBtn" onclick="toggleFollowInChat()" style="background:#2196F3;color:#fff;border:1px solid #fff;padding:7px 8px;border-radius:18px;font-weight:800;font-size:11px;cursor:pointer;white-space:nowrap;flex:0 0 auto">+ Follow</button>' +
      '<button id="chatBlockBtn" onclick="toggleBlockUser()" style="background:' + (blocked ? '#D32F2F' : '#333') + ';color:#fff;border:1px solid #fff;padding:7px 8px;border-radius:18px;font-weight:800;font-size:11px;cursor:pointer;white-space:nowrap;flex:0 0 auto">' + (blocked ? 'Unblock' : 'Block') + '</button></div>' +
      ((blocked || blockedBy) ? '<div style="background:#D32F2F;color:#fff;text-align:center;padding:10px;font-size:13px;font-weight:700">' + (blocked ? '🚫 You blocked this user. Unblock to chat again.' : '🚫 This user blocked you.') + '</div>' : '') +
      '<div id="chatMessages" style="flex:1;min-height:0;overflow-y:auto;padding:15px 15px 10px;background:#0D1117"></div>' +
      '<div style="background:#161B22;border-top:1px solid #30363D;padding:8px 10px calc(8px + env(safe-area-inset-bottom));flex-shrink:0">' +
      '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px">' +
      '<button onclick="ChatManager.startVoiceMessage(ChatManager.currentChatUser.name)" style="width:42px;height:42px;flex-shrink:0;border:none;border-radius:50%;background:#21262D;font-size:20px;cursor:pointer;line-height:1">🎤</button>' +
      '<input id="chatInput" placeholder="' + (blocked || blockedBy ? 'Blocked' : 'Type message... 10 coins (1st FREE)') + '" ' + (blocked || blockedBy ? 'disabled' : '') + ' style="flex:1;min-width:0;padding:13px 16px;border-radius:25px;border:none;background:#21262D;color:#fff;font-size:15px;outline:none">' +
      '<button onclick="ChatManager.toggleEmojiPanel()" style="width:42px;height:42px;flex-shrink:0;border:none;border-radius:50%;background:none;font-size:26px;cursor:pointer;line-height:1">😊</button>' +
      '<button onclick="ChatManager.sendChatMessage()" style="width:42px;height:42px;flex-shrink:0;border:none;border-radius:50%;background:#2196F3;color:#fff;font-size:18px;cursor:pointer;line-height:1">✈️</button></div>' +
      '<div id="emojiPanel" style="display:none;flex-wrap:wrap;gap:8px;padding:8px 4px;border-top:1px solid #30363D"><div style="width:100%;display:flex;justify-content:space-between;align-items:center;padding:0 4px 4px"><b style="font-size:13px;color:#8B949E">Emojis</b><button onclick="ChatManager.closeEmojiPanel()" style="background:#21262D;border:none;padding:6px 14px;border-radius:20px;font-weight:700;cursor:pointer;color:#fff">← Back</button></div>' + emojiBtns + '</div>' +
      '<div style="display:flex;justify-content:space-around;align-items:center;padding:6px 2px 2px">' +
      '<button onclick="sendFriendRequestInChat()" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1">🤝</button>' +
      '<button onclick="ChatManager.startVoiceCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1">📞</button>' +
      '<button onclick="ChatManager.startVideoCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1">📹</button>' +
      '<button onclick="ChatManager.openGiftPanel(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1">🎁</button>' +
      '<button onclick="ChatManager.openGallery(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1">🖼️</button>' +
      '<button onclick="ChatManager.openCamera(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1">📷</button>' +
      '<button onclick="ChatManager.openVideoPicker(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1">🎬</button>' +
      '</div></div></div>' +
      '<input type="file" id="photoCameraInput_' + user.name + '" accept="image/*" capture="environment" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\'' + user.name + '\')">' +
      '<input type="file" id="photoGalleryInput_' + user.name + '" accept="image/*" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\'' + user.name + '\')">' +
      '<input type="file" id="videoGalleryInput_' + user.name + '" accept="video/*" style="display:none" onchange="ChatManager.handleVideoSelected(this.files[0],\'' + user.name + '\')">';

    document.body.insertAdjacentHTML('beforeend', html);
    this.enableChatProtection();
    this.startListening();
    this.markChatAsRead();
    updateChatFollowUI();
    updateBlockUI();
    var inp = document.getElementById('chatInput');
    if (inp) inp.addEventListener('keydown', function(e) { if (e.key === 'Enter') ChatManager.sendChatMessage(); });
  },

  markChatAsRead: function() {
    try {
      var db = getDB(); if (!db || !this.currentChatId) return;
      var all = (this.currentChatUser && typeof _allChatIds === 'function') ? _allChatIds(this.currentChatUser) : [this.currentChatId];
      all.forEach(function(cid) { try { db.ref('chats/' + cid + '/meta').update({ readByMale: Date.now(), readByMaleTs: Date.now() }).catch(function() {}); } catch (e) {} });
    } catch (e) {}
  },

  _chatProtected: false,
  enableChatProtection: function() {
    var box = document.getElementById('chatPopup');
    if (box) { box.style.webkitTouchCallout = 'none'; box.style.userSelect = 'none'; box.style.webkitUserSelect = 'none'; }
    if (this._chatProtected) return;
    this._chatProtected = true;
    document.addEventListener('contextmenu', function(e) { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
    document.addEventListener('copy', function(e) { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
    document.addEventListener('cut', function(e) { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
    document.addEventListener('dragstart', function(e) { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
  },

  toggleEmojiPanel: function() { var p = document.getElementById('emojiPanel'); if (!p) return; p.style.display = (p.style.display === 'none' || !p.style.display) ? 'flex' : 'none'; },
  closeEmojiPanel: function() { var p = document.getElementById('emojiPanel'); if (p) p.style.display = 'none'; },
  insertEmoji: function(e) { var inp = document.getElementById('chatInput'); if (inp) { inp.value += e; inp.focus(); } },

  startListening: function() {
    var cached = this.currentChatId ? getCachedMsgs(this.currentChatId) : [];
    this._msgs = cached; this.renderMessages(cached);
    var db = getDB(); if (!db || !this.currentChatId) return;
    var allIds = (typeof _allChatIds === 'function' && this.currentChatUser) ? _allChatIds(this.currentChatUser) : [this.currentChatId];
    if (allIds.indexOf(this.currentChatId) < 0) allIds.unshift(this.currentChatId);
    var self = this; this._listeners = [];
    allIds.forEach(function(cid) {
      var fn = function(snap) {
        var msgs = [];
        snap.forEach(function(c) { var v = c.val() || {}; v._key = c.key; msgs.push(v); });
        var pending = (self._msgs || []).filter(function(m) { return m && (m.status === 'sending' || m.status === 'failed') && m._tempId && !msgs.find(function(s) { return s.ts === m.ts && String(s.fromId) === String(m.fromId); }); });
        var all = [].concat(msgs, pending);
        var seen = {}, dedup = [];
        all.forEach(function(m) {
          var k = m._key || ('ts_' + (m.ts || 0) + '_' + (m.fromId || '') + '_' + (m.text || '') + '_' + (m.type || ''));
          if (!seen[k]) { seen[k] = 1; dedup.push(m); }
        });
        dedup.sort(function(a, b) { return (a.ts || 0) - (b.ts || 0); });
        self._msgs = dedup.slice(-30);
        saveCachedMsgs(self.currentChatId, self._msgs);
        self.renderMessages(self._msgs);
      };
      try { db.ref('chats/' + cid + '/messages').limitToLast(30).on('value', fn); self._listeners.push({ cid: cid, fn: fn }); } catch (e) { console.log(e); }
    });
  },

  renderMessages: function(msgs) {
    var box = document.getElementById('chatMessages'); if (!box) return;
    if (!msgs || msgs.length === 0) { box.innerHTML = '<div style="text-align:center;color:#8B949E;padding:30px">Say Hi to ' + getDisplayName(this.currentChatUser) + ' 👋<br><span style="font-size:12px">1st message FREE, then 10 coins</span></div>'; return; }
    var seenCallMsg = new Set();
    msgs = (msgs || []).filter(function(m) {
      if (m && m.type === 'call-event' && m.callId) {
        var ck = m.callId + '_' + (m.callStatus || m.status || '');
        if (seenCallMsg.has(ck)) return false;
        seenCallMsg.add(ck);
      }
      return true;
    });
    var self = this;
    box.innerHTML = msgs.map(function(m) {
      if (m.type === 'missed' || m.type === 'call-event') {
        var st = m.callStatus || m.status || 'missed';
        var bg = st === 'rejected' ? '#D32F2F' : st === 'insufficient' ? '#FF8C00' : st === 'ended' ? '#25D366' : st === 'held' ? '#FF9800' : '#333';
        var icon = st === 'rejected' ? '📵' : st === 'insufficient' ? '⚠️' : st === 'ended' ? '✅' : st === 'held' ? '⏳' : '📞';
        var caller = m.callerId || m.fromId;
        var isMyCall = (String(caller) === String(_myId()) || String(caller) === String(_myRawId()));
        var otherName = getDisplayName(self.currentChatUser);
        var typeLabel = (m.callType === 'video' || m.type === 'video') ? 'Video' : 'Voice';
        var displayText = String(m.text || 'Call event');
        if (st === 'missed') displayText = isMyCall ? 'You called ' + otherName + ' • No answer' : 'Missed ' + typeLabel + ' call from ' + otherName;
        else if (st === 'rejected') displayText = isMyCall ? otherName + ' declined your ' + typeLabel + ' call' : 'You declined ' + typeLabel + ' call from ' + otherName;
        else if (st === 'cancelled') displayText = isMyCall ? 'You called ' + otherName + ' • No answer' : 'Missed ' + typeLabel + ' call from ' + otherName;
        return '<div style="text-align:center;margin:10px 0"><span style="display:inline-block;background:' + bg + ';color:#fff;padding:8px 14px;border-radius:20px;font-size:13px">' + icon + ' ' + displayText.replace(/</g, '&lt;') + '<div style="font-size:10px;color:#eee;margin-top:2px">' + (m.time || '') + '</div></span></div>';
      }
      var mine = (String(m.fromId) === String(_myId()) || String(m.fromId) === String(_myRawId()));
      var mediaHtml = _mediaHtml(m, mine);
      var inner = mediaHtml ? mediaHtml : (m.type === 'voice' ? '<audio controls controlsList="nodownload noplaybackrate" src="' + m.audio + '" style="max-width:200px"></audio>' : String(m.text || '').replace(/</g, '&lt;'));
      if (m.giftCoins) inner += '<div style="background:#FFD700;color:#000;padding:10px;border-radius:12px;text-align:center;margin-top:8px;font-weight:800;font-size:15px">🎁 Gift sent • She got +' + m.giftCoins + ' coins</div>';
      if (m.status === 'sending') inner += '<div style="font-size:11px;color:#FFD700;margin-top:4px">⏳ Sending...</div>';
      if (m.status === 'failed') inner += '<div style="font-size:11px;color:#F44336;margin-top:4px">❌ Failed - tap Send again</div>';
      if (mine && (m.type === 'photo' || m.type === 'video' || m.type === 'videoMsg')) inner += '<div style="font-size:11px;color:#FFD700;margin-top:4px">Sent • -' + (m.type === 'photo' ? PHOTO_SEND_COST_MALE : VIDEO_SEND_COST_MALE) + ' coins</div>';
      if (!mine && m.lockedForMale && (m.type === 'photo' || m.type === 'video' || m.type === 'videoMsg')) inner += '<div style="font-size:11px;color:#aaa;margin-top:4px">Locked - pay ' + (m.type === 'photo' ? PHOTO_VIEW_COST : VIDEO_VIEW_COST) + ' to view</div>';
      var tickHtml = '';
      if (mine) {
        if (m.status === 'read') tickHtml = '<span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#111;color:#FFD700;font-size:13px;font-weight:900;margin-right:6px;flex-shrink:0">✔</span>';
        else if (m.status === 'delivered') tickHtml = '<span style="color:#888;font-size:13px;font-weight:900;margin-right:6px">✓✓</span>';
        else tickHtml = '<span style="color:#888;font-size:13px;margin-right:6px">✓</span>';
      }
      return '<div style="display:flex;align-items:flex-end;gap:6px;justify-content:' + (mine ? 'flex-end' : 'flex-start') + ';margin:8px 0">' +
        (mine ? tickHtml : '<img src="' + getAvatarUrl(self.currentChatUser) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">') +
        '<span style="display:inline-block;background:' + (mine ? '#2196F3' : '#161B22') + ';color:#fff;padding:10px 14px;border-radius:15px;max-width:75%;box-shadow:0 1px 3px rgba(0,0,0,0.1);text-align:left;user-select:none">' + inner + '<div style="font-size:10px;color:#aaa;margin-top:3px">' + (m.time || '') + '</div></span>' +
        (mine ? '<img src="' + getAvatarUrl(myProfile) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">' : '') + '</div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  },

  renderChat: function() { if (this._msgs) this.renderMessages(this._msgs); },

  closeChat: function() {
    if (this._listeners && this._listeners.length) {
      try { var db0 = getDB(); if (db0) this._listeners.forEach(function(L) { db0.ref('chats/' + L.cid + '/messages').off('value', L.fn); }); } catch (e) {}
      this._listeners = [];
    }
    var el = document.getElementById('chatPopup'); if (el) el.remove();
    var ib = document.getElementById('chatInboxPopup'); if (ib) { ib.style.display = ''; return; }
    if (window.ChatManager) window.ChatManager.openInbox();
  },

  sendChatMessage: async function() {
    var ep = document.getElementById('emojiPanel'); if (ep) ep.style.display = 'none';
    var inp = document.getElementById('chatInput'); if (!inp || !this.currentChatUser) return;
    var msg = inp.value; if (!msg.trim()) return;
    var ok = await this.sendMessage(this.currentChatUser, msg);
    if (ok) inp.value = '';
  },

  sendMessage: async function(toUser, message) {
    if (!message || !message.trim()) return false;
    var to = (typeof toUser === 'string') ? { name: toUser, id: toUser } : toUser;
    to.id = _otherId(to); to.displayId = _otherId(to);
    saveTalkedTo(to);
    var db = getDB(); if (!db) { showToast('Firebase not loaded - reload page'); return false; }
    var isFirst = !hasSentBefore(_otherId(to));
    var cost = isFirst ? 0 : CHAT_COST;
    if (cost > 0 && (myProfile.coins || 0) < cost) {
      showToast('Not enough coins! Recharge: KES 100 = 1000 Coins');
      if (typeof openRecharge === 'function') openRecharge();
      return false;
    }
    if (await isBlocked(_otherId(to))) return false;
    if (await isBlockedByOther(_otherId(to))) return false;
    if (cost > 0) {
      if (!deductCoins(cost, 'Chat message', to)) return false;
      try { await createPendingEarning(to, cost, 'Chat from ' + myProfile.name); } catch (e) {}
    } else { try { markSent(_otherId(to)); } catch (e) {} }
    var chatId = getChatId(_myId(), _otherId(to));
    var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(to), to: to.name, text: message, type: 'text', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost: cost, _tempId: 'tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2) };
    this._msgs = (this._msgs || []).concat([newMsg]);
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    if (cost === 0 && typeof showToast !== 'undefined') showToast('✅ 1st message FREE - next messages 10 coins');
    try {
      var key = await writeAll(to, Object.assign({}, newMsg, { status: 'sent' }));
      newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId;
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(function(m) { return m !== newMsg; });
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      if (cost > 0) { try { refundCoins(cost, 'Refund - send failed'); } catch (err) {} }
      if (typeof showToast !== 'undefined') showToast('❌ Send failed - check internet / Firebase rules. Try again');
      return false;
    }
  },

  loadChat: function() { return { messages: this._msgs || [], msgCount: (this._msgs || []).length }; },

  startVoiceCall: function(user) { try { _listenForIncomingCalls(); } catch (e) {} return _startRealCall(user, 'voice'); },
  startVideoCall: function(user) { try { _listenForIncomingCalls(); } catch (e) {} return _startRealCall(user, 'video'); },

  acceptCall: async function() {
    if ((myProfile.coins || 0) < 50) {
      if (typeof showToast !== 'undefined') showToast('⚠️ Insufficient coins! Need at least 50 coins to answer.');
      var db = _callDB();
      if (_currentCallId && db) {
        try {
          await db.ref('calls/' + _currentCallId + '/status').set('ended');
          await db.ref('calls/' + _currentCallId + '/rejectReason').set('insufficient_coins');
          var c = await db.ref('calls/' + _currentCallId).once('value');
          var cv = c.val() || {};
          window._activeCallIdForEvent = _currentCallId;
          if (typeof recordCallEvent === 'function') recordCallEvent({ id: cv.from, name: cv.fromName, avatar: cv.fromAvatar }, cv.type || _currentCallType || 'voice', 'insufficient', 0, cv.from);
        } catch (e) {}
      }
      _cleanupCall();
      if (typeof openRecharge === 'function') openRecharge();
      return;
    }
    _stopRingtone(); _callAnswered = true; _callConnected = false;
    var db2 = _callDB(); if (!db2 || !_currentCallId) return;
    var st = document.getElementById('callStatusText'); if (st) st.textContent = 'Connecting...';
    try { _localStream = await navigator.mediaDevices.getUserMedia(_hdConstraints(_currentCallType)); } catch (e) { if (typeof showToast !== 'undefined') showToast('Allow Mic/Camera'); this.endCall(); return; }
    if (_currentCallType === 'video') { var lv = document.getElementById('localVideo'); if (lv) { lv.srcObject = _localStream; lv.style.display = 'block'; } }
    var snap = await db2.ref('calls/' + _currentCallId).once('value');
    var call = snap.val(); if (!call) return;
    if (!_currentCallOther && call) _currentCallOther = { id: call.from, name: call.fromName || '', avatar: call.fromAvatar || '' };
    try { await db2.ref('calls/' + _currentCallId + '/status').set('connected'); } catch (e) {}
    _peerConn = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    _localStream.getTracks().forEach(function(t) { _peerConn.addTrack(t, _localStream); });
    _applyHDBitrate();
    _peerConn.ontrack = function(e) {
      _stopRingtone(); _callConnected = true;
      var rv = document.getElementById('remoteVideo'); if (rv) { rv.srcObject = e.streams[0]; rv.style.display = 'block'; }
      var s = document.getElementById('callStatusText'); if (s) s.textContent = '✅ Connected';
      _startCallBilling();
    };
    _peerConn.onicecandidate = function(e) { if (e.candidate) db2.ref('calls/' + _currentCallId + '/calleeCandidates').push(e.candidate.toJSON()); };
    await _peerConn.setRemoteDescription(new RTCSessionDescription(call.offer));
    var answer = await _peerConn.createAnswer();
    await _peerConn.setLocalDescription(answer);
    await db2.ref('calls/' + _currentCallId + '/answer').set({ type: answer.type, sdp: answer.sdp });
    var s2 = document.getElementById('callStatusText'); if (s2) s2.textContent = '✅ Connected';
    _startCallBilling();
    _attachCallStatusListener(_currentCallOther, _currentCallType);
    db2.ref('calls/' + _currentCallId + '/callerCandidates').on('child_added', function(s) { if (_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(s.val())).catch(function() {}); });
  },

  endCall: async function() {
    try {
      var db = _callDB();
      if (_currentCallId && db) {
        var callIdToEnd = _currentCallId;
        var snap = await db.ref('calls/' + callIdToEnd).once('value');
        var call = snap.val() || {};
        var otherUser = _currentCallOther || ChatManager.currentChatUser || { id: String(call.from) === String(_myId()) ? call.to : call.from, name: String(call.from) === String(_myId()) ? '' : call.fromName, avatar: call.fromAvatar || '' };
        window._activeCallIdForEvent = callIdToEnd;
        if (call.status === 'ringing' && String(call.to) === String(_myId()) && !_callAnswered) {
          if (!_callEventRecorded) { _callEventRecorded = true; recordCallEvent({ id: call.from, name: call.fromName, avatar: call.fromAvatar }, call.type || _currentCallType || 'voice', 'rejected', 0, call.from); }
          try { await db.ref('calls/' + callIdToEnd + '/rejectReason').set('rejected'); } catch (e) {}
        } else if ((_callConnected || _callAnswered) && _callSeconds > 0) {
          if (!_callEventRecorded) { _callEventRecorded = true; recordCallEvent(otherUser, call.type || _currentCallType || 'voice', 'ended', _callSeconds, call.from); }
          await _settleCallBilling(otherUser, call.type || _currentCallType || 'voice', _callSeconds);
        } else if (call.status === 'ringing' && String(call.from) === String(_myId()) && !_callAnswered) {
          if (!_callEventRecorded) { _callEventRecorded = true; recordCallEvent(otherUser, call.type || _currentCallType || 'voice', 'missed', 0, _myId()); }
        }
        await db.ref('calls/' + callIdToEnd + '/status').set('ended');
      }
    } catch (e) {}
    _stopRingtone();
    _cleanupCall();
    document.querySelectorAll('#callScreen').forEach(function(el) { el.style.display = 'none'; el.remove(); });
    if (typeof showToast !== 'undefined') showToast('Call ended');
  },

  toggleMute: function() {
    if (!_localStream) return;
    _isMuted = !_isMuted;
    _localStream.getAudioTracks().forEach(function(t) { t.enabled = !_isMuted; });
    if (typeof showToast !== 'undefined') showToast(_isMuted ? 'Muted 🔇' : 'Unmuted 🎤');
  },

  showCallScreen: function(user, status) { _showCallUI(user, status, false); },
  openGallery: function(userName) { var i = document.getElementById('photoGalleryInput_' + userName); if (i) { i.value = ''; i.click(); } },
  openCamera: function(userName) { var i = document.getElementById('photoCameraInput_' + userName); if (i) { i.value = ''; i.click(); } },
  openVideoPicker: function(userName) { var i = document.getElementById('videoGalleryInput_' + userName); if (i) { i.value = ''; i.click(); } },

  handlePhotoSelected: function(file, userName) {
    if (!file) return;
    if (!file.type.startsWith('image/')) { showToast('Please select a photo.'); return; }
    var self = this;
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = new Image();
      img.onload = function() {
        var maxW = 1000, maxH = 1000, w = img.width, h = img.height;
        if (w > maxW) { h = h * (maxW / w); w = maxW; }
        if (h > maxH) { w = w * (maxH / h); h = maxH; }
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        self.sendPhoto(self.currentChatUser, c.toDataURL('image/jpeg', 0.7));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  },

  handleVideoSelected: function(file, userName) {
    if (!file) return;
    if (!file.type.startsWith('video/')) { showToast('Please select a video.'); return; }
    var self = this;
    if (file.size <= 3 * 1024 * 1024) {
      var r = new FileReader();
      r.onload = function(e) { self.sendVideo(self.currentChatUser, e.target.result); };
      r.readAsDataURL(file);
      return;
    }
    showToast('⏳ Autocropping large video (' + (file.size / 1024 / 1024).toFixed(1) + 'MB)...');
    autoCropVideo(file).then(function(cropped) {
      if (!cropped) { showToast('❌ Could not compress - record 10 sec max'); return; }
      showToast('✅ Video cropped - sending...');
      self.sendVideo(self.currentChatUser, cropped);
    });
  },

  sendPhoto: async function(toUser, photoData) {
    if (!myProfile) return false;
    toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser);
    saveTalkedTo(toUser);
    var db = getDB(); if (!db) { showToast('Firebase not loaded - reload'); return false; }
    var chatId = getChatId(_myId(), _otherId(toUser));
    if ((myProfile.coins || 0) < PHOTO_SEND_COST_MALE) { showToast('⚠️ Not enough coins - need 20 to send photo.'); if (typeof openRecharge === 'function') openRecharge(); return false; }
    if (!deductCoins(PHOTO_SEND_COST_MALE, 'Photo to ' + toUser.name, toUser)) return false;
    try { await createPendingEarning(toUser, PHOTO_SEND_COST_MALE, 'Photo'); } catch (e) {}
    var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'photo', photo: photoData, text: '📷 Photo', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost: PHOTO_SEND_COST_MALE, lockedForMale: true, _tempId: 'tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2) };
    this._msgs = (this._msgs || []).concat([newMsg]);
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    try {
      var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
      newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId;
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      try { markSent(_otherId(toUser)); } catch (e) {}
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(function(m) { return m !== newMsg; });
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      try { refundCoins(PHOTO_SEND_COST_MALE, 'Refund - photo failed'); } catch (err) {}
      showToast('❌ Photo failed - check internet / Firebase rules');
      return false;
    }
  },

  sendVideo: async function(toUser, videoData) {
    if (!myProfile) return false;
    toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser);
    saveTalkedTo(toUser);
    var db = getDB(); if (!db) { showToast('Firebase not loaded - reload'); return false; }
    var chatId = getChatId(_myId(), _otherId(toUser));
    if (videoData && videoData.length * 0.75 > 5 * 1024 * 1024) { showToast('❌ Video too big - max 5MB'); return false; }
    if ((myProfile.coins || 0) < VIDEO_SEND_COST_MALE) { showToast('⚠️ Not enough coins - need 30 to send video.'); if (typeof openRecharge === 'function') openRecharge(); return false; }
    if (!deductCoins(VIDEO_SEND_COST_MALE, 'Video to ' + toUser.name, toUser)) return false;
    try { await createPendingEarning(toUser, VIDEO_SEND_COST_MALE, 'Video'); } catch (e) {}
    var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'video', video: videoData, text: '🎬 Video', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost: VIDEO_SEND_COST_MALE, lockedForMale: true, _tempId: 'tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2) };
    this._msgs = (this._msgs || []).concat([newMsg]);
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    try {
      var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
      newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId;
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(function(m) { return m !== newMsg; });
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      try { refundCoins(VIDEO_SEND_COST_MALE, 'Refund - video failed'); } catch (err) {}
      showToast('❌ Video failed - try shorter video (<5MB)');
      return false;
    }
  },

  mediaRecorder: null, audioChunks: [], recordingUser: null, _recTimer: null,

  startVoiceMessage: function(userName) {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') { this.stopVoiceMessage(); return true; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { showToast('Voice recording not supported'); return false; }
    var self = this;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
      self.audioChunks = []; self.recordingUser = userName;
      var mime = 'audio/webm;codecs=opus';
      try { if (!MediaRecorder.isTypeSupported(mime)) mime = 'audio/webm'; } catch (e) { mime = ''; }
      try { self.mediaRecorder = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32000 }) : new MediaRecorder(stream); } catch (e) { self.mediaRecorder = new MediaRecorder(stream); }
      self.mediaRecorder.ondataavailable = function(e) { if (e.data.size > 0) self.audioChunks.push(e.data); };
      self.mediaRecorder.onstop = function() {
        var b = new Blob(self.audioChunks, { type: self.mediaRecorder.mimeType || 'audio/webm' });
        stream.getTracks().forEach(function(t) { t.stop(); });
        self.finishVoiceMessage(userName, b);
      };
      self.mediaRecorder.start(250);
      var old = document.getElementById('voiceRecBar'); if (old) old.remove();
      var bar = document.createElement('div');
      bar.id = 'voiceRecBar';
      bar.style.cssText = 'position:fixed;bottom:110px;left:12px;right:12px;background:#D32F2F;color:#fff;padding:14px;border-radius:16px;z-index:999999;display:flex;align-items:center;gap:10px;justify-content:space-between';
      bar.innerHTML = '<span>🔴 <b>Recording...</b> <span id="voiceRecTime">0:00 / 1:00</span></span><button onclick="ChatManager.stopVoiceMessage()" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:20px;font-weight:800;cursor:pointer">✅ Send</button><button onclick="ChatManager.cancelVoiceMessage()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:700;cursor:pointer">✕ Cancel</button>';
      document.body.appendChild(bar);
      var sec = 0;
      self._recTimer = setInterval(function() {
        sec++;
        var el = document.getElementById('voiceRecTime');
        if (el) el.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') + ' / 1:00';
        if (sec >= 60) { showToast('⏱️ Max 1 minute - sending...'); self.stopVoiceMessage(); }
      }, 1000);
    }).catch(function() { showToast('Microphone permission required'); });
    return true;
  },

  stopVoiceMessage: function() {
    if (this._recTimer) clearInterval(this._recTimer);
    this._recTimer = null;
    var bar = document.getElementById('voiceRecBar'); if (bar) bar.remove();
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') this.mediaRecorder.stop();
  },
  cancelVoiceMessage: function() {
    if (this._recTimer) clearInterval(this._recTimer);
    this._recTimer = null;
    var bar = document.getElementById('voiceRecBar'); if (bar) bar.remove();
    this.audioChunks = [];
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.onstop = null;
      try { this.mediaRecorder.stop(); } catch (e) {}
      try { this--- CONTINUATION — paste this right after where it stopped, no repeat ---

```js
      .mediaRecorder.stream.getTracks().forEach(function(t) { t.stop(); });
      } catch (e) {}
    }
    showToast('Voice cancelled');
  },

  finishVoiceMessage: function(userName, audioBlob) {
    if (!audioBlob || audioBlob.size === 0) { showToast('No voice recording captured.'); return; }
    if (audioBlob.size > 800 * 1024) { showToast('❌ Voice too big - record shorter (max 1 min)'); return; }
    var reader = new FileReader();
    var self = this;
    reader.onload = function(e) { self.sendVoiceMessage(self.currentChatUser, e.target.result); };
    reader.readAsDataURL(audioBlob);
  },

  sendVoiceMessage: async function(toUser, audioData) {
    if (typeof myProfile === 'undefined' || !myProfile) return false;
    toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser);
    var isFirst = !hasSentBefore(_otherId(toUser));
    var cost = isFirst ? 0 : CHAT_COST;
    if (cost > 0) {
      if ((myProfile.coins || 0) < cost) { showToast('⚠️ Not enough coins - Top up (10 coins)'); return false; }
      if (!deductCoins(cost, 'Voice to ' + toUser.name, toUser)) return false;
      try { await createPendingEarning(toUser, cost, 'Voice'); } catch (e) {}
    } else { try { markSent(_otherId(toUser)); } catch (e) {} }
    saveTalkedTo(toUser);
    var chatId = getChatId(_myId(), _otherId(toUser));
    var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'voice', audio: audioData, text: '🎤 Voice', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost: cost, _tempId: 'voice_' + Date.now() };
    this._msgs = (this._msgs || []).concat([newMsg]);
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    try {
      var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
      newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId;
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(function(m) { return m !== newMsg; });
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      if (cost > 0) { try { refundCoins(cost, 'Refund - voice failed'); } catch (err) {} }
      showToast('❌ Voice failed - try again');
      return false;
    }
  },

  giftList: [
    { name: 'Rose', coins: 20, icon: '🌹' },
    { name: 'Heart', coins: 50, icon: '❤️' },
    { name: 'Teddy', coins: 80, icon: '🧸' },
    { name: 'Flower', coins: 100, icon: '🌸' },
    { name: 'Chocolate', coins: 150, icon: '🍫' },
    { name: 'Butterfly', coins: 200, icon: '🦋' },
    { name: 'Star', coins: 300, icon: '⭐' },
    { name: 'Crown', coins: 500, icon: '👑' },
    { name: 'Ring', coins: 1000, icon: '💍' },
    { name: 'Car', coins: 2000, icon: '🚗' },
    { name: 'House', coins: 5000, icon: '🏠' }
  ],

  openGiftPanel: function(user) {
    var giftId = 'giftPanelPopup';
    if (document.getElementById(giftId)) document.getElementById(giftId).remove();
    var giftBtns = this.giftList.map(function(g, i) {
      return '<button onclick="ChatManager.selectGift(' + i + ',\'' + giftId + '\')" style="background:#21262D;color:#fff;border:1px solid #30363D;border-radius:18px;min-height:140px;cursor:pointer;padding:8px 5px"><div style="font-size:50px">' + g.icon + '</div><div style="font-size:14px;font-weight:600;color:#F59E0B">' + g.coins + ' coins</div><div style="margin-top:5px;font-size:14px">' + g.name + '</div></button>';
    }).join('');
    var html = '<div id="' + giftId + '" style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:650px;max-height:90vh;background:#161B22;color:#fff;border-radius:25px 25px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:18px 20px 12px;display:flex;align-items:center;justify-content:space-between"><div style="font-size:22px;font-weight:800">Send Gift 🎁 - You pay</div><button onclick="document.getElementById(\'' + giftId + '\').remove()" style="width:40px;height:40px;border:none;border-radius:50%;background:#21262D;color:#fff;font-size:25px;cursor:pointer">×</button></div><div style="flex:1;overflow-y:auto;padding:0 12px 20px"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">' + giftBtns + '</div></div><div style="padding:12px 20px;border-top:1px solid #30363D;color:#8B949E;font-size:13px;text-align:center">Sending gift to <strong style="color:#fff">' + getDisplayName(user) + '</strong> • Balance: ' + (myProfile ? myProfile.coins || 0 : 0) + ' coins</div></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
  },

  selectGift: function(index, giftPanelId) { var g = this.giftList[index]; if (!g) return; this.sendGift(g, this.currentChatUser, giftPanelId); },

  sendGift: async function(gift, toUser, giftPanelId) {
    if (typeof myProfile === 'undefined' || !myProfile) return false;
    toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser);
    if ((myProfile.coins || 0) < gift.coins) { showToast('⚠️ Not enough coins for ' + gift.name + ' (' + gift.coins + ' coins)'); return false; }
    saveTalkedTo(toUser);
    var db = getDB(); if (!db) { showToast('Firebase not loaded - reload'); return false; }
    var chatId = getChatId(_myId(), _otherId(toUser));
    if (!deductCoins(gift.coins, 'Gift ' + gift.name + ' to ' + toUser.name, toUser)) return false;
    try { await createPendingEarning(toUser, gift.coins, 'Gift ' + gift.name); } catch (e) {}
    var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, text: gift.icon + ' Sent ' + gift.name + ' gift (' + gift.coins + ' coins)', type: 'text', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost: gift.coins, giftName: gift.name, giftCoins: gift.coins, giftIcon: gift.icon, _tempId: 'gift_' + Date.now() };
    this._msgs = (this._msgs || []).concat([newMsg]);
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    try {
      var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
      newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId;
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      if (document.getElementById(giftPanelId)) document.getElementById(giftPanelId).remove();
      showToast('🎁 Gift sent - ' + gift.coins + ' coins');
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(function(m) { return m !== newMsg; });
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      try { refundCoins(gift.coins, 'Refund - gift failed'); } catch (err) {}
      showToast('❌ Gift failed - check internet / Firebase rules');
      return false;
    }
  }
};

// ---------- Exports + startup ----------
window.ChatManager = ChatManager;
window.chatsLoading = false;
window.checkMissedCalls = checkMissedCalls;
window.recordCallEvent = recordCallEvent;
window.recordMissedCall = recordMissedCall;
window.showMissedCallsPopup = showMissedCallsPopup;
window.closeMissedPopup = closeMissedPopup;
window.callBackMissed = callBackMissed;
window.toggleBlockUser = toggleBlockUser;
window.toggleFollowInChat = toggleFollowInChat;
window.sendFriendRequestInChat = sendFriendRequestInChat;
window.showUsageHistory = showUsageHistory;
window._listenGlobalNotifs = _listenGlobalNotifs;
window._listenForNewMessages = _listenForNewMessages;
window._startGlobalCallWatcher = _startGlobalCallWatcher;
window.createPendingEarning = createPendingEarning;
window._settleCallBilling = _settleCallBilling;

setTimeout(function() { _callListening = false; try { _listenForIncomingCalls(); } catch (e) {} }, 1000);
setTimeout(function() { if (!_callListening) { try { _listenForIncomingCalls(); } catch (e) {} } }, 4000);
setTimeout(function() { try { _startGlobalCallWatcher(); } catch (e) {} }, 1000);
try { setTimeout(function() { if (typeof checkMissedCalls === 'function') checkMissedCalls(); }, 2000); } catch (e) {}
try { setTimeout(function() { if (typeof _listenGlobalNotifs === 'function') _listenGlobalNotifs(); }, 1500); } catch (e) {}
try { setTimeout(function() { if (typeof _listenForNewMessages === 'function') _listenForNewMessages(); }, 1200); } catch (e) {}
try { setTimeout(function() { checkExpiredPendingsOnLoad(); }, 2000); } catch (e) {}
try { setTimeout(function() { if (typeof pruneMaleUsage === 'function') pruneMaleUsage(); }, 2000); } catch (e) {}
try { setTimeout(function() { if (typeof _fetchUsersFromFirebase === 'function') _fetchUsersFromFirebase(); }, 800); } catch (e) {}
setInterval(function() { try { checkExpiredPendingsOnLoad(); } catch (e) {} }, 60000);
setInterval(function() {
  try {
    if (document.getElementById('callScreen')) return;
    var db = getDB(); if (!db || !_myId()) return;
    db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(function(s) {
      s.forEach(function(c) {
        var call = c.val() || {};
        var myIds = [_myId(), _myRawId(), myProfile.displayId].filter(Boolean);
        var toIds = [call.to, call.toDisplayId].filter(Boolean);
        if (toIds.some(function(x) { return myIds.indexOf(x) >= 0; })) {
          if (typeof _handleIncomingCall === 'function') _handleIncomingCall(c);
          else if (typeof _showGlobalIncomingCall === 'function') _showGlobalIncomingCall(call, c.key);
        }
      });
    }).catch(function() {});
  } catch (e) {}
}, 5000);

// ---------- Back button ----------
(function() {
  var _handlingBack = false;
  function closeTopPopups() {
    var closed = false;
    ['giftPanelPopup', 'missedPopup', 'usagePopup', 'voiceRecBar', 'globalTopPopup'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el) { el.remove(); closed = true; }
    });
    var ep = document.getElementById('emojiPanel');
    if (ep && ep.style.display !== 'none') { ep.style.display = 'none'; closed = true; }
    return closed;
  }
  try { history.pushState({ patanisha: 'home' }, ''); } catch (e) {}
  window.addEventListener('popstate', function() {
    if (_handlingBack) return;
    _handlingBack = true;
    setTimeout(function() { _handlingBack = false; }, 100);
    if (closeTopPopups()) { try { history.pushState({ patanisha: 'stay' }, ''); } catch (e) {} return; }
    var call = document.getElementById('callScreen');
    if (call) { try { if (window.ChatManager) window.ChatManager.endCall(); } catch (e) { call.remove(); } try { history.pushState({ patanisha: 'stay' }, ''); } catch (e) {} return; }
    var chat = document.getElementById('chatPopup');
    if (chat) { try { if (window.ChatManager) window.ChatManager.closeChat(); } catch (e) { chat.remove(); } return; }
    var inbox = document.getElementById('chatInboxPopup');
    if (inbox) { inbox.remove(); if (typeof showPage === 'function') showPage('home'); try { history.pushState({ patanisha: 'home' }, ''); } catch (e) {} return; }
    if (typeof showPage === 'function') showPage('home');
    try { history.pushState({ patanisha: 'home' }, ''); } catch (e) {}
  });
})();
