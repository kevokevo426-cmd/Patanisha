// ===== chat-manager/female.js - FEMALE = ROOT index.html =====
// v1042 FINAL - SPREAD OUT - Photo 10 / Video 20 held, Voice 60min, Notifs all, Income fixed, Security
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
var PHOTO_SEND_COST_MALE = 10;
var VIDEO_SEND_COST_MALE = 20;
var ESCROW_MS = 60 * 60 * 1000;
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

function _msgKeyFor(m) { return m._key || m.key || m.id || ('ts_' + (m.ts || 0) + '_' + (m.fromId || '')); }

function formatLastSeen(ts) {
  if (!ts) return 'Offline';
  var diff = Date.now() - Number(ts);
  if (diff < 0) diff = 0;
  var min = Math.floor(diff / 60000);
  if (min < 10) return 'Online';
  if (min < 60) return min + 'min ago';
  var hrs = Math.floor(min / 60);
  if (hrs < 24) return hrs + (hrs === 1 ? 'hr ago' : 'hrs ago');
  var days = Math.floor(hrs / 24);
  if (days === 1) return '1day ago';
  if (days < 7) return days + 'days ago';
  var weeks = Math.floor(days / 7);
  return weeks + (weeks === 1 ? 'week ago' : 'weeks ago');
}

function isOnlineNow(u) {
  if (!u) return false;
  if (u.online === true) return true;
  var ls = u.lastSeen || u.onlineAt || u.lastActive || u.lastTs || 0;
  return ls && (Date.now() - Number(ls) < 10 * 60 * 1000);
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

function showTopPopup(t, bg) {
  var o = document.getElementById('globalTopPopup');
  if (o) o.remove();
  var d = document.createElement('div');
  d.id = 'globalTopPopup';
  d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999999;background:' + (bg || '#E91E63') + ';color:#fff;padding:14px 16px;text-align:center;font-weight:800;font-size:14px;cursor:pointer';
  d.textContent = t;
  d.onclick = function() {
    d.remove();
    if (window._lastNotifyUser && window.ChatManager) {
      try { ChatManager.openChat(window._lastNotifyUser); } catch(e){}
    }
  };
  document.body.appendChild(d);
  setTimeout(function() { if (d.parentNode) d.remove(); }, 8000);
}
window.showTopPopup = showTopPopup;

// ---- ONE NOTIFIER FOR EVERYTHING - works on Home / Earnings / Profile ----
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
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(icon + ' ' + fromName, { body: preview, icon: 'logo-192.png', tag: type + '_' + fromName });
    }
  } catch(e){}
  try { var a = new Audio('https://actions.google.com/sounds/v1/communications/message_alert.ogg'); a.play().catch(function(){}); } catch(e){}
  try { if (navigator.vibrate) navigator.vibrate([300, 100, 300]); } catch(e){}
  try { if (document.getElementById('chatInboxPopup') && window.ChatManager) ChatManager.openInbox(); } catch(e){}
}
window._notifyEverywhere = _notifyEverywhere;

function _listenForNewMessages() {
  var db = getDB();
  if (!db || !myProfile || !_myId()) return;
  if (window._newMsgListenerOn) return;
  window._newMsgListenerOn = true;
  try {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(function(){});
    }
  } catch(e){}
  db.ref('chats').on('child_changed', function(snap) {
    try {
      var chat = snap.val() || {};
      var meta = chat.meta || {};
      var msgs = chat.messages || {};
      var keys = Object.keys(msgs);
      if (!keys.length) return;
      var last = msgs[keys[keys.length - 1]] || {};
      if (!last || !last.ts) return;
      if (String(last.fromId) === String(_myId())) return;
      if (String(last.toId) !== String(_myId()) && String(last.toId) !== String(_myRawId())) return;
      if (Date.now() - Number(last.ts) > 10000) return;
      if (document.getElementById('chatPopup') && ChatManager.currentChatUser && String(_otherId(ChatManager.currentChatUser)) === String(last.fromId)) return;
      var fromName = last.from || last.fromName || meta.bName || meta.aName || 'Boy';
      var preview = String(last.text || (last.type === 'photo' ? '📷 Photo - 10 coins' : last.type === 'video' ? '🎬 Video - 20 coins' : last.type === 'voice' ? '🎤 Voice note' : last.giftName ? '🎁 Gift ' + last.giftName : 'New message')).slice(0, 60);
      var nType = 'text';
      if (last.type === 'photo') nType = 'photo';
      if (last.type === 'video') nType = 'video';
      if (last.type === 'voice') nType = 'voice_note';
      if (last.giftCoins || last.giftName) nType = 'gift';
      _notifyEverywhere(nType, fromName, preview, { id: last.fromId, name: fromName });
    } catch(e){}
  });
}
window._listenForNewMessages = _listenForNewMessages;

function _bumpUnread(chatId, toUser, lastMsg) {
  try {
    var db = getDB();
    if (!db || !toUser || !toUser.id) return;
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
    var db = getDB();
    if (!db || !chatId) return;
    db.ref('chats/' + chatId + '/meta/unread_' + _myId()).set(0).catch(function() {});
    db.ref('chats/' + chatId + '/meta/unread_' + _myRawId()).set(0).catch(function() {});
  } catch (e) {}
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
    try { _bumpUnread(ids[i], toUser, msg.text || 'Message'); } catch (e) {}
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
    var msgs = (ChatManager._msgs || []).slice();
    var lastBoy = null;
    for (var i = msgs.length - 1; i >= 0; i--) {
      if (String(msgs[i].fromId) === String(_otherId(fromUser)) && msgs[i].type !== 'call-event') { lastBoy = msgs[i]; break; }
    }
    var dedupeKey = 'reply_' + _otherId(fromUser) + '_' + (lastBoy ? (lastBoy.ts || '') : '');
    var seen = [];
    try { seen = JSON.parse(localStorage.getItem('patanisha_replied_credit') || '[]'); } catch (e) { seen = []; }
    if (seen.indexOf(dedupeKey) >= 0) return 0;
    seen.push(dedupeKey);
    if (seen.length > 300) seen = seen.slice(-300);
    try { localStorage.setItem('patanisha_replied_credit', JSON.stringify(seen)); } catch (e) {}
    var total = 0;
    var myIds = [_myId(), _myRawId()].filter(Boolean);
    for (var k = 0; k < myIds.length; k++) {
      try {
        var snap = await db.ref('pendingEarnings/' + _safeFbId(myIds[k])).once('value');
        var promises = [];
        snap.forEach(function(c) {
          var v = c.val() || {};
          if (v.status !== 'pending') return;
          var fromMatch = (String(v.fromId || '') === String(_otherId(fromUser)) || (fromUser.displayId && String(v.fromId || '') === String(fromUser.displayId)));
          if (fromMatch) {
            total += Number(v.amount) || 0;
            promises.push(db.ref('pendingEarnings/' + _safeFbId(myIds[k]) + '/' + c.key + '/status').set('released'));
          }
        });
        await Promise.all(promises);
      } catch (e) {}
    }
    if (total === 0) total = 10;
    // SINGLE CREDIT ONLY - fix double credit bug
    await db.ref('users/' + _safeFbId(_myId()) + '/earnings').transaction(function(c) { return (Number(c) || 0) + total; });
    await db.ref('users/' + _safeFbId(_myId()) + '/coins').transaction(function(c) { return (Number(c) || 0) + total; });
    try { await db.ref('earnings/' + _safeFbId(_myId())).push({ amount: total, reason: 'Chat reply to ' + fromUser.name, fromId: _otherId(fromUser), fromName: fromUser.name, ts: Date.now() }); } catch (e) {}
    try { await db.ref('coinHistory/' + _safeFbId(_myId())).push({ amount: total, reason: 'Chat reply to ' + fromUser.name, fromId: _otherId(fromUser), fromName: fromUser.name, ts: Date.now() }); } catch (e) {}
    myProfile.earnings = (myProfile.earnings || 0) + total;
    myProfile.coins = (myProfile.coins || 0) + total;
    saveMyProfileFemale();
    var hc = document.getElementById('chatHeaderCoins');
    if (hc) hc.textContent = '💰 ' + (myProfile.earnings || 0);
    if (typeof showToast !== 'undefined') showToast('✅ +' + total + ' coins - you replied to ' + fromUser.name);
    if (typeof loadEarnings === 'function') loadEarnings();
    if (typeof syncTopEarnings === 'function') syncTopEarnings();
    return total;
  } catch (e) { console.log('releaseMyPending', e); return 0; }
}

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
      if (v.status === 'refunded' && v._notified !== 1) {
        db.ref('pendingEarnings/' + _safeFbId(_myId()) + '/' + c.key + '/_notified').set(1).catch(function() {});
        return;
      }
      if (v.status === 'pending' && v.expiresAt && Date.now() > Number(v.expiresAt)) {
        db.ref('pendingEarnings/' + _safeFbId(_myId()) + '/' + c.key + '/status').set('refunded').catch(function() {});
        db.ref('users/' + _safeFbId(v.fromId) + '/coins').transaction(function(cur) { return (Number(cur) || 0) + Number(v.amount || 0); }).catch(function() {});
        db.ref('coinHistory/' + _safeFbId(v.fromId)).push({ amount: Number(v.amount || 0), reason: 'Refund - did not reply in 60 min', ts: Date.now() }).catch(function() {});
        db.ref('refundNotifications/' + _safeFbId(v.fromId)).push({ type: 'refund', amount: Number(v.amount || 0), toName: myProfile.name || 'She', toId: _myId(), fromId: v.fromId, reason: v.reason || 'Chat', ts: Date.now(), _seen: 0 }).catch(function() {});
      }
    });
  } catch (e) {}
}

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
  var blocked = await isBlocked(_otherId(u));
  btn.textContent = blocked ? 'Unblock' : 'Block';
  btn.style.background = blocked ? '#D32F2F' : '#333';
  var inp = document.getElementById('chatInput');
  if (inp) { inp.disabled = blocked; inp.placeholder = blocked ? 'You blocked this user - Unblock to chat' : 'Type reply... FREE - you earn'; }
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
    if (!confirm('Block ' + u.name + '? You will not receive their messages or calls.')) return;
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
    if (!m.lockedForMale || unlocked || mine) {
      // SECURE: no long-press save, watermark
      return '<div oncontextmenu="return false" ondragstart="return false" style="position:relative;display:inline-block;max-width:200px;-webkit-touch-callout:none;user-select:none">'
        + '<img src="' + src + '" draggable="false" oncontextmenu="return false" style="max-width:200px;border-radius:10px;pointer-events:none;-webkit-touch-callout:none">'
        + '<div style="position:absolute;inset:0;background:transparent"></div>'
        + '<div style="position:absolute;bottom:6px;left:6px;right:6px;text-align:center;color:rgba(255,255,255,0.75);font-size:10px;font-weight:700;text-shadow:0 0 4px #000;pointer-events:none">🔒 Patanisha • ' + _myId() + '</div>'
        + '<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-25deg);color:rgba(255,255,255,0.35);font-size:16px;font-weight:900;pointer-events:none;white-space:nowrap">PATANISHA • ' + _myId() + '</div></div>';
    }
    return '<div style="width:200px;height:140px;border-radius:10px;background:#222;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px"><div style="font-size:36px">📷</div><b style="font-size:13px;margin-top:6px">🔒 Locked Photo</b><span style="font-size:11px;color:#ccc">Pay ' + PHOTO_VIEW_COST + ' coins to view</span><button data-key="' + key + '" data-cost="' + PHOTO_VIEW_COST + '" data-type="photo" onclick="unlockMediaBtn(this)" style="margin-top:8px;background:#FF8C00;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">👁️ View - ' + PHOTO_VIEW_COST + ' coins</button></div>';
  }
  if (isVideo) {
    var vsrc = m.video || m.url || m.media || '';
    if (!m.lockedForMale || unlocked || mine) {
      return '<div oncontextmenu="return false" style="position:relative;display:inline-block;max-width:220px;-webkit-touch-callout:none">'
        + '<video controls controlsList="nodownload noplaybackrate noremoteplayback" disablePictureInPicture oncontextmenu="return false" src="' + vsrc + '" style="max-width:220px;border-radius:10px"></video>'
        + '<div style="position:absolute;top:8px;left:0;right:0;text-align:center;color:rgba(255,255,255,0.7);font-size:10px;font-weight:700;text-shadow:0 0 4px #000;pointer-events:none">🔒 Patanisha • ' + _myId() + '</div>'
        + '<div style="position:absolute;bottom:40px;left:0;right:0;text-align:center;color:rgba(255,255,255,0.25);font-size:14px;font-weight:900;pointer-events:none">PATANISHA • ' + _myId() + '</div></div>';
    }
    return '<div style="width:220px;height:140px;border-radius:10px;background:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px"><div style="font-size:36px">🎬</div><b style="font-size:13px;margin-top:6px">🔒 Locked Video</b><span style="font-size:11px;color:#ccc">Pay ' + VIDEO_VIEW_COST + ' coins to watch</span><button data-key="' + key + '" data-cost="' + VIDEO_VIEW_COST + '" data-type="video" onclick="unlockMediaBtn(this)" style="margin-top:8px;background:#FF8C00;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">▶️ Watch - ' + VIDEO_VIEW_COST + ' coins</button></div>';
  }
  return null;
}

