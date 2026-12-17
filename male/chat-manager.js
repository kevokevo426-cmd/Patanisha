// ============================================
// male/chat-manager.js v1070 - MALE ONLY
// Clean format - not squeezed
// 1st msg FREE, then 10 coins
// Gift: man pays, lady earns secretly - man never sees earning
// Call fix: male -> female sends to ALL her ids
// ============================================

function getDB() {
  return window.PatanishaDB || null;
}

function getChatId(a, b) {
  return [String(a), String(b)].sort().join('_');
}

function getDisplayName(u) {
  return (u && (u.name || u.displayName)) || 'User';
}

function getAvatarUrl(u) {
  return (u && (u.avatar || u.photoURL || u.photo)) || 'https://via.placeholder.com/80';
}

function _safeFbId(id) {
  return String(id || '').replace(/[.$#\[\]\/]/g, '_');
}

function _normId(id) {
  return String(id || '').trim();
}

function _myId() {
  var p = (typeof myProfile !== 'undefined' && myProfile) ? myProfile : null;
  if (!p) return '';
  return _normId(p.displayId || p.id || p.userId || '');
}

function _myRawId() {
  var p = (typeof myProfile !== 'undefined' && myProfile) ? myProfile : null;
  if (!p) return '';
  return _normId(p.id || p.displayId || '');
}

function _otherId(u) {
  if (typeof u === 'string') return _normId(u);
  if (!u) return '';
  return _normId(u.displayId || u.id || u.userId || '');
}

function _canonical(toUser) {
  return getChatId(_myId(), _otherId(toUser));
}

function _esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function _safeUrl(u) {
  var s = String(u || '');
  if (!s) return 'https://via.placeholder.com/80';
  if (s.indexOf('data:') === 0) return s;
  if (s.indexOf('https://') === 0) return s;
  if (s.indexOf('http://') === 0) return s;
  if (s.indexOf('blob:') === 0) return s;
  return 'https://via.placeholder.com/80';
}

// --------------------------------------------
// Firebase write - one place only
// --------------------------------------------
async function writeAll(toUser, msg) {
  var db = getDB();
  if (!db) throw new Error('Firebase not loaded');
  var cid = _canonical(toUser);
  var ref = db.ref('chats/' + cid + '/messages').push();
  await ref.set(msg);
  _bumpUnread(cid, toUser, msg.text || 'Message');
  return ref.key;
}

function saveMyProfileMale() {
  if (typeof myProfile === 'undefined' || !myProfile) return;
  myProfile.gender = 'Male';
  try {
    localStorage.setItem('patanisha_myProfile_male', JSON.stringify(myProfile));
  } catch (e) {}
  try {
    localStorage.setItem('patanisha_myProfile', JSON.stringify(myProfile));
  } catch (e) {}
}

// --------------------------------------------
// Talked-to + cache
// --------------------------------------------
function saveTalkedTo(o) {
  if (!myProfile || !_myId() || !o || !o.id) return;
  try {
    var k = 'patanisha_talkedTo_' + _myId();
    var a = JSON.parse(localStorage.getItem(k) || '[]');
    var ex = a.find(function (x) {
      return String(_otherId(x)) === String(_otherId(o));
    });
    if (ex) {
      ex.name = o.name;
      ex.avatar = o.avatar || ex.avatar;
      ex.lastTs = Date.now();
    } else {
      a.unshift({
        id: _otherId(o),
        name: o.name,
        avatar: o.avatar || '',
        lastTs: Date.now()
      });
    }
    localStorage.setItem(k, JSON.stringify(a.slice(0, 100)));
  } catch (e) {}
}

function getTalkedTo() {
  if (!myProfile || !_myId()) return [];
  try {
    return JSON.parse(localStorage.getItem('patanisha_talkedTo_' + _myId()) || '[]');
  } catch (e) {
    return [];
  }
}

function getCachedMsgs(id) {
  try {
    return JSON.parse(localStorage.getItem('patanisha_msgs_' + id) || '[]');
  } catch (e) {
    return [];
  }
}

function saveCachedMsgs(id, msgs) {
  try {
    var c = (msgs || []).slice(-30).map(function (m) {
      if (m && (m.type === 'video' || m.type === 'videoMsg') && m.video && String(m.video).length > 2000) {
        return Object.assign({}, m, { video: '' });
      }
      if (m && m.type === 'voice' && m.audio && String(m.audio).length > 2000) {
        return Object.assign({}, m, { audio: '' });
      }
      return m;
    });
    localStorage.setItem('patanisha_msgs_' + id, JSON.stringify(c));
  } catch (e) {}
}

// --------------------------------------------
// Costs + locks
// --------------------------------------------
var CHAT_COST = 10;
var VOICE_MSG_COST = 30;
var ESCROW_MS = 3600000;
var PHOTO_VIEW_COST = 10;
var VIDEO_VIEW_COST = 30;
var PHOTO_SEND_COST_MALE = 10;
var VIDEO_SEND_COST_MALE = 20;
var INBOX_MAX = 20;

var _sendLock = false;
var _inboxGen = 0;
var _inboxLiveFor = '';
var _seenMsgKeys = {};

// --------------------------------------------
// First message FREE logic
// --------------------------------------------
function _firstKey(o) {
  return 'patanisha_firstMsg_' + _myId() + '_' + _otherId(o);
}

function hasSentBefore(o) {
  if (getCachedMsgs(getChatId(_myId(), _otherId(o))).length > 0) return true;
  try {
    return localStorage.getItem(_firstKey(o)) === '1';
  } catch (e) {
    return false;
  }
}

async function hasSentBeforeFirebase(o) {
  if (hasSentBefore(o)) return true;
  try {
    var db = getDB();
    if (!db) return false;
    var s = await db.ref('chats/' + _canonical(o) + '/meta/firstMsgBy_' + _safeFbId(_myId())).once('value');
    if (s.val()) {
      try {
        localStorage.setItem(_firstKey(o), '1');
      } catch (e) {}
      return true;
    }
  } catch (e) {}
  return false;
}

// Only call AFTER writeAll succeeds
function markSent(o) {
  try {
    localStorage.setItem(_firstKey(o), '1');
  } catch (e) {}
  try {
    var db = getDB();
    if (db) {
      db.ref('chats/' + _canonical(o) + '/meta/firstMsgBy_' + _safeFbId(_myId()))
        .set(Date.now())
        .catch(function () {});
    }
  } catch (e) {}
}

// --------------------------------------------
// Coins
// --------------------------------------------
function _syncCoins() {
  var el = document.getElementById('meCoins');
  if (el) el.innerText = myProfile.coins;
  var hc = document.getElementById('chatHeaderCoins');
  if (hc) hc.textContent = '🪙 ' + (myProfile.coins || 0);
  if (typeof syncTopCoins === 'function') syncTopCoins();
}

function _deductLocal(a, reason, toUser) {
  myProfile.coins = Math.max(0, (myProfile.coins || 0) - a);
  if (!myProfile.usage) myProfile.usage = [];
  myProfile.usage.unshift({
    coins: a,
    reason: reason || 'Chat',
    to: toUser ? toUser.name : '',
    date: new Date().toLocaleString(),
    ts: Date.now()
  });
  myProfile.usage = myProfile.usage.slice(0, 20);
  saveMyProfileMale();
  _syncCoins();
}

async function deductCoinsTx(a, reason, toUser, txId) {
  var db = getDB();
  if (!db || !myProfile) return false;
  txId = txId || ('tx_' + _myId() + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8));
  try {
    var exists = await db.ref('txLedger/' + _safeFbId(_myId()) + '/' + txId).once('value');
    if (exists.val()) return true;

    var ids = [_myRawId(), _myId()].filter(function (x, i, arr) {
      return x && arr.indexOf(x) === i;
    });

    for (var i = 0; i < ids.length; i++) {
      try {
        await db.ref('users/' + _safeFbId(ids[i]) + '/coins').transaction(function (c) {
          c = Number(c || 0);
          if (c < a) return c;
          return c - a;
        });
      } catch (e) {}
    }

    await db.ref('txLedger/' + _safeFbId(_myId()) + '/' + txId).set({
      amount: -a,
      reason: reason || 'Chat',
      to: toUser ? _otherId(toUser) : '',
      ts: Date.now()
    }).catch(function () {});
  } catch (e) {}
  return true;
}

// --------------------------------------------
// Popup + notify
// --------------------------------------------
function showTopPopup(t, bg) {
  var o = document.getElementById('globalTopPopup');
  if (o) o.remove();
  var d = document.createElement('div');
  d.id = 'globalTopPopup';
  d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999999;background:' + (bg || '#25D366') + ';color:#fff;padding:14px 16px;text-align:center;font-weight:800;font-size:14px;cursor:pointer';
  d.textContent = t;
  d.onclick = function () { d.remove(); };
  document.body.appendChild(d);
  setTimeout(function () {
    if (d.parentNode) d.remove();
  }, 8000);
}
window.showTopPopup = showTopPopup;

function _notifyReceived(v) {
  if (!v.id || String(v.id) === String(_myId())) return;
  if (String(v.fromId) === String(_myId())) return;
  if (String(v.fromId) === String(_myRawId())) return;
  if (v.lastFromMe === true) return;
  if (window.ChatManager && ChatManager.currentChatUser && String(_otherId(ChatManager.currentChatUser)) === String(_otherId(v))) return;
  if (document.getElementById('chatPopup')) return;
  try {
    showTopPopup('💬 ' + (v.name || 'Someone') + ': ' + (v.lastMsg || 'sent you a message'), '#2196F3');
    try {
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    } catch (e) {}
  } catch (e) {}
}

function _listenForNewMessages() {
  try {
    var db = getDB();
    if (!db || !myProfile || !_myId()) return;
    if (window._newMsgListening && _inboxLiveFor === _myId()) return;
    window._newMsgListening = true;
    _inboxLiveFor = _myId();
    db.ref('userInbox/' + _safeFbId(_myId())).on('child_added', function (s) {
      _notifyReceived(s.val() || {});
    });
    db.ref('userInbox/' + _safeFbId(_myId())).on('child_changed', function (s) {
      _notifyReceived(s.val() || {});
    });
  } catch (e) {}
}
window._listenForNewMessages = _listenForNewMessages;

// --------------------------------------------
// Earnings - pending then release on reply
// --------------------------------------------
async function createPendingEarning(toUser, amount, reason) {
  try {
    var db = getDB();
    if (!db || !toUser || !toUser.id || !amount) return null;
    var ref = db.ref('pendingEarnings/' + _safeFbId(_otherId(toUser))).push();
    await ref.set({
      fromId: _myId(),
      fromName: myProfile.name,
      toId: _otherId(toUser),
      amount: Number(amount),
      reason: reason,
      status: 'pending',
      ts: Date.now(),
      expiresAt: Date.now() + ESCROW_MS
    });
    return ref.key;
  } catch (e) {
    return null;
  }
}
window.createPendingEarning = createPendingEarning;

var _releasing = new Set();

async function releaseMyPendingsTo(otherId) {
  if (!otherId || _releasing.has(otherId)) return;
  _releasing.add(otherId);
  try {
    var db = getDB();
    if (!db) return;
    var snap = await db.ref('pendingEarnings/' + _safeFbId(otherId)).once('value');
    var jobs = [];
    snap.forEach(function (c) {
      var v = c.val() || {};
      if (String(v.fromId) === String(_myId()) && v.status === 'pending') {
        jobs.push({ key: c.key, v: v });
      }
    });

    for (var i = 0; i < jobs.length; i++) {
      var j = jobs[i];
      var done = false;
      await db.ref('pendingEarnings/' + _safeFbId(otherId) + '/' + j.key).transaction(function (cur) {
        if (!cur || cur.status !== 'pending') return cur;
        done = true;
        cur.status = 'released';
        cur.releasedAt = Date.now();
        return cur;
      });
      if (!done) continue;

      var amt = Number(j.v.amount || 0);
      if (amt > 0) {
        var ex = await db.ref('users/' + _safeFbId(otherId) + '/earningsHistory/' + j.key).once('value');
        if (!ex.val()) {
          await db.ref('users/' + _safeFbId(otherId) + '/coins').transaction(function (c) {
            return (Number(c) || 0) + amt;
          });
          await db.ref('users/' + _safeFbId(otherId) + '/earnings').transaction(function (c) {
            return (Number(c) || 0) + amt;
          });
          var h = {
            amount: amt,
            reason: j.v.reason || 'Chat',
            fromId: _myId(),
            fromName: myProfile.name || '',
            date: new Date().toLocaleString(),
            ts: Date.now(),
            pendingKey: j.key
          };
          await db.ref('users/' + _safeFbId(otherId) + '/earningsHistory/' + j.key).set(h);
          await db.ref('users/' + _safeFbId(otherId) + '/incomeHistory/' + j.key).set(h);
        }
      }
    }
  } catch (e) {}
  setTimeout(function () {
    _releasing.delete(otherId);
  }, 3000);
}

// --------------------------------------------
// Unread + inbox helpers
// --------------------------------------------
function _bumpUnread(cid, toUser, lastMsg) {
  try {
    var db = getDB();
    if (!db || !toUser || !toUser.id) return;
    if (String(_otherId(toUser)) === String(_myId())) return;
    var now = Date.now();
    db.ref('chats/' + cid + '/meta').update({
      aId: _myId(),
      bId: _otherId(toUser),
      aName: myProfile.name,
      bName: toUser.name,
      lastMsg: lastMsg,
      lastTs: now
    }).catch(function () {});
    db.ref('chats/' + cid + '/meta/unread_' + _otherId(toUser)).transaction(function (c) {
      return (Number(c) || 0) + 1;
    }).catch(function () {});
    db.ref('userInbox/' + _safeFbId(_otherId(toUser)) + '/' + _safeFbId(_myId())).set({
      id: _myId(),
      fromId: _myId(),
      name: myProfile.name,
      avatar: myProfile.avatar || '',
      lastMsg: lastMsg,
      lastTs: now,
      lastFromMe: false
    }).catch(function () {});
    db.ref('userInbox/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(toUser))).set({
      id: _otherId(toUser),
      fromId: _myId(),
      name: toUser.name,
      avatar: toUser.avatar || '',
      lastMsg: lastMsg,
      lastTs: now,
      lastFromMe: true
    }).catch(function () {});
  } catch (e) {}
}

