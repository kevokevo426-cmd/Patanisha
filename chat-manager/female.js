// ===== chat-manager/female.js - FEMALE = ROOT index.html =====
// v1054 LAST FINAL - Autodelete: >10 chats + >7 days = permanent delete. All v1052+v1053 fixes inside.
// FIX ONLY: added creditLadyCoins() - gifts now credit variable amount to wallet. Nothing else changed.
// UPDATE ONLY: male->female call fix (toIds + userCalls), claimMyPendings(), ladies PAY for gift also.
// NOTHING ELSE CHANGED.
window.FEMALE_RUNS = true;
(function() {
  try {
    var p = JSON.parse(localStorage.getItem('patanisha_myProfile_female') || 'null');
    if (!p) {
      var g = JSON.parse(localStorage.getItem('patanisha_myProfile') || 'null');
      if (g && String(g.gender || '').toLowerCase().startsWith('female')) p = g;
    }
    if (p && String(p.gender || '').toLowerCase().startsWith('male')) {
      window.location.replace('/male/index.html');
    }
  } catch (e) {}
})();
var PHOTO_VIEW_COST = 10;
var VIDEO_VIEW_COST = 20;
var VOICE_COST_PER_MIN = 50;
var VIDEO_COST_PER_MIN = 100;
function getDB() { return window.PatanishaDB || null; }
function getChatId(a, b) { return [String(a), String(b)].sort().join('_'); }
function getDisplayName(u) { return (u && (u.name || u.displayName)) || 'User'; }
function getAvatarUrl(u) { return (u && (u.avatar || u.photoURL || u.photo)) || 'https://via.placeholder.com/80'; }
function _safeFbId(id) { return String(id || '').replace(/[.$#\[\]\/]/g, '_'); }
function _normId(id) { return String(id || '').trim(); }
function _myId() {
  try { return _normId((typeof myProfile !== 'undefined' && myProfile && (myProfile.displayId || myProfile.id || myProfile.userId)) || ''); }
  catch (e) { return ''; }
}
function _myRawId() {
  try { return _normId((typeof myProfile !== 'undefined' && myProfile && (myProfile.id || myProfile.displayId)) || ''); }
  catch (e) { return ''; }
}
function _otherId(u) { return _normId(typeof u === 'string' ? u : (u && (u.displayId || u.id || u.userId) || '')); }
function _msgKeyFor(m) { return m._key || m.key || m.id || ('ts_' + (m.ts || 0) + '_' + (m.fromId || '')); }
function _withTimeout(promise, ms) {
  return Promise.race([promise, new Promise(function(resolve) { setTimeout(function() { resolve(null); }, ms); })]);
}
function formatCallTime(s) {
  s = Math.floor(s || 0);
  if (s < 60) return s + ' sec';
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function saveMyProfileFemale() {
  if (typeof myProfile === 'undefined' || !myProfile) return;
  myProfile.gender = 'Female';
  try { localStorage.setItem('patanisha_myProfile_female', JSON.stringify(myProfile)); } catch (e) {}
  try { localStorage.setItem('patanisha_myProfile', JSON.stringify(myProfile)); } catch (e) {}
}
// ===== WALLET CREDIT FIX ONLY - gifts vary, so amount is variable =====
// Called from renderMessages when a boy's gift arrives: creditLadyCoins(Number(m.giftCoins), 'Gift - Rose', gk)
// Also usable for any earning: creditLadyCoins(10,'Chat Reply'), creditLadyCoins(20,'Video View'), etc.
// Dedupe is done by caller via patanisha_gift_credited, this function also guards double-push via _creditedKeys.
var _ladyCreditKeys = {};
function creditLadyCoins(amount, reason, dedupeKey) {
  try {
    amount = Number(amount || 0);
    if (!amount) return 0;
    if (!myProfile || !_myId()) return 0;
    if (dedupeKey) {
      if (_ladyCreditKeys[dedupeKey]) return 0;
      _ladyCreditKeys[dedupeKey] = 1;
    }
    var db = getDB();
    // Local - same keys Earnings page reads
    myProfile.earnings = Number(myProfile.earnings || 0) + amount;
    myProfile.coins = Number(myProfile.coins || 0) + amount;
    myProfile.earningsBalance = myProfile.earnings;
    saveMyProfileFemale();
    // Firebase - transaction so concurrent credits don't overwrite each other
    if (db) {
      try { db.ref('users/' + _safeFbId(_myId()) + '/earnings').transaction(function (cur) { return (Number(cur || 0) + amount); }); } catch (e) {}
      try { db.ref('users/' + _safeFbId(_myId()) + '/coins').transaction(function (cur) { return (Number(cur || 0) + amount); }); } catch (e) {}
      try {
        db.ref('earnings/' + _safeFbId(_myId())).push({
          amount: amount,
          reason: reason || 'Gift',
          fromName: (window.ChatManager && ChatManager.currentChatUser) ? ChatManager.currentChatUser.name : '',
          ts: Date.now()
        });
      } catch (e) {}
    }
    var hc = document.getElementById('chatHeaderCoins');
    if (hc) hc.textContent = '💰 ' + (myProfile.earnings || 0);
    if (typeof syncTopEarnings === 'function') { try { syncTopEarnings(); } catch (e) {} }
    if (typeof loadEarnings === 'function') { try { loadEarnings(); } catch (e) {} }
    return amount;
  } catch (e) { return 0; }
}
window.creditLadyCoins = creditLadyCoins;
function saveTalkedTo(o) {
  if (!myProfile || !_myId() || !o || !o.id) return;
  try {
    var kk = 'patanisha_talkedTo_' + _myId();
    var a = JSON.parse(localStorage.getItem(kk) || '[]');
    var ex = a.find(function(x) { return String(_otherId(x)) === String(_otherId(o)); });
    if (ex) { ex.name = o.name; ex.avatar = o.avatar || ex.avatar; ex.lastTs = Date.now(); }
    else { a.unshift({ id: _otherId(o), name: o.name, avatar: o.avatar || '', lastTs: Date.now() }); }
    localStorage.setItem(kk, JSON.stringify(a.slice(0, 100)));
  } catch (e) {}
}
function getTalkedTo() {
  if (!myProfile || !_myId()) return [];
  try { return JSON.parse(localStorage.getItem('patanisha_talkedTo_' + _myId()) || '[]'); }
  catch (e) { return []; }
}
function getCachedMsgs(id) {
  try { return JSON.parse(localStorage.getItem('patanisha_msgs_' + id) || '[]'); }
  catch (e) { return []; }
}
function saveCachedMsgs(id, msgs) {
  try { localStorage.setItem('patanisha_msgs_' + id, JSON.stringify((msgs || []).slice(-100))); }
  catch (e) {}
}
// ---- AUTODELETE: >10 chats + >7 days = permanent ----
var _autoDeleteRunning = false;
async function _autoDeleteOldChats(silent) {
  try {
    if (_autoDeleteRunning) return 0;
    if (!myProfile || !_myId()) return 0;
    _autoDeleteRunning = true;
    var talked = getTalkedTo();
    if (!talked.length) { _autoDeleteRunning = false; return 0; }
    var now = Date.now();
    var WEEK = 7 * 24 * 60 * 60 * 1000;
    var currentId = (window.ChatManager && ChatManager.currentChatUser) ? String(_otherId(ChatManager.currentChatUser)) : '';
    var sorted = talked.slice().sort(function(a, b) { return (b.lastTs || 0) - (a.lastTs || 0); });
    var toDelete = [];
    var seenDel = {};
    sorted.forEach(function(t) {
      var tid = String(_otherId(t));
      if (tid === currentId) return;
      if ((now - (t.lastTs || 0)) > WEEK) { if (!seenDel[tid]) { seenDel[tid] = 1; toDelete.push(t); } }
    });
    var over = sorted.slice(10);
    over.forEach(function(t) {
      var tid = String(_otherId(t));
      if (tid === currentId) return;
      if (!seenDel[tid]) { seenDel[tid] = 1; toDelete.push(t); }
    });
    if (!toDelete.length) { _autoDeleteRunning = false; return 0; }
    var delIds = toDelete.map(function(t) { return String(_otherId(t)); });
    var remaining = talked.filter(function(t) { return delIds.indexOf(String(_otherId(t))) < 0; });
    try { localStorage.setItem('patanisha_talkedTo_' + _myId(), JSON.stringify(remaining)); } catch (e) {}
    var db = getDB();
    for (var i = 0; i < toDelete.length; i++) {
      var u = toDelete[i];
      try { var cids = _allChatIds(u); for (var c = 0; c < cids.length; c++) { try { localStorage.removeItem('patanisha_msgs_' + cids[c]); } catch (e) {} if (db) { try { await db.ref('chats/' + cids[c]).remove(); } catch (e) {} } } } catch (e) {}
      try { if (db) await db.ref('pendingEarnings/' + _safeFbId(_myId())).once('value').then(function(snap) { snap.forEach(function(ch) { var v = ch.val() || {}; if (String(v.fromId) === String(_otherId(u)) && v.status === 'pending') { db.ref('pendingEarnings/' + _safeFbId(_myId()) + '/' + ch.key).remove().catch(function() {}); } }); }); } catch (e) {}
    }
    _autoDeleteRunning = false;
    if (!silent && typeof showToast !== 'undefined' && toDelete.length) showToast('🧹 Autodeleted ' + toDelete.length + ' old chat(s) - older than 7 days / beyond 10');
    return toDelete.length;
  } catch (e) { _autoDeleteRunning = false; return 0; }
}
window._autoDeleteOldChats = _autoDeleteOldChats;
function showTopPopup(t, bg) {
  var o = document.getElementById('globalTopPopup');
  if (o) o.remove();
  var d = document.createElement('div');
  d.id = 'globalTopPopup';
  d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999999;background:' + (bg || '#E91E63') + ';color:#fff;padding:14px 16px;text-align:center;font-weight:800;font-size:14px;cursor:pointer';
  d.textContent = t;
  d.onclick = function() {
    d.remove();
    if (window._lastNotifyUser && window.ChatManager) { try { ChatManager.openChat(window._lastNotifyUser); } catch (e) {} }
  };
  document.body.appendChild(d);
  setTimeout(function() { if (d.parentNode) d.remove(); }, 8000);
}
window.showTopPopup = showTopPopup;
function _notifyEverywhere(type, fromName, preview, fromUser) {
  if (fromUser) window._lastNotifyUser = fromUser;
  var icon = '💬';
  if (type === 'voice_call') icon = '📞';
  if (type === 'video_call') icon = '📹';
  if (type === 'voice_note') icon = '🎤';
  if (type === 'photo') icon = '📷';
  if (type === 'video') icon = '🎬';
  if (type === 'gift') icon = '🎁';
  showTopPopup(icon + ' ' + fromName + ': ' + preview, '#E91E63');
  try {
    if ('Notification' in window && Notification.permission === 'granted') { new Notification(icon + ' ' + fromName, { body: preview, icon: 'logo-192.png' }); }
  } catch (e) {}
}
window._notifyEverywhere = _notifyEverywhere;
function _allChatIds(toUser) {
  var a = [_myId(), _myRawId()].filter(Boolean);
  var b = [_otherId(toUser)].filter(Boolean);
  var s = {};
  var o = [];
  a.forEach(function(m) {
    b.forEach(function(x) {
      if (m === x) return;
      var c = getChatId(m, x);
      if (!s[c]) { s[c] = 1; o.push(c); }
    });
  });
  if (!o.length) o.push(getChatId(_myId(), _otherId(toUser)));
  return o;
}
async function writeAll(toUser, msg) {
  var db = getDB();
  if (!db) throw new Error('Firebase not loaded');
  var ids = _allChatIds(toUser);
  var k = null;
  for (var i = 0; i < ids.length; i++) {
    var r = db.ref('chats/' + ids[i] + '/messages').push();
    if (i === 0) k = r.key;
    await r.set(msg);
    try {
      var now = Date.now();
      db.ref('chats/' + ids[i] + '/meta').update({ aId: _myId(), bId: _otherId(toUser), aName: myProfile.name, bName: toUser.name, lastMsg: msg.text || 'Message', lastTs: now }).catch(function() {});
      db.ref('chats/' + ids[i] + '/meta/unread_' + _otherId(toUser)).transaction(function(c) { return (Number(c) || 0) + 1; }).catch(function() {});
      db.ref('chats/' + ids[i] + '/meta/unread_' + _myId()).set(0).catch(function() {});
    } catch (e) {}
  }
  return k;
}
function _listenGlobalNotifs() {
  var db = getDB();
  if (!db || !myProfile || !_myId()) return;
  if (window._globalNotifsOn) return;
  window._globalNotifsOn = true;
  try {
    db.ref('refundNotifications/' + _safeFbId(_myId())).on('child_added', function(snap) {
      var v = snap.val() || {};
      if (v._seen) return;
      db.ref('refundNotifications/' + _safeFbId(_myId()) + '/' + snap.key + '/_seen').set(1).catch(function() {});
      if (v.type === 'refund') showTopPopup('⏰ ' + (v.toName || 'She') + ' did not reply, your ' + v.amount + ' coins is back 💰', '#FF9800');
    });
    db.ref('missedCalls/' + _safeFbId(_myId())).on('child_added', function(snap) {
      var v = snap.val() || {};
      if (document.getElementById('callScreen') || document.getElementById('chatPopup')) return;
      if (v._topShown) return;
      db.ref('missedCalls/' + _safeFbId(_myId()) + '/' + snap.key + '/_topShown').set(1).catch(function() {});
      _notifyEverywhere(v.type === 'video' ? 'video_call' : 'voice_call', v.fromName || 'Someone', 'Missed ' + (v.type === 'video' ? 'Video' : 'Voice') + ' Call');
    });
  } catch (e) {}
}
window._listenGlobalNotifs = _listenGlobalNotifs;
async function refreshMyEarningsFromFirebase() {
  try {
    var db = getDB();
    if (!db || !myProfile) return;
    var s = await db.ref('users/' + _safeFbId(_myRawId())).once('value');
    var v = s.val() || {};
    myProfile.coins = Number(v.coins || 0);
    myProfile.earnings = Number(v.earnings || 0);
    saveMyProfileFemale();
    var hc = document.getElementById('chatHeaderCoins');
    if (hc) hc.textContent = '💰 ' + (myProfile.earnings || 0);
    if (typeof loadEarnings === 'function') loadEarnings();
    if (typeof syncTopEarnings === 'function') syncTopEarnings();
  } catch (e) {}
}
var _earningsListenerOn = false;
function _startEarningsLiveListener() {
  try {
    if (_earningsListenerOn) return;
    _earningsListenerOn = true;
    var db = getDB();
    if (!db || !myProfile) return;
    db.ref('users/' + _safeFbId(_myRawId()) + '/earnings').on('value', function(s) {
      var v = Number(s.val() || 0);
      if (myProfile) myProfile.earnings = v;
      var hc = document.getElementById('chatHeaderCoins');
      if (hc) hc.textContent = '💰 ' + v;
      if (typeof syncTopEarnings === 'function') syncTopEarnings();
    });
    db.ref('users/' + _safeFbId(_myRawId()) + '/coins').on('value', function(s) {
      var v = Number(s.val() || 0);
      if (myProfile) myProfile.coins = v;
    });
  } catch (e) {}
}
async function releaseMyPending(fromUser) {
  try {
    var db = getDB();
    if (!db || !myProfile || !fromUser || !fromUser.id) return 0;
    var total = 0;
    var myIds = [_myId(), _myRawId()].filter(Boolean);
    for (var k = 0; k < myIds.length; k++) {
      try {
        var snap = await db.ref('pendingEarnings/' + _safeFbId(myIds[k])).once('value');
        var promises = [];
        snap.forEach(function(c) {
          var v = c.val() || {};
          if (v.status !== 'pending') return;
          if (String(v.fromId || '') === String(_otherId(fromUser))) {
            total += Number(v.amount) || 0;
            promises.push(db.ref('pendingEarnings/' + _safeFbId(myIds[k]) + '/' + c.key + '/status').set('released'));
          }
        });
        await Promise.all(promises);
      } catch (e) {}
    }
    if (total === 0) return 0;
    await db.ref('users/' + _safeFbId(_myId()) + '/earnings').transaction(function(c) { return (Number(c) || 0) + total; });
    await db.ref('users/' + _safeFbId(_myId()) + '/coins').transaction(function(c) { return (Number(c) || 0) + total; });
    try { await db.ref('earnings/' + _safeFbId(_myId())).push({ amount: total, reason: 'Chat reply to ' + fromUser.name, fromId: _otherId(fromUser), fromName: fromUser.name, ts: Date.now() }); } catch (e) {}
    myProfile.earnings = (myProfile.earnings || 0) + total;
    myProfile.coins = (myProfile.coins || 0) + total;
    saveMyProfileFemale();
    if (typeof showToast !== 'undefined') showToast('✅ +' + total + ' coins - you replied to ' + fromUser.name);
    if (typeof loadEarnings === 'function') loadEarnings();
    if (typeof syncTopEarnings === 'function') syncTopEarnings();
    return total;
  } catch (e) { return 0; }
}
// UPDATE ONLY: claimMyPendings - same logic as releaseMyPending, called BEFORE she sends, so chat+gift credit even if male is offline. No other change.
async function claimMyPendings(fromOtherId) {
  try {
    if (!fromOtherId) return 0;
    return await releaseMyPending({ id: fromOtherId, name: '' });
  } catch (e) { return 0; }
}
window.claimMyPendings = claimMyPendings;
async function showPendingBanner(u) {
  try {
    var db = getDB();
    if (!db || !u) return;
    var s = await db.ref('pendingEarnings/' + _safeFbId(_myId())).once('value');
    var t = 0;
    var soon = 0;
    s.forEach(function(c) {
      var v = c.val() || {};
      if (v.status === 'pending' && String(v.fromId) === String(_otherId(u))) {
        t += Number(v.amount) || 0;
        if (!soon || v.expiresAt < soon) soon = v.expiresAt;
      }
    });
    var el = document.getElementById('pendingBanner');
    if (!el) return;
    if (t > 0) {
      var mins = Math.max(0, Math.ceil((soon - Date.now()) / 60000));
      el.style.display = 'block';
      el.innerHTML = '⏳ <b>' + t + ' coins HELD</b> from ' + u.name + ' - reply within ' + mins + ' min to earn! If you do not reply, they go back to him.';
    } else { el.style.display = 'none'; }
  } catch (e) {}
}
async function checkMyExpiredPending() {
  try {
    var db = getDB();
    if (!db || !myProfile) return;
    var snap = await db.ref('pendingEarnings/' + _safeFbId(_myId())).once('value');
    snap.forEach(function(c) {
      var v = c.val() || {};
      if (v.status === 'pending' && v.expiresAt && Date.now() > Number(v.expiresAt)) {
        db.ref('pendingEarnings/' + _safeFbId(_myId()) + '/' + c.key + '/status').set('refunded').catch(function() {});
        db.ref('users/' + _safeFbId(v.fromId) + '/coins').transaction(function(cur) { return (Number(cur) || 0) + Number(v.amount || 0); }).catch(function() {});
        db.ref('coinHistory/' + _safeFbId(v.fromId)).push({ amount: Number(v.amount || 0), reason: 'Refund - she did not reply in 60 min', ts: Date.now() }).catch(function() {});
        db.ref('refundNotifications/' + _safeFbId(v.fromId)).push({ type: 'refund', amount: Number(v.amount || 0), toName: myProfile.name || 'She', toId: _myId(), fromId: v.fromId, reason: v.reason || 'Chat', ts: Date.now(), _seen: 0 }).catch(function() {});
      }
    });
  } catch (e) {}
}
window.checkMyExpiredPending = checkMyExpiredPending;
async function isBlocked(otherId) {
  if (!myProfile || !otherId) return false;
  try {
    var db = getDB();
    if (!db) return false;
    var s = await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(otherId)).once('value');
    return !!s.val();
  } catch (e) { return false; }
}
async function isBlockedByOther(otherId) {
  if (!myProfile || !otherId) return false;
  try {
    var db = getDB();
    if (!db) return false;
    var s = await db.ref('blocks/' + _safeFbId(otherId) + '/' + _safeFbId(_myId())).once('value');
    return !!s.val();
  } catch (e) { return false; }
}
async function updateBlockUI() {
  var btn = document.getElementById('chatBlockBtn');
  var u = (window.ChatManager && ChatManager.currentChatUser);
  if (!btn || !u) return;
  var blocked = await _withTimeout(isBlocked(_otherId(u)), 2000);
  btn.textContent = blocked ? 'Unblock' : 'Block';
  btn.style.background = blocked ? '#D32F2F' : '#333';
}
async function toggleBlockUser() {
  var u = (window.ChatManager && ChatManager.currentChatUser);
  if (!u) return;
  var db = getDB();
  if (!db) return;
  var blocked = await isBlocked(_otherId(u));
  if (blocked) {
    await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).remove();
    if (typeof showToast !== 'undefined') showToast('✅ Unblocked ' + u.name);
  } else {
    if (!confirm('Block ' + u.name + '?')) return;
    await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).set({ blockedId: _otherId(u), blockedName: u.name, ts: Date.now() });
    if (typeof showToast !== 'undefined') showToast('🚫 Blocked ' + u.name);
  }
  updateBlockUI();
}
window.toggleBlockUser = toggleBlockUser;
function _isMediaUnlockedForMe(m) {
  try {
    if (!m) return true;
    if (!m.lockedForMale) return true;
    if (!m.viewedBy) return false;
    return !!m.viewedBy[_myId()] || !!m.viewedBy[_myRawId()];
  } catch (e) { return false; }
}
function _mediaHtml(m, mine) {
  var isPhoto = (m.type === 'photo');
  var isVideo = (m.type === 'video' || m.type === 'videoMsg');
  if (!isPhoto && !isVideo) return null;
  var key = _msgKeyFor(m);
  var unlocked = _isMediaUnlockedForMe(m);
  if (isPhoto) {
    var src = m.photo || m.url || m.media || '';
    if (!m.lockedForMale || unlocked || mine) { return '<img src="' + src + '" style="max-width:200px;border-radius:10px;pointer-events:none">'; }
    return '<div style="width:200px;height:140px;border-radius:10px;background:#222;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px">📷<b>🔒 Locked Photo</b><span style="font-size:11px;color:#ccc">Pay ' + PHOTO_VIEW_COST + ' coins</span><button data-key="' + key + '" data-cost="' + PHOTO_VIEW_COST + '" data-type="photo" onclick="unlockMediaBtn(this)" style="margin-top:8px;background:#FF8C00;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">👁️ View - ' + PHOTO_VIEW_COST + '</button></div>';
  }
  if (isVideo) {
    var vsrc = m.video || m.url || m.media || '';
    if (!m.lockedForMale || unlocked || mine) { return '<video controls controlsList="nodownload" src="' + vsrc + '" style="max-width:220px;border-radius:10px"></video>'; }
    return '<div style="width:220px;height:140px;border-radius:10px;background:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px">🎬<b>🔒 Locked Video</b><span style="font-size:11px;color:#ccc">Pay ' + VIDEO_VIEW_COST + ' coins</span><button data-key="' + key + '" data-cost="' + VIDEO_VIEW_COST + '" data-type="video" onclick="unlockMediaBtn(this)" style="margin-top:8px;background:#FF8C00;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">▶️ Watch - ' + VIDEO_VIEW_COST + '</button></div>';
  }
  return null;
}
function unlockMediaBtn(el) { if (!el) return; unlockMedia(el.getAttribute('data-key'), Number(el.getAttribute('data-cost') || 0), el.getAttribute('data-type') || 'photo'); }
async function unlockMedia() { return true; }
window.unlockMedia = unlockMedia;
window.unlockMediaBtn = unlockMediaBtn;
function incomeClosePopup() { var p = document.getElementById('incomePopup'); if (p) p.remove(); }
window.incomeClosePopup = incomeClosePopup;
async function deleteIncomeEntry(fbKey, node) {
  if (!myProfile || !_myId()) return;
  var db = getDB();
  try { if (db) await db.ref((node || 'earnings') + '/' + _safeFbId(_myId()) + '/' + fbKey).remove(); } catch (e) {}
  var row = document.getElementById('income-row-' + fbKey);
  if (row) row.remove();
  if (typeof showToast !== 'undefined') showToast('🗑️ Deleted');
}
window.deleteIncomeEntry = deleteIncomeEntry;
function deleteIncomeBtn(el) { if (el) deleteIncomeEntry(el.getAttribute('data-key'), el.getAttribute('data-node')); }
window.deleteIncomeBtn = deleteIncomeBtn;
async function showIncomeHistory() {
  if (document.getElementById('incomePopup')) return;
  var db = getDB();
  var list = [];
  var pendingTotal = 0;
  if (db && myProfile && _myId()) {
    try {
      var snap = await db.ref('earnings/' + _safeFbId(_myId())).once('value');
      snap.forEach(function(c) { var v = c.val() || {}; v._key = c.key; v._node = 'earnings'; if ((v.ts || 0) >= Date.now() - 7 * 24 * 60 * 60 * 1000) list.push(v); });
    } catch (e) {}
    try {
      var psnap = await db.ref('pendingEarnings/' + _safeFbId(_myId())).once('value');
      psnap.forEach(function(c) { var v = c.val() || {}; if (v.status === 'pending') pendingTotal += Number(v.amount) || 0; });
    } catch (e) {}
  }
  list.sort(function(a, b) { return (b.ts || 0) - (a.ts || 0); });
  var total = list.reduce(function(s, x) { return s + (Number(x.amount) || 0); }, 0);
  var rowsHtml = '';
  if (list.length) {
    rowsHtml = list.map(function(x) {
      var when = new Date(x.ts || Date.now()).toLocaleString();
      var label = x.reason || 'Chat';
      return '<div id="income-row-' + x._key + '" style="background:#fff;border-radius:12px;margin-bottom:8px;padding:12px;display:flex;gap:10px;align-items:center"><div style="font-size:26px">💬</div><div style="flex:1;min-width:0"><b style="display:block;font-size:14px">' + String(label).replace(/</g, '&lt;') + '</b><span style="font-size:12px;color:#888">' + when + ' • From ' + String(x.fromName || '').replace(/</g, '&lt;') + '</span></div><b style="color:#25D366">+' + (Number(x.amount) || 0) + '</b><button data-key="' + x._key + '" data-node="' + x._node + '" onclick="deleteIncomeBtn(this)" style="background:#D32F2F;color:#fff;border:none;padding:6px 10px;border-radius:10px;cursor:pointer">🗑️</button></div>';
    }).join('');
  } else { rowsHtml = '<div style="text-align:center;padding:30px;color:#888">No income in last 7 days</div>'; }
  var div = document.createElement('div');
  div.id = 'incomePopup';
  div.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
  div.innerHTML = '<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:19px">💰 Income - Last 7 Days</b><button onclick="incomeClosePopup()" style="border:none;background:none;font-size:28px;cursor:pointer">×</button></div><div style="background:#25D366;color:#fff;padding:12px;border-radius:12px;text-align:center;margin:8px 0"><b style="font-size:20px">Total: +' + total + ' coins</b></div>' + (pendingTotal > 0 ? '<div style="background:#FF9800;color:#fff;padding:10px;border-radius:12px;text-align:center;margin-bottom:12px">⏳ HELD: ' + pendingTotal + ' coins - reply to release</div>' : '') + rowsHtml + '<button onclick="incomeClosePopup()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;cursor:pointer;margin-top:4px">Close</button></div>';
  document.body.appendChild(div);
}
window.showIncomeHistory = showIncomeHistory;
function getFemaleChatUsers() {
  var list = [];
  try { list = JSON.parse(localStorage.getItem('patanisha_allAccounts') || '[]'); } catch (e) {}
  try { var pu = (typeof users !== 'undefined' ? users : []); pu.forEach(function(x) { if (x && !list.find(function(y) { return String(_otherId(y)) === String(_otherId(x)); })) list.push(x); }); } catch (e) {}
  try { getTalkedTo().forEach(function(t) { if (!list.find(function(x) { return String(_otherId(x)) === String(_otherId(t)); })) list.push(t); }); } catch (e) {}
  return list.filter(function(u) {
    if (!u || !u.id) return false;
    if (getTalkedTo().find(function(x) { return String(_otherId(x)) === String(_otherId(u)); })) return true;
    if (u.gender && u.gender.toLowerCase().trim() !== 'male') return false;
    if (myProfile && u.email && myProfile.email && u.email.toLowerCase() === myProfile.email.toLowerCase()) return false;
    if (u.id && String(_otherId(u)) === String(_myId())) return false;
    return true;
  });
}
async function loadUnreadCounts(list) {
  var db = getDB();
  if (!db || !myProfile || !list) return list;
  for (var i = 0; i < list.length; i++) {
    var u = list[i];
    try {
      var ids = _allChatIds(u);
      var meta = null;
      for (var c = 0; c < ids.length; c++) { var snap = await db.ref('chats/' + ids[c] + '/meta').once('value'); var m = snap.val() || null; if (m && (!meta || (m.lastTs || 0) > (meta.lastTs || 0))) meta = m; }
      meta = meta || {};
      var cc = meta['unread_' + _myId()];
      if (cc == null) cc = meta['unread_' + _myRawId()];
      u.unread = cc != null ? Number(cc) || 0 : 0;
      if (meta.lastMsg) u.lastMsg = meta.lastMsg;
      if (meta.lastTs) u.lastTs = meta.lastTs;
    } catch (e) { u.unread = u.unread || 0; }
  }
  return list;
}
var _recordedCallEvents = new Set();
function recordCallEvent(toUser, type, status, seconds) {
  if (!myProfile || !toUser || !toUser.id) return;
  var callId = window._activeCallIdForEvent || _currentCallId || 'unknown';
  var key = callId + '_' + status + '_' + toUser.id;
  if (_recordedCallEvents.has(key)) return;
  _recordedCallEvents.add(key);
  if (_recordedCallEvents.size > 50) { var first = _recordedCallEvents.values().next().value; _recordedCallEvents.delete(first); }
  var typeLabel = (type === 'video') ? 'Video' : 'Voice';
  var text = 'You called ' + (toUser.name || 'User') + ' • No answer';
  if (status === 'rejected') text = 'You declined ' + typeLabel + ' call from ' + (toUser.name || 'User');
  if (status === 'ended') text = typeLabel + ' Call with ' + (toUser.name || 'User') + ' • ' + formatCallTime(seconds || 0);
  var entry = { fromId: _myId(), fromName: myProfile.name, fromAvatar: myProfile.avatar || '', toId: toUser.id, toName: toUser.name || '', type: type || 'voice', status: status || 'missed', seconds: seconds || 0, text: text, ts: Date.now(), callId: callId };
  try {
    if (window.PatanishaDB) {
      window.PatanishaDB.ref('missedCalls/' + _safeFbId(toUser.id)).push(entry);
      var chatId = [String(_myId()), String(toUser.id)].sort().join('_');
      var msgKey = (callId + '_' + status).replace(/[.$#\[\]\/]/g, '_');
      window.PatanishaDB.ref('chats/' + chatId + '/messages/' + msgKey).set({ fromId: 'system', from: 'System', toId: toUser.id, text: text, type: 'call-event', callType: type, callStatus: status, seconds: seconds || 0, ts: Date.now(), time: new Date().toLocaleTimeString(), callId: callId });
      window.PatanishaDB.ref('chats/' + chatId + '/meta').update({ lastMsg: text, lastTs: Date.now() }).catch(function() {});
    }
  } catch (e) {}
}
window.recordCallEvent = recordCallEvent;
var _peerConn = null;
var _localStream = null;
var _currentCallId = null;
var _currentCallType = 'voice';
var _isMuted = false;
var _callTimer = null;
var _callSeconds = 0;
var _callConnected = false;
var _callAnswered = false;
var _currentCallOther = null;
var _callListening = false;
var _callEventRecorded = false;
var _callStatusListener = null;
var _callStartEarnings = 0;
function _showCallUI(user, status, isIncoming) {
  document.querySelectorAll('#callScreen').forEach(function(el) { el.remove(); });
  var cs = document.createElement('div');
  cs.id = 'callScreen';
  cs.style.cssText = 'position:fixed;inset:0;background:#000;z-index:999999;display:flex;flex-direction:column;color:#fff;overflow:hidden';
  document.body.appendChild(cs);
  cs.innerHTML = '<video id="remoteVideo" autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;display:none"></video>'
    + '<div style="position:absolute;top:0;left:0;right:0;padding:18px;text-align:center;z-index:3"><img src="' + getAvatarUrl(user) + '" style="width:80px;height:80px;border-radius:50%;border:3px solid #25D366;object-fit:cover;margin:0 auto"><div style="font-size:22px;font-weight:700;margin-top:8px">' + getDisplayName(user) + '</div><div id="callStatusText" style="font-size:15px;margin-top:4px">' + status + '</div><div id="callCoinText" style="color:#F59E0B;font-size:14px;font-weight:700;margin-top:4px">Earnings: ' + (myProfile ? myProfile.earnings || 0 : 0) + ' coins</div><div id="callTimerText" style="font-size:14px;font-weight:700;margin-top:2px">0 sec • +0 coins</div></div>'
    + '<video id="localVideo" autoplay muted playsinline style="position:absolute;bottom:110px;right:14px;width:120px;height:170px;object-fit:cover;border-radius:14px;border:2px solid #fff;display:none;z-index:4;background:#222"></video>'
    + '<div style="position:absolute;bottom:0;left:0;right:0;padding:18px;display:flex;gap:16px;justify-content:center;z-index:5">'
    + (isIncoming ? '<button onclick="ChatManager.acceptCall()" style="width:70px;height:70px;background:green;border:none;border-radius:50%;font-size:30px;cursor:pointer">📞</button>' : '')
    + '<button onclick="ChatManager.toggleMute()" style="width:60px;height:60px;background:#333;color:#fff;border:none;border-radius:50%;font-size:20px;cursor:pointer">🎤</button><button onclick="ChatManager.endCall()" style="width:70px;height:70px;background:red;border:none;border-radius:50%;font-size:30px;cursor:pointer">📵</button></div>';
  cs.style.display = 'flex';
}
function _cleanupCall() {
  if (_callTimer) { clearInterval(_callTimer); _callTimer = null; }
  if (_peerConn) { try { _peerConn.close(); } catch (e) {} _peerConn = null; }
  if (_localStream) { try { _localStream.getTracks().forEach(function(t) { t.stop(); }); } catch (e) {} _localStream = null; }
  if (_callStatusListener && _currentCallId) { try { getDB().ref('calls/' + _currentCallId + '/status').off('value', _callStatusListener); } catch (e) {} }
  _callStatusListener = null;
  document.querySelectorAll('#callScreen').forEach(function(el) { el.remove(); });
  window._activeCallIdForEvent = _currentCallId;
  _currentCallId = null;
  _callConnected = false;
  _callAnswered = false;
  _currentCallOther = null;
}
function _startCallBilling() {
  _callSeconds = 0;
  _callStartEarnings = Number(myProfile ? myProfile.earnings || 0 : 0);
  if (_callTimer) clearInterval(_callTimer);
  _callTimer = setInterval(function() {
    _callSeconds++;
    var rate = 50;
    if (_currentCallType === 'video') rate = 100;
    var liveEarn = Math.floor(_callSeconds * rate / 60);
    var liveTotal = _callStartEarnings + liveEarn;
    var ct = document.getElementById('callCoinText');
    if (ct) ct.textContent = 'Earnings: ' + liveTotal + ' coins';
    var tt = document.getElementById('callTimerText');
    if (tt) tt.textContent = formatCallTime(_callSeconds) + ' • +' + liveEarn + ' coins';
  }, 1000);
}
function _attachCallStatusListener() {
  var db = getDB();
  if (!db || !_currentCallId) return;
  if (_callStatusListener) { try { db.ref('calls/' + _currentCallId + '/status').off('value', _callStatusListener); } catch (e) {} }
  _callStatusListener = function(snap) {
    if (snap.val() === 'ended') { refreshMyEarningsFromFirebase(); _cleanupCall(); }
    if (snap.val() === 'missed' && !_callAnswered) { _cleanupCall(); }
  };
  db.ref('calls/' + _currentCallId + '/status').on('value', _callStatusListener);
}
async function _startRealCall(user, type) {
  if (!user || !_otherId(user)) { if (typeof showToast !== 'undefined') showToast('Select a person first'); return false; }
  _currentCallType = type;
  _isMuted = false;
  _callConnected = false;
  _callAnswered = false;
  _callEventRecorded = false;
  var db = getDB();
  if (!db) { if (typeof showToast !== 'undefined') showToast('Firebase not loaded'); return false; }
  _currentCallId = getChatId(_myId(), _otherId(user)) + '_' + Date.now();
  window._activeCallIdForEvent = _currentCallId;
  _currentCallOther = { id: _otherId(user), name: user.name || '', avatar: user.avatar || '' };
  _showCallUI(user, type === 'video' ? '📹 Video Calling...' : '📞 Voice Calling...', false);
  try {
    _localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: type === 'video' ? { facingMode: 'user' } : false });
    if (type === 'video') {
      var lv = document.getElementById('localVideo');
      if (lv) { lv.srcObject = _localStream; lv.style.display = 'block'; }
      var rv = document.getElementById('remoteVideo');
      if (rv) rv.style.display = 'block';
    }
  } catch (e) { if (typeof showToast !== 'undefined') showToast('Allow Microphone / Camera to call'); _cleanupCall(); return false; }
  _peerConn = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  _localStream.getTracks().forEach(function(t) { _peerConn.addTrack(t, _localStream); });
  _peerConn.ontrack = function(e) {
    _callConnected = true;
    _callAnswered = true;
    var rv = document.getElementById('remoteVideo');
    if (rv) { rv.srcObject = e.streams[0]; rv.style.display = 'block'; }
    var st = document.getElementById('callStatusText');
    if (st) st.textContent = '✅ Connected';
    _startCallBilling();
  };
  _peerConn.onicecandidate = function(e) { if (e.candidate) db.ref('calls/' + _currentCallId + '/callerCandidates').push(e.candidate.toJSON()); };
  var offer = await _peerConn.createOffer();
  await _peerConn.setLocalDescription(offer);
  // UPDATE ONLY: female call also sends to ALL his ids, same as male fix, so male definitely matches one.
  var _toRawF = user.id || user.userId || _otherId(user);
  var _toDispF = user.displayId || user.display_id || _otherId(user);
  await db.ref('calls/' + _currentCallId).set({ from: _myId(), fromDisplayId: myProfile.displayId || _myId(), fromRawId: _myRawId(), to: _otherId(user), toDisplayId: _toDispF, toRawId: _toRawF, toIds: [_otherId(user), _toDispF, _toRawF], fromIds: [_myId(), _myRawId(), myProfile.displayId || _myId()], fromName: myProfile.name, fromAvatar: myProfile.avatar || '', type: type, offer: { type: offer.type, sdp: offer.sdp }, status: 'ringing', createdAt: Date.now() });
  try {
    await db.ref('userCalls/' + _safeFbId(_toRawF)).child(_currentCallId).set({ callId: _currentCallId, from: _myId(), type: type, ts: Date.now() });
    if (_toDispF !== _toRawF) { await db.ref('userCalls/' + _safeFbId(_toDispF)).child(_currentCallId).set({ callId: _currentCallId, from: _myId(), type: type, ts: Date.now() }); }
  } catch (e) {}
  _attachCallStatusListener();
  var thisCall = _currentCallId;
  setTimeout(async function() {
    if (thisCall !== window._activeCallIdForEvent) return;
    try {
      var s = await db.ref('calls/' + thisCall + '/status').once('value');
      if (s.val() === 'ringing' && !_callAnswered) {
        await db.ref('calls/' + thisCall + '/status').set('missed');
        if (typeof recordCallEvent === 'function') recordCallEvent(user, type, 'missed', 0);
        if (typeof showToast !== 'undefined') showToast('No answer - Missed call left 📞');
        _cleanupCall();
      }
    } catch (e) {}
  }, 35000);
  db.ref('calls/' + _currentCallId + '/answer').on('value', async function(snap) {
    var ans = snap.val();
    if (!ans || !_peerConn || _peerConn.signalingState !== 'have-local-offer') return;
    try {
      _callConnected = true;
      _callAnswered = true;
      await _peerConn.setRemoteDescription(new RTCSessionDescription(ans));
      var st = document.getElementById('callStatusText');
      if (st) st.textContent = '✅ Connected';
      _startCallBilling();
    } catch (e) {}
  });
  db.ref('calls/' + _currentCallId + '/calleeCandidates').on('child_added', function(snap) { if (_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(snap.val())).catch(function() {}); });
  return true;
}
function _handleIncomingCall(snap) {
  var call = snap.val();
  if (!call || call.status !== 'ringing') return;
  if (document.getElementById('callScreen')) return;
  var myIds = [_myId(), _myRawId(), myProfile.displayId].filter(Boolean);
  // UPDATE ONLY: accept toIds / toRawId / fromIds, so male->female call is not ignored.
  var fromIds = [call.from, call.fromDisplayId, call.fromRawId].concat(call.fromIds || []).filter(Boolean);
  if (fromIds.some(function(x) { return myIds.indexOf(x) >= 0; })) return;
  var toIds = [call.to, call.toDisplayId, call.toRawId].concat(call.toIds || []).filter(Boolean);
  if (!toIds.some(function(x) { return myIds.indexOf(x) >= 0; })) return;
  var cName = call.fromName || 'Boy';
  _notifyEverywhere(call.type === 'video' ? 'video_call' : 'voice_call', cName, 'Incoming ' + (call.type === 'video' ? 'Video' : 'Voice') + ' Call - Tap to answer', { id: call.from, name: cName, avatar: call.fromAvatar || '' });
  _currentCallId = snap.key;
  window._activeCallIdForEvent = snap.key;
  _currentCallType = call.type;
  _callConnected = false;
  _callAnswered = false;
  _callEventRecorded = false;
  _currentCallOther = { id: call.from, name: call.fromName || 'Someone', avatar: call.fromAvatar || '' };
  _showCallUI({ name: call.fromName || 'Someone', avatar: call.fromAvatar || '' }, call.type === 'video' ? '📹 Incoming Video Call...' : '📞 Incoming Voice Call...', true);
  _attachCallStatusListener();
}
function _listenForIncomingCalls() {
  if (_callListening) return;
  _callListening = true;
  var db = getDB();
  if (!db || !myProfile) return;
  try {
    db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(function(s) { s.forEach(function(c) { _handleIncomingCall(c); }); }).catch(function() {});
    db.ref('calls').on('child_added', function(snap) { _handleIncomingCall(snap); });
    // UPDATE ONLY: also listen to userCalls inbox, so male->female call always arrives.
    try {
      db.ref('userCalls/' + _safeFbId(_myId())).on('child_added', function(s) { var v = s.val() || {}; if (!v.callId) return; db.ref('calls/' + v.callId).once('value').then(function(cs) { if (cs.val()) _handleIncomingCall(cs); }); });
      db.ref('userCalls/' + _safeFbId(_myRawId())).on('child_added', function(s) { var v = s.val() || {}; if (!v.callId) return; db.ref('calls/' + v.callId).once('value').then(function(cs) { if (cs.val()) _handleIncomingCall(cs); }); });
    } catch (e) {}
  } catch (e) {}
}
window._listenForIncomingCalls = _listenForIncomingCalls;
var ChatManager = { getChatUsers: function() { return getFemaleChatUsers(); }, _inboxList: [], currentChatUser: null, currentChatId: null, _listeners: [], _msgs: [], _lastRenderKey: '' };
ChatManager._renderInboxList = function(list) {
  var content = document.getElementById('inboxContent');
  if (!content) return;
  this._inboxList = list;
  if (!list.length) { content.innerHTML = '<div style="text-align:center;padding:40px;color:#888">No chats yet<br><span style="font-size:12px">Boys will message you here</span></div>'; return; }
  list.sort(function(a, b) { var ua = Number(a.unread || 0); var ub = Number(b.unread || 0); if (ub !== ua) return ub - ua; return (b.lastTs || 0) - (a.lastTs || 0); });
  content.innerHTML = list.map(function(u, idx) {
    var unread = Number(u.unread || 0);
    var timeStr = '';
    if (u.lastTs) timeStr = new Date(u.lastTs).toLocaleDateString([], { month: 'numeric', day: 'numeric' }) + ' ' + new Date(u.lastTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    var badge = '';
    if (unread > 0) badge = '<span style="min-width:24px;height:24px;padding:0 6px;background:#F44336;color:#fff;border-radius:12px;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center">' + (unread > 99 ? '99+' : unread) + '</span>';
    return '<div onclick="ChatManager.openInboxChat(' + idx + ')" style="display:flex;align-items:center;gap:12px;background:#161B22;padding:12px;border-radius:12px;margin-bottom:10px;cursor:pointer"><img src="' + getAvatarUrl(u) + '" style="width:55px;height:55px;border-radius:50%;object-fit:cover;border:2px solid ' + (unread > 0 ? '#F44336' : '#E91E63') + '"><div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff">' + getDisplayName(u) + ' ♂</b><span style="font-size:11px;color:#8B949E;white-space:nowrap">' + timeStr + '</span></div><div style="display:flex;justify-content:space-between;gap:8px;margin-top:2px"><span style="font-size:12px;color:' + (unread > 0 ? '#fff' : '#8B949E') + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (u.lastMsg ? String(u.lastMsg).replace(/</g, '&lt;') : '📍 ' + (u.city || 'Ruiru')) + '</span>' + badge + '</div></div></div>';
  }).join('');
};
ChatManager.openInbox = function() {
  var old = document.getElementById('chatInboxPopup');
  if (old) old.remove();
  var html = '<div id="chatInboxPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;overflow-y:auto;color:#fff"><div style="display:flex;align-items:center;gap:10px;padding:15px;background:#E91E63;position:sticky;top:0"><button onclick="ChatManager.closeInbox()" style="background:#fff;color:#000;border:none;padding:10px 15px;border-radius:10px;font-weight:700;cursor:pointer">← Back</button><h3 style="flex:1;margin:0;color:#fff">💬 Chats - Boys</h3><button onclick="ChatManager.openInbox()" style="background:#fff;border:none;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer">↻</button></div><div id="inboxContent" style="padding:15px"></div></div>';
  document.body.insertAdjacentHTML('beforeend', html);
  _autoDeleteOldChats(true).then(function() {
    var talked = getTalkedTo();
    var all = ChatManager.getChatUsers();
    var instant = talked.map(function(t) { var u = all.find(function(x) { return String(_otherId(x)) === String(_otherId(t)); }) || {}; return { id: _otherId(t), name: t.name || u.name || 'User', avatar: u.avatar || t.avatar || 'https://via.placeholder.com/80', city: u.city || '', lastMsg: '', lastTs: t.lastTs || 0 }; });
    ChatManager._renderInboxList(instant);
    _withTimeout(loadUnreadCounts(instant), 3000).then(function(updated) { if (updated) ChatManager._renderInboxList(updated); });
  });
  try { checkMyExpiredPending(); } catch (e) {}
};
ChatManager.openInboxChat = function(idx) { var u = this._inboxList && this._inboxList[idx]; if (u) this.openChat(u); };
ChatManager.openChatById = function(id) {
  if (typeof id === 'number') return this.openChatByIndex(id);
  var u = this.getChatUsers().find(function(x) { return String(_otherId(x)) === String(id); });
  if (u) { this.openChat(u); return; }
  var talked = getTalkedTo().find(function(x) { return String(_otherId(x)) === String(id); });
  if (talked) { this.openChat({ id: _otherId(talked), name: talked.name, avatar: talked.avatar || '' }); return; }
  if (typeof showToast !== 'undefined') showToast('❌ User not found - reload');
};
ChatManager.openChatByIndex = function(idx) { var u = this.getChatUsers()[idx]; if (u) { this.openChat(u); return; } if (typeof showToast !== 'undefined') showToast('❌ User not found - reload'); };
ChatManager.closeInbox = function() { var el = document.getElementById('chatInboxPopup'); if (el) el.remove(); };
ChatManager.openChat = async function(user) {
  if (!user || !user.id) { if (typeof showToast !== 'undefined') showToast('❌ Could not open chat'); return; }
  if (typeof myProfile === 'undefined' || !myProfile || !_myId()) { if (typeof showToast !== 'undefined') showToast('❌ Please login / reload'); return; }
  _listenForIncomingCalls();
  _startEarningsLiveListener();
  saveTalkedTo(user);
  if (typeof recordProfileVisit === 'function') { try { recordProfileVisit(user); } catch (e) {} }
  this.currentChatUser = user;
  this.closeInbox();
  var old = document.getElementById('chatPopup');
  if (old) old.remove();
  if (this._listeners.length) {
    try { var dbL = getDB(); if (dbL) this._listeners.forEach(function(L) { dbL.ref('chats/' + L.cid + '/messages').off('value', L.fn); }); } catch (e) {}
    this._listeners = [];
  }
  this.currentChatId = getChatId(_myId(), _otherId(user));
  this._lastRenderKey = '';
  var blocked = await _withTimeout(isBlocked(_otherId(user)), 2000);
  var blockedBy = await _withTimeout(isBlockedByOther(_otherId(user)), 2000);
  this._buildChatPopup(user, blocked, blockedBy);
};
ChatManager._buildChatPopup = function(user, blocked, blockedBy) {
  var emojiBtns = ['😊','😂','❤️','😍','👋','🔥','😘','🥰','😉','👍','🙏','💋','😢','😎','🎉','💖','🌹','😇','🤗','😜'].map(function(e) { return '<button onclick="ChatManager.insertEmoji(this.textContent)" style="background:none;border:none;font-size:26px;cursor:pointer;padding:4px">' + e + '</button>'; }).join('');
  var html = '<div id="chatPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;display:flex;flex-direction:column;color:#fff;height:100dvh">'
    + '<div style="display:flex;align-items:center;gap:6px;padding:8px;background:#E91E63;flex-shrink:0;width:100%;box-sizing:border-box;overflow:hidden"><button onclick="ChatManager.closeChat()" style="background:#fff;color:#000;border:none;padding:8px 10px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap">← Back</button><img src="' + getAvatarUrl(user) + '" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid #fff;background:#fff"><div style="flex:1;min-width:0;line-height:1.25"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;font-size:15px">' + getDisplayName(user) + '</b><div style="font-size:11px;color:#FCE4EC">● Online • FREE for you • Reply to earn</div><div id="chatHeaderCoins" style="font-size:12px;color:#FFD700;font-weight:800">💰 ' + (myProfile ? myProfile.earnings || 0 : 0) + '</div></div><button id="chatFollowBtn" onclick="toggleFollowInChat(this)" style="background:#E91E63;color:#fff;border:1px solid #fff;padding:7px 8px;border-radius:18px;font-weight:800;font-size:11px;cursor:pointer">+ Follow</button><button id="chatBlockBtn" onclick="toggleBlockUser()" style="background:' + (blocked ? '#D32F2F' : '#333') + ';color:#fff;border:1px solid #fff;padding:7px 8px;border-radius:18px;font-weight:800;font-size:11px;cursor:pointer">' + (blocked ? 'Unblock' : 'Block') + '</button></div>'
    + ((blocked || blockedBy) ? '<div style="background:#D32F2F;color:#fff;text-align:center;padding:10px;font-size:13px;font-weight:700">' + (blocked ? '🚫 You blocked this user.' : '🚫 This user blocked you.') + '</div>' : '')
    + '<div id="pendingBanner" style="display:none;background:#FF9800;color:#fff;text-align:center;padding:10px;font-size:13px;font-weight:700"></div>'
    + '<div id="chatMessages" style="flex:1;min-height:0;overflow-y:auto;padding:15px 15px 10px;background:#0D1117"></div>'
    + '<div style="background:#161B22;border-top:1px solid #30363D;padding:8px 10px calc(8px + env(safe-area-inset-bottom));flex-shrink:0"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><button onclick="ChatManager.startVoiceMessage()" style="width:42px;height:42px;border:none;border-radius:50%;background:#21262D;font-size:20px;cursor:pointer">🎤</button><input id="chatInput" placeholder="' + (blocked || blockedBy ? 'Blocked' : 'Type message... FREE - reply to earn') + '" ' + (blocked || blockedBy ? 'disabled' : '') + ' style="flex:1;min-width:0;padding:13px 16px;border-radius:25px;border:none;background:#21262D;color:#fff;font-size:15px;outline:none"><button onclick="ChatManager.toggleEmojiPanel()" style="width:42px;height:42px;border:none;border-radius:50%;background:none;font-size:26px;cursor:pointer">😊</button><button onclick="ChatManager.sendChatMessage()" style="width:42px;height:42px;border:none;border-radius:50%;background:#E91E63;color:#fff;font-size:18px;cursor:pointer">✈️</button></div>'
    + '<div id="emojiPanel" style="display:none;flex-wrap:wrap;gap:8px;padding:8px 4px;border-top:1px solid #30363D"><div style="width:100%;display:flex;justify-content:space-between"><b style="font-size:13px;color:#8B949E">Emojis</b><button onclick="ChatManager.closeEmojiPanel()" style="background:#21262D;border:none;padding:6px 14px;border-radius:20px;font-weight:700;cursor:pointer;color:#fff">← Back</button></div>' + emojiBtns + '</div>'
    + '<div style="display:flex;justify-content:space-around;padding:6px 2px 2px"><button onclick="sendFriendRequestInChat()" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px">🤝</button><button onclick="ChatManager.startVoiceCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px">📞</button><button onclick="ChatManager.startVideoCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px">📹</button><button onclick="ChatManager.openGiftPanel(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px">🎁</button><button onclick="ChatManager.openGallery()" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px">🖼️</button><button onclick="ChatManager.openCamera()" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px">📷</button><button onclick="ChatManager.openVideoPicker()" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px">🎬</button></div></div></div>'
    + '<input type="file" id="photoCameraInput" accept="image/*" capture="environment" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0])">'
    + '<input type="file" id="photoGalleryInput" accept="image/*" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0])">'
    + '<input type="file" id="videoGalleryInput" accept="video/*" style="display:none" onchange="ChatManager.handleVideoSelected(this.files[0])">';
  document.body.insertAdjacentHTML('beforeend', html);
  this.enableChatProtection();
  this.startListening();
  this.markChatAsRead();
  if (typeof updateChatFollowUI === 'function') updateChatFollowUI();
  updateBlockUI();
  showPendingBanner(user);
  try { checkMyExpiredPending(); } catch (e) {}
  var inp = document.getElementById('chatInput');
  if (inp) inp.addEventListener('keydown', function(e) { if (e.key === 'Enter') ChatManager.sendChatMessage(); });
};
ChatManager.markChatAsRead = function() {
  try {
    var db = getDB();
    if (!db || !this.currentChatId) return;
    db.ref('chats/' + this.currentChatId + '/meta').update({ readByFemale: Date.now() }).catch(function() {});
    var self = this;
    db.ref('chats/' + this.currentChatId + '/messages').once('value').then(function(snap) {
      snap.forEach(function(c) { var m = c.val() || {}; if (String(m.fromId) !== String(_myId()) && m.status !== 'read') { db.ref('chats/' + self.currentChatId + '/messages/' + c.key).update({ status: 'read' }).catch(function() {}); } });
    });
  } catch (e) {}
};
ChatManager._chatProtected = false;
ChatManager.enableChatProtection = function() {
  var box = document.getElementById('chatPopup');
  if (box) { box.style.webkitTouchCallout = 'none'; box.style.userSelect = 'none'; }
  if (this._chatProtected) return;
  this._chatProtected = true;
  document.addEventListener('contextmenu', function(e) { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
  document.addEventListener('copy', function(e) { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
};
ChatManager.toggleEmojiPanel = function() { var p = document.getElementById('emojiPanel'); if (!p) return; p.style.display = (p.style.display === 'none' || !p.style.display) ? 'flex' : 'none'; };
ChatManager.closeEmojiPanel = function() { var p = document.getElementById('emojiPanel'); if (p) p.style.display = 'none'; };
ChatManager.insertEmoji = function(e) { var inp = document.getElementById('chatInput'); if (inp) { inp.value += e; inp.focus(); } };
ChatManager.startListening = function() {
  var cached = this.currentChatId ? getCachedMsgs(this.currentChatId) : [];
  this._msgs = cached;
  this.renderMessages(cached, true);
  var db = getDB();
  if (!db || !this.currentChatId) return;
  var self = this;
  this._listeners = [];
  var cid = this.currentChatId;
  var fn = function(snap) {
    var msgs = [];
    snap.forEach(function(c) { var v = c.val() || {}; v._key = c.key; msgs.push(v); });
    var seen = {};
    var dedup = [];
    msgs.forEach(function(m) { var k = m._key || ('ts_' + (m.ts || 0) + '_' + (m.fromId || '')); if (!seen[k]) { seen[k] = 1; dedup.push(m); } });
    dedup.sort(function(a, b) { return (a.ts || 0) - (b.ts || 0); });
    self._msgs = dedup.slice(-25);
    saveCachedMsgs(self.currentChatId, self._msgs);
    self.renderMessages(self._msgs, false);
  };
  try { db.ref('chats/' + cid + '/messages').limitToLast(25).on('value', fn); self._listeners.push({ cid: cid, fn: fn }); } catch (e) {}
};
ChatManager.renderMessages = function(msgs, force) {
  var box = document.getElementById('chatMessages');
  if (!box) return;
  var renderKey = (msgs || []).length + '_' + ((msgs || []).length ? ((msgs[msgs.length - 1] || {}).ts || 0) + '_' + ((msgs[msgs.length - 1] || {}).text || '') : '');
  if (!force && renderKey === this._lastRenderKey) return;
  this._lastRenderKey = renderKey;
  (msgs || []).forEach(function(m) {
    if (m.giftCoins && String(m.fromId) !== String(_myId())) {
      var gk = 'gift_' + (m._key || m.ts || '');
      try {
        var seenG = JSON.parse(localStorage.getItem('patanisha_gift_credited') || '[]');
        if (seenG.indexOf(gk) < 0) { seenG.push(gk); localStorage.setItem('patanisha_gift_credited', JSON.stringify(seenG.slice(-200))); if (typeof creditLadyCoins === 'function') creditLadyCoins(Number(m.giftCoins), 'Gift - ' + (m.giftName || 'Gift'), gk); }
      } catch (e) {}
    }
  });
  if (!msgs || msgs.length === 0) { box.innerHTML = '<div style="text-align:center;color:#8B949E;padding:30px">Say Hi to ' + getDisplayName(this.currentChatUser) + ' 👋<br><span style="font-size:12px">FREE for you - reply to earn HELD coins</span></div>'; return; }
  var seenCallMsg = new Set();
  var filtered = (msgs || []).filter(function(m) {
    if (m && m.type === 'call-event' && m.callId) { var ck = m.callId + '_' + (m.callStatus || m.status || ''); if (seenCallMsg.has(ck)) return false; seenCallMsg.add(ck); }
    return true;
  });
  function earnStateFor(boyMsg, boyIndex) {
    for (var i = boyIndex + 1; i < filtered.length; i++) { if (String(filtered[i].fromId) === String(_myId()) && filtered[i].type !== 'call-event') return 'replied'; }
    if (Date.now() - (boyMsg.ts || 0) > 60 * 60 * 1000) return 'timeout';
    return 'pending';
  }
  var self = this;
  var wasAtBottom = (box.scrollHeight - box.scrollTop - box.clientHeight) < 80;
  box.innerHTML = filtered.map(function(m, idx) {
    if (m.type === 'missed' || m.type === 'call-event') {
      var st = m.callStatus || m.status || 'missed';
      var bg = '#333';
      var icon = '📞';
      if (st === 'rejected') { bg = '#D32F2F'; icon = '📵'; }
      else if (st === 'ended') { bg = '#25D366'; icon = '✅'; }
      return '<div style="text-align:center;margin:10px 0"><span style="display:inline-block;background:' + bg + ';color:#fff;padding:8px 14px;border-radius:20px;font-size:13px">' + icon + ' ' + String(m.text || 'Call event').replace(/</g, '&lt;') + '</span></div>';
    }
    var mine = (String(m.fromId) === String(_myId()));
    var mediaHtml = _mediaHtml(m, mine);
    var inner = '';
    if (mediaHtml) inner = mediaHtml;
    else if (m.type === 'voice') inner = '<audio controls controlsList="nodownload" src="' + (m.audio || '') + '" style="max-width:200px"></audio>';
    else inner = String(m.text || '').replace(/</g, '&lt;');
    if (mine && m.lockedForMale && (m.type === 'photo' || m.type === 'video')) inner += '<div style="font-size:11px;color:#FFD700;margin-top:4px">🔒 Male pays ' + (m.type === 'photo' ? PHOTO_VIEW_COST : VIDEO_VIEW_COST) + ' to view • You earn it</div>';
    if (m.giftCoins && !mine) inner += '<div style="background:#FFD700;color:#000;padding:10px;border-radius:12px;text-align:center;margin-top:8px;font-weight:800">🎁 You got gift • +' + m.giftCoins + ' coins</div>';
    if (m.giftCoins && mine) inner += '<div style="font-size:11px;color:#aaa;margin-top:4px">Gift sent • -' + m.giftCoins + ' coins</div>';
    if (m.status === 'sending') inner += '<div style="font-size:11px;color:#FFD700">⏳ Sending...</div>';
    var earnHtml = '';
    if (!mine && m.type !== 'call-event' && !m.giftCoins) {
      var st2 = earnStateFor(m, idx);
      var realAmt = Number(m.cost || m.coins || 10);
      if (st2 === 'replied') earnHtml = '<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px">Replied, got ' + realAmt + ' coins 🪙</div>';
      else if (st2 === 'timeout') earnHtml = '<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px">Timeout, Missed ' + realAmt + ' coins • Refunded to him 🪙</div>';
      else earnHtml = '<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px">Reply to get ' + realAmt + ' coins 🪙</div>';
    }
    return '<div style="display:flex;align-items:flex-end;gap:6px;justify-content:' + (mine ? 'flex-end' : 'flex-start') + ';margin:8px 0"><span style="display:inline-block;background:' + (mine ? '#E91E63' : '#161B22') + ';color:#fff;padding:10px 14px;border-radius:15px;max-width:75%;text-align:left">' + inner + earnHtml + '<div style="font-size:10px;color:#aaa;margin-top:3px">' + (m.time || '') + '</div></span></div>';
  }).join('');
  if (wasAtBottom || force) box.scrollTop = box.scrollHeight;
};
ChatManager.closeChat = function() {
  if (this._listeners.length) {
    try { var db0 = getDB(); if (db0) { this._listeners.forEach(function(L) { db0.ref('chats/' + L.cid + '/messages').off('value', L.fn); }); } } catch (e) {}
  }
  this._listeners = [];
  var el = document.getElementById('chatPopup');
  if (el) el.remove();
};
ChatManager.sendChatMessage = async function() {
  var ep = document.getElementById('emojiPanel');
  if (ep) ep.style.display = 'none';
  var inp = document.getElementById('chatInput');
  if (!inp || !this.currentChatUser) return;
  var msg = inp.value;
  if (!msg.trim()) return;
  inp.value = '';
  var ok = await this.sendMessage(this.currentChatUser, msg);
  if (!ok) inp.value = msg;
};
ChatManager.sendMessage = async function(toUser, message) {
  if (!message || !message.trim()) return false;
  var to = (typeof toUser === 'string') ? { name: toUser, id: toUser } : toUser;
  to.id = _otherId(to);
  to.displayId = _otherId(to);
  var blocked = await _withTimeout(isBlocked(to.id), 2000);
  if (blocked) { if (typeof showToast !== 'undefined') showToast('You blocked ' + to.name); return false; }
  var blockedBy = await _withTimeout(isBlockedByOther(to.id), 2000);
  if (blockedBy) { if (typeof showToast !== 'undefined') showToast('You are blocked by ' + to.name); return false; }
  saveTalkedTo(to);
  var db = getDB();
  if (!db) { if (typeof showToast !== 'undefined') showToast('Firebase not loaded - reload page'); return false; }
  // UPDATE ONLY: claim pending BEFORE sending, so chat+gift credit even if male is offline.
  try { await claimMyPendings(_otherId(to)); } catch (e) {}
  var chatId = getChatId(_myId(), _otherId(to));
  var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(to), to: to.name, text: message, type: 'text', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost: 0, _tempId: 'tmp_' + Date.now() };
  this._msgs = [].concat(this._msgs || [], [newMsg]);
  saveCachedMsgs(chatId, this._msgs);
  this._lastRenderKey = '';
  this.renderMessages(this._msgs, true);
  try {
    var key = await writeAll(to, Object.assign({}, newMsg, { status: 'sent' }));
    newMsg.status = 'sent';
    newMsg._key = key;
    delete newMsg._tempId;
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs, true);
    try { await releaseMyPending(to); } catch (e) {}
    try { showPendingBanner(to); } catch (e) {}
    return true;
  } catch (e) {
    this._msgs = this._msgs.filter(function(m) { return m !== newMsg; });
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs, true);
    if (typeof showToast !== 'undefined') showToast('❌ Send failed - try again');
    return false;
  }
};
ChatManager.startVoiceCall = function(user) { _listenForIncomingCalls(); return _startRealCall(user, 'voice'); };
ChatManager.startVideoCall = function(user) { _listenForIncomingCalls(); return _startRealCall(user, 'video'); };
ChatManager.acceptCall = async function() {
  _callAnswered = true;
  var db = getDB();
  if (!db || !_currentCallId) return;
  var st = document.getElementById('callStatusText');
  if (st) st.textContent = 'Connecting...';
  try { _localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: _currentCallType === 'video' ? { facingMode: 'user' } : false }); } catch (e) { if (typeof showToast !== 'undefined') showToast('Allow Mic/Camera'); this.endCall(); return; }
  if (_currentCallType === 'video') { var lv = document.getElementById('localVideo'); if (lv) { lv.srcObject = _localStream; lv.style.display = 'block'; } }
  var snap = await db.ref('calls/' + _currentCallId).once('value');
  var call = snap.val();
  if (!call) return;
  if (!_currentCallOther && call) _currentCallOther = { id: call.from, name: call.fromName || '', avatar: call.fromAvatar || '' };
  try { await db.ref('calls/' + _currentCallId + '/status').set('connected'); } catch (e) {}
  _peerConn = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  _localStream.getTracks().forEach(function(t) { _peerConn.addTrack(t, _localStream); });
  _peerConn.ontrack = function(e) {
    _callConnected = true;
    var rv = document.getElementById('remoteVideo');
    if (rv) { rv.srcObject = e.streams[0]; rv.style.display = 'block'; }
    var s = document.getElementById('callStatusText');
    if (s) s.textContent = '✅ Connected';
    _startCallBilling();
  };
  _peerConn.onicecandidate = function(e) { if (e.candidate) db.ref('calls/' + _currentCallId + '/calleeCandidates').push(e.candidate.toJSON()); };
  await _peerConn.setRemoteDescription(new RTCSessionDescription(call.offer));
  var answer = await _peerConn.createAnswer();
  await _peerConn.setLocalDescription(answer);
  await db.ref('calls/' + _currentCallId + '/answer').set({ type: answer.type, sdp: answer.sdp });
  var s2 = document.getElementById('callStatusText');
  if (s2) s2.textContent = '✅ Connected';
  _startCallBilling();
  _attachCallStatusListener();
  db.ref('calls/' + _currentCallId + '/callerCandidates').on('child_added', function(s) { if (_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(s.val())).catch(function() {}); });
};
ChatManager.endCall = async function() {
  try {
    var db = getDB();
    if (_currentCallId && db) {
      var callIdToEnd = _currentCallId;
      var snap = await db.ref('calls/' + callIdToEnd).once('value');
      var call = snap.val() || {};
      var otherUser = _currentCallOther || ChatManager.currentChatUser || { id: String(call.from) === String(_myId()) ? call.to : call.from, name: call.fromName || '', avatar: call.fromAvatar || '' };
      window._activeCallIdForEvent = callIdToEnd;
      if (call.status === 'ringing' && String(call.to) === String(_myId()) && !_callAnswered) {
        if (!_callEventRecorded) { _callEventRecorded = true; recordCallEvent({ id: call.from, name: call.fromName, avatar: call.fromAvatar }, call.type || _currentCallType || 'voice', 'rejected', 0); }
      } else if ((_callConnected || _callAnswered) && _callSeconds > 5) {
        if (!_callEventRecorded) { _callEventRecorded = true; recordCallEvent(otherUser, call.type || _currentCallType || 'voice', 'ended', _callSeconds); }
        setTimeout(function() { refreshMyEarningsFromFirebase(); }, 1200);
      } else if (call.status === 'ringing' && String(call.from) === String(_myId()) && !_callAnswered) {
        if (!_callEventRecorded) { _callEventRecorded = true; recordCallEvent(otherUser, call.type || _currentCallType || 'voice', 'missed', 0); }
      }
      await db.ref('calls/' + callIdToEnd + '/status').set('ended');
    }
  } catch (e) {}
  _cleanupCall();
  if (typeof showToast !== 'undefined') showToast('Call ended');
};
ChatManager.toggleMute = function() {
  if (!_localStream) return;
  _isMuted = !_isMuted;
  _localStream.getAudioTracks().forEach(function(t) { t.enabled = !_isMuted; });
  if (typeof showToast !== 'undefined') showToast(_isMuted ? 'Muted 🔇' : 'Unmuted 🎤');
};
ChatManager.openGallery = function() { var i = document.getElementById('photoGalleryInput'); if (i) { i.value = ''; i.click(); } };
ChatManager.openCamera = function() { var i = document.getElementById('photoCameraInput'); if (i) { i.value = ''; i.click(); } };
ChatManager.openVideoPicker = function() { var i = document.getElementById('videoGalleryInput'); if (i) { i.value = ''; i.click(); } };
ChatManager.handlePhotoSelected = function(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { if (typeof showToast !== 'undefined') showToast('Please select a photo.'); return; }
  var self = this;
  var reader = new FileReader();
  reader.onload = function(e) {
    var img = new Image();
    img.onload = function() {
      var maxW = 1000; var maxH = 1000; var w = img.width; var h = img.height;
      if (w > maxW) { h = h * (maxW / w); w = maxW; }
      if (h > maxH) { w = w * (maxH / h); h = maxH; }
      var c = document.createElement('canvas');
      c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      self.sendPhoto(self.currentChatUser, c.toDataURL('image/jpeg', 0.7));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};
ChatManager.handleVideoSelected = function(file) {
  if (!file) return;
  var self = this;
  var name = String(file.name || '').toLowerCase();
  var isVideoByName = name.indexOf('.mp4') >= 0 || name.indexOf('.webm') >= 0 || name.indexOf('.mov') >= 0 || name.indexOf('.3gp') >= 0 || name.indexOf('.mkv') >= 0;
  var isVideoByType = file.type && String(file.type).indexOf('video/') === 0;
  if (!isVideoByType && !isVideoByName) {
    if (typeof showToast !== 'undefined') showToast('Please select a video. Got: ' + (file.type || 'unknown') + ' / ' + (file.name || 'no name'));
    return;
  }
  var url = URL.createObjectURL(file);
  var probe = document.createElement('video');
  probe.preload = 'metadata';
  probe.src = url;
  probe.onloadedmetadata = function() {
    var dur = probe.duration || 0;
    URL.revokeObjectURL(url);
    var needsTrim = dur > 30 || file.size > 15 * 1024 * 1024;
    if (!needsTrim) {
      var r = new FileReader();
      r.onload = function(e) { self.sendVideo(self.currentChatUser, e.target.result); };
      r.readAsDataURL(file);
      return;
    }
    if (typeof showToast !== 'undefined') showToast('✂️ Autotrimming video to 30s to fit...');
    ChatManager._autoTrimVideo(file, 30, function(dataUrl) {
      if (!dataUrl) { if (typeof showToast !== 'undefined') showToast('❌ Trim failed - try a shorter video'); return; }
      self.sendVideo(self.currentChatUser, dataUrl);
    });
  };
  probe.onerror = function() {
    URL.revokeObjectURL(url);
    var r2 = new FileReader();
    r2.onload = function(e) { self.sendVideo(self.currentChatUser, e.target.result); };
    r2.readAsDataURL(file);
  };
};
ChatManager._autoTrimVideo = function(file, maxSec, cb) {
  try {
    var url = URL.createObjectURL(file);
    var video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    video.onloadedmetadata = function() {
      var w = video.videoWidth || 480;
      var h = video.videoHeight || 480;
      var scale = Math.min(1, 360 / Math.max(w, h));
      var cw = Math.round(w * scale / 2) * 2;
      var ch = Math.round(h * scale / 2) * 2;
      var canvas = document.createElement('canvas');
      canvas.width = cw; canvas.height = ch;
      var ctx = canvas.getContext('2d');
      var stream = canvas.captureStream(24);
      var rec = null;
      try { rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 500000 }); }
      catch (e) { try { rec = new MediaRecorder(stream, { videoBitsPerSecond: 500000 }); } catch (e2) { URL.revokeObjectURL(url); cb(null); return; } }
      var chunks = [];
      rec.ondataavailable = function(e) { if (e.data.size) chunks.push(e.data); };
      rec.onstop = function() {
        URL.revokeObjectURL(url);
        var blob = new Blob(chunks, { type: 'video/webm' });
        if (blob.size > 15 * 1024 * 1024) { cb(null); return; }
        var fr = new FileReader();
        fr.onload = function(e) { cb(e.target.result); };
        fr.readAsDataURL(blob);
      };
      try { video.playbackRate = 2.0; } catch (e) {}
      video.play().catch(function() {});
      rec.start(500);
      var drawTimer = setInterval(function() {
        try { ctx.drawImage(video, 0, 0, cw, ch); } catch (e) {}
        if (video.currentTime >= maxSec || video.ended) { clearInterval(drawTimer); try { rec.stop(); } catch (e) {} try { video.pause(); } catch (e) {} }
      }, 40);
      setTimeout(function() { if (rec.state === 'recording') { clearInterval(drawTimer); try { rec.stop(); } catch (e) {} } }, (maxSec + 2) * 1000);
    };
    video.onerror = function() { URL.revokeObjectURL(url); cb(null); };
  } catch (e) { cb(null); }
};
ChatManager.sendPhoto = async function(toUser, photoData) {
  if (!myProfile) return false;
  toUser.id = _otherId(toUser);
  saveTalkedTo(toUser);
  var chatId = getChatId(_myId(), _otherId(toUser));
  var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'photo', photo: photoData, text: '📷 Photo - 10 coins to view', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', lockedForMale: true, viewCost: PHOTO_VIEW_COST, viewedBy: {}, cost: 0, _tempId: 'tmp_' + Date.now() };
  this._msgs = [].concat(this._msgs || [], [newMsg]);
  saveCachedMsgs(chatId, this._msgs);
  this.renderMessages(this._msgs, true);
  try { var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' })); newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId; saveCachedMsgs(chatId, this._msgs); this.renderMessages(this._msgs, true); return true; } catch (e) { return false; }
};
ChatManager.sendVideo = async function(toUser, videoData) {
  if (!myProfile) return false;
  toUser.id = _otherId(toUser);
  saveTalkedTo(toUser);
  var chatId = getChatId(_myId(), _otherId(toUser));
  var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'video', video: videoData, text: '🎬 Video - 20 coins to watch', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', lockedForMale: true, viewCost: VIDEO_VIEW_COST, viewedBy: {}, cost: 0, _tempId: 'tmp_' + Date.now() };
  this._msgs = [].concat(this._msgs || [], [newMsg]);
  saveCachedMsgs(chatId, this._msgs);
  this.renderMessages(this._msgs, true);
  if (typeof showToast !== 'undefined') showToast('📤 Uploading video... please wait');
  try { var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' })); newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId; saveCachedMsgs(chatId, this._msgs); this.renderMessages(this._msgs, true); return true; } catch (e) { return false; }
};
ChatManager.mediaRecorder = null;
ChatManager.audioChunks = [];
ChatManager._recTimer = null;
ChatManager.startVoiceMessage = function() {
  if (this.mediaRecorder && this.mediaRecorder.state === 'recording') { this.stopVoiceMessage(); return true; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { if (typeof showToast !== 'undefined') showToast('Voice recording not supported'); return false; }
  var self = this;
  navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
    self.audioChunks = [];
    self.mediaRecorder = new MediaRecorder(stream);
    self.mediaRecorder.ondataavailable = function(e) { if (e.data.size > 0) self.audioChunks.push(e.data); };
    self.mediaRecorder.onstop = function() { var b = new Blob(self.audioChunks, { type: self.mediaRecorder.mimeType || 'audio/webm' }); stream.getTracks().forEach(function(t) { t.stop(); }); self.finishVoiceMessage(b); };
    self.mediaRecorder.start();
    var old = document.getElementById('voiceRecBar');
    if (old) old.remove();
    var bar = document.createElement('div');
    bar.id = 'voiceRecBar';
    bar.style.cssText = 'position:fixed;bottom:110px;left:12px;right:12px;background:#D32F2F;color:#fff;padding:14px;border-radius:16px;z-index:999999;display:flex;align-items:center;gap:10px;justify-content:space-between';
    bar.innerHTML = '<span>🔴 <b>Recording...</b> <span id="voiceRecTime">0:00</span></span><button onclick="ChatManager.stopVoiceMessage()" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:20px;font-weight:800;cursor:pointer">✅ Send</button><button onclick="ChatManager.cancelVoiceMessage()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:700;cursor:pointer">✕ Cancel</button>';
    document.body.appendChild(bar);
    var sec = 0;
    self._recTimer = setInterval(function() { sec++; var el = document.getElementById('voiceRecTime'); if (el) el.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); if (sec >= 3600) self.stopVoiceMessage(); }, 1000);
  }).catch(function() { if (typeof showToast !== 'undefined') showToast('Microphone permission required'); });
  return true;
};
ChatManager.stopVoiceMessage = function() {
  if (this._recTimer) clearInterval(this._recTimer);
  this._recTimer = null;
  var bar = document.getElementById('voiceRecBar');
  if (bar) bar.remove();
  if (this.mediaRecorder && this.mediaRecorder.state === 'recording') this.mediaRecorder.stop();
};
ChatManager.cancelVoiceMessage = function() {
  if (this._recTimer) clearInterval(this._recTimer);
  this._recTimer = null;
  var bar = document.getElementById('voiceRecBar');
  if (bar) bar.remove();
  this.audioChunks = [];
  if (this.mediaRecorder && this.mediaRecorder.state === 'recording') { this.mediaRecorder.onstop = null; try { this.mediaRecorder.stop(); } catch (e) {} }
  if (typeof showToast !== 'undefined') showToast('Voice cancelled');
};
ChatManager.finishVoiceMessage = function(audioBlob) {
  if (!audioBlob || audioBlob.size === 0) { if (typeof showToast !== 'undefined') showToast('No voice recording captured.'); return; }
  var self = this;
  var reader = new FileReader();
  reader.onload = function(e) { self.sendVoiceMessage(self.currentChatUser, e.target.result); };
  reader.readAsDataURL(audioBlob);
};
ChatManager.sendVoiceMessage = async function(toUser, audioData) {
  if (typeof myProfile === 'undefined' || !myProfile) return false;
  toUser.id = _otherId(toUser);
  saveTalkedTo(toUser);
  var chatId = getChatId(_myId(), _otherId(toUser));
  var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'voice', audio: audioData, text: '🎤 Voice', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost: 0, _tempId: 'voice_' + Date.now() };
  this._msgs = [].concat(this._msgs || [], [newMsg]);
  saveCachedMsgs(chatId, this._msgs);
  this.renderMessages(this._msgs, true);
  try { var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' })); newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId; saveCachedMsgs(chatId, this._msgs); this.renderMessages(this._msgs, true); try { await releaseMyPending(toUser); } catch (e) {} return true; } catch (e) { return false; }
};
ChatManager.giftList = [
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
];
ChatManager.openGiftPanel = function(user) {
  var giftId = 'giftPanelPopup';
  if (document.getElementById(giftId)) document.getElementById(giftId).remove();
  var giftBtns = this.giftList.map(function(g, i) { return '<button data-idx="' + i + '" data-panel="' + giftId + '" onclick="selectGiftBtn(this)" style="background:#21262D;color:#fff;border:1px solid #30363D;border-radius:18px;min-height:140px;cursor:pointer;padding:8px 5px"><div style="font-size:50px">' + g.icon + '</div><div style="font-size:14px;font-weight:600;color:#F59E0B">' + g.coins + ' coins</div><div style="margin-top:5px;font-size:14px">' + g.name + '</div></button>'; }).join('');
  var html = '<div id="' + giftId + '" style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:650px;max-height:90vh;background:#161B22;color:#fff;border-radius:25px 25px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:18px 20px 12px;display:flex;align-items:center;justify-content:space-between"><div style="font-size:22px;font-weight:800">Send Gift 🎁 - You pay</div><button onclick="giftClosePanel()" style="background:#21262D;color:#fff;border:none;border-radius:50%;font-size:25px;cursor:pointer">×</button></div><div style="flex:1;overflow-y:auto;padding:0 12px 20px"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">' + giftBtns + '</div></div><div style="padding:12px 20px;border-top:1px solid #30363D;color:#8B949E;font-size:13px;text-align:center">Sending gift to <strong style="color:#fff">' + getDisplayName(user) + '</strong> • Balance: ' + (myProfile ? (myProfile.earnings || myProfile.coins || 0) : 0) + ' coins</div></div></div>';
  document.body.insertAdjacentHTML('beforeend', html);
};
ChatManager.selectGift = function(index, giftPanelId) { var g = this.giftList[index]; if (!g) return; this.sendGift(g, this.currentChatUser, giftPanelId); };
ChatManager.sendGift = async function(gift, toUser, giftPanelId) {
  if (typeof myProfile === 'undefined' || !myProfile) return false;
  // LADIES PAY FOR GIFT ALSO - same prices as male. Deduct from her earnings/coins first. Nothing else changed.
  var bal = Number(myProfile.earnings || myProfile.coins || 0);
  if (bal < Number(gift.coins || 0)) { if (typeof showToast !== 'undefined') showToast('❌ Not enough coins for ' + gift.name + ' - need ' + gift.coins); return false; }
  saveTalkedTo(toUser);
  var chatId = getChatId(_myId(), _otherId(toUser));
  var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, text: gift.icon + ' Sent ' + gift.name + ' gift (' + gift.coins + ' coins)', type: 'text', giftName: gift.name, giftCoins: gift.coins, giftIcon: gift.icon, time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sent', cost: gift.coins, _isMyGift: 1 };
  // Deduct locally + Firebase - lady pays
  myProfile.earnings = Math.max(0, Number(myProfile.earnings || 0) - Number(gift.coins || 0));
  myProfile.coins = Math.max(0, Number(myProfile.coins || 0) - Number(gift.coins || 0));
  saveMyProfileFemale();
  try {
    var dbD = getDB();
    if (dbD) {
      dbD.ref('users/' + _safeFbId(_myId()) + '/earnings').transaction(function(cur) { return Math.max(0, (Number(cur || 0) - Number(gift.coins || 0))); });
      dbD.ref('users/' + _safeFbId(_myId()) + '/coins').transaction(function(cur) { return Math.max(0, (Number(cur || 0) - Number(gift.coins || 0))); });
    }
  } catch (e) {}
  this._msgs = [].concat(this._msgs || [], [newMsg]);
  saveCachedMsgs(chatId, this._msgs);
  this._lastRenderKey = '';
  this.renderMessages(this._msgs, true);
  try { await writeAll(toUser, newMsg); } catch (e) {}
  if (document.getElementById(giftPanelId)) document.getElementById(giftPanelId).remove();
  if (typeof showToast !== 'undefined') showToast('🎁 Gift sent - ' + gift.coins + ' coins');
};
function giftClosePanel() { var p = document.getElementById('giftPanelPopup'); if (p) p.remove(); }
window.giftClosePanel = giftClosePanel;
window.ChatManager = ChatManager;
window.chatsLoading = false;
window.openChatById = function(id) { if (typeof id === 'number') return ChatManager.openChatByIndex(id); return ChatManager.openChatById(id); };
window.openChatByIndex = function(idx) { return ChatManager.openChatByIndex(idx); };
window.openChatFromProfile = function(id) { return window.openChatById(id); };
window.openChatFromHome = function(id) { return window.openChatById(id); };
window.openChats = function() { return ChatManager.openInbox(); };
window.showChats = function() { return ChatManager.openInbox(); };
window.openInbox = function() { return ChatManager.openInbox(); };
window.openInboxSafe = function() { if (window.ChatManager && ChatManager.openInbox) ChatManager.openInbox(); else alert('Chat not loaded - female.js failed. Check script line is female.js?v=1054'); };
window.toggleFollowInChat = async function(btn) {
  var u = ChatManager.currentChatUser;
  if (!u) return;
  var b = btn || document.getElementById('chatFollowBtn');
  var isFollowing = b && b.textContent.indexOf('Following') >= 0;
  if (b) { b.textContent = isFollowing ? '+ Follow' : '✓ Following'; b.style.background = isFollowing ? '#E91E63' : '#25D366'; b.disabled = true; }
  try { if (typeof toggleFollow === 'function') await toggleFollow(u); } catch (e) {}
  if (b) b.disabled = false;
  if (typeof updateChatFollowUI === 'function') { try { updateChatFollowUI(); } catch (e) {} }
  setTimeout(function() { var bb = document.getElementById('chatFollowBtn'); if (bb && !isFollowing && bb.textContent.indexOf('Following') < 0) { bb.textContent = '✓ Following'; bb.style.background = '#25D366'; } }, 300);
};
window.sendFriendRequestInChat = function() { var u = ChatManager.currentChatUser; if (!u) return; if (typeof sendFriendRequest === 'function') sendFriendRequest(u); };
window.selectGiftBtn = function(el) { if (!el) return; ChatManager.selectGift(Number(el.getAttribute('data-idx') || 0), el.getAttribute('data-panel') || 'giftPanelPopup'); };
window.releaseMyPending = releaseMyPending;
window.showPendingBanner = showPendingBanner;
window.refreshMyEarningsFromFirebase = refreshMyEarningsFromFirebase;
try { _listenForIncomingCalls(); } catch (e) {}
try { setTimeout(function() { if (typeof _listenGlobalNotifs === 'function') _listenGlobalNotifs(); }, 1500); } catch (e) {}
try { setInterval(function() { if (typeof checkMyExpiredPending === 'function') checkMyExpiredPending(); }, 60000); } catch (e) {}
try { setTimeout(function() { _autoDeleteOldChats(true); }, 5000); } catch (e) {}
try { setInterval(function() { _autoDeleteOldChats(true); }, 60 * 60 * 1000); } catch (e) {}
(function() {
  function closeTopPopups() {
    var closed = false;
    var ids = ['giftPanelPopup', 'incomePopup', 'voiceRecBar', 'callScreen'];
    for (var i = 0; i < ids.length; i++) { var el = document.getElementById(ids[i]); if (el && el.style.display !== 'none' && el.style.display !== '') { el.style.display = 'none'; closed = true; } }
    return closed;
  }
  window.addEventListener('popstate', function() {
    var wasPopup = closeTopPopups();
    if (wasPopup) return;
    var chat = document.getElementById('chatPopup');
    if (chat) { try { ChatManager.closeChat(); } catch (e2) { chat.remove(); } return; }
    var inbox = document.getElementById('chatInboxPopup');
    if (inbox) { inbox.remove(); return; }
  });
})();