function unlockMediaBtn(el) {
  if (!el) return;
  unlockMedia(el.getAttribute('data-key'), Number(el.getAttribute('data-cost') || 0), el.getAttribute('data-type') || 'photo');
}

async function unlockMedia(msgKey, cost, typeLabel) {
  try {
    var db = getDB();
    if (!db || !ChatManager.currentChatId) return false;
    if (typeof myProfile !== 'undefined' && myProfile && String(myProfile.gender || '').toLowerCase().startsWith('female')) return true;
    cost = Number(cost || 0);
    var myCoins = Number(myProfile.coins || 0);
    try {
      var s = await db.ref('users/' + _safeFbId(_myRawId()) + '/coins').once('value');
      if (s.val() != null) myCoins = Number(s.val());
    } catch (e) {}
    if (myCoins < cost) {
      if (typeof showToast !== 'undefined') showToast('❌ Not enough coins - need ' + cost + ' to view this ' + typeLabel + '. Recharge to view.');
      if (confirm('Not enough coins to view this ' + typeLabel + ' (' + cost + ' coins). Recharge now?')) {
        if (typeof openTopUp === 'function') openTopUp();
      }
      return false;
    }
    var ok = false;
    await db.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(function(cur) {
      cur = Number(cur || 0);
      if (cur < cost) return cur;
      ok = true;
      return cur - cost;
    });
    if (!ok) {
      if (typeof showToast !== 'undefined') showToast('❌ Not enough coins - recharge to view.');
      return false;
    }
    myProfile.coins = myCoins - cost;
    saveMyProfileFemale();
    try {
      var chatMsgs = ChatManager._msgs || [];
      var target = chatMsgs.find(function(x) { return _msgKeyFor(x) === String(msgKey); });
      var senderId = target ? target.fromId : (ChatManager.currentChatUser ? ChatManager.currentChatUser.id : null);
      if (senderId && String(senderId) !== String(_myId())) {
        await db.ref('users/' + _safeFbId(senderId) + '/earnings').transaction(function(c) { return (Number(c) || 0) + cost; });
        await db.ref('users/' + _safeFbId(senderId) + '/coins').transaction(function(c) { return (Number(c) || 0) + cost; });
        await db.ref('earnings/' + _safeFbId(senderId)).push({ amount: cost, reason: (typeLabel === 'video' ? 'Video' : 'Photo') + ' view - paid by viewer', fromId: _myId(), fromName: myProfile.name || '', ts: Date.now() });
        await db.ref('coinHistory/' + _safeFbId(senderId)).push({ amount: cost, reason: (typeLabel === 'video' ? 'Video' : 'Photo') + ' view - paid by viewer', fromId: _myId(), fromName: myProfile.name || '', ts: Date.now() });
      }
    } catch (e) {}
    try { await db.ref('chats/' + ChatManager.currentChatId + '/messages/' + msgKey + '/viewedBy/' + _safeFbId(_myId())).set(true); } catch (e) {}
    try {
      var mm = (ChatManager._msgs || []).find(function(x) { return _msgKeyFor(x) === String(msgKey); });
      if (mm) {
        if (!mm.viewedBy || typeof mm.viewedBy !== 'object') mm.viewedBy = {};
        mm.viewedBy[_myId()] = true;
        saveCachedMsgs(ChatManager.currentChatId, ChatManager._msgs);
      }
    } catch (e) {}
    if (typeof showToast !== 'undefined') showToast('✅ -' + cost + ' coins - ' + typeLabel + ' unlocked');
    ChatManager.renderMessages(ChatManager._msgs || []);
    return true;
  } catch (e) { console.log('unlockMedia', e); return false; }
}
window.unlockMedia = unlockMedia;
window.unlockMediaBtn = unlockMediaBtn;

var INCOME_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
function incomeCutoff() { return Date.now() - INCOME_RETENTION_MS; }

async function pruneOldIncome() {
  if (!myProfile || !_myId()) return;
  var db = getDB();
  if (!db) return;
  var cutoff = incomeCutoff();
  var ids = [_myId(), _myRawId()].filter(Boolean);
  for (var ii = 0; ii < ids.length; ii++) {
    var uid = ids[ii];
    var nodes = ['earnings', 'coinHistory'];
    for (var nn = 0; nn < nodes.length; nn++) {
      try {
        var snap = await db.ref(nodes[nn] + '/' + _safeFbId(uid)).once('value');
        var updates = {};
        var hasOld = false;
        snap.forEach(function(c) {
          var v = c.val() || {};
          var ts = v.ts || v.createdAt || 0;
          if (ts && ts < cutoff) { updates[c.key] = null; hasOld = true; }
        });
        if (hasOld) await db.ref(nodes[nn] + '/' + _safeFbId(uid)).update(updates);
      } catch (e) { console.log('prune income', e); }
    }
    try {
      var psnap = await db.ref('pendingEarnings/' + _safeFbId(uid)).once('value');
      var pu = {};
      var hasP = false;
      psnap.forEach(function(c) {
        var v = c.val() || {};
        if (v.status !== 'pending' && (v.ts || 0) < cutoff) { pu[c.key] = null; hasP = true; }
      });
      if (hasP) await db.ref('pendingEarnings/' + _safeFbId(uid)).update(pu);
    } catch (e) {}
  }
  try {
    var prefixes = ['patanisha_earnings_', 'patanisha_income_'];
    for (var pi = 0; pi < prefixes.length; pi++) {
      var k = prefixes[pi] + _myId();
      var arr = JSON.parse(localStorage.getItem(k) || '[]');
      var kept = arr.filter(function(x) { return (x.ts || 0) >= cutoff; });
      if (kept.length !== arr.length) localStorage.setItem(k, JSON.stringify(kept));
    }
  } catch (e) {}
}
window.pruneOldIncome = pruneOldIncome;

async function deleteIncomeEntry(fbKey, node) {
  if (!myProfile || !_myId()) return;
  var db = getDB();
  var targetNode = node || 'earnings';
  try {
    if (db) await db.ref(targetNode + '/' + _safeFbId(_myId()) + '/' + fbKey).remove();
    if (db && targetNode === 'earnings') await db.ref('coinHistory/' + _safeFbId(_myId()) + '/' + fbKey).remove().catch(function() {});
    if (db && targetNode === 'coinHistory') await db.ref('earnings/' + _safeFbId(_myId()) + '/' + fbKey).remove().catch(function() {});
  } catch (e) {}
  var row = document.getElementById('income-row-' + fbKey);
  if (row) row.remove();
  if (typeof showToast !== 'undefined') showToast('🗑️ Income entry deleted');
}
window.deleteIncomeEntry = deleteIncomeEntry;

var _swipeStartX = 0;
var _swipeRow = null;
function incomeTouchStart(e, key) {
  _swipeStartX = (e.touches ? e.touches[0].clientX : e.clientX);
  _swipeRow = document.getElementById('income-row-' + key);
}
function incomeTouchMove(e, key) {
  if (!_swipeRow) return;
  var x = (e.touches ? e.touches[0].clientX : e.clientX);
  var dx = x - _swipeStartX;
  if (dx < 0 && dx > -90) {
    var inner = _swipeRow.querySelector('.income-inner');
    if (inner) inner.style.transform = 'translateX(' + dx + 'px)';
  }
}
function incomeTouchEnd(e, key) {
  if (!_swipeRow) return;
  var inner = _swipeRow.querySelector('.income-inner');
  if (!inner) return;
  var m = /translateX\((-?\d+)px\)/.exec(inner.style.transform || '');
  var dx = m ? parseInt(m[1]) : 0;
  if (dx < -45) { inner.style.transform = 'translateX(-80px)'; inner.style.transition = 'transform .2s'; }
  else { inner.style.transform = 'translateX(0px)'; inner.style.transition = 'transform .2s'; }
  _swipeRow = null;
}
window.incomeTouchStart = incomeTouchStart;
window.incomeTouchMove = incomeTouchMove;
window.incomeTouchEnd = incomeTouchEnd;