function _clearUnread(cid) {
  try {
    var db = getDB();
    if (!db || !cid) return;
    db.ref('chats/' + cid + '/meta/unread_' + _myId()).set(0).catch(function () {});
    db.ref('chats/' + cid + '/meta/unread_' + _myRawId()).set(0).catch(function () {});
  } catch (e) {}
}

function _msgKeyFor(m) {
  return m._key || m.key || m.id || ('ts_' + (m.ts || 0) + '_' + (m.fromId || ''));
}

function _isMediaUnlockedForMe(m) {
  if (!m || !m.lockedForMale) return true;
  try {
    var vb = m.viewedBy || {};
    if (Array.isArray(vb)) return vb.indexOf(_myId()) >= 0;
    return !!vb[_myId()] || !!vb[_myRawId()];
  } catch (e) {
    return false;
  }
}

// --------------------------------------------
// Unlock photo / video
// --------------------------------------------
async function unlockMedia(key, cost, label) {
  try {
    var db = getDB();
    if (!db || !ChatManager.currentChatId) return false;
    cost = Number(cost || 0);
    if ((myProfile.coins || 0) < cost) {
      if (typeof showToast !== 'undefined') showToast('❌ Need ' + cost + ' coins to view ' + label);
      if (confirm('Not enough coins (' + cost + '). Recharge now?') && typeof openRecharge === 'function') openRecharge();
      return false;
    }
    _deductLocal(cost, 'View ' + label, ChatManager.currentChatUser);
    deductCoinsTx(cost, 'View ' + label, ChatManager.currentChatUser, 'view_' + String(key).replace(/[^A-Za-z0-9_-]/g, '_') + '_' + _myId()).catch(function () {});
    try {
      await db.ref('chats/' + ChatManager.currentChatId + '/messages/' + key + '/viewedBy/' + _myId()).set(true);
    } catch (e) {}
    try {
      var mm = (ChatManager._msgs || []).find(function (x) {
        return _msgKeyFor(x) === String(key);
      });
      if (mm) {
        if (!mm.viewedBy || typeof mm.viewedBy !== 'object') mm.viewedBy = {};
        mm.viewedBy[_myId()] = true;
        saveCachedMsgs(ChatManager.currentChatId, ChatManager._msgs);
      }
    } catch (e) {}
    if (typeof showToast !== 'undefined') showToast('✅ -' + cost + ' coins - ' + label + ' unlocked');
    ChatManager.renderMessages(ChatManager._msgs || []);
    return true;
  } catch (e) {
    return false;
  }
}
window.unlockMedia = unlockMedia;

function unlockMediaBtn(el) {
  if (!el) return;
  unlockMedia(el.getAttribute('data-key'), Number(el.getAttribute('data-cost') || 0), el.getAttribute('data-type') || 'photo');
}
window.unlockMediaBtn = unlockMediaBtn;

function _mediaHtml(m, mine) {
  var isP = (m.type === 'photo');
  var isV = (m.type === 'video' || m.type === 'videoMsg');
  if (!isP && !isV) return null;
  var key = _msgKeyFor(m);
  var un = _isMediaUnlockedForMe(m);

  if (isP) {
    var src = m.photo || m.url || m.media || '';
    if (!m.lockedForMale || un || mine) {
      return '<img src="' + _safeUrl(src) + '" style="max-width:200px;border-radius:10px">';
    }
    return '<div style="width:200px;height:140px;border-radius:10px;background:#222;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px">'
      + '<div style="font-size:36px">📷</div><b>🔒 Locked Photo</b>'
      + '<span style="font-size:11px;color:#ccc">Pay ' + PHOTO_VIEW_COST + ' coins</span>'
      + '<button data-key="' + _esc(key) + '" data-cost="' + PHOTO_VIEW_COST + '" data-type="photo" onclick="unlockMediaBtn(this)" style="margin-top:8px;background:#2196F3;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">👁️ View - ' + PHOTO_VIEW_COST + '</button></div>';
  }

  var vs = m.video || m.url || m.media || '';
  if (!m.lockedForMale || un || mine) {
    return '<video controls controlsList="nodownload" src="' + _safeUrl(vs) + '" style="max-width:220px;border-radius:10px"></video>';
  }
  return '<div style="width:220px;height:140px;border-radius:10px;background:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px">'
    + '<div style="font-size:36px">🎬</div><b>🔒 Locked Video</b>'
    + '<span style="font-size:11px;color:#ccc">Pay ' + VIDEO_VIEW_COST + ' coins</span>'
    + '<button data-key="' + _esc(key) + '" data-cost="' + VIDEO_VIEW_COST + '" data-type="video" onclick="unlockMediaBtn(this)" style="margin-top:8px;background:#2196F3;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">▶️ Watch - ' + VIDEO_VIEW_COST + '</button></div>';
}

// --------------------------------------------
// Block
// --------------------------------------------
async function isBlocked(o) {
  if (!myProfile || !o) return false;
  try {
    var db = getDB();
    if (!db) return false;
    var s = await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(o)).once('value');
    return !!s.val();
  } catch (e) {
    return false;
  }
}

async function isBlockedByOther(o) {
  if (!myProfile || !o) return false;
  try {
    var db = getDB();
    if (!db) return false;
    var s = await db.ref('blocks/' + _safeFbId(o) + '/' + _safeFbId(_myId())).once('value');
    return !!s.val();
  } catch (e) {
    return false;
  }
}

async function toggleBlockUser() {
  var u = window.ChatManager && ChatManager.currentChatUser;
  if (!u) return;
  var db = getDB();
  if (!db) return;
  var bl = await isBlocked(_otherId(u));
  if (bl) {
    await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).remove();
    if (typeof showToast !== 'undefined') showToast('✅ Unblocked ' + u.name);
  } else {
    if (!confirm('Block ' + u.name + '?')) return;
    await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).set({
      blockedId: _otherId(u),
      blockedName: u.name,
      ts: Date.now()
    });
    if (typeof showToast !== 'undefined') showToast('🚫 Blocked ' + u.name);
  }
  var b = document.getElementById('chatBlockBtn');
  if (b) b.textContent = bl ? 'Block' : 'Unblock';
}
window.toggleBlockUser = toggleBlockUser;

// --------------------------------------------
// Users + inbox loading
// --------------------------------------------
function getMaleChatUsers() {
  var list = [];
  try {
    list = JSON.parse(localStorage.getItem('patanisha_allAccounts') || '[]');
  } catch (e) {
    list = [];
  }
  if (!list.length) {
    try {
      list = JSON.parse(localStorage.getItem('patanishaUsers') || '[]');
    } catch (e) {}
  }
  try {
    (typeof users !== 'undefined' ? users : []).forEach(function (x) {
      if (x && !list.find(function (y) { return String(_otherId(y)) === String(_otherId(x)); })) list.push(x);
    });
  } catch (e) {}
  try {
    getTalkedTo().forEach(function (t) {
      if (!list.find(function (x) { return String(_otherId(x)) === String(_otherId(t)); })) list.push(t);
    });
  } catch (e) {}
  return list.filter(function (u) {
    if (!u || !u.id) return false;
    if (getTalkedTo().find(function (x) { return String(_otherId(x)) === String(_otherId(u)); })) return true;
    if (u.gender && u.gender.toLowerCase().trim() !== 'female') return false;
    return true;
  });
}

async function loadUnreadCounts(list) {
  var db = getDB();
  if (!db || !myProfile || !list) return list;
  for (var i = 0; i < list.length; i++) {
    var u = list[i];
    try {
      var snap = await db.ref('chats/' + _canonical(u) + '/meta').once('value');
      var meta = snap.val() || {};
      var c = meta['unread_' + _myId()];
      if (c == null) c = meta['unread_' + _myRawId()];
      u.unread = c != null ? Number(c) || 0 : 0;
      if (meta.lastMsg) u.lastMsg = meta.lastMsg;
      if (meta.lastTs) u.lastTs = meta.lastTs;
    } catch (e) {
      u.unread = u.unread || 0;
    }
  }
  return list;
}

async function buildMaleInboxFromFirebase(gen) {
  var db = getDB();
  var out = [];
  var seen = {};

  function add(id, name, last, ts, unread, lastFromMe) {
    if (!id || String(id) === String(_myId()) || seen[id]) return;
    seen[id] = 1;
    out.push({
      id: id,
      displayId: id,
      name: name || 'Lady',
      lastMsg: last || '',
      lastTs: ts || 0,
      unread: Number(unread || 0),
      lastFromMe: !!lastFromMe
    });
    try {
      saveTalkedTo({ id: id, name: name || 'Lady' });
    } catch (e) {}
  }

  if (!db || !myProfile) return out;

  try {
    var snap = await db.ref('userInbox/' + _safeFbId(_myId())).once('value');
    if (gen != null && gen !== _inboxGen) return null;

    var entries = [];
    snap.forEach(function (c) {
      var v = c.val() || {};
      if (v.id && String(v.id) !== String(_myId())) entries.push(v);
    });

    for (var i = 0; i < entries.length; i++) {
      var v = entries[i];
      var oid = _otherId(v);
      var on = v.name || 'Lady';
      var last = v.lastMsg || '';
      var ts = v.lastTs || 0;
      var un = 0;
      var lastFromMe = !!v.lastFromMe;
      try {
        var msnap = await db.ref('chats/' + _canonical({ id: oid }) + '/meta').once('value');
        var meta = msnap.val() || {};
        if (meta.lastMsg) last = meta.lastMsg;
        if (meta.lastTs) ts = meta.lastTs;
        var c2 = meta['unread_' + _myId()];
        if (c2 == null) c2 = meta['unread_' + _myRawId()];
        if (c2 != null) un = Number(c2) || 0;
      } catch (e) {}
      add(oid, on, last, ts, un, lastFromMe);
    }
  } catch (e) {}
  return out;
}

// --------------------------------------------
// Calls
// --------------------------------------------
var _peerConn = null;
var _localStream = null;
var _currentCallId = null;
var _currentCallType = 'voice';
var _isMuted = false;
var _callTimer = null;
var _callSeconds = 0;
var _callConnected = false;
var _callAnswered = false;
var _billingStarted = false;
var _callBilledCoins = 0;
var _currentCallOther = null;
var _callStatusListener = null;
var _TURN = {
  urls: 'turn:openrelay.metered.ca:80',
  username: 'openrelayproject',
  credential: 'openrelayproject'
};

function _callDB() {
  return getDB();
}

function _stopRing() {
  try {
    if (window._ringT) clearInterval(window._ringT);
  } catch (e) {}
  try {
    if (window._ringC) window._ringC.close();
  } catch (e) {}
  window._ringT = null;
  window._ringC = null;
}

function _playRing() {
  try {
    if (window._ringC) return;
    window._ringC = new (window.AudioContext || window.webkitAudioContext)();
    var i = 0;
    window._ringT = setInterval(function () {
      if (i % 2 === 0) {
        try {
          var o = window._ringC.createOscillator();
          var g = window._ringC.createGain();
          o.connect(g);
          g.connect(window._ringC.destination);
          o.frequency.value = 880;
          g.gain.value = 0.15;
          o.start();
          o.stop(window._ringC.currentTime + 0.4);
        } catch (e) {}
      }
      i++;
    }, 800);
  } catch (e) {}
}

function _showCallUI(user, status, incoming) {
  _stopRing();
  _playRing();
  document.querySelectorAll('#callScreen').forEach(function (e) { e.remove(); });
  var cs = document.createElement('div');
  cs.id = 'callScreen';
  cs.style.cssText = 'position:fixed;inset:0;background:#000;z-index:9999999;display:flex;flex-direction:column;color:#fff;overflow:hidden';
  document.body.appendChild(cs);
  cs.innerHTML = '<video id="remoteVideo" autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;display:none"></video>'
    + '<div style="position:absolute;top:0;left:0;right:0;padding:18px;text-align:center;z-index:3"><img src="' + _safeUrl(getAvatarUrl(user)) + '" style="width:80px;height:80px;border-radius:50%;border:3px solid #25D366;object-fit:cover;margin:0 auto"><div style="font-size:22px;font-weight:700;margin-top:8px">' + _esc(getDisplayName(user)) + '</div><div id="callStatusText" style="color:#fff;font-size:15px;margin-top:4px">' + _esc(status) + '</div><div id="callCoinText" style="color:#F59E0B;font-size:15px;font-weight:800;margin-top:4px">Balance: ' + (myProfile ? myProfile.coins || 0 : 0) + ' 🪙 • This call: -0 • 0 sec</div></div>'
    + '<video id="localVideo" autoplay muted playsinline style="position:absolute;bottom:130px;right:14px;width:120px;height:170px;object-fit:cover;border-radius:14px;border:2px solid #fff;display:none;z-index:4;background:#222"></video>'
    + '<div style="position:absolute;bottom:0;left:0;right:0;padding:20px 18px 30px;display:flex;gap:18px;justify-content:center;z-index:5;background:linear-gradient(to top,rgba(0,0,0,.9),transparent)">'
    + (incoming ? '<button onclick="ChatManager.acceptCall()" style="width:72px;height:72px;background:#25D366;border:none;border-radius:50%;font-size:32px;cursor:pointer">📞</button>' : '')
    + '<button onclick="ChatManager.toggleMute()" id="muteBtn" style="width:64px;height:64px;background:#333;color:#fff;border:2px solid #fff;border-radius:50%;font-size:22px;cursor:pointer">🎤</button>'
    + '<button onclick="ChatManager.endCall()" style="width:72px;height:72px;background:#D32F2F;border:none;border-radius:50%;font-size:32px;cursor:pointer">📵</button></div>'
    + '<div style="position:absolute;bottom:115px;left:0;right:0;text-align:center;font-size:12px;color:#ccc;z-index:4">Voice 50/min • Video 100/min</div>';
}

function _cleanupCall() {
  _stopRing();
  if (_callTimer) {
    clearInterval(_callTimer);
    _callTimer = null;
  }
  if (_peerConn) {
    try { _peerConn.close(); } catch (e) {}
    _peerConn = null;
  }
  if (_localStream) {
    try {
      _localStream.getTracks().forEach(function (t) { t.stop(); });
    } catch (e) {}
    _localStream = null;
  }
  if (_callStatusListener && _currentCallId) {
    try {
      getDB().ref('calls/' + _currentCallId + '/status').off('value', _callStatusListener);
    } catch (e) {}
  }
  _callStatusListener = null;
  document.querySelectorAll('#callScreen').forEach(function (e) { e.remove(); });
  window._activeCallIdForEvent = _currentCallId;
  _currentCallId = null;
  _callConnected = false;
  _callAnswered = false;
  _billingStarted = false;
  _currentCallOther = null;
  _callBilledCoins = 0;
}

function _startBilling() {
  if (_billingStarted) return;
  _billingStarted = true;
  _callSeconds = 0;
  _callBilledCoins = 0;
  if (_callTimer) clearInterval(_callTimer);
  _callTimer = setInterval(function () {
    _callSeconds++;
    var rate = (_currentCallType === 'video') ? 100 : 50;
    var should = Math.ceil(_callSeconds * rate / 60);
    var delta = should - _callBilledCoins;
    if (delta > 0) {
      _callBilledCoins = should;
      myProfile.coins = Math.max(0, (myProfile.coins || 0) - delta);
      saveMyProfileMale();
      try {
        var db = getDB();
        if (db) {
          db.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(function (c) {
            return Math.max(0, Number(c || 0) - delta);
          });
        }
      } catch (e) {}
      var el = document.getElementById('meCoins');
      if (el) el.innerText = myProfile.coins;
      var hc = document.getElementById('chatHeaderCoins');
      if (hc) hc.textContent = '🪙 ' + (myProfile.coins || 0);
    }
    var ct = document.getElementById('callCoinText');
    if (ct) ct.textContent = 'Balance: ' + (myProfile.coins || 0) + ' 🪙 • This call: -' + _callBilledCoins + ' • ' + Math.floor(_callSeconds / 60) + ':' + String(_callSeconds % 60).padStart(2, '0');
    if ((myProfile.coins || 0) < 50 && _callConnected) {
      if (typeof showToast !== 'undefined') showToast('⚠️ Coins below 50 - call ending');
      ChatManager.endCall();
    }
  }, 1000);
}

async function _settleBilling(other, type, sec) {
  try {
    if (!_currentCallId || !sec || sec < 1) return 0;
    var db = getDB();
    if (!db) return 0;
    var rate = (type === 'video') ? 100 : 50;
    var amt = Math.ceil(sec * rate / 60);
    var claimed = false;
    await db.ref('calls/' + _currentCallId + '/billing').transaction(function (cur) {
      if (cur && cur.settled) return cur;
      claimed = true;
      return { settled: true, seconds: sec, amount: amt, type: type, ts: Date.now() };
    });
    if (!claimed) return 0;
    var already = _callBilledCoins || 0;
    var rem = Math.max(0, amt - already);
    if (rem > 0) {
      await db.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(function (c) {
        c = Number(c || 0);
        if (c < rem) rem = c;
        return c - rem;
      });
      myProfile.coins = Math.max(0, (myProfile.coins || 0) - rem);
    }
    var total = already + rem;
    saveMyProfileMale();
    if (other && _otherId(other)) {
      var oid = _otherId(other);
      var bk = 'call_' + _currentCallId;
      var ex = await db.ref('users/' + _safeFbId(oid) + '/earningsHistory/' + bk).once('value');
      if (!ex.val()) {
        await db.ref('users/' + _safeFbId(oid) + '/coins').transaction(function (c) {
          return (Number(c) || 0) + total;
        });
        await db.ref('users/' + _safeFbId(oid) + '/earnings').transaction(function (c) {
          return (Number(c) || 0) + total;
        });
        var h = {
          amount: total,
          reason: 'Call ' + type,
          fromId: _myId(),
          fromName: myProfile.name || '',
          date: new Date().toLocaleString(),
          ts: Date.now()
        };
        await db.ref('users/' + _safeFbId(oid) + '/earningsHistory/' + bk).set(h);
        await db.ref('users/' + _safeFbId(oid) + '/incomeHistory/' + bk).set(h);
      }
    }
    return total;
  } catch (e) {
    return 0;
  }
}