async function showIncomeHistory() {
  if (document.getElementById('incomePopup')) return;
  await pruneOldIncome();
  var db = getDB();
  var list = [];
  var pendingTotal = 0;
  if (db && myProfile && _myId()) {
    try {
      var snap = await db.ref('earnings/' + _safeFbId(_myId())).once('value');
      snap.forEach(function(c) { var v = c.val() || {}; v._key = c.key; v._node = 'earnings'; list.push(v); });
    } catch (e) {}
    try {
      var psnap = await db.ref('pendingEarnings/' + _safeFbId(_myId())).once('value');
      psnap.forEach(function(c) { var v = c.val() || {}; if (v.status === 'pending') pendingTotal += Number(v.amount) || 0; });
    } catch (e) {}
  }
  var cutoff = incomeCutoff();
  list = list.filter(function(x) { return (x.ts || 0) >= cutoff; }).sort(function(a, b) { return (b.ts || 0) - (a.ts || 0); });
  var total = list.reduce(function(s, x) { return s + (Number(x.amount) || 0); }, 0);
  var rowsHtml = '';
  if (list.length) {
    rowsHtml = list.map(function(x) {
      var when = new Date(x.ts || Date.now()).toLocaleString();
      var label = x.reason || 'Chat';
      var icon = '💬';
      if (label.indexOf('Video') >= 0) icon = '📹';
      else if (label.indexOf('Voice') >= 0) icon = '📞';
      else if (label.indexOf('Gift') >= 0) icon = '🎁';
      return '<div id="income-row-' + x._key + '" style="position:relative;overflow:hidden;background:#fff;border-radius:12px;margin-bottom:8px">'
        + '<div style="position:absolute;right:0;top:0;bottom:0;width:80px;background:#D32F2F;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;cursor:pointer" data-key="' + x._key + '" data-node="' + x._node + '" onclick="deleteIncomeBtn(this)">🗑️ Delete</div>'
        + '<div class="income-inner" style="position:relative;background:#fff;padding:12px;display:flex;gap:10px;align-items:center;touch-action:pan-y" data-key="' + x._key + '" ontouchstart="incomeTouchStart(event,this.getAttribute(&quot;data-key&quot;))" ontouchmove="incomeTouchMove(event,this.getAttribute(&quot;data-key&quot;))" ontouchend="incomeTouchEnd(event,this.getAttribute(&quot;data-key&quot;))" onmousedown="incomeTouchStart(event,this.getAttribute(&quot;data-key&quot;))" onmousemove="incomeTouchMove(event,this.getAttribute(&quot;data-key&quot;))" onmouseup="incomeTouchEnd(event,this.getAttribute(&quot;data-key&quot;))">'
        + '<div style="font-size:26px">' + icon + '</div><div style="flex:1;min-width:0"><b style="display:block;font-size:14px">' + String(label).replace(/</g, '&lt;') + '</b><span style="font-size:12px;color:#888">' + when + ' • From ' + String(x.fromName || '').replace(/</g, '&lt;') + '</span></div>'
        + '<b style="color:#25D366;font-size:16px;white-space:nowrap">+' + (Number(x.amount) || 0) + '</b><span style="font-size:12px;color:#999">← swipe</span></div></div>';
    }).join('');
  } else {
    rowsHtml = '<div style="text-align:center;padding:30px;color:#888">No income in last 7 days<br><span style="font-size:12px">Older income is auto-deleted after 7 days</span></div>';
  }
  var div = document.createElement('div');
  div.id = 'incomePopup';
  div.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
  div.innerHTML = '<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:19px">💰 Income - Last 7 Days</b><button onclick="document.getElementById(&quot;incomePopup&quot;).remove()" style="border:none;background:none;font-size:28px;cursor:pointer">×</button></div>'
    + '<div style="background:#25D366;color:#fff;padding:12px;border-radius:12px;text-align:center;margin-bottom:8px"><b style="font-size:20px">Total Earned: +' + total + ' coins</b><div style="font-size:12px;opacity:.9">' + list.length + ' entries • Older than 7 days auto-deleted • Swipe left to delete</div></div>'
    + (pendingTotal > 0 ? '<div style="background:#FF9800;color:#fff;padding:10px;border-radius:12px;text-align:center;margin-bottom:12px">⏳ HELD: ' + pendingTotal + ' coins - reply to boys to release them (60 min)</div>' : '')
    + rowsHtml
    + '<button onclick="document.getElementById(&quot;incomePopup&quot;).remove()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;cursor:pointer;margin-top:4px">Close</button></div>';
  document.body.appendChild(div);
}
window.showIncomeHistory = showIncomeHistory;
function deleteIncomeBtn(el) { if (el) deleteIncomeEntry(el.getAttribute('data-key'), el.getAttribute('data-node')); }
window.deleteIncomeBtn = deleteIncomeBtn;

function getFemaleChatUsers() {
  var list = [];
  try { list = JSON.parse(localStorage.getItem('patanisha_allAccounts') || '[]'); } catch (e) {}
  try {
    var pu = (typeof users !== 'undefined' ? users : []);
    pu.forEach(function(x) { if (x && !list.find(function(y) { return String(_otherId(y)) === String(_otherId(x)); })) list.push(x); });
  } catch (e) {}
  try {
    getTalkedTo().forEach(function(t) { if (!list.find(function(x) { return String(_otherId(x)) === String(_otherId(t)); })) list.push(t); });
  } catch (e) {}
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
      for (var c = 0; c < ids.length; c++) {
        var snap = await db.ref('chats/' + ids[c] + '/meta').once('value');
        var m = snap.val() || null;
        if (m && (!meta || (m.lastTs || 0) > (meta.lastTs || 0))) meta = m;
      }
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
  var isVideo = (type === 'video');
  var typeLabel = isVideo ? 'Video' : 'Voice';
  var text = 'Missed ' + typeLabel + ' call from ' + (myProfile.name || '');
  if (status === 'rejected') text = typeLabel + ' call declined by ' + (toUser.name || '');
  if (status === 'insufficient') text = 'Call ended - No coins (<50)';
  if (status === 'ended') text = typeLabel + ' Call Ended • ' + formatCallTime(seconds || 0);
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
  try {
    var k = 'patanisha_missed_' + _myId();
    var arr = JSON.parse(localStorage.getItem(k) || '[]');
    if (!arr.find(function(x) { return x.callId === callId && x.status === status; })) { arr.unshift(entry); localStorage.setItem(k, JSON.stringify(arr.slice(0, 30))); }
  } catch (e) {}
}
function recordMissedCall(toUser, type) { return recordCallEvent(toUser, type, 'missed', 0); }
function getMissedCalls() {
  if (!myProfile) return [];
  try { return JSON.parse(localStorage.getItem('patanisha_missed_' + _myId()) || '[]'); } catch (e) { return []; }
}
function clearMissedCalls() {
  if (!myProfile) return;
  try { localStorage.removeItem('patanisha_missed_' + _myId()); } catch (e) {}
  try { if (window.PatanishaDB) window.PatanishaDB.ref('missedCalls/' + _safeFbId(_myId())).remove(); } catch (e) {}
}