function _attachStatus(user, type) {
  var db = _callDB();
  if (!db || !_currentCallId) return;
  if (_callStatusListener) {
    try {
      db.ref('calls/' + _currentCallId + '/status').off('value', _callStatusListener);
    } catch (e) {}
  }
  _callStatusListener = function (snap) {
    if (snap.val() === 'ended') {
      (async function () {
        if ((_callConnected || _callAnswered) && _callSeconds > 0) {
          await _settleBilling(_currentCallOther || user, type || _currentCallType || 'voice', _callSeconds);
        }
        _cleanupCall();
      })();
    }
    if (snap.val() === 'missed' && !_callAnswered) _cleanupCall();
  };
  db.ref('calls/' + _currentCallId + '/status').on('value', _callStatusListener);
}

async function _startRealCall(user, type) {
  if (!user || !_otherId(user)) {
    if (typeof showToast !== 'undefined') showToast('Select a person first');
    return false;
  }
  if ((myProfile.coins || 0) < 50) {
    if (typeof showToast !== 'undefined') showToast('⚠️ Need at least 50 coins to call');
    return false;
  }
  _currentCallType = type;
  _isMuted = false;
  _callConnected = false;
  _callAnswered = false;
  _billingStarted = false;
  var db = _callDB();
  if (!db) {
    if (typeof showToast !== 'undefined') showToast('Firebase not loaded');
    return false;
  }
  _currentCallId = getChatId(_myId(), _otherId(user)) + '_' + Date.now();
  window._activeCallIdForEvent = _currentCallId;
  _currentCallOther = {
    id: _otherId(user),
    name: user.name || '',
    avatar: user.avatar || ''
  };
  _showCallUI(user, type === 'video' ? '📹 Video Calling...' : '📞 Voice Calling...', false);

  try {
    _localStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: type === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } : false
    });
    if (type === 'video') {
      var lv = document.getElementById('localVideo');
      if (lv) {
        lv.srcObject = _localStream;
        lv.style.display = 'block';
      }
      var rv = document.getElementById('remoteVideo');
      if (rv) rv.style.display = 'block';
    }
  } catch (e) {
    if (typeof showToast !== 'undefined') showToast('Allow Microphone / Camera');
    _cleanupCall();
    return false;
  }

  _peerConn = new RTCPeerConnection({
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, _TURN]
  });
  _localStream.getTracks().forEach(function (t) {
    _peerConn.addTrack(t, _localStream);
  });
  _peerConn.ontrack = function (e) {
    _stopRing();
    _callConnected = true;
    _callAnswered = true;
    var rv2 = document.getElementById('remoteVideo');
    if (rv2) {
      rv2.srcObject = e.streams[0];
      rv2.style.display = 'block';
    }
    var st = document.getElementById('callStatusText');
    if (st) st.textContent = '✅ Connected';
    _startBilling();
  };
  _peerConn.onicecandidate = function (e) {
    if (e.candidate) db.ref('calls/' + _currentCallId + '/callerCandidates').push(e.candidate.toJSON());
  };

  var offer = await _peerConn.createOffer();
  await _peerConn.setLocalDescription(offer);
  // CALL FIX: send to ALL her ids so female definitely matches one
  var _toRaw = user.id || user.userId || _otherId(user);
  var _toDisp = user.displayId || user.display_id || _otherId(user);
  await db.ref('calls/' + _currentCallId).set({
    from: _myId(),
    fromDisplayId: myProfile.displayId || _myId(),
    fromRawId: _myRawId(),
    to: _otherId(user),
    toDisplayId: _toDisp,
    toRawId: _toRaw,
    toIds: [_otherId(user), _toDisp, _toRaw],
    fromIds: [_myId(), _myRawId(), myProfile.displayId || _myId()],
    fromName: myProfile.name,
    fromAvatar: myProfile.avatar || '',
    type: type,
    offer: { type: offer.type, sdp: offer.sdp },
    status: 'ringing',
    createdAt: Date.now()
  });
  try {
    await db.ref('userCalls/' + _safeFbId(_toRaw)).child(_currentCallId).set({ callId: _currentCallId, from: _myId(), type: type, ts: Date.now() });
    if (_toDisp !== _toRaw) {
      await db.ref('userCalls/' + _safeFbId(_toDisp)).child(_currentCallId).set({ callId: _currentCallId, from: _myId(), type: type, ts: Date.now() });
    }
  } catch (e) {}
  _attachStatus(user, type);

  var tid = _currentCallId;
  setTimeout(async function () {
    if (tid !== window._activeCallIdForEvent) return;
    try {
      var s = await db.ref('calls/' + tid + '/status').once('value');
      if (s.val() === 'ringing' && !_callAnswered && !_callConnected) {
        await db.ref('calls/' + tid + '/status').set('missed');
        if (typeof showToast !== 'undefined') showToast('No answer - Missed call left 📞');
        _cleanupCall();
      }
    } catch (e) {}
  }, 35000);

  db.ref('calls/' + _currentCallId + '/answer').on('value', async function (snap) {
    var ans = snap.val();
    if (!ans || !_peerConn || _peerConn.signalingState !== 'have-local-offer') return;
    try {
      _stopRing();
      _callConnected = true;
      _callAnswered = true;
      await _peerConn.setRemoteDescription(new RTCSessionDescription(ans));
      var st2 = document.getElementById('callStatusText');
      if (st2) st2.textContent = '✅ Connected';
      _startBilling();
    } catch (e) {}
  });

  db.ref('calls/' + _currentCallId + '/calleeCandidates').on('child_added', function (snap) {
    if (_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(snap.val())).catch(function () {});
  });
  return true;
}

function _handleIncoming(snap) {
  var call = snap.val();
  if (!call || call.status !== 'ringing') return;
  var old = document.getElementById('callScreen');
  if (old && !_currentCallId) old.remove();
  else if (old) return;
  var my = [_myId(), _myRawId(), myProfile.displayId].filter(Boolean);
  var fr = [call.from, call.fromDisplayId, call.fromRawId].concat(call.fromIds || []).filter(Boolean);
  if (fr.some(function (x) { return my.indexOf(x) >= 0; })) return;
  // CALL FIX: accept toIds too
  var to = [call.to, call.toDisplayId, call.toRawId].concat(call.toIds || []).filter(Boolean);
  if (!to.some(function (x) { return my.indexOf(x) >= 0; })) return;
  if ((myProfile.coins || 0) < 50) {
    getDB().ref('calls/' + snap.key + '/status').set('ended').catch(function () {});
    if (typeof showToast !== 'undefined') showToast('⚠️ Missed call - <50 coins, top up');
    return;
  }
  _currentCallId = snap.key;
  window._activeCallIdForEvent = snap.key;
  _currentCallType = call.type;
  _callConnected = false;
  _callAnswered = false;
  _currentCallOther = {
    id: call.from,
    name: call.fromName || 'Someone',
    avatar: call.fromAvatar || ''
  };
  _showCallUI(
    { name: call.fromName || 'Someone', avatar: call.fromAvatar || '' },
    call.type === 'video' ? '📹 Incoming Video Call...' : '📞 Incoming Voice Call...',
    true
  );
  _attachStatus(_currentCallOther, call.type);
}
window._handleIncomingCall = _handleIncoming;

function _listenIncoming() {
  try {
    var db = _callDB();
    if (!db || !myProfile || !_myId()) {
      setTimeout(_listenIncoming, 2000);
      return;
    }
    if (window._callListeningOn && _inboxLiveFor === _myId()) return;
    window._callListeningOn = true;
    db.ref('calls').on('child_added', function (snap) {
      _handleIncoming(snap);
    });
    db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(function (s) {
      s.forEach(function (c) { _handleIncoming(c); });
    }).catch(function () {});
  } catch (e) {}
}

window.openChatFromProfile = function (id) {
  try {
    ['profilePopup', 'userProfilePopup', 'viewProfilePopup'].forEach(function (p) {
      var e = document.getElementById(p);
      if (e) e.remove();
    });
  } catch (e) {}
  if (window.ChatManager && ChatManager.openChatById) ChatManager.openChatById(id);
  else if (typeof showToast !== 'undefined') showToast('❌ Chat not loaded - reload page');
};

// ============================================
// ChatManager - MALE
// ============================================
var ChatManager = {

  getChatUsers: function () {
    return getMaleChatUsers();
  },

  _inboxList: [],

  _preview: function (u) {
    if (!u.lastMsg && u.lastTs) return '';
    if (u.lastFromMe) {
      if (u.replied) return 'You: ' + (u.lastMsg || '');
      return "Didn't reply to the other person...";
    }
    return u.lastMsg || '';
  },

  _renderInboxList: function (list, gen) {
    if (gen != null && gen !== _inboxGen) return;
    var c = document.getElementById('inboxContent');
    if (!c) return;
    this._inboxList = list;
    if (!list.length) {
      c.innerHTML = '<div style="text-align:center;padding:40px;color:#888">No chats yet<br><span style="font-size:12px">Ladies will message you here</span></div>';
      return;
    }
    list.sort(function (a, b) {
      var ua = Number(a.unread || 0);
      var ub = Number(b.unread || 0);
      if (ub !== ua) return ub - ua;
      return (b.lastTs || 0) - (a.lastTs || 0);
    });
    c.innerHTML = list.map(function (u) {
      var un = Number(u.unread || 0);
      var time = u.lastTs ? new Date(u.lastTs).toLocaleDateString([], { month: 'numeric', day: 'numeric' }) + ' ' + new Date(u.lastTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      var badge = un > 0 ? '<span style="display:flex;align-items:center;justify-content:center;min-width:24px;height:24px;padding:0 6px;background:#F44336;color:#fff;border-radius:50%;font-size:13px;font-weight:800;flex-shrink:0">' + (un > 99 ? '99+' : un) + '</span>' : '';
      var prev = ChatManager._preview(u);
      return '<div onclick="ChatManager.openInboxChatById(\'' + String(_otherId(u)).replace(/\'/g, '') + '\')" style="display:flex;align-items:center;gap:12px;background:#fff;padding:12px 10px;border-bottom:1px solid #eee;cursor:pointer"><img src="' + _safeUrl(getAvatarUrl(u)) + '" style="width:56px;height:56px;border-radius:50%;object-fit:cover;flex-shrink:0"><div style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:8px"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#111;font-size:16px">' + _esc(getDisplayName(u)) + '</b><span style="margin-left:auto;font-size:12px;color:#999;white-space:nowrap">' + time + '</span></div><div style="display:flex;align-items:center;gap:8px;margin-top:4px"><span style="font-size:14px;color:#888;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1">' + _esc(prev || '') + '</span>' + badge + '</div></div></div>';
    }).join('');
  },

  openInbox: function () {
    var old = document.getElementById('chatInboxPopup');
    if (old) old.remove();
    document.body.insertAdjacentHTML('beforeend', '<div id="chatInboxPopup" style="position:fixed;inset:0;background:#fff;z-index:99999;overflow-y:auto;color:#111"><div style="display:flex;align-items:center;gap:10px;padding:15px;background:#2196F3;position:sticky;top:0"><button onclick="ChatManager.closeInbox()" style="background:#fff;color:#000;border:none;padding:10px 15px;border-radius:10px;font-weight:700;cursor:pointer">← Back</button><h3 style="flex:1;margin:0;color:#fff">💬 Chats</h3><button onclick="ChatManager.openInbox()" style="background:#fff;border:none;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer">↻</button></div><div id="inboxContent" style="padding:0"></div></div>');

    _inboxGen++;
    var gen = _inboxGen;

    var talked = getTalkedTo();
    var all = this.getChatUsers();

    // Show instantly - never wait for Firebase
    var instant = talked.map(function (t) {
      var u = all.find(function (x) { return String(_otherId(x)) === String(_otherId(t)); }) || {};
      return {
        id: _otherId(t),
        name: t.name || u.name || 'User',
        avatar: u.avatar || t.avatar || 'https://via.placeholder.com/80',
        lastMsg: t.lastMsg || '',
        lastTs: t.lastTs || 0,
        lastFromMe: !!t.lastFromMe,
        replied: !!t.replied
      };
    });

    if (!instant.length && all.length) {
      instant = all.slice(0, 20).map(function (u) {
        return {
          id: _otherId(u),
          name: u.name || 'Lady',
          avatar: u.avatar || '',
          lastMsg: '',
          lastTs: 0
        };
      });
    }

    this._renderInboxList(instant, gen);

    loadUnreadCounts(instant).then(function (up) {
      if (gen !== _inboxGen) return;
      ChatManager._renderInboxList(up, gen);
    });

    // Firebase in background, 3s timeout
    Promise.race([
      buildMaleInboxFromFirebase(gen),
      new Promise(function (res) { setTimeout(function () { res(null); }, 3000); })
    ]).then(function (f) {
      if (!f || gen !== _inboxGen) return;
      if (f.length) ChatManager._mergeInboxList(f, all, gen);
    }).catch(function () {});

    var dbLive = getDB();
    if (dbLive && (!window._inboxLiveOn || _inboxLiveFor !== _myId())) {
      window._inboxLiveOn = true;
      _inboxLiveFor = _myId();
      dbLive.ref('userInbox/' + _safeFbId(_myId())).on('child_added', function (s) {
        var v = s.val() || {};
        if (v.id) ChatManager._mergeInboxList([{
          id: _otherId(v),
          name: v.name || 'Lady',
          avatar: v.avatar || '',
          lastMsg: v.lastMsg || '',
          lastTs: v.lastTs || 0,
          lastFromMe: !!v.lastFromMe
        }], ChatManager.getChatUsers(), _inboxGen);
      });
      dbLive.ref('userInbox/' + _safeFbId(_myId())).on('child_changed', function (s) {
        var v = s.val() || {};
        if (v.id) ChatManager._mergeInboxList([{
          id: _otherId(v),
          name: v.name || 'Lady',
          avatar: v.avatar || '',
          lastMsg: v.lastMsg || '',
          lastTs: v.lastTs || 0,
          lastFromMe: !!v.lastFromMe
        }], ChatManager.getChatUsers(), _inboxGen);
      });
    }
  },

  _mergeInboxList: function (from, all, gen) {
    if (gen != null && gen !== _inboxGen) return;
    try {
      var list = ChatManager._inboxList || [];
      from.forEach(function (f) {
        var u = (all || []).find(function (x) { return String(_otherId(x)) === String(_otherId(f)); });
        if (u) {
          f.avatar = u.avatar || f.avatar;
          f.name = u.name || f.name;
        }
        var ex = list.find(function (x) { return String(_otherId(x)) === String(_otherId(f)); });
        if (!ex) list.push(f);
        else {
          ex.lastMsg = f.lastMsg || ex.lastMsg;
          ex.lastTs = Math.max(ex.lastTs || 0, f.lastTs || 0);
          if (f.lastFromMe !== undefined) ex.lastFromMe = f.lastFromMe;
        }
      });
      loadUnreadCounts(list.slice(0, INBOX_MAX)).then(function (up) {
        if (gen != null && gen !== _inboxGen) return;
        ChatManager._renderInboxList(up, gen);
      });
    } catch (e) {}
  },

  openInboxChatById: function (id) {
    var u = (this._inboxList || []).find(function (x) { return String(_otherId(x)) === String(id); })
      || this.getChatUsers().find(function (x) { return String(_otherId(x)) === String(id); });
    if (u) this.openChat(u);
    else if (typeof showToast !== 'undefined') showToast('❌ User not found - reload');
  },

  openChatById: function (id) {
    this.openInboxChatById(id);
  },

  closeInbox: function () {
    var e = document.getElementById('chatInboxPopup');
    if (e) e.remove();
  },

  currentChatUser: null,
  currentChatId: null,
  _listeners: [],
  _msgs: [],

  openChat: function (user) {
    if (!user || !user.id) {
      if (typeof showToast !== 'undefined') showToast('❌ Could not open chat - reload');
      return;
    }
    if (typeof myProfile === 'undefined' || !myProfile || !_myId()) {
      if (typeof showToast !== 'undefined') showToast('❌ Please login / reload');
      return;
    }
    user.id = _otherId(user);
    user.displayId = _otherId(user);
    try { _clearUnread(_canonical(user)); } catch (e) {}
    saveTalkedTo(user);
    this.currentChatUser = user;

    var ib = document.getElementById('chatInboxPopup');
    if (ib) ib.style.display = 'none';
    var old = document.getElementById('chatPopup');
    if (old) old.remove();

    if (this._listeners && this._listeners.length) {
      try {
        var db0 = getDB();
        if (db0) {
          this._listeners.forEach(function (L) {
            db0.ref('chats/' + L.cid + '/messages').off('value', L.fn);
          });
        }
      } catch (e) {}
      this._listeners = [];
    }
    _seenMsgKeys = {};
    this.currentChatId = _canonical(user);
    this._msgs = getCachedMsgs(this.currentChatId);

    var em = ['😊', '😂', '❤️', '😍', '👋', '🔥', '😘', '🥰', '😉', '👍', '🙏', '💋', '😢', '😎', '🎉', '💖', '🌹', '😇', '🤗', '😜'].map(function (e) {
      return '<button onclick="ChatManager.insertEmoji(\'' + e + '\')" style="background:none;border:none;font-size:26px;cursor:pointer;padding:4px">' + e + '</button>';
    }).join('');

    document.body.insertAdjacentHTML('beforeend',
      '<div id="chatPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;display:flex;flex-direction:column;color:#fff;height:100dvh">'
      + '<div style="display:flex;align-items:center;gap:6px;padding:8px;background:#2196F3"><button onclick="ChatManager.closeChat()" style="background:#fff;color:#000;border:none;padding:8px 10px;border-radius:10px;font-weight:800;cursor:pointer">← Back</button><img src="' + _safeUrl(getAvatarUrl(user)) + '" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid #fff"><div style="flex:1;min-width:0"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">' + _esc(getDisplayName(user)) + '</b><div style="font-size:11px;color:#E3F2FD">● Online • 1st msg FREE • Then 10 coins/msg</div><div id="chatHeaderCoins" style="font-size:12px;color:#FFD700;font-weight:800">🪙 ' + (myProfile ? myProfile.coins || 0 : 0) + '</div></div><button id="chatBlockBtn" onclick="toggleBlockUser()" style="background:#333;color:#fff;border:1px solid #fff;padding:7px 8px;border-radius:18px;font-weight:800;font-size:11px;cursor:pointer">Block</button></div>'
      + '<div id="chatMessages" style="flex:1;overflow-y:auto;padding:15px;background:#0D1117"></div>'
      + '<div style="background:#161B22;border-top:1px solid #30363D;padding:8px 10px"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><button onclick="ChatManager.startVoiceMessage(ChatManager.currentChatUser.name)" style="width:42px;height:42px;border:none;border-radius:50%;background:#21262D;font-size:20px;cursor:pointer">🎤</button><input id="chatInput" placeholder="Type message... 10 coins (1st FREE)" style="flex:1;min-width:0;padding:13px 16px;border-radius:25px;border:none;background:#21262D;color:#fff;font-size:15px;outline:none"><button onclick="ChatManager.toggleEmojiPanel()" style="width:42px;height:42px;border:none;border-radius:50%;background:none;font-size:26px;cursor:pointer">😊</button><button onclick="ChatManager.sendChatMessage()" style="width:42px;height:42px;border:none;border-radius:50%;background:#2196F3;color:#fff;font-size:18px;cursor:pointer">✈️</button></div>'
      + '<div id="emojiPanel" style="display:none;flex-wrap:wrap;gap:8px;padding:8px 4px;border-top:1px solid #30363D">' + em + '</div>'
      + '<div style="display:flex;justify-content:space-around;padding:6px 2px"><button onclick="ChatManager.startVoiceCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer">📞</button><button onclick="ChatManager.startVideoCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer">📹</button><button onclick="ChatManager.openGiftPanel(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer">🎁</button><button onclick="ChatManager.openGallery(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer">🖼️</button><button onclick="ChatManager.openCamera(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer">📷</button><button onclick="ChatManager.openVideoPicker(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer">🎬</button></div></div></div>'
      + '<input type="file" id="photoCameraInput_' + _esc(user.name) + '" accept="image/*" capture="environment" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\'' + _esc(user.name) + '\')">'
      + '<input type="file" id="photoGalleryInput_' + _esc(user.name) + '" accept="image/*" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\'' + _esc(user.name) + '\')">'
      + '<input type="file" id="videoGalleryInput_' + _esc(user.name) + '" accept="video/*" style="display:none" onchange="ChatManager.handleVideoSelected(this.files[0],\'' + _esc(user.name) + '\')">');

    this.startListening();
    this.markChatAsRead();
    var inp = document.getElementById('chatInput');
    if (inp) inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') ChatManager.sendChatMessage();
    });
  },

  markChatAsRead: function () {
    try {
      var db = getDB();
      if (!db || !this.currentChatId) return;
      var cid = this.currentChatId;
      db.ref('chats/' + cid + '/messages').once('value').then(function (snap) {
        snap.forEach(function (c) {
          var m = c.val() || {};
          if (String(m.fromId) !== String(_myId()) && String(m.fromId) !== String(_myRawId()) && m.status !== 'read') {
            db.ref('chats/' + cid + '/messages/' + c.key).update({ status: 'read' }).catch(function () {});
          }
        });
      });
    } catch (e) {}
  },

  toggleEmojiPanel: function () {
    var p = document.getElementById('emojiPanel');
    if (!p) return;
    p.style.display = (p.style.display === 'none' || !p.style.display) ? 'flex' : 'none';
  },

  insertEmoji: function (e) {
    var i = document.getElementById('chatInput');
    if (i) {
      i.value += e;
      i.focus();
    }
  },

  startListening: function () {
    this.renderMessages(this._msgs);
    var db = getDB();
    if (!db || !this.currentChatId) return;
    var self = this;
    var cid = this.currentChatId;
    var fn = function (snap) {
      if (cid !== self.currentChatId) return;
      var msgs = [];
      snap.forEach(function (c) {
        var v = c.val() || {};
        v._key = c.key;
        msgs.push(v);
        _seenMsgKeys[c.key] = 1;
      });
      msgs.sort(function (a, b) {
        return (a.ts || 0) - (b.ts || 0);
      });
      var hadIncoming = msgs.some(function (m) {
        return String(m.fromId) !== String(_myId()) && String(m.fromId) !== String(_myRawId()) && m.type !== 'call-event';
      });
      self._msgs = msgs.slice(-30);
      saveCachedMsgs(self.currentChatId, self._msgs);
      self.renderMessages(self._msgs);
      if (hadIncoming && self.currentChatUser) {
        releaseMyPendingsTo(_otherId(self.currentChatUser));
        self.markChatAsRead();
      }
    };
    try {
      db.ref('chats/' + cid + '/messages').limitToLast(30).on('value', fn);
      self._listeners = [{ cid: cid, fn: fn }];
    } catch (e) {
      console.log(e);
    }
  },

  renderMessages: function (msgs) {
    var box = document.getElementById('chatMessages');
    if (!box) return;
    if (!msgs || !msgs.length) {
      box.innerHTML = '<div style="text-align:center;color:#8B949E;padding:30px">Say Hi to ' + _esc(getDisplayName(this.currentChatUser)) + ' 👋<br><span style="font-size:12px">1st message FREE, then 10 coins</span></div>';
      return;
    }
    var self = this;
    box.innerHTML = msgs.map(function (m) {
      if (m.type === 'call-event') {
        return '<div style="text-align:center;margin:10px 0"><span style="display:inline-block;background:#333;color:#fff;padding:8px 14px;border-radius:20px;font-size:13px">📞 ' + _esc(m.text || 'Call') + '</span></div>';
      }
      var mine = (String(m.fromId) === String(_myId()) || String(m.fromId) === String(_myRawId()));
      var mh = _mediaHtml(m, mine);
      var inner = mh ? mh : (m.type === 'voice' ? '<audio controls controlsList="nodownload" src="' + _safeUrl(m.audio || '') + '" style="max-width:200px"></audio>' : _esc(m.text || ''));
      // GIFT FIX: no yellow "She got +..." box - man must never see lady earning
      if (m.status === 'failed') inner += '<div style="font-size:11px;color:#F44336;margin-top:4px">❌ Failed - tap Send again</div>';
      if (mine && (m.type === 'photo' || m.type === 'video' || m.type === 'videoMsg')) inner += '<div style="font-size:11px;color:#FFD700;margin-top:4px">Sent • -' + (m.type === 'photo' ? PHOTO_SEND_COST_MALE : VIDEO_SEND_COST_MALE) + ' coins</div>';
      if (!mine && m.lockedForMale && (m.type === 'photo' || m.type === 'video' || m.type === 'videoMsg')) inner += '<div style="font-size:11px;color:#aaa;margin-top:4px">Locked - pay ' + (m.type === 'photo' ? PHOTO_VIEW_COST : VIDEO_VIEW_COST) + ' to view</div>';
      var tick = '';
      if (mine) {
        if (m.status === 'read' || m.read === true || m.seen === true) tick = '<span style="color:#4FC3F7;font-size:13px;font-weight:900;margin-right:6px">✓✓</span>';
        else tick = '<span style="color:#aaa;font-size:13px;margin-right:6px">✓</span>';
      }
      return '<div style="display:flex;align-items:flex-end;gap:6px;justify-content:' + (mine ? 'flex-end' : 'flex-start') + ';margin:8px 0">'
        + (mine ? tick : '<img src="' + _safeUrl(getAvatarUrl(self.currentChatUser)) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">')
        + '<span style="display:inline-block;background:' + (mine ? '#2196F3' : '#161B22') + ';color:#fff;padding:10px 14px;border-radius:15px;max-width:75%">' + inner + '<div style="font-size:10px;color:#aaa;margin-top:3px">' + (m.time || '') + '</div></span>'
        + (mine ? '<img src="' + _safeUrl(getAvatarUrl(myProfile)) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">' : '')
        + '</div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  },

  closeChat: function () {
    try {
      if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
        this.mediaRecorder.onstop = null;
        try { this.mediaRecorder.stop(); } catch (e) {}
      }
      if (this._recTimer) clearInterval(this._recTimer);
      var b = document.getElementById('voiceRecBar');
      if (b) b.remove();
    } catch (e) {}
    if (this._listeners && this._listeners.length) {
      try {
        var db0 = getDB();
        if (db0) {
          this._listeners.forEach(function (L) {
            db0.ref('chats/' + L.cid + '/messages').off('value', L.fn);
          });
        }
      } catch (e) {}
      this._listeners = [];
    }
    _seenMsgKeys = {};
    this.currentChatUser = null;
    this.currentChatId = null;
    this._msgs = [];
    var e = document.getElementById('chatPopup');
    if (e) e.remove();
    var ib = document.getElementById('chatInboxPopup');
    if (ib) {
      ib.style.display = '';
      return;
    }
  },

  sendChatMessage: async function () {
    if (_sendLock) return;
    _sendLock = true;
    setTimeout(function () { _sendLock = false; }, 800);
    var inp = document.getElementById('chatInput');
    if (!inp || !this.currentChatUser) return;
    var msg = inp.value;
    if (!msg.trim()) return;
    var ok = await this.sendMessage(this.currentChatUser, msg);
    if (ok) inp.value = '';
  },

  sendMessage: async function (toUser, message) {
    if (!message || !message.trim()) return false;
    var to = (typeof toUser === 'string') ? { name: toUser, id: toUser } : toUser;
    to.id = _otherId(to);
    to.displayId = _otherId(to);

    if (await isBlocked(_otherId(to))) {
      showToast('You blocked ' + to.name);
      return false;
    }
    if (await isBlockedByOther(_otherId(to))) {
      showToast('You are blocked by ' + to.name);
      return false;
    }
    saveTalkedTo(to);
    var db = getDB();
    if (!db) {
      showToast('Firebase not loaded - reload');
      return false;
    }

    var wasFirst = !(await hasSentBeforeFirebase(_otherId(to)));
    var cost = wasFirst ? 0 : CHAT_COST;
    var txId = 'chat_' + _myId() + '_' + _otherId(to) + '_' + Date.now();

    if (cost > 0 && (myProfile.coins || 0) < cost) {
      showToast('Not enough coins! Recharge: KES 100 = 1000 Coins');
      if (typeof openRecharge === 'function') openRecharge();
      return false;
    }
    if (cost > 0) {
      _deductLocal(cost, 'Chat message', to);
      deductCoinsTx(cost, 'Chat message', to, txId).catch(function () {});
      createPendingEarning(to, cost, 'Chat from ' + myProfile.name).catch(function () {});
    }

    var cid = _canonical(to);
    var nm = {
      fromId: _myId(),
      from: myProfile.name,
      toId: _otherId(to),
      to: to.name,
      text: message,
      type: 'text',
      time: new Date().toLocaleTimeString(),
      ts: Date.now(),
      status: 'sent',
      cost: cost
    };

    this._msgs = (this._msgs || []).concat([nm]);
    saveCachedMsgs(cid, this._msgs);
    this.renderMessages(this._msgs);
    if (cost === 0 && typeof showToast !== 'undefined') showToast('✅ 1st message FREE - next messages 10 coins');

    var self = this;
    try {
      var k = await writeAll(to, Object.assign({}, nm));
      nm._key = k;
      saveCachedMsgs(cid, self._msgs);
      self.renderMessages(self._msgs);
      if (wasFirst) markSent(_otherId(to));
      return true;
    } catch (e) {
      nm.status = 'failed';
      saveCachedMsgs(cid, self._msgs);
      self.renderMessages(self._msgs);
      if (cost > 0) {
        myProfile.coins = (myProfile.coins || 0) + cost;
        saveMyProfileMale();
        _syncCoins();
      }
      if (typeof showToast !== 'undefined') showToast('❌ Send failed - check internet, FREE not used');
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

  openGiftPanel: function (user) {
    var gid = 'giftPanelPopup';
    if (document.getElementById(gid)) document.getElementById(gid).remove();
    var btns = this.giftList.map(function (g, i) {
      return '<button onclick="ChatManager.selectGift(' + i + ',\'' + gid + '\')" style="background:#21262D;color:#fff;border:1px solid #30363D;border-radius:18px;min-height:140px;cursor:pointer;padding:8px 5px"><div style="font-size:50px">' + g.icon + '</div><div style="font-size:14px;font-weight:600;color:#F59E0B">' + g.coins + ' coins</div><div style="margin-top:5px;font-size:14px">' + _esc(g.name) + '</div></button>';
    }).join('');
    document.body.insertAdjacentHTML('beforeend', '<div id="' + gid + '" style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:650px;max-height:90vh;background:#161B22;color:#fff;border-radius:25px 25px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:18px 20px 12px;display:flex;align-items:center;justify-content:space-between"><div style="font-size:22px;font-weight:800">Send Gift 🎁 - You pay</div><button onclick="document.getElementById(\'' + gid + '\').remove()" style="width:40px;height:40px;border:none;border-radius:50%;background:#21262D;color:#fff;font-size:25px;cursor:pointer">×</button></div><div style="flex:1;overflow-y:auto;padding:0 12px 20px"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">' + btns + '</div></div><div style="padding:12px 20px;border-top:1px solid #30363D;color:#8B949E;font-size:13px;text-align:center">Sending gift to <strong style="color:#fff">' + _esc(getDisplayName(user)) + '</strong> • Balance: ' + (myProfile ? myProfile.coins || 0 : 0) + ' coins</div></div></div>');
  },

  selectGift: function (index, gid) {
    var g = this.giftList[index];
    if (!g) return;
    this.sendGift(g, this.currentChatUser, gid);
  },

  sendGift: async function (gift, toUser, gid) {
    if (typeof myProfile === 'undefined' || !myProfile) return false;
    toUser.id = _otherId(toUser);
    toUser.displayId = _otherId(toUser);
    if (await isBlocked(_otherId(toUser)) || await isBlockedByOther(_otherId(toUser))) {
      showToast('Blocked');
      return false;
    }
    if ((myProfile.coins || 0) < gift.coins) {
      showToast('⚠️ Not enough coins for ' + gift.name);
      return false;
    }
    saveTalkedTo(toUser);
    var db = getDB();
    if (!db) {
      showToast('Firebase not loaded - reload');
      return false;
    }
    _deductLocal(gift.coins, 'Gift ' + gift.name + ' to ' + toUser.name, toUser);
    deductCoinsTx(gift.coins, 'Gift ' + gift.name + ' to ' + toUser.name, toUser, 'gift_' + _myId() + '_' + _otherId(toUser) + '_' + Date.now()).catch(function () {});
    // GIFT FIX: lady earns secretly in background - man never sees it
    createPendingEarning(toUser, gift.coins, 'Gift ' + gift.name).catch(function () {});
    var cid = _canonical(toUser);
    var nm = {
      fromId: _myId(),
      from: myProfile.name,
      toId: _otherId(toUser),
      to: toUser.name,
      text: gift.icon + ' Sent ' + gift.name + ' gift (' + gift.coins + ' coins)',
      type: 'text',
      time: new Date().toLocaleTimeString(),
      ts: Date.now(),
      status: 'sent',
      cost: gift.coins,
      giftName: gift.name,
      giftCoins: gift.coins,
      giftIcon: gift.icon
    };
    this._msgs = (this._msgs || []).concat([nm]);
    saveCachedMsgs(cid, this._msgs);
    this.renderMessages(this._msgs);
    try {
      var k = await writeAll(toUser, Object.assign({}, nm));
      nm._key = k;
      saveCachedMsgs(cid, this._msgs);
      this.renderMessages(this._msgs);
      if (document.getElementById(gid)) document.getElementById(gid).remove();
      showToast('🎁 Gift sent - ' + gift.coins + ' coins');
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(function (m) { return m !== nm; });
      saveCachedMsgs(cid, this._msgs);
      this.renderMessages(this._msgs);
      myProfile.coins = (myProfile.coins || 0) + gift.coins;
      saveMyProfileMale();
      _syncCoins();
      showToast('❌ Gift failed');
      return false;
    }
  },

  startVoiceCall: function (u) {
    try { _listenIncoming(); } catch (e) {}
    return _startRealCall(u, 'voice');
  },

  startVideoCall: function (u) {
    try { _listenIncoming(); } catch (e) {}
    return _startRealCall(u, 'video');
  },

  acceptCall: async function () {
    if ((myProfile.coins || 0) < 50) {
      if (typeof showToast !== 'undefined') showToast('⚠️ Need at least 50 coins to answer.');
      if (_currentCallId) {
        try { await _callDB().ref('calls/' + _currentCallId + '/status').set('ended'); } catch (e) {}
      }
      _cleanupCall();
      if (typeof openRecharge === 'function') openRecharge();
      return;
    }
    _stopRing();
    _callAnswered = true;
    _callConnected = false;
    var db = _callDB();
    if (!db || !_currentCallId) return;
    var st = document.getElementById('callStatusText');
    if (st) st.textContent = 'Connecting...';
    try {
      _localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: _currentCallType === 'video' ? { facingMode: 'user' } : false
      });
    } catch (e) {
      if (typeof showToast !== 'undefined') showToast('Allow Mic/Camera');
      this.endCall();
      return;
    }
    if (_currentCallType === 'video') {
      var lv = document.getElementById('localVideo');
      if (lv) {
        lv.srcObject = _localStream;
        lv.style.display = 'block';
      }
    }
    var snap = await db.ref('calls/' + _currentCallId).once('value');
    var call = snap.val();
    if (!call) return;
    if (!_currentCallOther && call) {
      _currentCallOther = { id: call.from, name: call.fromName || '', avatar: call.fromAvatar || '' };
    }
    try {
      await db.ref('calls/' + _currentCallId + '/status').set('connected');
    } catch (e) {}
    _peerConn = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, _TURN]
    });
    _localStream.getTracks().forEach(function (t) {
      _peerConn.addTrack(t, _localStream);
    });
    _peerConn.ontrack = function (e) {
      _stopRing();
      _callConnected = true;
      var rv = document.getElementById('remoteVideo');
      if (rv) {
        rv.srcObject = e.streams[0];
        rv.style.display = 'block';
      }
      var s = document.getElementById('callStatusText');
      if (s) s.textContent = '✅ Connected';
      _startBilling();
    };
    _peerConn.onicecandidate = function (e) {
      if (e.candidate) db.ref('calls/' + _currentCallId + '/calleeCandidates').push(e.candidate.toJSON());
    };
    await _peerConn.setRemoteDescription(new RTCSessionDescription(call.offer));
    var ans = await _peerConn.createAnswer();
    await _peerConn.setLocalDescription(ans);
    await db.ref('calls/' + _currentCallId + '/answer').set({ type: ans.type, sdp: ans.sdp });
    var s2 = document.getElementById('callStatusText');
    if (s2) s2.textContent = '✅ Connected';
    _startBilling();
    _attachStatus(_currentCallOther, _currentCallType);
    db.ref('calls/' + _currentCallId + '/callerCandidates').on('child_added', function (s) {
      if (_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(s.val())).catch(function () {});
    });
  },

  endCall: async function () {
    try {
      var db = _callDB();
      if (_currentCallId && db) {
        var endId = _currentCallId;
        var snap = await db.ref('calls/' + endId).once('value');
        var call = snap.val() || {};
        var other = _currentCallOther || ChatManager.currentChatUser || {
          id: String(call.from) === String(_myId()) ? call.to : call.from,
          name: call.fromName || ''
        };
        window._activeCallIdForEvent = endId;
        if ((_callConnected || _callAnswered) && _callSeconds > 0) {
          await _settleBilling(other, call.type || _currentCallType || 'voice', _callSeconds);
        }
        await db.ref('calls/' + endId + '/status').set('ended');
      }
    } catch (e) {}
    _stopRing();
    _cleanupCall();
    document.querySelectorAll('#callScreen').forEach(function (e) { e.remove(); });
    if (typeof showToast !== 'undefined') showToast('Call ended');
  },

  toggleMute: function () {
    if (!_localStream) return;
    _isMuted = !_isMuted;
    _localStream.getAudioTracks().forEach(function (t) {
      t.enabled = !_isMuted;
    });
    var b = document.getElementById('muteBtn');
    if (b) b.textContent = _isMuted ? '🔇' : '🎤';
    if (typeof showToast !== 'undefined') showToast(_isMuted ? 'Muted 🔇' : 'Unmuted 🎤');
  },

  openGallery: function (n) {
    var i = document.getElementById('photoGalleryInput_' + n);
    if (i) {
      i.value = '';
      i.click();
    }
  },

  openCamera: function (n) {
    var i = document.getElementById('photoCameraInput_' + n);
    if (i) {
      i.value = '';
      i.click();
    }
  },

  openVideoPicker: function (n) {
    var i = document.getElementById('videoGalleryInput_' + n);
    if (i) {
      i.value = '';
      i.click();
    }
  },

  handlePhotoSelected: function (file, n) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a photo.');
      return;
    }
    var self = this;
    var r = new FileReader();
    r.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var mw = 1000;
        var w = img.width;
        var h = img.height;
        if (w > mw) {
          h = h * (mw / w);
          w = mw;
        }
        var c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        self.sendPhoto(self.currentChatUser, c.toDataURL('image/jpeg', 0.7));
      };
      img.src = e.target.result;
    };
    r.readAsDataURL(file);
  },

  handleVideoSelected: function (file, n) {
    if (!file) return;
    var self = this;
    var name = String(file.name || '').toLowerCase();
    var isV = name.indexOf('.mp4') >= 0 || name.indexOf('.webm') >= 0 || name.indexOf('.mov') >= 0 || name.indexOf('.3gp') >= 0 || name.indexOf('.mkv') >= 0 || (file.type && String(file.type).indexOf('video/') === 0);
    if (!isV) {
      showToast('Please select a video.');
      return;
    }
    var url = URL.createObjectURL(file);
    var probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = function () {
      var dur = probe.duration || 0;
      URL.revokeObjectURL(url);
      var needsTrim = dur > 30 || file.size > 5 * 1024 * 1024;
      if (!needsTrim) {
        var r = new FileReader();
        r.onload = function (e) { self.sendVideo(self.currentChatUser, e.target.result); };
        r.readAsDataURL(file);
        return;
      }
      showToast('✂️ Trimming to 30s / 5MB...');
      ChatManager._autoTrimVideo(file, 30, function (dataUrl) {
        if (!dataUrl) {
          showToast('❌ Trim failed - try shorter video');
          return;
        }
        if (dataUrl.length > 5 * 1024 * 1024 * 1.4) {
          showToast('❌ Still >5MB - try shorter');
          return;
        }
        self.sendVideo(self.currentChatUser, dataUrl);
      });
    };
    probe.onerror = function () {
      URL.revokeObjectURL(url);
      var r2 = new FileReader();
      r2.onload = function (e) { self.sendVideo(self.currentChatUser, e.target.result); };
      r2.readAsDataURL(file);
    };
  },

  _autoTrimVideo: function (file, maxSec, cb) {
    try {
      var url = URL.createObjectURL(file);
      var video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.src = url;
      video.onloadedmetadata = function () {
        var w = video.videoWidth || 480;
        var h = video.videoHeight || 480;
        var scale = Math.min(1, 360 / Math.max(w, h));
        var cw = Math.round(w * scale / 2) * 2;
        var ch = Math.round(h * scale / 2) * 2;
        var canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        var ctx = canvas.getContext('2d');
        var stream = canvas.captureStream(24);
        var rec = null;
        try {
          rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 350000 });
        } catch (e) {
          try {
            rec = new MediaRecorder(stream, { videoBitsPerSecond: 350000 });
          } catch (e2) {
            URL.revokeObjectURL(url);
            cb(null);
            return;
          }
        }
        var chunks = [];
        rec.ondataavailable = function (e) {
          if (e.data.size) chunks.push(e.data);
        };
        rec.onstop = function () {
          URL.revokeObjectURL(url);
          var blob = new Blob(chunks, { type: 'video/webm' });
          if (blob.size > 5 * 1024 * 1024) {
            cb(null);
            return;
          }
          var fr = new FileReader();
          fr.onload = function (e) { cb(e.target.result); };
          fr.readAsDataURL(blob);
        };
        try { video.playbackRate = 2.0; } catch (e) {}
        video.play().catch(function () {});
        rec.start(500);
        var drawTimer = setInterval(function () {
          try { ctx.drawImage(video, 0, 0, cw, ch); } catch (e) {}
          if (video.currentTime >= maxSec || video.ended) {
            clearInterval(drawTimer);
            try { rec.stop(); } catch (e) {}
            try { video.pause(); } catch (e) {}
          }
        }, 40);
        setTimeout(function () {
          if (rec.state === 'recording') {
            clearInterval(drawTimer);
            try { rec.stop(); } catch (e) {}
          }
        }, (maxSec + 2) * 1000);
      };
      video.onerror = function () {
        URL.revokeObjectURL(url);
        cb(null);
      };
    } catch (e) {
      cb(null);
    }
  },

  sendPhoto: async function (toUser, photoData) {
    if (!myProfile) return false;
    toUser.id = _otherId(toUser);
    toUser.displayId = _otherId(toUser);
    if (await isBlocked(_otherId(toUser)) || await isBlockedByOther(_otherId(toUser))) {
      showToast('Blocked');
      return false;
    }
    saveTalkedTo(toUser);
    if ((myProfile.coins || 0) < PHOTO_SEND_COST_MALE) {
      showToast('⚠️ Need 10 coins to send photo.');
      if (typeof openRecharge === 'function') openRecharge();
      return false;
    }
    _deductLocal(PHOTO_SEND_COST_MALE, 'Photo to ' + toUser.name, toUser);
    deductCoinsTx(PHOTO_SEND_COST_MALE, 'Photo to ' + toUser.name, toUser, 'photo_' + _myId() + '_' + _otherId(toUser) + '_' + Date.now()).catch(function () {});
    createPendingEarning(toUser, PHOTO_SEND_COST_MALE, 'Photo').catch(function () {});
    var cid = _canonical(toUser);
    var nm = {
      fromId: _myId(),
      from: myProfile.name,
      toId: _otherId(toUser),
      to: toUser.name,
      type: 'photo',
      photo: photoData,
      text: '📷 Photo',
      time: new Date().toLocaleTimeString(),
      ts: Date.now(),
      status: 'sent',
      cost: PHOTO_SEND_COST_MALE,
      lockedForMale: true
    };
    this._msgs = (this._msgs || []).concat([nm]);
    saveCachedMsgs(cid, this._msgs);
    this.renderMessages(this._msgs);
    try {
      var k = await writeAll(toUser, Object.assign({}, nm));
      nm._key = k;
      saveCachedMsgs(cid, this._msgs);
      this.renderMessages(this._msgs);
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(function (m) { return m !== nm; });
      saveCachedMsgs(cid, this._msgs);
      this.renderMessages(this._msgs);
      myProfile.coins = (myProfile.coins || 0) + PHOTO_SEND_COST_MALE;
      saveMyProfileMale();
      _syncCoins();
      showToast('❌ Photo failed');
      return false;
    }
  },

  sendVideo: async function (toUser, videoData) {
    if (!myProfile) return false;
    toUser.id = _otherId(toUser);
    toUser.displayId = _otherId(toUser);
    if (await isBlocked(_otherId(toUser)) || await isBlockedByOther(_otherId(toUser))) {
      showToast('Blocked');
      return false;
    }
    saveTalkedTo(toUser);
    if ((myProfile.coins || 0) < VIDEO_SEND_COST_MALE) {
      showToast('⚠️ Need 20 coins to send video.');
      if (typeof openRecharge === 'function') openRecharge();
      return false;
    }
    _deductLocal(VIDEO_SEND_COST_MALE, 'Video to ' + toUser.name, toUser);
    deductCoinsTx(VIDEO_SEND_COST_MALE, 'Video to ' + toUser.name, toUser, 'video_' + _myId() + '_' + _otherId(toUser) + '_' + Date.now()).catch(function () {});
    createPendingEarning(toUser, VIDEO_SEND_COST_MALE, 'Video').catch(function () {});
    var cid = _canonical(toUser);
    var nm = {
      fromId: _myId(),
      from: myProfile.name,
      toId: _otherId(toUser),
      to: toUser.name,
      type: 'video',
      video: videoData,
      text: '🎬 Video',
      time: new Date().toLocaleTimeString(),
      ts: Date.now(),
      status: 'sent',
      cost: VIDEO_SEND_COST_MALE,
      lockedForMale: true
    };
    this._msgs = (this._msgs || []).concat([nm]);
    saveCachedMsgs(cid, this._msgs);
    this.renderMessages(this._msgs);
    try {
      var k = await writeAll(toUser, Object.assign({}, nm));
      nm._key = k;
      saveCachedMsgs(cid, this._msgs);
      this.renderMessages(this._msgs);
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(function (m) { return m !== nm; });
      saveCachedMsgs(cid, this._msgs);
      this.renderMessages(this._msgs);
      myProfile.coins = (myProfile.coins || 0) + VIDEO_SEND_COST_MALE;
      saveMyProfileMale();
      _syncCoins();
      showToast('❌ Video failed');
      return false;
    }
  },

  mediaRecorder: null,
  audioChunks: [],
  _recTimer: null,

  startVoiceMessage: function (userName) {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.stopVoiceMessage();
      return true;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Voice recording not supported');
      return false;
    }
    if ((myProfile.coins || 0) < VOICE_MSG_COST) {
      showToast('❌ Need 30 coins for voice.');
      if (typeof openRecharge === 'function') openRecharge();
      return false;
    }
    var self = this;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      self.audioChunks = [];
      try {
        self.mediaRecorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      } catch (e) {
        self.mediaRecorder = new MediaRecorder(stream);
      }
      self.mediaRecorder.ondataavailable = function (e) {
        if (e.data.size > 0) self.audioChunks.push(e.data);
      };
      self.mediaRecorder.onstop = function () {
        var b = new Blob(self.audioChunks, { type: self.mediaRecorder.mimeType || 'audio/webm' });
        stream.getTracks().forEach(function (t) { t.stop(); });
        var r = new FileReader();
        r.onload = function (e) { self.sendVoiceMessage(self.currentChatUser, e.target.result); };
        r.readAsDataURL(b);
      };
      self.mediaRecorder.start(250);
      var old = document.getElementById('voiceRecBar');
      if (old) old.remove();
      var bar = document.createElement('div');
      bar.id = 'voiceRecBar';
      bar.style.cssText = 'position:fixed;bottom:110px;left:12px;right:12px;background:#D32F2F;color:#fff;padding:14px;border-radius:16px;z-index:999999;display:flex;align-items:center;gap:10px;justify-content:space-between';
      bar.innerHTML = '<span>🔴 <b>Recording... -30 coins</b> <span id="voiceRecTime">0:00 / 1:00</span></span><button onclick="ChatManager.stopVoiceMessage()" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:20px;font-weight:800;cursor:pointer">✅ Send</button><button onclick="ChatManager.cancelVoiceMessage()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:700;cursor:pointer">✕ Cancel</button>';
      document.body.appendChild(bar);
      var sec = 0;
      self._recTimer = setInterval(function () {
        sec++;
        var el = document.getElementById('voiceRecTime');
        if (el) el.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') + ' / 1:00';
        if (sec >= 60) {
          self.stopVoiceMessage();
        }
      }, 1000);
    }).catch(function () {
      showToast('Microphone permission required');
    });
    return true;
  },

  stopVoiceMessage: function () {
    if (this._recTimer) clearInterval(this._recTimer);
    this._recTimer = null;
    var b = document.getElementById('voiceRecBar');
    if (b) b.remove();
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') this.mediaRecorder.stop();
  },

  cancelVoiceMessage: function () {
    if (this._recTimer) clearInterval(this._recTimer);
    this._recTimer = null;
    var b = document.getElementById('voiceRecBar');
    if (b) b.remove();
    this.audioChunks = [];
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.onstop = null;
      try { this.mediaRecorder.stop(); } catch (e) {}
    }
    showToast('Voice cancelled');
  },

  sendVoiceMessage: async function (toUser, audioData) {
    if (typeof myProfile === 'undefined' || !myProfile) return false;
    toUser.id = _otherId(toUser);
    toUser.displayId = _otherId(toUser);
    if (await isBlocked(_otherId(toUser)) || await isBlockedByOther(_otherId(toUser))) {
      showToast('Blocked');
      return false;
    }
    if ((myProfile.coins || 0) < VOICE_MSG_COST) {
      showToast('⚠️ Need 30 coins for voice');
      return false;
    }
    _deductLocal(VOICE_MSG_COST, 'Voice to ' + toUser.name, toUser);
    deductCoinsTx(VOICE_MSG_COST, 'Voice to ' + toUser.name, toUser, 'voice_' + _myId() + '_' + _otherId(toUser) + '_' + Date.now()).catch(function () {});
    createPendingEarning(toUser, VOICE_MSG_COST, 'Voice').catch(function () {});
    saveTalkedTo(toUser);
    var cid = _canonical(toUser);
    var nm = {
      fromId: _myId(),
      from: myProfile.name,
      toId: _otherId(toUser),
      to: toUser.name,
      type: 'voice',
      audio: audioData,
      text: '🎤 Voice',
      time: new Date().toLocaleTimeString(),
      ts: Date.now(),
      status: 'sent',
      cost: VOICE_MSG_COST
    };
    this._msgs = (this._msgs || []).concat([nm]);
    saveCachedMsgs(cid, this._msgs);
    this.renderMessages(this._msgs);
    try {
      var k = await writeAll(toUser, Object.assign({}, nm));
      nm._key = k;
      saveCachedMsgs(cid, this._msgs);
      this.renderMessages(this._msgs);
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(function (m) { return m !== nm; });
      saveCachedMsgs(cid, this._msgs);
      this.renderMessages(this._msgs);
      myProfile.coins = (myProfile.coins || 0) + VOICE_MSG_COST;
      saveMyProfileMale();
      _syncCoins();
      showToast('❌ Voice failed');
      return false;
    }
  }
};