function showMissedCallsPopup(list) {
  if (!list || !list.length) return;
  if (document.getElementById('missedPopup')) return;
  var seen = new Set();
  var cleaned = [];
  list.forEach(function(m) {
    if (!m) return;
    if (m.callId && seen.has(m.callId)) return;
    if (m.callId) seen.add(m.callId);
    cleaned.push(m);
  });
  cleaned.sort(function(a, b) { return (b.ts || 0) - (a.ts || 0); });
  var show = cleaned.slice(0, 5);
  if (!show.length) return;
  var html = show.map(function(m, i) {
    var when = new Date(m.ts || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' • ' + new Date(m.ts || Date.now()).toLocaleDateString([], { day: 'numeric', month: 'short' });
    var isVideo = (m.type === 'video' || m.callType === 'video');
    var icon = '📞';
    if (m.status === 'rejected') icon = '📵';
    else if (m.status === 'insufficient') icon = '⚠️';
    else if (m.status === 'ended') icon = '✅';
    else if (isVideo) icon = '📹';
    var title = 'Missed ' + (isVideo ? 'Video' : 'Voice') + ' Call';
    if (m.status === 'rejected') title = 'Call Declined';
    if (m.status === 'insufficient') title = 'No Coins';
    if (m.status === 'ended') title = 'Call Ended';
    var otherName = (String(m.fromId) === String(_myId())) ? (m.toName || 'User') : (m.fromName || 'User');
    var otherAvatar = (String(m.fromId) === String(_myId())) ? '' : (m.fromAvatar || '');
    var sub = (String(m.fromId) === String(_myId())) ? 'You called ' + otherName + ' • No answer' : otherName + ' called you • No answer';
    if (m.status === 'ended') sub = (String(m.fromId) === String(_myId()) ? 'You called ' : '') + otherName + ' • ' + formatCallTime(m.seconds || 0);
    if (m.status === 'rejected') sub = otherName + ' declined your call';
    if (m.status === 'insufficient') sub = 'Call ended - not enough coins';
    var avatarHtml = otherAvatar ? '<img src="' + otherAvatar + '" style="width:100%;height:100%;object-fit:cover">' : icon;
    return '<div style="display:flex;gap:12px;align-items:center;background:#fff;padding:12px;border-radius:14px;margin-bottom:10px">'
      + '<div style="width:48px;height:48px;border-radius:50%;background:#F1F1F1;display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0;overflow:hidden">' + avatarHtml + '</div>'
      + '<div style="flex:1;min-width:0"><b style="display:block;font-size:15px;color:#111;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + icon + ' ' + title + '</b><span style="font-size:13px;color:#555;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + sub + '</span><span style="font-size:12px;color:#999">' + when + '</span></div>'
      + '<button data-idx="' + i + '" onclick="callBackMissedBtn(this)" style="background:#25D366;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap;flex-shrink:0">Call Back</button></div>';
  }).join('');
  var div = document.createElement('div');
  div.id = 'missedPopup';
  div.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
  div.innerHTML = '<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><b style="font-size:19px;color:#111">📞 Call Log (' + show.length + ')</b><button onclick="closeMissedPopup()" style="border:none;background:none;font-size:28px;cursor:pointer;color:#111">×</button></div>'
    + html
    + '<button onclick="closeMissedPopup()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;cursor:pointer;margin-top:4px;color:#111">Dismiss</button></div>';
  document.body.appendChild(div);
  window._missedList = show;
}
function closeMissedPopup() {
  var el = document.getElementById('missedPopup');
  if (el) el.remove();
  clearMissedCalls();
}
function callBackMissedBtn(el) { if (el) callBackMissed(Number(el.getAttribute('data-idx') || 0)); }
function callBackMissed(i) {
  var m = (window._missedList || [])[i];
  if (!m) return;
  closeMissedPopup();
  if (window.ChatManager) {
    var all = ChatManager.getChatUsers ? ChatManager.getChatUsers() : [];
    var otherId = (String(m.fromId) === String(_myId())) ? m.toId : m.fromId;
    var otherName = (String(m.fromId) === String(_myId())) ? m.toName : m.fromName;
    var otherAvatar = (String(m.fromId) === String(_myId())) ? '' : (m.fromAvatar || '');
    var u = all.find(function(x) { return String(_otherId(x)) === String(otherId); }) || { id: otherId, name: otherName, avatar: otherAvatar };
    ChatManager.openChat(u);
    setTimeout(function() { if (m.type === 'video') ChatManager.startVideoCall(u); else ChatManager.startVoiceCall(u); }, 600);
  }
}
function checkMissedCalls() {
  if (!myProfile) return;
  if (window.PatanishaDB) {
    try {
      window.PatanishaDB.ref('missedCalls/' + _safeFbId(_myId())).once('value').then(function(s) {
        var list = [];
        s.forEach(function(c) { list.push(c.val()); });
        list.sort(function(a, b) { return (b.ts || 0) - (a.ts || 0); });
        if (list.length) { showMissedCallsPopup(list); return; }
        var local = getMissedCalls();
        if (local.length) showMissedCallsPopup(local);
      }).catch(function() { var l = getMissedCalls(); if (l.length) showMissedCallsPopup(l); });
      return;
    } catch (e) {}
  }
  var local2 = getMissedCalls();
  if (local2.length) showMissedCallsPopup(local2);
}
window.checkMissedCalls = checkMissedCalls;
window.recordCallEvent = recordCallEvent;
window.recordMissedCall = recordMissedCall;
window.showMissedCallsPopup = showMissedCallsPopup;
window.closeMissedPopup = closeMissedPopup;
window.callBackMissed = callBackMissed;
window.callBackMissedBtn = callBackMissedBtn;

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

function _showCallUI(user, status, isIncoming) {
  document.querySelectorAll('#callScreen').forEach(function(el) { el.remove(); });
  var cs = document.createElement('div');
  cs.id = 'callScreen';
  cs.style.cssText = 'position:fixed;inset:0;background:#000;z-index:999999;display:flex;flex-direction:column;color:#fff;overflow:hidden';
  document.body.appendChild(cs);
  cs.innerHTML = '<video id="remoteVideo" autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;display:none"></video>'
    + '<div style="position:absolute;top:0;left:0;right:0;padding:18px;text-align:center;z-index:3;background:linear-gradient(to bottom,rgba(0,0,0,0.7),transparent)"><img src="' + getAvatarUrl(user) + '" style="width:80px;height:80px;border-radius:50%;border:3px solid #25D366;object-fit:cover;margin:0 auto"><div style="font-size:22px;font-weight:700;margin-top:8px">' + getDisplayName(user) + '</div><div id="callStatusText" style="color:#fff;font-size:15px;margin-top:4px">' + status + '</div><div id="callCoinText" style="color:#F59E0B;font-size:14px;font-weight:700;margin-top:4px">Earnings: ' + (myProfile ? myProfile.earnings || 0 : 0) + ' coins</div></div>'
    + '<video id="localVideo" autoplay muted playsinline style="position:absolute;bottom:110px;right:14px;width:120px;height:170px;object-fit:cover;border-radius:14px;border:2px solid #fff;display:none;z-index:4;background:#222"></video>'
    + '<div style="position:absolute;bottom:0;left:0;right:0;padding:18px;display:flex;gap:16px;justify-content:center;z-index:5;background:linear-gradient(to top,rgba(0,0,0,0.8),transparent)">'
    + (isIncoming ? '<button onclick="ChatManager.acceptCall()" style="width:70px;height:70px;background:green;border:none;border-radius:50%;font-size:30px;cursor:pointer">📞</button>' : '')
    + '<button onclick="ChatManager.toggleMute()" style="width:60px;height:60px;background:#333;color:#fff;border:none;border-radius:50%;font-size:20px;cursor:pointer">🎤</button><button onclick="ChatManager.endCall()" style="width:70px;height:70px;background:red;border:none;border-radius:50%;font-size:30px;cursor:pointer">📵</button></div>'
    + '<div style="position:absolute;bottom:96px;left:0;right:0;text-align:center;font-size:12px;color:#ccc;z-index:4">Man pays • You earn on calls • FREE for you</div>';
  cs.style.display = 'flex';
}

function _cleanupCall() {
  if (_callTimer) { clearInterval(_callTimer); _callTimer = null; }
  if (_peerConn) { try { _peerConn.close(); } catch (e) {} _peerConn = null; }
  if (_localStream) { try { _localStream.getTracks().forEach(function(t) { t.stop(); }); } catch (e) {} _localStream = null; }
  if (_callStatusListener && _currentCallId) { try { getDB().ref('calls/' + _currentCallId + '/status').off('value', _callStatusListener); } catch (e) {} }
  _callStatusListener = null;
  document.querySelectorAll('#callScreen').forEach(function(el) { el.style.display = 'none'; el.remove(); });
  window._activeCallIdForEvent = _currentCallId;
  _currentCallId = null;
  _callConnected = false;
  _callAnswered = false;
  _currentCallOther = null;
}

function _startCallBilling() {
  _callSeconds = 0;
  if (_callTimer) clearInterval(_callTimer);
  _callTimer = setInterval(function() {
    _callSeconds++;
    var ct = document.getElementById('callCoinText');
    if (ct) ct.textContent = 'Earnings: ' + (myProfile ? myProfile.earnings || 0 : 0) + ' coins • ' + formatCallTime(_callSeconds);
    // PAY PER MINUTE - income fix
    if (_callSeconds % 60 === 0 && _callSeconds > 0) {
      var rate = (_currentCallType === 'video' ? 100 : 50);
      try {
        getDB().ref('users/' + _safeFbId(_myId()) + '/earnings').transaction(function(c) { return (Number(c) || 0) + rate; });
        getDB().ref('users/' + _safeFbId(_myId()) + '/coins').transaction(function(c) { return (Number(c) || 0) + rate; });
        getDB().ref('earnings/' + _safeFbId(_myId())).push({ amount: rate, reason: (_currentCallType === 'video' ? 'Video' : 'Voice') + ' call 1 min', ts: Date.now() });
      } catch(e){}
    }
  }, 1000);
}

function _attachCallStatusListener(user, type) {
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
  window._lastCallEventKey = null;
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
  await db.ref('calls/' + _currentCallId).set({ from: _myId(), fromDisplayId: myProfile.displayId || _myId(), to: _otherId(user), toDisplayId: user.displayId || _otherId(user), fromName: myProfile.name, fromAvatar: myProfile.avatar || '', type: type, offer: { type: offer.type, sdp: offer.sdp }, status: 'ringing', createdAt: Date.now() });
  _attachCallStatusListener(user, type);
  var thisCall = _currentCallId;
  setTimeout(async function() {
    if (thisCall !== window._activeCallIdForEvent) return;
    try {
      var s = await db.ref('calls/' + thisCall + '/status').once('value');
      if (s.val() === 'ringing' && !_callAnswered) {
        await db.ref('calls/' + thisCall + '/status').set('missed');
        window._activeCallIdForEvent = thisCall;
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
  db.ref('calls/' + _currentCallId + '/calleeCandidates').on('child_added', function(snap) {
    if (_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(snap.val())).catch(function() {});
  });
  return true;
}

function _handleIncomingCall(snap) {
  var call = snap.val();
  if (!call || call.status !== 'ringing') return;
  if (document.getElementById('callScreen')) return;
  var myIds = [_myId(), _myRawId(), myProfile.displayId].filter(Boolean);
  var fromIds = [call.from, call.fromDisplayId].filter(Boolean);
  if (fromIds.some(function(x) { return myIds.indexOf(x) >= 0; })) return;
  var toIds = [call.to, call.toDisplayId].filter(Boolean);
  if (!toIds.some(function(x) { return myIds.indexOf(x) >= 0; })) return;
  // NOTIFY EVEN ON HOME PAGE
  var cName = call.fromName || 'Boy';
  if (call.type === 'video') _notifyEverywhere('video_call', cName, 'Incoming Video Call - Tap to answer', { id: call.from, name: cName, avatar: call.fromAvatar || '' });
  else _notifyEverywhere('voice_call', cName, 'Incoming Voice Call - Tap to answer', { id: call.from, name: cName, avatar: call.fromAvatar || '' });
  _currentCallId = snap.key;
  window._activeCallIdForEvent = snap.key;
  _currentCallType = call.type;
  _callConnected = false;
  _callAnswered = false;
  _callEventRecorded = false;
  window._lastCallEventKey = null;
  _currentCallOther = { id: call.from, name: call.fromName || 'Someone', avatar: call.fromAvatar || '' };
  _showCallUI({ name: call.fromName || 'Someone', avatar: call.fromAvatar || '' }, call.type === 'video' ? '📹 Incoming Video Call...' : '📞 Incoming Voice Call...', true);
  _attachCallStatusListener(_currentCallOther, call.type);
}

function _listenForIncomingCalls() {
  if (_callListening) return;
  _callListening = true;
  var db = getDB();
  if (!db || !myProfile) return;
  try {
    db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(function(s) { s.forEach(function(c) { _handleIncomingCall(c); }); }).catch(function() {});
    db.ref('calls').on('child_added', function(snap) { _handleIncomingCall(snap); });
  } catch (e) {}
}

var ChatManager = {
  getChatUsers: function() { return getFemaleChatUsers(); },
  _firebaseChatUsers: [],
  _inboxList: [],
  currentChatUser: null,
  currentChatId: null,
  _listeners: [],
  _msgs: []
};

ChatManager._renderInboxList = function(list) {
  var content = document.getElementById('inboxContent');
  if (!content) return;
  this._inboxList = list;
  if (!list.length) {
    content.innerHTML = '<div style="text-align:center;padding:40px;color:#888">No chats yet<br><span style="font-size:12px">Boys will message you here</span><br><br><button onclick="ChatManager.openInbox()" style="background:#E91E63;color:#fff;border:none;padding:10px 20px;border-radius:20px;font-weight:700;cursor:pointer">↻ Retry</button></div>';
    return;
  }
  list.sort(function(a, b) {
    var ua = Number(a.unread || 0);
    var ub = Number(b.unread || 0);
    if (ub !== ua) return ub - ua;
    return (b.lastTs || 0) - (a.lastTs || 0);
  });
  content.innerHTML = list.map(function(u) {
    var unread = Number(u.unread || 0);
    var uid = String(_otherId(u));
    var timeStr = '';
    if (u.lastTs) timeStr = new Date(u.lastTs).toLocaleDateString([], { month: 'numeric', day: 'numeric' }) + ' ' + new Date(u.lastTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    var badge = '';
    if (unread > 0) badge = '<span style="display:flex;align-items:center;justify-content:center;min-width:24px;height:24px;padding:0 6px;background:#F44336;color:#fff;border-radius:12px;font-size:13px;font-weight:800;flex-shrink:0">' + (unread > 99 ? '99+' : unread) + '</span>';
    var newTag = '';
    if (unread > 0 && !u.everOpened) newTag = '<span style="background:#2196F3;color:#fff;font-size:10px;padding:2px 7px;border-radius:10px;font-weight:800;margin-right:6px;vertical-align:middle">NEW</span>';
    return '<div data-id="' + uid + '" onclick="ChatManager.openChatById(this.getAttribute(&quot;data-id&quot;))" style="display:flex;align-items:center;gap:12px;background:#161B22;padding:12px;border-radius:12px;margin-bottom:10px;cursor:pointer">'
      + '<img src="' + getAvatarUrl(u) + '" style="width:55px;height:55px;border-radius:50%;object-fit:cover;border:2px solid ' + (unread > 0 ? '#F44336' : '#E91E63') + '">'
      + '<div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;color:#fff">' + newTag + getDisplayName(u) + ' ♂</b><span style="font-size:11px;color:#8B949E;white-space:nowrap;flex-shrink:0">' + timeStr + '</span></div>'
      + '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-top:2px"><span style="font-size:12px;color:' + (unread > 0 ? '#fff' : '#8B949E') + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:' + (unread > 0 ? '700' : '400') + '">' + (u.lastMsg ? String(u.lastMsg).replace(/</g, '&lt;') : '📍 ' + (u.city || 'Ruiru')) + '</span>' + badge + '</div></div></div>';
  }).join('');
  try {
    var totalUnread = list.reduce(function(s, x) { return s + Number(x.unread || 0); }, 0);
    var navBadge = document.getElementById('chatNavBadge');
    if (navBadge) { navBadge.textContent = totalUnread > 0 ? (totalUnread > 99 ? '99+' : totalUnread) : ''; navBadge.style.display = totalUnread > 0 ? 'flex' : 'none'; }
  } catch (e) {}
};

ChatManager.openInbox = function() {
  var old = document.getElementById('chatInboxPopup');
  if (old) old.remove();
  var html = '<div id="chatInboxPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;overflow-y:auto;color:#fff">'
    + '<div style="display:flex;align-items:center;gap:10px;padding:15px;background:#E91E63;position:sticky;top:0"><button onclick="ChatManager.closeInbox()" style="background:#fff;color:#000;border:none;padding:10px 15px;border-radius:10px;font-weight:700;cursor:pointer">← Back</button><h3 style="flex:1;margin:0;color:#fff">💬 Chats - Boys</h3><button onclick="ChatManager.openInbox()" style="background:#fff;border:none;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer">↻</button></div>'
    + '<div id="inboxContent" style="padding:15px"></div></div>';
  document.body.insertAdjacentHTML('beforeend', html);
  var talked = getTalkedTo();
  var all = this.getChatUsers();
  var instant = talked.map(function(t) {
    var u = all.find(function(x) { return String(_otherId(x)) === String(_otherId(t)); }) || {};
    return { id: _otherId(t), name: t.name || u.name || 'User', avatar: u.avatar || t.avatar || 'https://via.placeholder.com/80', city: u.city || '', lastMsg: '', lastTs: t.lastTs || 0 };
  });
  this._renderInboxList(instant);
  loadUnreadCounts(instant).then(function(updated) { ChatManager._renderInboxList(updated); });
  var db = getDB();
  if (!db || !_myId()) return;
  talked.forEach(function(t) {
    var cid = getChatId(_myId(), _otherId(t));
    db.ref('chats/' + cid + '/meta').once('value').then(function(s) {
      var meta = s.val() || {};
      var list = ChatManager._inboxList || [];
      var item = list.find(function(x) { return String(_otherId(x)) === String(_otherId(t)); });
      if (item) {
        item.lastMsg = meta.lastMsg || '';
        item.lastTs = meta.lastTs || item.lastTs;
        list.sort(function(a, b) { return (b.lastTs || 0) - (a.lastTs || 0); });
        ChatManager._renderInboxList(list);
      }
    }).catch(function() {});
  });
  db.ref('chats').once('value').then(function(s) {
    var found = [];
    s.forEach(function(child) {
      var meta = (child.val() || {}).meta || {};
      if (!meta.aId && !meta.bId) return;
      if (String(meta.aId) !== String(_myId()) && String(meta.bId) !== String(_myId())) return;
      var otherId = String(meta.aId) === String(_myId()) ? meta.bId : meta.aId;
      var otherName = String(meta.aId) === String(_myId()) ? meta.bName : meta.aName;
      if (!otherId || String(otherId) === String(_myId())) return;
      found.push({ id: otherId, name: otherName || 'Boy', avatar: '', lastMsg: meta.lastMsg || '', lastTs: meta.lastTs || 0 });
    });
    if (!found.length) return;
    ChatManager._firebaseChatUsers = found;
    var allUsers = ChatManager.getChatUsers();
    found.forEach(function(f) {
      var u = allUsers.find(function(x) { return String(_otherId(x)) === String(_otherId(f)); });
      if (u) { f.avatar = u.avatar || f.avatar; f.city = u.city || ''; f.name = u.name || f.name; }
      saveTalkedTo({ id: _otherId(f), name: f.name, avatar: f.avatar || '' });
    });
    var list = ChatManager._inboxList || [];
    found.forEach(function(f) {
      if (!list.find(function(x) { return String(_otherId(x)) === String(_otherId(f)); })) list.push(f);
      else {
        var ex = list.find(function(x) { return String(_otherId(x)) === String(_otherId(f)); });
        ex.lastMsg = f.lastMsg || ex.lastMsg;
        ex.lastTs = Math.max(ex.lastTs || 0, f.lastTs || 0);
      }
    });
    list.sort(function(a, b) { return (b.lastTs || 0) - (a.lastTs || 0); });
    loadUnreadCounts(list).then(function(updated) { ChatManager._renderInboxList(updated); });
  }).catch(function() {});
};

ChatManager.openInboxChat = function(idx) {
  var u = this._inboxList && this._inboxList[idx];
  if (u) this.openChat(u);
};

ChatManager.openChatById = function(id) {
  if (typeof id === 'number') { return this.openChatByIndex(id); }
  var u = this.getChatUsers().find(function(x) { return String(_otherId(x)) === String(id); });
  if (u) { this.openChat(u); return; }
  try {
    var u2 = (typeof users !== 'undefined' ? users.find(function(x) { return String(_otherId(x)) === String(id); }) : null);
    if (u2) { this.openChat(u2); return; }
  } catch (e) {}
  var talked = getTalkedTo().find(function(x) { return String(_otherId(x)) === String(id); });
  if (talked) { this.openChat({ id: _otherId(talked), name: talked.name, avatar: talked.avatar || '' }); return; }
  if (typeof showToast !== 'undefined') showToast('❌ User not found - reload');
  else alert('User not found: ' + id);
};

ChatManager.openChatByIndex = function(idx) {
  var u = this.getChatUsers()[idx];
  if (u) { this.openChat(u); return; }
  try {
    var u2 = (typeof users !== 'undefined' ? users[idx] : null);
    if (u2) { this.openChat(u2); return; }
  } catch (e) {}
  try {
    var all = JSON.parse(localStorage.getItem('patanisha_allAccounts') || '[]');
    var u3 = all.filter(function(x) { return x && x.gender && x.gender.toLowerCase() === 'male'; })[idx];
    if (u3) { this.openChat(u3); return; }
  } catch (e) {}
  if (typeof showToast !== 'undefined') showToast('❌ User not found - reload');
  else alert('User not found index: ' + idx);
};

ChatManager.openInboxChatById = function(id) { return this.openChatById(id); };
ChatManager.closeInbox = function() {
  var el = document.getElementById('chatInboxPopup');
  if (el) el.remove();
};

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
    try {
      var dbL = getDB();
      if (dbL) this._listeners.forEach(function(L) { dbL.ref('chats/' + L.cid + '/messages').off('value', L.fn); });
    } catch (e) {}
    this._listeners = [];
  }
  this.currentChatId = getChatId(_myId(), _otherId(user));
  var blocked = await isBlocked(_otherId(user));
  var blockedBy = await isBlockedByOther(_otherId(user));
  this._buildChatPopup(user, blocked, blockedBy);
};

ChatManager._buildChatPopup = function(user, blocked, blockedBy) {
  var emojiBtns = ['😊','😂','❤️','😍','👋','🔥','😘','🥰','😉','👍','🙏','💋','😢','😎','🎉','💖','🌹','😇','🤗','😜'].map(function(e) {
    return '<button onclick="ChatManager.insertEmoji(this.textContent)" style="background:none;border:none;font-size:26px;cursor:pointer;padding:4px">' + e + '</button>';
  }).join('');
  var html = '<div id="chatPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;display:flex;flex-direction:column;color:#fff;height:100dvh">'
    + '<div style="display:flex;align-items:center;gap:6px;padding:8px;background:#E91E63;flex-shrink:0;width:100%;box-sizing:border-box;overflow:hidden"><button onclick="ChatManager.closeChat()" style="background:#fff;color:#000;border:none;padding:8px 10px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap;flex:0 0 auto">← Back</button><img src="' + getAvatarUrl(user) + '" style="width:42px;height:42px;min-width:42px;border-radius:50%;object-fit:cover;border:2px solid #fff;flex:0 0 42px;background:#fff"><div style="flex:1 1 auto;min-width:0;line-height:1.25"><b id="chatHeaderName" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;font-size:15px;max-width:100%">' + getDisplayName(user) + '</b><div style="font-size:11px;color:#FCE4EC;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">● Online • FREE for you • Reply to earn</div><div id="chatHeaderCoins" style="font-size:12px;color:#FFD700;font-weight:800;white-space:nowrap">💰 ' + (myProfile ? myProfile.earnings || 0 : 0) + '</div></div><button id="chatFollowBtn" onclick="toggleFollowInChat()" style="background:#E91E63;color:#fff;border:1px solid #fff;padding:7px 8px;border-radius:18px;font-weight:800;font-size:11px;cursor:pointer;white-space:nowrap;flex:0 0 auto">+ Follow</button><button id="chatBlockBtn" onclick="toggleBlockUser()" style="background:' + (blocked ? '#D32F2F' : '#333') + ';color:#fff;border:1px solid #fff;padding:7px 8px;border-radius:18px;font-weight:800;font-size:11px;cursor:pointer;white-space:nowrap;flex:0 0 auto">' + (blocked ? 'Unblock' : 'Block') + '</button></div>'
    + ((blocked || blockedBy) ? '<div style="background:#D32F2F;color:#fff;text-align:center;padding:10px;font-size:13px;font-weight:700">' + (blocked ? '🚫 You blocked this user. Unblock to chat again.' : '🚫 This user blocked you.') + '</div>' : '')
    + '<div id="pendingBanner" style="display:none;background:#FF9800;color:#fff;text-align:center;padding:10px;font-size:13px;font-weight:700"></div>'
    + '<div id="chatMessages" style="flex:1;min-height:0;overflow-y:auto;padding:15px 15px 10px;background:#0D1117"></div>'
    + '<div style="background:#161B22;border-top:1px solid #30363D;padding:8px 10px calc(8px + env(safe-area-inset-bottom));flex-shrink:0"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><button onclick="ChatManager.startVoiceMessage()" style="width:42px;height:42px;flex-shrink:0;border:none;border-radius:50%;background:#21262D;font-size:20px;cursor:pointer;line-height:1" title="Voice message">🎤</button><input id="chatInput" placeholder="' + (blocked || blockedBy ? 'Blocked' : 'Type message... FREE - reply to earn') + '" ' + (blocked || blockedBy ? 'disabled' : '') + ' style="flex:1;min-width:0;padding:13px 16px;border-radius:25px;border:none;background:#21262D;color:#fff;font-size:15px;outline:none"><button onclick="ChatManager.toggleEmojiPanel()" style="width:42px;height:42px;flex-shrink:0;border:none;border-radius:50%;background:none;font-size:26px;cursor:pointer;line-height:1" title="Emoji">😊</button><button onclick="ChatManager.sendChatMessage()" style="width:42px;height:42px;flex-shrink:0;border:none;border-radius:50%;background:#E91E63;color:#fff;font-size:18px;cursor:pointer;line-height:1" title="Send">✈️</button></div>'
    + '<div id="emojiPanel" style="display:none;flex-wrap:wrap;gap:8px;padding:8px 4px;border-top:1px solid #30363D"><div style="width:100%;display:flex;justify-content:space-between;align-items:center;padding:0 4px 4px"><b style="font-size:13px;color:#8B949E">Emojis</b><button onclick="ChatManager.closeEmojiPanel()" style="background:#21262D;border:none;padding:6px 14px;border-radius:20px;font-weight:700;cursor:pointer;color:#fff">← Back</button></div>' + emojiBtns + '</div>'
    + '<div style="display:flex;justify-content:space-around;align-items:center;padding:6px 2px 2px"><button onclick="sendFriendRequestInChat()" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Friend Request">🤝</button><button onclick="ChatManager.startVoiceCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Voice call">📞</button><button onclick="ChatManager.startVideoCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Video call">📹</button><button onclick="ChatManager.openGiftPanel(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Gift">🎁</button><button onclick="ChatManager.openGallery()" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Gallery">🖼️</button><button onclick="ChatManager.openCamera()" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Camera">📷</button><button onclick="ChatManager.openVideoPicker()" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Video">🎬</button></div></div></div>'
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
  var inp = document.getElementById('chatInput');
  if (inp) inp.addEventListener('keydown', function(e) { if (e.key === 'Enter') ChatManager.sendChatMessage(); });
};

ChatManager.markChatAsRead = function() {
  try {
    var db = getDB();
    if (!db || !this.currentChatId) return;
    db.ref('chats/' + this.currentChatId + '/meta').update({ readByFemale: Date.now(), readByFemaleTs: Date.now() }).catch(function() {});
    var self = this;
    db.ref('chats/' + this.currentChatId + '/messages').once('value').then(function(snap) {
      snap.forEach(function(c) {
        var m = c.val() || {};
        if (String(m.fromId) !== String(_myId()) && m.status !== 'read') {
          db.ref('chats/' + self.currentChatId + '/messages/' + c.key).update({ status: 'read' }).catch(function() {});
        }
      });
    });
  } catch (e) {}
};

ChatManager._chatProtected = false;
ChatManager.enableChatProtection = function() {
  var box = document.getElementById('chatPopup');
  if (box) { box.style.webkitTouchCallout = 'none'; box.style.userSelect = 'none'; box.style.webkitUserSelect = 'none'; }
  if (this._chatProtected) return;
  this._chatProtected = true;
  document.addEventListener('contextmenu', function(e) { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
  document.addEventListener('copy', function(e) { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
  document.addEventListener('cut', function(e) { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
  document.addEventListener('dragstart', function(e) { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
  document.addEventListener('selectstart', function(e) { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
  document.addEventListener('keydown', function(e) {
    if (!document.getElementById('chatPopup')) return;
    if (e.key === 'PrintScreen' || ((e.ctrlKey || e.metaKey) && ['c','x','s','p','a'].indexOf(e.key.toLowerCase()) >= 0)) {
      e.preventDefault();
      if (typeof showToast !== 'undefined') showToast('🔒 Copy / Screenshot blocked in chats');
    }
  }, true);
  document.addEventListener('touchstart', function(e) {
    if (document.getElementById('chatPopup')) {
      var t = e.target;
      if (t && (t.tagName === 'IMG' || t.tagName === 'VIDEO')) e.preventDefault();
    }
  }, { passive: false });
};

ChatManager.toggleEmojiPanel = function() {
  var p = document.getElementById('emojiPanel');
  if (!p) return;
  p.style.display = (p.style.display === 'none' || !p.style.display) ? 'flex' : 'none';
};
ChatManager.closeEmojiPanel = function() {
  var p = document.getElementById('emojiPanel');
  if (p) p.style.display = 'none';
};
ChatManager.insertEmoji = function(e) {
  var inp = document.getElementById('chatInput');
  if (inp) { inp.value += e; inp.focus(); }
};

ChatManager.startListening = function() {
  var cached = this.currentChatId ? getCachedMsgs(this.currentChatId) : [];
  this._msgs = cached;
  this.renderMessages(cached);
  var db = getDB();
  if (!db || !this.currentChatId) return;
  // SINGLE CHAT ID ONLY - fix empty black screen from multi-ID overwrite
  var ids = [this.currentChatId];
  var self = this;
  this._listeners = [];
  ids.forEach(function(cid) {
    var fn = function(snap) {
      var msgs = [];
      snap.forEach(function(c) { var v = c.val() || {}; v._key = c.key; msgs.push(v); });
      var seen = {};
      var dedup = [];
      msgs.forEach(function(m) {
        var k = m._key || ('ts_' + (m.ts || 0) + '_' + (m.fromId || ''));
        if (!seen[k]) { seen[k] = 1; dedup.push(m); }
      });
      dedup.sort(function(a, b) { return (a.ts || 0) - (b.ts || 0); });
      self._msgs = dedup.slice(-50);
      saveCachedMsgs(self.currentChatId, self._msgs);
      self.renderMessages(self._msgs);
    };
    try {
      db.ref('chats/' + cid + '/messages').limitToLast(50).on('value', fn);
      self._listeners.push({ cid: cid, fn: fn });
    } catch (e) {}
  });
};

ChatManager.renderMessages = function(msgs) {
  var box = document.getElementById('chatMessages');
  if (!box) return;
  // LIVE GIFT CREDIT
  (msgs || []).forEach(function(m) {
    if (m.giftCoins && String(m.fromId) !== String(_myId()) && !m._giftCredited) {
      m._giftCredited = true;
      if (typeof creditLadyCoins === 'function') creditLadyCoins(Number(m.giftCoins), 'Gift - ' + (m.giftName || 'Gift'), 'gift_' + (m._key || m.ts));
    }
  });
  if (!msgs || msgs.length === 0) {
    box.innerHTML = '<div style="text-align:center;color:#8B949E;padding:30px">Say Hi to ' + getDisplayName(this.currentChatUser) + ' 👋<br><span style="font-size:12px">FREE for you - reply to earn HELD coins</span></div>';
    return;
  }
  var seenCallMsg = new Set();
  var filtered = (msgs || []).filter(function(m) {
    if (m && m.type === 'call-event' && m.callId) {
      var ck = m.callId + '_' + (m.callStatus || m.status || '');
      if (seenCallMsg.has(ck)) return false;
      seenCallMsg.add(ck);
    }
    return true;
  });
  function earnStateFor(boyMsg, boyIndex) {
    for (var i = boyIndex + 1; i < filtered.length; i++) {
      if (String(filtered[i].fromId) === String(_myId()) && filtered[i].type !== 'call-event') return 'replied';
    }
    if (Date.now() - (boyMsg.ts || 0) > 60 * 60 * 1000) return 'timeout';
    return 'pending';
  }
  var self = this;
  box.innerHTML = filtered.map(function(m, idx) {
    if (m.type === 'missed' || m.type === 'call-event') {
      var st = m.callStatus || m.status || 'missed';
      var bg = '#333';
      var icon = '📞';
      if (st === 'rejected') { bg = '#D32F2F'; icon = '📵'; }
      else if (st === 'insufficient') { bg = '#FF8C00'; icon = '⚠️'; }
      else if (st === 'ended') { bg = '#25D366'; icon = '✅'; }
      else if (st === 'held') { bg = '#FF9800'; icon = '⏳'; }
      return '<div style="text-align:center;margin:10px 0"><span style="display:inline-block;background:' + bg + ';color:#fff;padding:8px 14px;border-radius:20px;font-size:13px">' + icon + ' ' + String(m.text || 'Call event').replace(/</g, '&lt;') + '<div style="font-size:10px;color:#eee;margin-top:2px">' + (m.time || '') + '</div></span></div>';
    }
    var mine = (String(m.fromId) === String(_myId()));
    var mediaHtml = _mediaHtml(m, mine);
    var inner = '';
    if (mediaHtml) inner = mediaHtml;
    else if (m.type === 'voice') inner = '<audio controls controlsList="nodownload noplaybackrate" src="' + (m.audio || '') + '" style="max-width:200px"></audio>';
    else inner = String(m.text || '').replace(/</g, '&lt;');
    if (mine && m.lockedForMale && (m.type === 'photo' || m.type === 'video' || m.type === 'videoMsg')) inner += '<div style="font-size:11px;color:#FFD700;margin-top:4px">🔒 Male pays ' + (m.type === 'photo' ? PHOTO_VIEW_COST : VIDEO_VIEW_COST) + ' to view • You earn it</div>';
    if (!mine && (m.type === 'photo' || m.type === 'video' || m.type === 'videoMsg') && !m.lockedForMale) inner += '<div style="font-size:11px;color:#25D366;margin-top:4px">✅ You earned ' + (m.type === 'photo' ? PHOTO_SEND_COST_MALE : VIDEO_SEND_COST_MALE) + ' from his photo/video</div>';
    if (m.giftCoins) inner += '<div style="background:#FFD700;color:#000;padding:10px;border-radius:12px;text-align:center;margin-top:8px;font-weight:800">🎁 You got gift • +' + m.giftCoins + ' coins</div>';
    if (m.status === 'sending') inner += '<div style="font-size:11px;color:#FFD700">⏳ Sending...</div>';
    var earnHtml = '';
    if (!mine && m.type !== 'call-event') {
      var st2 = earnStateFor(m, idx);
      var realAmt = Number(m.cost || m.coins || m.giftCoins || 10);
      if (st2 === 'replied') earnHtml = '<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px;border-top:1px solid #eee;padding-top:6px">Replied, got ' + realAmt + ' coins 🪙</div>';
      else if (st2 === 'timeout') earnHtml = '<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px;border-top:1px solid #eee;padding-top:6px">Timeout not replying,<br>Missed ' + realAmt + ' coins 🪙</div>';
      else earnHtml = '<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px;border-top:1px solid #eee;padding-top:6px">Reply to get ' + realAmt + ' coins 🪙</div>';
    }
    var tickHtml = '';
    if (mine) {
      if (m.status === 'read') tickHtml = '<span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#111;color:#FFD700;font-size:13px;font-weight:900;margin-right:6px;flex-shrink:0">✔</span>';
      else if (m.status === 'delivered') tickHtml = '<span style="color:#888;font-size:13px;font-weight:900;margin-right:6px">✓✓</span>';
      else tickHtml = '<span style="color:#888;font-size:13px;margin-right:6px">✓</span>';
    }
    return '<div style="display:flex;align-items:flex-end;gap:6px;justify-content:' + (mine ? 'flex-end' : 'flex-start') + ';margin:8px 0">'
      + (mine ? tickHtml : '<img src="' + getAvatarUrl(self.currentChatUser) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">')
      + '<span style="display:inline-block;background:' + (mine ? '#E91E63' : '#161B22') + ';color:#fff;padding:10px 14px;border-radius:15px;max-width:75%;box-shadow:0 1px 3px rgba(0,0,0,0.1);text-align:left;user-select:none">' + inner + earnHtml + '<div style="font-size:10px;color:#aaa;margin-top:3px">' + (m.time || '') + '</div></span>'
      + (mine ? '<img src="' + getAvatarUrl(myProfile) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">' : '')
      + '</div>';
  }).join('');
  box.scrollTop = box.scrollHeight;
};

ChatManager.renderChat = function() {
  if (this._msgs) this.renderMessages(this._msgs);
};

ChatManager.closeChat = function() {
  if (this._listeners.length) {
    try {
      var db0 = getDB();
      if (db0) {
        this._listeners.forEach(function(L) {
          db0.ref('chats/' + L.cid + '/messages').off('value', L.fn);
        });
      }
    } catch (e) {}
  }
  this._listeners = [];
  var el = document.getElementById('chatPopup');
  if (el) el.remove();
  // FIXED: do NOT auto-open inbox - just close, no jump to Home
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
  if (await isBlocked(to.id)) { if (typeof showToast !== 'undefined') showToast('You blocked ' + to.name); return false; }
  if (await isBlockedByOther(to.id)) { if (typeof showToast !== 'undefined') showToast('You are blocked by ' + to.name); return false; }
  saveTalkedTo(to);
  var db = getDB();
  if (!db) { if (typeof showToast !== 'undefined') showToast('Firebase not loaded - reload page'); return false; }
  var chatId = getChatId(_myId(), _otherId(to));
  var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(to), to: to.name, text: message, type: 'text', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost: 0, _tempId: 'tmp_' + Date.now() };
  this._msgs = [].concat(this._msgs || [], [newMsg]);
  saveCachedMsgs(chatId, this._msgs);
  this.renderMessages(this._msgs);
  try {
    var key = await writeAll(to, Object.assign({}, newMsg, { status: 'sent' }));
    newMsg.status = 'sent';
    newMsg._key = key;
    delete newMsg._tempId;
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    try { await releaseMyPending(to); } catch (e) {}
    try { showPendingBanner(to); } catch (e) {}
    return true;
  } catch (e) {
    this._msgs = this._msgs.filter(function(m) { return m !== newMsg; });
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    if (typeof showToast !== 'undefined') showToast('❌ Send failed - try again');
    return false;
  }
};

ChatManager.loadChat = function() {
  return { messages: this._msgs || [], msgCount: (this._msgs || []).length };
};

ChatManager.startVoiceCall = function(user) {
  _listenForIncomingCalls();
  return _startRealCall(user, 'voice');
};
ChatManager.startVideoCall = function(user) {
  _listenForIncomingCalls();
  return _startRealCall(user, 'video');
};

ChatManager.acceptCall = async function() {
  _callAnswered = true;
  var db = getDB();
  if (!db || !_currentCallId) return;
  var st = document.getElementById('callStatusText');
  if (st) st.textContent = 'Connecting...';
  try {
    _localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: _currentCallType === 'video' ? { facingMode: 'user' } : false });
  } catch (e) { if (typeof showToast !== 'undefined') showToast('Allow Mic/Camera'); this.endCall(); return; }
  if (_currentCallType === 'video') {
    var lv = document.getElementById('localVideo');
    if (lv) { lv.srcObject = _localStream; lv.style.display = 'block'; }
  }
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
  _attachCallStatusListener(_currentCallOther, _currentCallType);
  db.ref('calls/' + _currentCallId + '/callerCandidates').on('child_added', function(s) {
    if (_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(s.val())).catch(function() {});
  });
};

ChatManager.endCall = async function() {
  try {
    var db = getDB();
    if (_currentCallId && db) {
      var callIdToEnd = _currentCallId;
      var snap = await db.ref('calls/' + callIdToEnd).once('value');
      var call = snap.val() || {};
      var otherUser = _currentCallOther || ChatManager.currentChatUser || { id: String(call.from) === String(_myId()) ? call.to : call.from, name: String(call.from) === String(_myId()) ? '' : call.fromName, avatar: call.fromAvatar || '' };
      window._activeCallIdForEvent = callIdToEnd;
      if (call.status === 'ringing' && String(call.to) === String(_myId()) && !_callAnswered) {
        if (!_callEventRecorded) { _callEventRecorded = true; recordCallEvent({ id: call.from, name: call.fromName, avatar: call.fromAvatar }, call.type || _currentCallType || 'voice', 'rejected', 0); }
        try { await db.ref('calls/' + callIdToEnd + '/rejectReason').set('rejected'); } catch (e) {}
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
  document.querySelectorAll('#callScreen').forEach(function(el) { el.style.display = 'none'; el.remove(); });
  if (typeof showToast !== 'undefined') showToast('Call ended');
};

ChatManager.toggleMute = function() {
  if (!_localStream) return;
  _isMuted = !_isMuted;
  _localStream.getAudioTracks().forEach(function(t) { t.enabled = !_isMuted; });
  if (typeof showToast !== 'undefined') showToast(_isMuted ? 'Muted 🔇' : 'Unmuted 🎤');
};

ChatManager.showCallScreen = function(user, status) { _showCallUI(user, status, false); };
ChatManager.openGallery = function() {
  var i = document.getElementById('photoGalleryInput');
  if (i) { i.value = ''; i.click(); }
};
ChatManager.openCamera = function() {
  var i = document.getElementById('photoCameraInput');
  if (i) { i.value = ''; i.click(); }
};
ChatManager.openVideoPicker = function() {
  var i = document.getElementById('videoGalleryInput');
  if (i) { i.value = ''; i.click(); }
};

ChatManager.handlePhotoSelected = function(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { if (typeof showToast !== 'undefined') showToast('Please select a photo.'); return; }
  var self = this;
  var reader = new FileReader();
  reader.onload = function(e) {
    var img = new Image();
    img.onload = function() {
      var maxW = 1000;
      var maxH = 1000;
      var w = img.width;
      var h = img.height;
      if (w > maxW) { h = h * (maxW / w); w = maxW; }
      if (h > maxH) { w = w * (maxH / h); h = maxH; }
      var c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      self.sendPhoto(self.currentChatUser, c.toDataURL('image/jpeg', 0.7));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

ChatManager.handleVideoSelected = function(file) {
  if (!file) return;
  if (!file.type.startsWith('video/')) { if (typeof showToast !== 'undefined') showToast('Please select a video.'); return; }
  if (file.size > 15 * 1024 * 1024) { if (typeof showToast !== 'undefined') showToast('Video too big - max 15MB'); return; }
  var self = this;
  var reader = new FileReader();
  reader.onload = function(e) { self.sendVideo(self.currentChatUser, e.target.result); };
  reader.readAsDataURL(file);
};

ChatManager.sendPhoto = async function(toUser, photoData) {
  if (!myProfile) return false;
  toUser.id = _otherId(toUser);
  saveTalkedTo(toUser);
  var chatId = getChatId(_myId(), _otherId(toUser));
  await releaseMyPending(toUser);
  var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'photo', photo: photoData, text: '📷 Photo - 10 coins to view', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', lockedForMale: true, viewCost: PHOTO_VIEW_COST, viewedBy: {}, cost: 0, _tempId: 'tmp_' + Date.now() };
  this._msgs = [].concat(this._msgs || [], [newMsg]);
  saveCachedMsgs(chatId, this._msgs);
  this.renderMessages(this._msgs);
  try {
    var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
    newMsg.status = 'sent';
    newMsg._key = key;
    delete newMsg._tempId;
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    return true;
  } catch (e) { return false; }
};

ChatManager.sendVideo = async function(toUser, videoData) {
  if (!myProfile) return false;
  toUser.id = _otherId(toUser);
  saveTalkedTo(toUser);
  var chatId = getChatId(_myId(), _otherId(toUser));
  await releaseMyPending(toUser);
  var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'video', video: videoData, text: '🎬 Video - 20 coins to watch', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', lockedForMale: true, viewCost: VIDEO_VIEW_COST, viewedBy: {}, cost: 0, _tempId: 'tmp_' + Date.now() };
  this._msgs = [].concat(this._msgs || [], [newMsg]);
  saveCachedMsgs(chatId, this._msgs);
  this.renderMessages(this._msgs);
  try {
    var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
    newMsg.status = 'sent';
    newMsg._key = key;
    delete newMsg._tempId;
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    return true;
  } catch (e) { return false; }
};

ChatManager.mediaRecorder = null;
ChatManager.audioChunks = [];
ChatManager.recordingUser = null;
ChatManager._recTimer = null;

ChatManager.startVoiceMessage = function() {
  if (this.mediaRecorder && this.mediaRecorder.state === 'recording') { this.stopVoiceMessage(); return true; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { if (typeof showToast !== 'undefined') showToast('Voice recording not supported'); return false; }
  var self = this;
  navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
    self.audioChunks = [];
    self.recordingUser = self.currentChatUser ? self.currentChatUser.name : '';
    self.mediaRecorder = new MediaRecorder(stream);
    self.mediaRecorder.ondataavailable = function(e) { if (e.data.size > 0) self.audioChunks.push(e.data); };
    self.mediaRecorder.onstop = function() {
      var b = new Blob(self.audioChunks, { type: self.mediaRecorder.mimeType || 'audio/webm' });
      stream.getTracks().forEach(function(t) { t.stop(); });
      self.finishVoiceMessage(self.recordingUser, b);
    };
    self.mediaRecorder.start();
    var old = document.getElementById('voiceRecBar');
    if (old) old.remove();
    var bar = document.createElement('div');
    bar.id = 'voiceRecBar';
    bar.style.cssText = 'position:fixed;bottom:110px;left:12px;right:12px;background:#D32F2F;color:#fff;padding:14px;border-radius:16px;z-index:999999;display:flex;align-items:center;gap:10px;justify-content:space-between';
    bar.innerHTML = '<span>🔴 <b>Recording...</b> <span id="voiceRecTime">0:00 / 60:00</span></span><button onclick="ChatManager.stopVoiceMessage()" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:20px;font-weight:800;cursor:pointer">✅ Send</button><button onclick="ChatManager.cancelVoiceMessage()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:700;cursor:pointer">✕ Cancel</button>';
    document.body.appendChild(bar);
    var sec = 0;
    self._recTimer = setInterval(function() {
      sec++;
      var el = document.getElementById('voiceRecTime');
      if (el) {
        var h = Math.floor(sec / 3600);
        var m = Math.floor((sec % 3600) / 60);
        var s = sec % 60;
        el.textContent = (h > 0 ? h + ':' + String(m).padStart(2, '0') + ':' : m + ':') + String(s).padStart(2, '0') + ' / 60:00';
      }
      if (sec >= 3600) self.stopVoiceMessage();
    }, 1000);
  }).catch(function() { if (typeof showToast !== 'undefined') showToast('Microphone permission required'); });
  return true;
};

ChatManager.stopVoiceMessage = function() {
  if (this._recTimer) clearInterval(this._recTimer);
  this._recTimer = null;
  var bar = document.getElementById('voiceRecBar');
  if (bar) bar.remove();
  if (this.mediaRecorder && this.mediaRecorder.state === 'recording') { this.mediaRecorder.stop(); }
};

ChatManager.cancelVoiceMessage = function() {
  if (this._recTimer) clearInterval(this._recTimer);
  this._recTimer = null;
  var bar = document.getElementById('voiceRecBar');
  if (bar) bar.remove();
  this.audioChunks = [];
  if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
    this.mediaRecorder.onstop = null;
    try { this.mediaRecorder.stop(); } catch (e) {}
    try { this.mediaRecorder.stream.getTracks().forEach(function(t) { t.stop(); }); } catch (e) {}
  }
  if (typeof showToast !== 'undefined') showToast('Voice cancelled');
};

ChatManager.finishVoiceMessage = function(userName, audioBlob) {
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
  this.renderMessages(this._msgs);
  try {
    var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
    newMsg.status = 'sent';
    newMsg._key = key;
    delete newMsg._tempId;
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    try { await releaseMyPending(toUser); } catch (e) {}
    return true;
  } catch (e) { return false; }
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
  var giftBtns = this.giftList.map(function(g, i) {
    return '<button data-idx="' + i + '" data-panel="' + giftId + '" onclick="selectGiftBtn(this)" style="background:#21262D;color:#fff;border:1px solid #30363D;border-radius:18px;min-height:140px;cursor:pointer;padding:8px 5px"><div style="font-size:50px">' + g.icon + '</div><div style="font-size:14px;font-weight:600;color:#F59E0B">' + g.coins + ' coins</div><div style="margin-top:5px;font-size:14px">' + g.name + '</div></button>';
  }).join('');
  var html = '<div id="' + giftId + '" style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:650px;max-height:90vh;background:#161B22;color:#fff;border-radius:25px 25px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:18px 20px 12px;display:flex;align-items:center;justify-content:space-between"><div style="font-size:22px;font-weight:800">Send Gift 🎁 - FREE</div><button onclick="document.getElementById(&quot;' + giftId + '&quot;).remove()" style="background:#21262D;color:#fff;border:none;border-radius:50%;font-size:25px;cursor:pointer">×</button></div><div style="flex:1;overflow-y:auto;padding:0 12px 20px"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">' + giftBtns + '</div></div><div style="padding:12px 20px;border-top:Continuing from where it stopped — paste this **after** the last line you got, to finish the file. Do not re-paste the top part:

```js
border-top:1px solid #30363D;color:#8B949E;font-size:13px;text-align:center">Sending gift to <strong style="color:#fff">' + getDisplayName(user) + '</strong> • FREE for you</div></div></div>';
  document.body.insertAdjacentHTML('beforeend', html);
};

ChatManager.selectGift = function(index, giftPanelId) {
  var g = this.giftList[index];
  if (!g) return;
  this.sendGift(g, this.currentChatUser, giftPanelId);
};

ChatManager.sendGift = async function(gift, toUser, giftPanelId) {
  if (typeof myProfile === 'undefined' || !myProfile) return false;
  saveTalkedTo(toUser);
  var chatId = getChatId(_myId(), _otherId(toUser));
  var newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, text: gift.icon + ' Sent ' + gift.name + ' gift', type: 'text', giftName: gift.name, giftCoins: gift.coins, giftIcon: gift.icon, time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sent' };
  this._msgs = [].concat(this._msgs || [], [newMsg]);
  saveCachedMsgs(chatId, this._msgs);
  this.renderMessages(this._msgs);
  try { await writeAll(toUser, newMsg); } catch (e) {}
  if (document.getElementById(giftPanelId)) document.getElementById(giftPanelId).remove();
  await releaseMyPending(toUser);
  if (typeof showToast !== 'undefined') showToast('🎁 Gift sent - FREE for you');
};

window.ChatManager = ChatManager;
window.chatsLoading = false;
window.openChatById = function(id) {
  if (typeof id === 'number') return ChatManager.openChatByIndex(id);
  return ChatManager.openChatById(id);
};
window.openChatByIndex = function(idx) { return ChatManager.openChatByIndex(idx); };
window.openChatFromProfile = function(id) { return window.openChatById(id); };
window.openChatFromHome = function(id) { return window.openChatById(id); };
window.openChats = function() { return ChatManager.openInbox(); };
window.showChats = function() { return ChatManager.openInbox(); };
window.openInbox = function() { return ChatManager.openInbox(); };
window.openInboxSafe = function() {
  if (window.ChatManager && ChatManager.openInbox) ChatManager.openInbox();
  else alert('Chat not loaded - female.js failed. Check script line is female.js?v=1042');
};
window.toggleFollowInChat = async function() {
  var u = ChatManager.currentChatUser;
  if (!u) return;
  if (typeof toggleFollow === 'function') { await toggleFollow(u); return; }
  if (typeof showToast !== 'undefined') showToast('Reload page');
};
window.sendFriendRequestInChat = function() {
  var u = ChatManager.currentChatUser;
  if (!u) return;
  if (typeof sendFriendRequest === 'function') sendFriendRequest(u);
};
window.selectGiftBtn = function(el) {
  if (!el) return;
  ChatManager.selectGift(Number(el.getAttribute('data-idx') || 0), el.getAttribute('data-panel') || 'giftPanelPopup');
};
window.releaseMyPending = releaseMyPending;
window.showPendingBanner = showPendingBanner;
window.refreshMyEarningsFromFirebase = refreshMyEarningsFromFirebase;
window._listenForIncomingCalls = _listenForIncomingCalls;

try { _listenForIncomingCalls(); } catch (e) {}
try { setTimeout(function() { if (typeof checkMissedCalls === 'function') checkMissedCalls(); }, 2000); } catch (e) {}
try { setTimeout(function() { if (typeof pruneOldIncome === 'function') pruneOldIncome(); }, 3000); } catch (e) {}
try { setTimeout(function() { if (typeof _listenGlobalNotifs === 'function') _listenGlobalNotifs(); }, 1500); } catch (e) {}
try { setTimeout(function() { if (typeof _listenForNewMessages === 'function') _listenForNewMessages(); }, 2000); } catch (e) {}
try { setInterval(function() { if (typeof checkMyExpiredPending === 'function') checkMyExpiredPending(); }, 60000); } catch (e) {}

(function() {
  function closeTopPopups() {
    var closed = false;
    var ids = ['giftPanelPopup', 'missedPopup', 'incomePopup', 'voiceRecBar', 'callScreen'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && el.style.display !== 'none' && el.style.display !== '') { el.style.display = 'none'; closed = true; }
    }
    return closed;
  }
  try { history.pushState({ patanishaHome: 1 }, ''); } catch (e) {}
  window.addEventListener('popstate', function() {
    var wasPopup = closeTopPopups();
    if (wasPopup) { try { history.pushState({ patanishaHome: 1 }, ''); } catch (e) {} return; }
    var chat = document.getElementById('chatPopup');
    if (chat) { try { ChatManager.closeChat(); } catch (e2) { chat.remove(); } return; }
    var inbox = document.getElementById('chatInboxPopup');
    if (inbox) { inbox.remove(); if (typeof showPage === 'function') showPage('home'); return; }
    try { history.pushState({ patanishaHome: 1 }, ''); } catch (e) {}
  });
})();