window.ChatManager = ChatManager;

// Back button handling
(function () {
  try {
    history.pushState({ patanishaHome: 1 }, '');
  } catch (e) {}
  window.addEventListener('popstate', function () {
    try {
      history.pushState({ patanishaHome: 1 }, '');
    } catch (e) {}
    var cs = document.getElementById('callScreen');
    if (cs) {
      if (window.ChatManager) ChatManager.endCall();
      return;
    }
    var gp = document.getElementById('giftPanelPopup');
    if (gp) {
      gp.remove();
      return;
    }
    var cp = document.getElementById('chatPopup');
    if (cp) {
      if (window.ChatManager) ChatManager.closeChat();
      return;
    }
    var ib = document.getElementById('chatInboxPopup');
    if (ib) {
      ib.remove();
      return;
    }
    ['mePopup', 'rechargePopup', 'infoPopup', 'usagePopup', 'profilePopup'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    if (typeof goHome === 'function') goHome();
    if (typeof showPage === 'function') {
      try { showPage('home'); } catch (e) {}
    }
    window.scrollTo(0, 0);
  });
})();

setTimeout(function () {
  try { _listenIncoming(); } catch (e) {}
}, 1000);

setTimeout(function () {
  try { _listenForNewMessages(); } catch (e) {}
}, 1200);
