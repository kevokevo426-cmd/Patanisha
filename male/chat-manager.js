// ============================================================
//  male/chat-manager.js - v1024 CLEAN COMPLETE
//  Male pays. Female earns via pending (released on reply).
//  Fixes: dual-write + dual-read (id + displayId),
//  awaited send (no fake sent, refund on fail),
//  fast open, autocrop video, notif + ring anywhere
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

// All possible chat rooms between me + her (id + displayId combos)
// This is the fix: male and female were opening DIFFERENT rooms.
function _allChatIds(toUser) {
  const myIds = [_myId(), _myRawId()].filter(Boolean);
  const otherIds = [_otherId(toUser), _otherRawId(toUser)].filter(Boolean);
  const seen = {}, out = [];
  myIds.forEach(m => {
    otherIds.forEach(o => {
      if (m === o) return;
      const c = getChatId(m, o);
      if (!seen[c]) { seen[c] = 1; out.push(c); }
    });
  });
  if (!out.length && toUser && toUser.id) out.push(getChatId(_myId(), toUser.id));
  return out;
}

// ONE awaited writer. Writes to ALL rooms, waits for Firebase.
// If it fails, caller removes the fake message + refunds.
async function writeAll(toUser, msg) {
  const db = getDB();
  if (!db) throw new Error('Firebase not loaded');
  const ids = _allChatIds(toUser);
  if (!ids.length) ids.push(getChatId(_myId(), _otherId(toUser)));
  let firstKey = null;
  for (let i = 0; i < ids.length; i++) {
    const ref = db.ref('chats/' + ids[i] + '/messages').push();
    if (i === 0) firstKey = ref.key;
    await ref.set(msg);
    try { _bumpUnread(ids[i], toUser, msg.text || '📩 Message'); } catch (e) {}
  }
  return firstKey;
}

async function _fetchUsersFromFirebase() {
  try {
    const db = getDB();
    if (!db) return [];
    const s = await db.ref('users').once('value');
    const out = [];
    s.forEach(c => {
      const v = c.val() || {};
      v.id = v.id || c.key;
      v.displayId = v.displayId || v.id;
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

function saveTalkedTo(other) {
  if (!myProfile || !_myId() || !other || !other.id) return;
  try {
    const k = 'patanisha_talkedTo_' + _myId();
    const arr = JSON.parse(localStorage.getItem(k) || '[]');
    const ex = arr.find(x => String(_otherId(x)) === String(_otherId(other)));
    if (ex) { ex.name = other.name; ex.avatar = other.avatar || ex.avatar; ex.lastTs = Date.now(); }
    else arr.unshift({ id: _otherId(other), name: other.name, avatar: other.avatar || '', lastTs: Date.now() });
    localStorage.setItem(k, JSON.stringify(arr.slice(0, 100)));
  } catch (e) {}
}

function getTalkedTo() {
  if (!myProfile || !_myId()) return [];
  try { return JSON.parse(localStorage.getItem('patanisha_talkedTo_' + _myId()) || '[]'); } catch (e) { return []; }
}

function getCachedMsgs(chatId) {
  try { return JSON.parse(localStorage.getItem('patanisha_msgs_' + chatId) || '[]'); } catch (e) { return []; }
}

function saveCachedMsgs(chatId, msgs) {
  try {
    const toCache = (msgs || []).slice(-30).map(m => {
      if (m && (m.type === 'video' || m.type === 'videoMsg') && m.video && String(m.video).length > 2000)
        return Object.assign({}, m, { video: '', _videoTooBigForCache: 1 });
      if (m && m.type === 'voice' && m.audio && String(m.audio).length > 2000)
        return Object.assign({}, m, { audio: '', _audioTooBigForCache: 1 });
      return m;
    });
    localStorage.setItem('patanisha_msgs_' + chatId, JSON.stringify(toCache));
  } catch (e) {}
}

// ---------- Costs ----------
const CHAT_COST = 10;
const VOICE_COST_PER_MIN = 50;
const VIDEO_COST_PER_MIN = 100;
const ESCROW_MS = 60 * 60 * 1000;
const PHOTO_VIEW_COST = 20;
const VIDEO_VIEW_COST = 30;
const PHOTO_SEND_COST_MALE = 20;
const VIDEO_SEND_COST_MALE = 30;
const INBOX_MAX = 20;
const MSG_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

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
  try { const db = getDB(); if (db && _myId()) db.ref('users/' + _safeFbId(_myRawId()) + '/coins').set(myProfile.coins); } catch (e) {}
  const el = document.getElementById('meCoins'); if (el) el.innerText = myProfile.coins;
  const hc = document.getElementById('chatHeaderCoins'); if (hc) hc.textContent = '🪙 ' + (myProfile.coins || 0);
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
  try { const db = getDB(); if (db && _myId()) db.ref('users/' + _safeFbId(_myRawId()) + '/coins').set(myProfile.coins); } catch (e) {}
  const el = document.getElementById('meCoins'); if (el) el.innerText = myProfile.coins;
  const hc = document.getElementById('chatHeaderCoins'); if (hc) hc.textContent = '🪙 ' + (myProfile.coins || 0);
  if (typeof syncTopCoins === 'function') syncTopCoins();
}

function pruneMaleUsage() {
  if (!myProfile || !myProfile.usage) return;
  try {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const kept = myProfile.usage.filter(x => !x.ts || x.ts >= cutoff).slice(0, 20);
    if (kept.length !== myProfile.usage.length) { myProfile.usage = kept; saveMyProfileMale(); }
  } catch (e) {}
}
window.pruneMaleUsage = pruneMaleUsage;

// ---------- Usage popup ----------
function showUsageHistory() {
  if (document.getElementById('usagePopup')) return;
  pruneMaleUsage();
  const list = (myProfile && myProfile.usage) ? myProfile.usage.slice(0, 20) : [];
  const total = list.reduce((s, x) => s + (Number(x.coins) || 0), 0);
  const rows = list.length
    ? list.map(x => '<div style="background:#fff;border-radius:12px;margin-bottom:8px;padding:12px;display:flex;gap:10px;align-items:center"><div style="flex:1"><b style="font-size:14px;color:#111">' + String(x.reason || 'Chat').replace(/</g, '&lt;') + (x.to ? ' • ' + String(x.to).replace(/</g, '&lt;') : '') + '</b><br><span style="font-size:12px;color:#888">' + (x.date || '') + '</span></div><b style="color:#F44336">-' + (Number(x.coins) || 0) + '</b></div>').join('')
    : '<div style="text-align:center;padding:30px;color:#888">No usage in last 7 days</div>';
  const div = document.createElement('div');
  div.id = 'usagePopup';
  div.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
  div.innerHTML = '<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:19px;color:#111">💰 Usage History</b><button onclick="document.getElementById(\'usagePopup\').remove()" style="border:none;background:none;font-size:28px;cursor:pointer">×</button></div><div style="background:#2196F3;color:#fff;padding:12px;border-radius:12px;text-align:center;margin:10px 0"><b>Total Spent: -' + total + ' coins</b></div>' + rows + '<button onclick="document.getElementById(\'usagePopup\').remove()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;cursor:pointer;margin-top:8px">Close</button></div>';
  document.body.appendChild(div);
}
window.showUsageHistory = showUsageHistory;

// ---------- Top popup / notifications ----------
function showTopPopup(text, bg) {
  const old = document.getElementById('globalTopPopup');
  if (old) old.remove();
  const d = document.createElement('div');
  d.id = 'globalTopPopup';
  d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999999;background:' + (bg || '#25D366') + ';color:#fff;padding:14px 16px;text-align:center;font-weight:800;font-size:14px;cursor:pointer';
  d.textContent = text;
  d.onclick = () => d.remove();
  document.body.appendChild(d);
  setTimeout(() => { if (d.parentNode) d.remove(); }, 8000);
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
    const db = getDB();
    if (!db || !myProfile || !_myId()) return;
    if (window._newMsgListening) return;
    window._newMsgListening = true;
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {}); } catch (e) {}
    const onMsg = (s) => {
      const v = s.val() || {};
      if (!v.id || String(v.id) === String(_myId())) return;
      if (window.ChatManager && ChatManager.currentChatUser && String(_otherId(ChatManager.currentChatUser)) === String(_otherId(v))) return;
      if (document.getElementById('chatPopup')) return;
      _notifyNewMsg(v.name, v.lastMsg);
    };
    db.ref('userInbox/' + _safeFbId(_myId())).on('child_changed', onMsg);
    db.ref('userInbox/' + _safeFbId(_myId())).on('child_added', (s) => {
      const v = s.val() || {};
      if (v.lastTs && (Date.now() - Number(v.lastTs) < 30000)) onMsg(s);
    });
  } catch (e) {}
}
window._listenForNewMessages = _listenForNewMessages;

function _listenGlobalNotifs() {
  const db = getDB();
  if (!db || !myProfile || !_myId()) return;
  if (window._globalNotifsOn) return;
  window._globalNotifsOn = true;
  try {
    db.ref('refundNotifications/' + _safeFbId(_myId())).on('child_added', (s) => {
      const v = s.val() || {};
      if (v._seen) return;
      db.ref('refundNotifications/' + _safeFbId(_myId()) + '/' + s.key + '/_seen').set(1).catch(() => {});
      if (v.type === 'refund') showTopPopup('⏰ ' + (v.toName || 'She') + " didn't reply, your " + v.amount + ' coins is back 💰', '#FF9800');
    });
    db.ref('missedCalls/' + _safeFbId(_myId())).on('child_added', (s) => {
      const v = s.val() || {};
      if (document.getElementById('callScreen') || document.getElementById('chatPopup')) return;
      if (v._topShown) return;
      db.ref('missedCalls/' + _safeFbId(_myId()) + '/' + s.key + '/_topShown').set(1).catch(() => {});
      showTopPopup('📞 Missed ' + (v.type === 'video' ? 'Video' : 'Voice') + ' Call from ' + (v.fromName || 'Someone'), '#2196F3');
    });
  } catch (e) {}
}
window._listenGlobalNotifs = _listenGlobalNotifs;

// ---------- Pending earnings (escrow) ----------
async function createPendingEarning(toUser, amount, reason) {
  try {
    const db = getDB();
    if (!db || !toUser || !toUser.id || !amount) return null;
    const chatId = getChatId(_myId(), _otherId(toUser));
    const ref = db.ref('pendingEarnings/' + _safeFbId(_otherId(toUser))).push();
    const expiresAt = Date.now() + ESCROW_MS;
    await ref.set({ fromId: _myId(), fromName: myProfile.name, toId: _otherId(toUser), chatId, amount: Number(amount), reason, status: 'pending', ts: Date.now(), expiresAt });
    setTimeout(() => refundExpiredPending(toUser, ref.key, amount, reason), ESCROW_MS + 1000);
    try {
      const k = 'patanisha_pending_' + _myId();
      const arr = JSON.parse(localStorage.getItem(k) || '[]');
      arr.push({ key: ref.key, toId: _otherId(toUser), toName: toUser.name || '', amount: Number(amount), reason, expiresAt });
      localStorage.setItem(k, JSON.stringify(arr.slice(-50)));
    } catch (e) {}
    return ref.key;
  } catch (e) { return null; }
}
window.createPendingEarning = createPendingEarning;

async function refundExpiredPending(toUser, pendingKey, amount, reason) {
  try {
    const db = getDB();
    if (!db || !toUser) return;
    const snap = await db.ref('pendingEarnings/' + _safeFbId(_otherId(toUser)) + '/' + pendingKey).once('value');
    const v = snap.val();
    if (!v || v.status !== 'pending') return;
    await db.ref('pendingEarnings/' + _safeFbId(_otherId(toUser)) + '/' + pendingKey + '/status').set('refunded');
    refundCoins(Number(amount) || 0, 'Refund - no reply: ' + (reason || 'Chat'));
    if (typeof showToast !== 'undefined') showToast('⏳ ' + (Number(amount) || 0) + ' coins refunded - ' + toUser.name + ' did not reply in 60 min');
  } catch (e) {}
}

async function checkExpiredPendingsOnLoad() {
  try {
    if (!myProfile || !_myId()) return;
    const k = 'patanisha_pending_' + _myId();
    const arr = JSON.parse(localStorage.getItem(k) || '[]');
    if (!arr.length) return;
    const now = Date.now(), kept = [];
    for (const p of arr) {
      if (p.expiresAt && p.expiresAt <= now) await refundExpiredPending({ id: p.toId, name: p.toName || '' }, p.key, p.amount, p.reason);
      else kept.push(p);
    }
    localStorage.setItem(k, JSON.stringify(kept));
  } catch (e) {}
}

// ---------- Unread / inbox ----------
function _bumpUnread(chatId, toUser, lastMsg) {
  try {
    const db = getDB();
    if (!db || !toUser || !toUser.id) return;
    if (String(_otherId(toUser)) === String(_myId())) return;
    const now = Date.now();
    db.ref('chats/' + chatId + '/meta').update({ aId: _myId(), bId: _otherId(toUser), aName: myProfile.name, bName: toUser.name, lastMsg, lastTs: now }).catch(() => {});
    db.ref('chats/' + chatId + '/meta/unread_' + _otherId(toUser)).transaction(c => (Number(c) || 0) + 1).catch(() => {});
    db.ref('chats/' + chatId + '/meta/unread_' + _myId()).set(0).catch(() => {});
    db.ref('userInbox/' + _safeFbId(_otherId(toUser)) + '/' + _safeFbId(_myId())).set({ id: _myId(), name: myProfile.name, avatar: myProfile.avatar || '', lastMsg, lastTs: now }).catch(() => {});
    db.ref('userInbox/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(toUser))).set({ id: _otherId(toUser), name: toUser.name, avatar: toUser.avatar || '', lastMsg, lastTs: now }).catch(() => {});
  } catch (e) {}
}

function _clearUnread(chatId) {
  try {
    const db = getDB();
    if (!db || !chatId) return;
    db.ref('chats/' + chatId + '/meta/unread_' + _myId()).set(0).catch(() => {});
    db.ref('chats/' + chatId + '/meta/unread_' + _myRawId()).set(0).catch(() => {});
  } catch (e) {}
}

async function pruneOldChats() {
  try {
    const db = getDB();
    if (!db || !myProfile) return;
    const t = getTalkedTo();
    if (t.length > INBOX_MAX) {
      t.sort((a, b) => (b.lastTs || 0) - (a.lastTs || 0));
      try { localStorage.setItem('patanisha_talkedTo_' + _myId(), JSON.stringify(t.slice(0, INBOX_MAX))); } catch (e) {}
    }
    if (ChatManager.currentChatId) {
      const cutoff = Date.now() - MSG_RETENTION_MS;
      const snap = await db.ref('chats/' + ChatManager.currentChatId + '/messages').orderByChild('ts').endAt(cutoff).once('value');
      const u = {}; snap.forEach(c => { u[c.key] = null; });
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
    const vb = m.viewedBy || {};
    if (Array.isArray(vb)) return vb.indexOf(_myId()) >= 0;
    if (typeof vb === 'object') return !!vb[_myId()] || !!vb[_myRawId()];
  } catch (e) {}
  return false;
}

async function unlockMedia(msgKey, cost, typeLabel) {
  try {
    const db = getDB();
    if (!db || !ChatManager.currentChatId) return false;
    if (typeof myProfile !== 'undefined' && myProfile && String(myProfile.gender || '').toLowerCase().startsWith('female')) return true;
    cost = Number(cost || 0);
    let myCoins = Number(myProfile.coins || 0);
    try { const s = await db.ref('users/' + _safeFbId(_myRawId()) + '/coins').once('value'); if (s.val() != null) myCoins = Number(s.val()); } catch (e) {}
    if (myCoins < cost) {
      if (typeof showToast !== 'undefined') showToast('❌ Not enough coins - need ' + cost + ' to view this ' + typeLabel);
      if (confirm('Not enough coins (' + cost + '). Recharge now?')) {
        if (typeof openTopUp === 'function') openTopUp();
        else if (typeof openRecharge === 'function') openRecharge();
      }
      return false;
    }
    let ok = false;
    await db.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(cur => {
      cur = Number(cur || 0);
      if (cur < cost) return cur;
      ok = true;
      return cur - cost;
    });
    if (!ok) return false;
    myProfile.coins = myCoins - cost;
    saveMyProfileMale();

    try {
      const target = (ChatManager._msgs || []).find(x => _msgKeyFor(x) === String(msgKey));
      const senderId = target ? target.fromId : (ChatManager.currentChatUser ? _otherId(ChatManager.currentChatUser) : null);
      if (senderId && senderId !== _myId()) {
        await db.ref('users/' + _safeFbId(senderId) + '/earnings').transaction(c => (Number(c) || 0) + cost);
        await db.ref('users/' + _safeFbId(senderId) + '/coins').transaction(c => (Number(c) || 0) + cost);
        const vn = myProfile.name || 'Viewer';
        await db.ref('earnings/' + _safeFbId(senderId)).push({ amount: cost, reason: (typeLabel === 'video' ? 'Video' : 'Photo') + ' view - paid by ' + vn, fromId: _myId(), fromName: vn, ts: Date.now() });
        await db.ref('coinHistory/' + _safeFbId(senderId)).push({ amount: cost, reason: (typeLabel === 'video' ? 'Video' : 'Photo') + ' view - paid by ' + vn, fromId: _myId(), fromName: vn, ts: Date.now() });
      }
    } catch (e) {}

    try {
      const all = (typeof _allChatIds === 'function' && ChatManager.currentChatUser) ? _allChatIds(ChatManager.currentChatUser) : [ChatManager.currentChatId];
      for (const cid of all) await db.ref('chats/' + cid + '/messages/' + msgKey + '/viewedBy/' + _myId()).set(true);
    } catch (e) {}

    try {
      const mm = (ChatManager._msgs || []).find(x => _msgKeyFor(x) === String(msgKey));
      if (mm) { if (!mm.viewedBy || typeof mm.viewedBy !== 'object') mm.viewedBy = {}; mm.viewedBy[_myId()] = true; saveCachedMsgs(ChatManager.currentChatId, ChatManager._msgs); }
    } catch (e) {}

    if (typeof showToast !== 'undefined') showToast('✅ -' + cost + ' coins - ' + typeLabel + ' unlocked');
    ChatManager.renderMessages(ChatManager._msgs || []);
    return true;
  } catch (e) { return false; }
}
window.unlockMedia = unlockMedia;

function _mediaHtml(m, mine) {
  const isPhoto = (m.type === 'photo');
  const isVideo = (m.type === 'video' || m.type === 'videoMsg');
  if (!isPhoto && !isVideo) return null;
  const key = _msgKeyFor(m);
  const unlocked = _isMediaUnlockedForMe(m);
  if (isPhoto) {
    const src = m.photo || m.url || m.media || '';
    if (!m.lockedForMale || unlocked || mine) {
      return '<div style="position:relative;display:inline-block;max-width:200px"><img src="' + src + '" draggable="false" style="max-width:200px;border-radius:10px;pointer-events:none;user-select:none"><div style="position:absolute;inset:0;background:transparent;z-index:2"></div><div style="position:absolute;bottom:6px;right:6px;background:rgba(0,0,0,0.6);color:#fff;font-size:10px;padding:2px 6px;border-radius:8px">🔒 Private</div></div>';
    }
    return '<div style="position:relative;width:200px;height:140px;border-radius:10px;overflow:hidden;background:#222;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px"><div style="font-size:36px">📷</div><b style="font-size:13px;margin-top:6px">🔒 Locked Photo</b><span style="font-size:11px;color:#ccc">Pay ' + PHOTO_VIEW_COST + ' coins to view</span><button onclick="unlockMedia(\'' + key + '\',' + PHOTO_VIEW_COST + ',\'photo\')" style="margin-top:8px;background:#2196F3;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">👁️ View - ' + PHOTO_VIEW_COST + ' coins</button></div>';
  }
  if (isVideo) {
    const vsrc = m.video || m.url || m.media || '';
    if (!m.lockedForMale || unlocked || mine) {
      return '<video controls controlsList="nodownload" src="' + vsrc + '" style="max-width:220px;border-radius:10px"></video>';
    }
    return '<div style="position:relative;width:220px;height:140px;border-radius:10px;overflow:hidden;background:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px"><div style="font-size:36px">🎬</div><b style="font-size:13px;margin-top:6px">🔒 Locked Video</b><span style="font-size:11px;color:#ccc">Pay ' + VIDEO_VIEW_COST + ' coins to watch</span><button onclick="unlockMedia(\'' + key + '\',' + VIDEO_VIEW_COST + ',\'video\')" style="margin-top:8px;background:#2196F3;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">▶️ Watch - ' + VIDEO_VIEW_COST + ' coins</button></div>';
  }
  return null;
}

// ---------- Block ----------
async function isBlocked(otherId) {
  if (!myProfile || !otherId) return false;
  try { const db = getDB(); if (!db) return false; const s = await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(otherId)).once('value'); return !!s.val(); } catch (e) { return false; }
}
async function isBlockedByOther(otherId) {
  if (!myProfile || !otherId) return false;
  try { const db = getDB(); if (!db) return false; const s = await db.ref('blocks/' + _safeFbId(otherId) + '/' + _safeFbId(_myId())).once('value'); return !!s.val(); } catch (e) { return false; }
}
async function updateBlockUI() {
  const btn = document.getElementById('chatBlockBtn');
  const u = (window.ChatManager && ChatManager.currentChatUser);
  if (!btn || !u) return;
  const blocked = await isBlocked(_otherId(u));
  btn.textContent = blocked ? 'Unblock' : 'Block';
  btn.style.background = blocked ? '#D32F2F' : '#333';
  const inp = document.getElementById('chatInput');
  if (inp) { inp.disabled = blocked; inp.placeholder = blocked ? 'You blocked this user - Unblock to chat' : inp.placeholder; }
}
async function toggleBlockUser() {
  const u = (window.ChatManager && ChatManager.currentChatUser);
  if (!u) return;
  const db = getDB(); if (!db) return;
  const blocked = await isBlocked(_otherId(u));
  if (blocked) {
    await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).remove();
    showToast('✅ Unblocked ' + u.name);
  } else {
    if (!confirm('Block ' + u.name + '?')) return;
    await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).set({ blockedId: _otherId(u), blockedName: u.name, ts: Date.now() });
    showToast('🚫 Blocked ' + u.name);
  }
  updateBlockUI();
}
window.toggleBlockUser = toggleBlockUser;

// ---------- Call events / missed ----------
function formatCallTime(s) {
  s = Math.floor(s || 0);
  if (s < 60) return s + ' sec';
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

const _recordedCallEvents = new Set();
function recordCallEvent(toUser, type, status, seconds, callerId) {
  if (!myProfile || !toUser || !toUser.id) return;
  const callId = window._activeCallIdForEvent || _currentCallId || 'unknown';
  const key = callId + '_' + status + '_' + _otherId(toUser);
  if (_recordedCallEvents.has(key)) return;
  _recordedCallEvents.add(key);
  if (_recordedCallEvents.size > 50) { const f = _recordedCallEvents.values().next().value; _recordedCallEvents.delete(f); }
  if (window._lastCallEventKey === callId + '_' + status) return;
  window._lastCallEventKey = callId + '_' + status;

  const caller = callerId || _myId();
  const isOutgoing = (String(caller) === String(_myId()));
  const labels = {
    missed: isOutgoing ? 'You called ' + (toUser.name || '') + ' • No answer' : 'Missed ' + (type === 'video' ? 'Video' : 'Voice') + ' call from ' + (toUser.name || ''),
    rejected: isOutgoing ? (type === 'video' ? 'Video' : 'Voice') + ' call declined by ' + (toUser.name || '') : 'You declined ' + (type === 'video' ? 'Video' : 'Voice') + ' call from ' + (toUser.name || ''),
    insufficient: '⚠️ Call ended - Insufficient coins (<50)',
    ended: '✅ Call ended • ' + (type === 'video' ? 'Video' : 'Voice') + ' • ' + formatCallTime(seconds || 0),
    cancelled: isOutgoing ? 'You called ' + (toUser.name || '') + ' • No answer' : 'Missed ' + (type === 'video' ? 'Video' : 'Voice') + ' call from ' + (toUser.name || '')
  };
  const text = labels[status] || labels.missed;
  const entry = { fromId: caller, fromName: isOutgoing ? myProfile.name : toUser.name, fromAvatar: isOutgoing ? (myProfile.avatar || '') : toUser.avatar || '', toId: isOutgoing ? _otherId(toUser) : _myId(), toName: isOutgoing ? toUser.name : myProfile.name, type: type || 'voice', status: status || 'missed', seconds: seconds || 0, text, ts: Date.now(), callId, callerId: caller };

  try {
    if (window.PatanishaDB) {
      window.PatanishaDB.ref('missedCalls/' + _safeFbId(_otherId(toUser))).push(entry);
      const chatId = getChatId(_myId(), _otherId(toUser));
      const msgKey = (callId + '_' + status).replace(/[.$#\[\]\/]/g, '_');
      const allIds = (typeof _allChatIds === 'function') ? _allChatIds(toUser) : [chatId];
      allIds.forEach(cid => {
        window.PatanishaDB.ref('chats/' + cid + '/messages/' + msgKey).set({ fromId: caller, from: 'System', toId: isOutgoing ? _otherId(toUser) : _myId(), text, type: 'call-event', callType: type, callStatus: status, seconds: seconds || 0, ts: Date.now(), time: new Date().toLocaleTimeString(), callId, callerId: caller }).catch(() => {});
        window.PatanishaDB.ref('chats/' + cid + '/meta').update({ lastMsg: text, lastTs: Date.now() }).catch(() => {});
      });
      if (status === 'missed' && isOutgoing) _bumpUnread(chatId, toUser, text);
    }
  } catch (e) {}

  try {
    const k = 'patanisha_missed_' + _otherId(toUser);
    const arr = JSON.parse(localStorage.getItem(k) || '[]');
    if (!arr.find(x => x.callId === callId && x.status === status)) { arr.unshift(entry); localStorage.setItem(k, JSON.stringify(arr.slice(0, 30))); }
  } catch (e) {}

  try {
    if (window.ChatManager && ChatManager.currentChatUser && (String(_otherId(ChatManager.currentChatUser)) === String(_otherId(toUser)))) {
      const sysMsg = { fromId: caller, from: 'System', toId: isOutgoing ? _otherId(toUser) : _myId(), text, type: 'call-event', callType: type, callStatus: status, seconds: seconds || 0, ts: Date.now(), time: new Date().toLocaleTimeString(), callId, callerId: caller };
      ChatManager._msgs = [...(ChatManager._msgs || []), sysMsg];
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
  const seen = new Set(), cleaned = [];
  list.forEach(m => {
    if (!m) return;
    const dk = (m.callId || '') + '_' + (m.status || m.callStatus || '');
    if (m.callId && seen.has(dk)) return;
    if (m.callId) seen.add(dk);
    cleaned.push(m);
  });
  cleaned.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const show = cleaned.slice(0, 5);
  if (!show.length) return;
  const html = show.map((m, i) => {
    const when = new Date(m.ts || Date.now()).toLocaleString();
    return '<div style="display:flex;gap:10px;align-items:center;background:#fff;padding:12px;border-radius:12px;margin-bottom:8px"><div style="font-size:28px">' + callEventIcon(m) + '</div><div style="flex:1;min-width:0"><b style="display:block">' + callEventIcon(m) + ' ' + callEventTitle(m) + ' - ' + (m.type === 'video' ? 'Video' : 'Voice') + '</b><span style="font-size:13px;color:#333">' + String(m.text || '').replace(/</g, '&lt;') + '</span><br><span style="font-size:12px;color:#888">' + when + '</span></div><button onclick="callBackMissed(' + i + ')" style="background:#25D366;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:800;cursor:pointer;white-space:nowrap">Call Back</button></div>';
  }).join('');
  const div = document.createElement('div');
  div.id = 'missedPopup';
  div.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
  div.innerHTML = '<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><b style="font-size:19px">📞 Call Log (' + show.length + ')</b><button onclick="closeMissedPopup()" style="border:none;background:none;font-size:28px;cursor:pointer">×</button></div>' + html + '<button onclick="closeMissedPopup()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;cursor:pointer;margin-top:4px">Dismiss</button></div>';
  document.body.appendChild(div);
  window._missedList = show;
}
function closeMissedPopup() { const el = document.getElementById('missedPopup'); if (el) el.remove(); clearMissedCalls(); }
function callBackMissed(i) {
  const m = (window._missedList || [])[i];
  if (!m) return;
  closeMissedPopup();
  if (window.ChatManager) {
    const otherId = (String(m.fromId) === String(_myId())) ? m.toId : m.fromId;
    const otherName = (String(m.fromId) === String(_myId())) ? m.toName : m.fromName;
    const all = ChatManager.getChatUsers ? ChatManager.getChatUsers() : [];
    const u = all.find(x => String(_otherId(x)) === String(otherId)) || { id: otherId, name: otherName, avatar: m.fromAvatar || '' };
    ChatManager.openChat(u);
    setTimeout(() => { if (m.type === 'video') ChatManager.startVideoCall(u); else ChatManager.startVoiceCall(u); }, 600);
  }
}
function checkMissedCalls() {
  if (!myProfile) return;
  if (window.PatanishaDB) {
    try {
      window.PatanishaDB.ref('missedCalls/' + _safeFbId(_myId())).once('value').then(s => {
        const list = []; s.forEach(c => list.push(c.val()));
        list.sort((a, b) => (b.ts || 0) - (a.ts || 0));
        if (list.length) { showMissedCallsPopup(list); return; }
        const local = getMissedCalls(); if (local.length) showMissedCallsPopup(local);
      }).catch(() => { const l = getMissedCalls(); if (l.length) showMissedCallsPopup(l); });
      return;
    } catch (e) {}
  }
  const local2 = getMissedCalls(); if (local2.length) showMissedCallsPopup(local2);
}

// ---------- Users / Follow / Unread ----------
function getMaleChatUsers() {
  let list = [];
  try { list = JSON.parse(localStorage.getItem('patanisha_allAccounts') || '[]'); } catch (e) { list = []; }
  if (list.length === 0) { try { list = JSON.parse(localStorage.getItem('patanishaUsers') || '[]'); } catch (e) {} }
  try {
    const pu = (typeof users !== 'undefined' ? users : []);
    pu.forEach(x => { if (x && !list.find(y => String(_otherId(y)) === String(_otherId(x)))) list.push(x); });
  } catch (e) {}
  try { getTalkedTo().forEach(t => { if (!list.find(x => String(_otherId(x)) === String(_otherId(t)))) list.push(t); }); } catch (e) {}
  try { (window.ChatManager && window.ChatManager._firebaseChatUsers || []).forEach(t => { if (!list.find(x => String(_otherId(x)) === String(_otherId(t)))) list.push(t); }); } catch (e) {}
  if (list.length === 0) _fetchUsersFromFirebase().then(u => { if (u.length && typeof showPage === 'function') { try { showPage('home'); } catch (e) {} } });
  return list.filter(u => {
    if (!u || !u.id) return false;
    if (getTalkedTo().find(x => String(_otherId(x)) === String(_otherId(u)))) return true;
    try { if ((window.ChatManager && window.ChatManager._firebaseChatUsers || []).find(x => String(_otherId(x)) === String(_otherId(u)))) return true; } catch (e) {}
    if (u.gender && u.gender.toLowerCase().trim() !== 'female') return false;
    if (typeof myProfile !== 'undefined' && myProfile) {
      if (u.email && myProfile.email && u.email.toLowerCase() === myProfile.email.toLowerCase()) return false;
      if (u.id && _myId() && String(_otherId(u)) === String(_myId())) return false;
    }
    return true;
  });
}

async function updateChatFollowUI() {
  const btn = document.getElementById('chatFollowBtn');
  const u = (window.ChatManager && ChatManager.currentChatUser);
  if (!btn || !u || !myProfile) return;
  const db = getDB(); if (!db) return;
  try {
    const s = await db.ref('follows/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).once('value');
    const isF = !!s.val();
    btn.textContent = isF ? '✓ Following' : '+ Follow';
    btn.style.background = isF ? '#666' : '#2196F3';
  } catch (e) {}
}
async function toggleFollowInChat() {
  const u = (window.ChatManager && ChatManager.currentChatUser);
  if (!u) return;
  if (typeof toggleFollow === 'function') { await toggleFollow(u); updateChatFollowUI(); return; }
  if (typeof showToast !== 'undefined') showToast('Reload page - social.js missing');
}
async function sendFriendRequestInChat() {
  const u = (window.ChatManager && ChatManager.currentChatUser);
  if (!u) return;
  if (typeof sendFriendRequest === 'function') { sendFriendRequest(u); return; }
}

function getLastReadTs(id) { try { return Number(localStorage.getItem('patanisha_read_' + id) || 0); } catch (e) { return 0; } }
function setLastReadTs(id) { try { localStorage.setItem('patanisha_read_' + id, String(Date.now())); } catch (e) {} }

async function loadUnreadCounts(list) {
  const db = getDB();
  if (!db || !myProfile || !list) return list;
  for (let i = 0; i < list.length; i++) {
    const u = list[i];
    try {
      const allIds = (typeof _allChatIds === 'function') ? _allChatIds(u) : [getChatId(_myId(), _otherId(u))];
      const chatId = allIds[0];
      let meta = null;
      for (const cid of allIds) {
        const snap = await db.ref('chats/' + cid + '/meta').once('value');
        const m = snap.val() || null;
        if (m && (!meta || (m.lastTs || 0) > (meta.lastTs || 0))) meta = m;
      }
      meta = meta || {};
      let c = meta['unread_' + _myId()];
      if (c == null) c = meta['unread_' + _myRawId()];
      if (c != null) { u.unread = Number(c) || 0; }
      else {
        let cnt = 0;
        for (const cid of allIds) {
          const s2 = await db.ref('chats/' + cid + '/messages').once('value');
          s2.forEach(ch => {
            const mm = ch.val() || {};
            const fromOther = mm.fromId && String(mm.fromId) !== String(_myId()) && String(mm.fromId) !== String(_myRawId());
            const toMe = !mm.toId || String(mm.toId) === String(_myId()) || String(mm.toId) === String(_myRawId());
            if (fromOther && toMe && mm.status !== 'read' && mm.type !== 'call-event') cnt++;
          });
        }
        u.unread = cnt;
        try { db.ref('chats/' + chatId + '/meta/unread_' + _myId()).set(cnt).catch(() => {}); } catch (e) {}
      }
      if (meta.lastMsg) u.lastMsg = meta.lastMsg;
      if (meta.lastTs) u.lastTs = meta.lastTs;
    } catch (e) { u.unread = u.unread || 0; }
  }
  return list;
}

// ---------- Calls ----------
let _peerConn = null, _localStream = null, _currentCallId = null, _currentCallType = 'voice', _isMuted = false, _callListening = false, _callTimer = null, _callSeconds = 0;
let _ringtoneTimer = null, _ringCtx = null, _callConnected = false, _callAnswered = false, _callEventRecorded = false, _billingStarted = false, _callBilledCoins = 0, _currentCallOther = null, _callStatusListener = null, _incomingPollTimer = null;

function _callDB() { return getDB(); }
function _playRingtone() {
  try {
    if (_ringCtx) return;
    _ringCtx = new (window.AudioContext || window.webkitAudioContext)();
    let i = 0;
    _ringtoneTimer = setInterval(() => {
      if (i % 2 === 0) {
        try { const o = _ringCtx.createOscillator(), g = _ringCtx.createGain(); o.connect(g); g.connect(_ringCtx.destination); o.frequency.value = 880; g.gain.value = 0.15; o.start(); o.stop(_ringCtx.currentTime + 0.4); } catch (e) {}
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
  return {
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    video: t === 'video' ? { width: { ideal: 1280, max: 1920 }, height: { ideal: 720, max: 1080 }, frameRate: { ideal: 30, max: 30 }, facingMode: 'user' } : false
  };
}
function _applyHDBitrate() {
  try {
    _peerConn.getSenders().forEach(s => {
      if (s.track && s.track.kind === 'video') {
        const p = s.getParameters();
        if (!p.encodings) p.encodings = [{}];
        p.encodings[0].maxBitrate = 2500000;
        p.encodings[0].maxFramerate = 30;
        p.degradationPreference = 'maintain-resolution';
        s.setParameters(p).catch(() => {});
      }
    });
  } catch (e) {}
}

function _showCallUI(user, status, isIncoming) {
  _stopRingtone(); _playRingtone();
  document.querySelectorAll('#callScreen').forEach(el => el.remove());
  const cs = document.createElement('div');
  cs.id = 'callScreen';
  cs.style.cssText = 'position:fixed;inset:0;background:#000;z-index:999999;display:flex;flex-direction:column;color:#fff;overflow:hidden';
  document.body.appendChild(cs);
  cs.innerHTML =
    '<video id="remoteVideo" autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;display:none"></video>' +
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
  if (_localStream) { try { _localStream.getTracks().forEach(t => t.stop()); } catch (e) {} _localStream = null; }
  if (_callStatusListener && _currentCallId) {
    try { getDB().ref('calls/' + _currentCallId + '/status').off('value', _callStatusListener); } catch (e) {}
  }
  _callStatusListener = null;
  document.querySelectorAll('#callScreen').forEach(el => { el.style.display = 'none'; el.remove(); });
  window._activeCallIdForEvent = _currentCallId;
  _currentCallId = null; _callConnected = false; _callAnswered = false; _billingStarted = false; _currentCallOther = null; _callBilledCoins = 0;
}

function _startCallBilling() {
  if (_billingStarted) return;
  _billingStarted = true;
  _callSeconds = 0; _callBilledCoins = 0;
  if (_callTimer) clearInterval(_callTimer);
  _callTimer = setInterval(() => {
    _callSeconds++;
    const rate = (_currentCallType === 'video') ? 100 : 50;
    const shouldBe = Math.ceil(_callSeconds * rate / 60);
    const delta = shouldBe - _callBilledCoins;
    if (delta > 0) {
      _callBilledCoins = shouldBe;
      myProfile.coins = Math.max(0, (myProfile.coins || 0) - delta);
      saveMyProfileMale();
      try { const db = getDB(); if (db) db.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(cur => Math.max(0, Number(cur || 0) - delta)); } catch (e) {}
      const el = document.getElementById('meCoins'); if (el) el.innerText = myProfile.coins;
      const hc = document.getElementById('chatHeaderCoins'); if (hc) hc.textContent = '🪙 ' + (myProfile.coins || 0);
    }
    const ct = document.getElementById('callCoinText');
    if (ct) ct.textContent = 'Balance: ' + (myProfile.coins || 0) + ' 🪙 • This call: -' + _callBilledCoins + ' coins • ' + formatCallTime(_callSeconds);
    if ((myProfile.coins || 0) < 50 && _callConnected) {
      if (typeof showToast !== 'undefined') showToast('⚠️ Coins below 50 - call ending');
      ChatManager.endCall();
    }
  }, 1000);
}

// Settle once. Already billed per-second amount is not billed again.
async function _settleCallBilling(otherUser, type, seconds) {
  try {
    if (!_currentCallId || !seconds || seconds < 1) return 0;
    const db = getDB(); if (!db) return 0;
    const rate = (type === 'video') ? 100 : 50;
    const amount = Math.ceil(seconds * rate / 60);
    const snap = await db.ref('calls/' + _currentCallId + '/billing').once('value');
    if (snap.val() && snap.val().settled) return 0;
    await db.ref('calls/' + _currentCallId + '/billing').set({ settled: true, seconds, amount, type, ts: Date.now() });

    const already = _callBilledCoins || 0;
    let remainder = Math.max(0, amount - already);
    if (remainder > 0) {
      await db.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(cur => {
        cur = Number(cur || 0);
        if (cur < remainder) remainder = cur;
        return cur - remainder;
      });
      myProfile.coins = Math.max(0, (myProfile.coins || 0) - remainder);
    }
    const total = already + remainder;
    saveMyProfileMale();

    if (otherUser && _otherId(otherUser)) {
      const oid = _otherId(otherUser);
      await db.ref('users/' + _safeFbId(oid) + '/coins').transaction(c => (Number(c) || 0) + total);
      await db.ref('users/' + _safeFbId(oid) + '/earnings').transaction(c => (Number(c) || 0) + total);
      await db.ref('earnings/' + _safeFbId(oid)).push({ amount: total, reason: (type === 'video' ? 'Video' : 'Voice') + ' Call - ' + seconds + ' sec', fromId: _myId(), fromName: myProfile.name || '', ts: Date.now() });
      await db.ref('coinHistory/' + _safeFbId(oid)).push({ amount: total, reason: (type === 'video' ? 'Video' : 'Voice') + ' Call - ' + seconds + ' sec', fromId: _myId(), fromName: myProfile.name || '', ts: Date.now() });
    }
    if (typeof showToast !== 'undefined' && total > 0) showToast('Call settled: -' + total + ' coins (' + seconds + ' sec)');
    return total;
  } catch (e) { return 0; }
}
window._settleCallBilling = _settleCallBilling;

function _attachCallStatusListener(user, type) {
  const db = _callDB();
  if (!db || !_currentCallId) return;
  if (_callStatusListener) { try { db.ref('calls/' + _currentCallId + '/status').off('value', _callStatusListener); } catch (e) {} }
  _callStatusListener = function (snap) {
    if (snap.val() === 'ended') {
      (async () => {
        if ((_callConnected || _callAnswered) && _callSeconds > 0) {
          await _settleCallBilling(_currentCallOther || user, type || _currentCallType || 'voice', _callSeconds);
        }
        _cleanupCall();
      })();
    }
    if (snap.val() === 'missed' && !_callAnswered) _cleanupCall();
  };
  db.ref('calls/' + _currentCallId + '/status').on('value', _callStatusListener);
}

function _showGlobalIncomingCall(call, callId) {
  if (document.getElementById('callScreen')) return;
  try {
    if (typeof showTopPopup === 'function') showTopPopup('📞 ' + (call.fromName || 'Someone') + ' is calling you - TAP TO ANSWER', '#2196F3');
  } catch (e) {}
  try {
    _currentCallId = callId; window._activeCallIdForEvent = callId;
    _currentCallType = call.type || 'voice'; _callConnected = false; _callAnswered = false;
    _currentCallOther = { id: call.from, name: call.fromName || 'Someone', avatar: call.fromAvatar || '' };
    _showCallUI({ name: call.fromName || 'Someone', avatar: call.fromAvatar || '' }, call.type === 'video' ? '📹 Incoming Video Call...' : '📞 Incoming Voice Call...', true);
    _attachCallStatusListener(_currentCallOther, call.type);
  } catch (e) {}
}
window._showGlobalIncomingCall = _showGlobalIncomingCall;

// Ring on ANY page: homepage, inbox, profile - not only inside chat
function _startGlobalCallWatcher() {
  try {
    const db = getDB();
    if (!db || !myProfile || !_myId()) { setTimeout(_startGlobalCallWatcher, 2000); return; }
    if (window._globalCallWatcherOn) return;
    window._globalCallWatcherOn = true;
    db.ref('calls').on('child_added', (snap) => {
      const call = snap.val() || {};
      if (call.status !== 'ringing') return;
      const myIds = [_myId(), _myRawId(), myProfile.displayId].filter(Boolean);
      const toIds = [call.to, call.toDisplayId].filter(Boolean);
      const fromIds = [call.from, call.fromDisplayId].filter(Boolean);
      if (fromIds.some(x => myIds.indexOf(x) >= 0)) return;
      if (!toIds.some(x => myIds.indexOf(x) >= 0)) return;
      if (document.getElementById('callScreen')) return;
      _showGlobalIncomingCall(call, snap.key);
    });
    setInterval(() => {
      if (document.getElementById('callScreen')) return;
      if (!myProfile || !_myId()) return;
      db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(s => {
        s.forEach(c => {
          const call = c.val() || {};
          const myIds2 = [_myId(), _myRawId(), myProfile.displayId].filter(Boolean);
          const toIds2 = [call.to, call.toDisplayId].filter(Boolean);
          if (toIds2.some(x => myIds2.indexOf(x) >= 0)) _showGlobalIncomingCall(call, c.key);
        });
      }).catch(() => {});
    }, 3000);
  } catch (e) { setTimeout(_startGlobalCallWatcher, 2000); }
}
window._startGlobalCallWatcher = _startGlobalCallWatcher;

async function _startRealCall(user, type) {
  if (!user || !_otherId(user)) { if (typeof showToast !== 'undefined') showToast('Select a person first'); return false; }
  if ((myProfile.coins || 0) < 50) { if (typeof showToast !== 'undefined') showToast('⚠️ You need at least 50 coins to call'); return false; }
  _currentCallType = type; _isMuted = false; _callConnected = false; _callAnswered = false; _callEventRecorded = false; _billingStarted = false;
  window._lastCallEventKey = null;
  const db = _callDB();
  if (!db) { if (typeof showToast !== 'undefined') showToast('Firebase not loaded'); return false; }

  _currentCallId = getChatId(_myId(), _otherId(user)) + '_' + Date.now();
  window._activeCallIdForEvent = _currentCallId;
  _currentCallOther = { id: _otherId(user), name: user.name || '', avatar: user.avatar || '' };
  _showCallUI(user, type === 'video' ? '📹 Video Calling...' : '📞 Voice Calling...', false);

  try {
    _localStream = await navigator.mediaDevices.getUserMedia(_hdConstraints(type));
    if (type === 'video') {
      const lv = document.getElementById('localVideo'); if (lv) { lv.srcObject = _localStream; lv.style.display = 'block'; }
      const rv = document.getElementById('remoteVideo'); if (rv) rv.style.display = 'block';
    }
  } catch (e) {
    if (typeof showToast !== 'undefined') showToast('Allow Microphone / Camera to call');
    _cleanupCall(); return false;
  }

  _peerConn = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  _localStream.getTracks().forEach(t => _peerConn.addTrack(t, _localStream));
  _applyHDBitrate();
  _peerConn.ontrack = e => {
    _stopRingtone(); _callConnected = true; _callAnswered = true;
    const rv = document.getElementById('remoteVideo'); if (rv) { rv.srcObject = e.streams[0]; rv.style.display = 'block'; }
    const st = document.getElementById('callStatusText'); if (st) st.textContent = '✅ Connected';
    _startCallBilling();
  };
  _peerConn.onicecandidate = e => { if (e.candidate) db.ref('calls/' + _currentCallId + '/callerCandidates').push(e.candidate.toJSON()); };

  const offer = await _peerConn.createOffer();
  await _peerConn.setLocalDescription(offer);
  await db.ref('calls/' + _currentCallId).set({
    from: _myId(), fromDisplayId: myProfile.displayId || _myId(),
    to: _otherId(user), toDisplayId: user.displayId || _otherId(user),
    fromName: myProfile.name, fromAvatar: myProfile.avatar || '',
    type, offer: { type: offer.type, sdp: offer.sdp }, status: 'ringing', createdAt: Date.now()
  });
  _attachCallStatusListener(user, type);

  const tid = _currentCallId;
  setTimeout(async () => {
    if (tid !== window._activeCallIdForEvent) return;
    try {
      const s = await db.ref('calls/' + tid + '/status').once('value');
      if (s.val() === 'ringing' && !_callAnswered && !_callConnected) {
        await db.ref('calls/' + tid + '/status').set('missed');
        window._activeCallIdForEvent = tid;
        if (typeof recordCallEvent === 'function') recordCallEvent(user, type, 'missed', 0, _myId());
        if (typeof showToast !== 'undefined') showToast('No answer - Missed call left 📞');
        _cleanupCall();
      }
    } catch (e) {}
  }, 60000);

  db.ref('calls/' + _currentCallId + '/answer').on('value', async snap => {
    const ans = snap.val();
    if (!ans || !_peerConn || _peerConn.signalingState !== 'have-local-offer') return;
    try {
      _stopRingtone(); _callConnected = true; _callAnswered = true;
      await _peerConn.setRemoteDescription(new RTCSessionDescription(ans));
      const st = document.getElementById('callStatusText'); if (st) st.textContent = '✅ Connected';
      _startCallBilling();
    } catch (e) {}
  });
  db.ref('calls/' + _currentCallId + '/calleeCandidates').on('child_added', snap => {
    if (_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(snap.val())).catch(() => {});
  });
  return true;
}

function _handleIncomingCall(snap) {
  const call = snap.val();
  if (!call || call.status !== 'ringing') return;
  const old = document.getElementById('callScreen');
  if (old && !_currentCallId) old.remove();
  else if (old) return;
  const myIds = [_myId(), _myRawId(), myProfile.displayId].filter(Boolean);
  const fromIds = [call.from, call.fromDisplayId].filter(Boolean);
  if (fromIds.some(x => myIds.indexOf(x) >= 0)) return;
  const toIds = [call.to, call.toDisplayId].filter(Boolean);
  if (!toIds.some(x => myIds.indexOf(x) >= 0)) return;
  if ((myProfile.coins || 0) < 50) {
    getDB().ref('calls/' + snap.key + '/status').set('ended').catch(() => {});
    getDB().ref('calls/' + snap.key + '/rejectReason').set('insufficient_coins').catch(() => {});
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
    const db = _callDB();
    if (!db || typeof myProfile === 'undefined' || !myProfile || !_myId()) {
      setTimeout(() => { _callListening = false; _listenForIncomingCalls(); }, 2000);
      return;
    }
    if (_callListening) return;
    _callListening = true;
    try {
      db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(s => { s.forEach(c => _handleIncomingCall(c)); }).catch(() => {});
      db.ref('calls').on('child_added', snap => _handleIncomingCall(snap));
      if (_incomingPollTimer) clearInterval(_incomingPollTimer);
      _incomingPollTimer = setInterval(() => {
        if (document.getElementById('callScreen')) return;
        if (!myProfile || !_myId()) return;
        db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(s => { s.forEach(c => _handleIncomingCall(c)); }).catch(() => {});
      }, 5000);
    } catch (e) { _callListening = false; }
  } catch (e) { _callListening = false; }
}

// ---------- Video autocrop ----------
async function autoCropVideo(file) {
  return new Promise(resolve => {
    try {
      const url = URL.createObjectURL(file);
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
      v.onloadedmetadata = () => {
        try {
          const dur = v.duration || 0;
          if (dur > 10 && typeof showToast !== 'undefined') showToast('✂️ Video ' + Math.round(dur) + 's - autocropping to 10s');
          const ow = v.videoWidth || 640, oh = v.videoHeight || 360;
          const side = Math.min(ow, oh);
          const sx = (ow - side) / 2, sy = (oh - side) / 2;
          const outW = 360, outH = 360;
          const canvas = document.createElement('canvas'); canvas.width = outW; canvas.height = outH;
          const ctx = canvas.getContext('2d');
          const stream = canvas.captureStream(15);
          let mime = '';
          ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'].forEach(m => {
            if (!mime && window.MediaRecorder && MediaRecorder.isTypeSupported(m)) mime = m;
          });
          let rec;
          try { rec = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 400000 }) : new MediaRecorder(stream, { videoBitsPerSecond: 400000 }); }
          catch (e) { URL.revokeObjectURL(url); resolve(null); return; }
          const chunks = [];
          rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
          rec.onstop = () => {
            URL.revokeObjectURL(url);
            const blob = new Blob(chunks, { type: rec.mimeType || 'video/webm' });
            if (!blob.size) { resolve(null); return; }
            const r = new FileReader(); r.onload = e => resolve(e.target.result); r.readAsDataURL(blob);
          };
          const timer = setInterval(() => { try { ctx.drawImage(v, sx, sy, side, side, 0, 0, outW, outH); } catch (e) {} }, 66);
          v.currentTime = 0;
          v.play().then(() => {
            rec.start(250);
            setTimeout(() => {
              clearInterval(timer);
              try { if (rec.state === 'recording') rec.stop(); } catch (e) {}
              try { v.pause(); } catch (e) {}
            }, Math.min(dur, 10) * 1000 + 200);
          }).catch(() => { clearInterval(timer); URL.revokeObjectURL(url); resolve(null); });
        } catch (e) { URL.revokeObjectURL(url); resolve(null); }
      };
      v.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      setTimeout(() => { if (!v.videoWidth) resolve(null); }, 6000);
    } catch (e) { resolve(null); }
  });
}

window.openChatFromProfile = function (id) {
  try {
    ['profilePopup', 'userProfilePopup', 'viewProfilePopup'].forEach(pid => { const el = document.getElementById(pid); if (el) el.remove(); });
    document.querySelectorAll('[id*="ProfilePopup"], [id*="profilePopup"]').forEach(el => el.remove());
  } catch (e) {}
  if (window.ChatManager && ChatManager.openChatById) ChatManager.openChatById(id);
  else if (window.ChatManager && ChatManager.openChat) {
    const u = (ChatManager.getChatUsers() || []).find(x => String(_otherId(x)) === String(id));
    if (u) ChatManager.openChat(u);
    else if (typeof showToast !== 'undefined') showToast('❌ User not found - reload');
  }
};

// ============================================================
//  ChatManager
// ============================================================
const ChatManager = {
  getChatUsers() { return getMaleChatUsers(); },
  _firebaseChatUsers: [],

  _renderInboxList(list) {
    const content = document.getElementById('inboxContent');
    if (!content) return;
    this._inboxList = list;
    if (!list.length) {
      content.innerHTML = '<div style="text-align:center;padding:40px;color:#888">No chats yet<br><span style="font-size:12px">Ladies will message you here</span><br><br><button onclick="ChatManager.openInbox()" style="background:#2196F3;color:#fff;border:none;padding:10px 20px;border-radius:20px;font-weight:700;cursor:pointer">↻ Retry</button></div>';
      return;
    }
    list.sort((a, b) => {
      const ua = Number(a.unread || 0), ub = Number(b.unread || 0);
      if (ub !== ua) return ub - ua;
      return (b.lastTs || 0) - (a.lastTs || 0);
    });
    content.innerHTML = list.map(u => {
      const unread = Number(u.unread || 0);
      const timeStr = u.lastTs ? new Date(u.lastTs).toLocaleDateString([], { month: 'numeric', day: 'numeric' }) + ' ' + new Date(u.lastTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      const badge = unread > 0 ? '<span style="display:flex;align-items:center;justify-content:center;min-width:24px;height:24px;padding:0 6px;background:#F44336;color:#fff;border-radius:12px;font-size:13px;font-weight:800;flex-shrink:0">' + (unread > 99 ? '99+' : unread) + '</span>' : '';
      const newTag = (unread > 0 && !u.everOpened) ? '<span style="background:#2196F3;color:#fff;font-size:10px;padding:2px 7px;border-radius:10px;font-weight:800;margin-right:6px;vertical-align:middle">NEW</span>' : '';
      return '<div onclick="ChatManager.openInboxChatById(\'' + String(_otherId(u)).replace(/\'/g, '') + '\')" style="display:flex;align-items:center;gap:12px;background:#161B22;padding:12px;border-radius:12px;margin-bottom:10px;cursor:pointer">' +
        '<img src="' + getAvatarUrl(u) + '" onerror="this.onerror=null;this.src=\'https://via.placeholder.com/80\'" style="width:55px;height:55px;border-radius:50%;object-fit:cover;border:2px solid ' + (unread > 0 ? '#F44336' : '#2196F3') + '">' +
        '<div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;color:#fff">' + newTag + getDisplayName(u) + ' ♀</b><span style="font-size:11px;color:#8B949E;white-space:nowrap;flex-shrink:0">' + timeStr + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-top:2px"><span style="font-size:12px;color:' + (unread > 0 ? '#fff' : '#8B949E') + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:' + (unread > 0 ? '700' : '400') + '">' + (u.lastMsg ? String(u.lastMsg).replace(/</g, '&lt;') : '📍 ' + (u.city || 'Ruiru')) + '</span>' + badge + '</div></div></div>';
    }).join('');
    try {
      const totalUnread = list.reduce((s, x) => s + Number(x.unread || 0), 0);
      const navBadge = document.getElementById('chatNavBadge');
      if (navBadge) { navBadge.textContent = totalUnread > 0 ? (totalUnread > 99 ? '99+' : totalUnread) : ''; navBadge.style.display = totalUnread > 0 ? 'flex' : 'none'; }
    } catch (e) {}
  },

  openInbox() {
    try { history.pushState({ patanisha: 'inbox' }, ''); } catch (e) {}
    pruneOldChats();
    const old = document.getElementById('chatInboxPopup');
    if (old) old.remove();
    const html = '<div id="chatInboxPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;overflow-y:auto;color:#fff"><div style="display:flex;align-items:center;gap:10px;padding:15px;background:#2196F3;position:sticky;top:0"><button onclick="ChatManager.closeInbox()" style="background:#fff;color:#000;border:none;padding:10px 15px;border-radius:10px;font-weight:700;cursor:pointer">← Back</button><h3 style="flex:1;margin:0;color:#fff">💬 Chats - Ladies</h3><button onclick="ChatManager.openInbox()" style="background:#fff;border:none;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer">↻</button></div><div id="inboxContent" style="padding:15px"></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);

    const talked = getTalkedTo();
    const all = this.getChatUsers();
    const instant = talked.map(t => {
      const u = all.find(x => String(_otherId(x)) === String(_otherId(t))) || {};
      return { id: _otherId(t), name: t.name || u.name || 'User', avatar: u.avatar || t.avatar || 'https://via.placeholder.com/80', city: u.city || '', lastMsg: '', lastTs: t.lastTs || 0 };
    }).slice(0, INBOX_MAX);
    this._renderInboxList(instant);
    loadUnreadCounts(instant).then(updated => ChatManager._renderInboxList(updated));

    const db = getDB();
    if (!db || !myProfile || !_myId()) return;
    db.ref('userInbox/' + _safeFbId(_myId())).once('value').then(s => {
      const fromInbox = [];
      s.forEach(c => {
        const v = c.val() || {};
        if (v.id && String(v.id) !== String(_myId())) fromInbox.push({ id: _otherId(v), name: v.name || 'Lady', avatar: v.avatar || '', lastMsg: v.lastMsg || '', lastTs: v.lastTs || 0 });
      });
      if (!fromInbox.length) return;
      ChatManager._firebaseChatUsers = fromInbox;
      const list = ChatManager._inboxList || [];
      fromInbox.forEach(f => {
        const u = all.find(x => String(_otherId(x)) === String(_otherId(f)));
        if (u) { f.avatar = u.avatar || f.avatar; f.city = u.city || ''; f.name = u.name || f.name; }
        saveTalkedTo({ id: _otherId(f), name: f.name, avatar: f.avatar || '' });
        if (!list.find(x => String(_otherId(x)) === String(_otherId(f)))) list.push(f);
        else {
          const ex = list.find(x => String(_otherId(x)) === String(_otherId(f)));
          ex.lastMsg = f.lastMsg || ex.lastMsg; ex.lastTs = Math.max(ex.lastTs || 0, f.lastTs || 0);
        }
      });
      list.sort((a, b) => (b.lastTs || 0) - (a.lastTs || 0));
      loadUnreadCounts(list.slice(0, INBOX_MAX)).then(updated => ChatManager._renderInboxList(updated));
    }).catch(() => {});
  },

  openInboxChat(idx) { const u = this._inboxList && this._inboxList[idx]; if (u) this.openChat(u); },

  openInboxChatById(id) {
    const list = this._inboxList || [];
    const u = list.find(x => String(_otherId(x)) === String(id)) || this.getChatUsers().find(x => String(_otherId(x)) === String(id));
    if (u) this.openChat(u);
    else _fetchUsersFromFirebase().then(users => {
      const uu = users.find(x => String(_otherId(x)) === String(id));
      if (uu) ChatManager.openChat(uu);
      else if (typeof showToast !== 'undefined') showToast('❌ User not found - reload');
    });
  },

  openChatById(id) {
    const u = this.getChatUsers().find(x => String(_otherId(x)) === String(id));
    if (u) this.openChat(u);
    else _fetchUsersFromFirebase().then(users => {
      const uu = users.find(x => String(_otherId(x)) === String(id));
      if (uu) ChatManager.openChat(uu);
      else if (typeof showToast !== 'undefined') showToast('❌ User not found - reload');
    });
  },

  closeInbox() {
    const el = document.getElementById('chatInboxPopup');
    if (el) el.remove();
    if (typeof showPage === 'function') showPage('home');
  },

  openChatByIndex(idx) { const u = this.getChatUsers()[idx]; if (u) this.openChat(u); },

  currentChatUser: null,
  currentChatId: null,
  _listener: null,
  _listeners: [],
  _msgs: [],

  async openChat(user) {
    try { _listenForIncomingCalls(); } catch (e) {}
    if (!user || !user.id) { if (typeof showToast !== 'undefined') showToast('❌ Could not open chat - reload page'); return; }
    if (typeof myProfile === 'undefined' || !myProfile || !_myId()) { if (typeof showToast !== 'undefined') showToast('❌ Please login / reload - profile not loaded'); return; }

    user.id = _otherId(user); user.displayId = _otherId(user);
    try {
      const all0 = (typeof _allChatIds === 'function') ? _allChatIds(user) : [getChatId(_myId(), _otherId(user))];
      all0.forEach(cid => { try { setLastReadTs(cid); _clearUnread(cid); } catch (e) {} });
    } catch (e) {}

    saveTalkedTo(user);
    if (typeof recordProfileVisit === 'function') { try { recordProfileVisit(user); } catch (e) {} }
    this.currentChatUser = user;

    const ib = document.getElementById('chatInboxPopup');
    if (ib) ib.style.display = 'none';
    try { history.pushState({ patanisha: 'chat', id: user.id }, ''); } catch (e) {}

    const old = document.getElementById('chatPopup');
    if (old) old.remove();

    if (this._listeners && this._listeners.length) {
      try { const db0 = getDB(); if (db0) this._listeners.forEach(L => db0.ref('chats/' + L.cid + '/messages').off('value', L.fn)); } catch (e) {}
      this._listeners = [];
    }
    this.currentChatId = getChatId(_myId(), _otherId(user));

    // FAST OPEN: show cached messages instantly, before block check finishes
    const cached = getCachedMsgs(this.currentChatId);
    this._msgs = cached;

    const emojiBtns = ['😊', '😂', '❤️', '😍', '👋', '🔥', '😘', '🥰', '😉', '👍', '🙏', '💋', '😢', '😎', '🎉', '💖', '🌹', '😇', '🤗', '😜']
      .map(e => '<button onclick="ChatManager.insertEmoji(\'' + e + '\')" style="background:none;border:none;font-size:26px;cursor:pointer;padding:4px">' + e + '</button>').join('');

    const blocked = await isBlocked(_otherId(user));
    const blockedBy = await isBlockedByOther(_otherId(user));

    const html = '<div id="chatPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;display:flex;flex-direction:column;color:#fff;height:100dvh">' +
      '<div style="display:flex;align-items:center;gap:6px;padding:8px;background:#2196F3;flex-shrink:0;width:100%;box-sizing:border-box;overflow:hidden">' +
      '<button onclick="ChatManager.closeChat()" style="background:#fff;color:#000;border:none;padding:8px 10px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap;flex:0 0 auto">← Back</button>' +
      '<img src="' + getAvatarUrl(user) + '" onerror="this.onerror=null;this.src=\'https://via.placeholder.com/80\'" style="width:42px;height:42px;min-width:42px;border-radius:50%;object-fit:cover;border:2px solid #fff;flex:0 0 42px;background:#fff">' +
      '<div style="flex:1 1 auto;min-width:0;line-height:1.25">' +
      '<b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;font-size:15px">' + getDisplayName(user).replace(/</g, '&lt;') + '</b>' +
      '<div style="font-size:11px;color:#E3F2FD;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">● Online • 1st msg FREE • Then 10 coins/msg</div>' +
      '<div id="chatHeaderCoins" style="font-size:12px;color:#FFD700;font-weight:800;white-space:nowrap">🪙 ' + (myProfile ? myProfile.coins || 0 : 0) + '</div></div>' +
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
    const inp = document.getElementById('chatInput');
    if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') ChatManager.sendChatMessage(); });
  },

  markChatAsRead() {
    try {
      const db = getDB();
      if (!db || !this.currentChatId) return;
      const all = (this.currentChatUser && typeof _allChatIds === 'function') ? _allChatIds(this.currentChatUser) : [this.currentChatId];
      all.forEach(cid => { try { db.ref('chats/' + cid + '/meta').update({ readByMale: Date.now(), readByMaleTs: Date.now() }).catch(() => {}); } catch (e) {} });
    } catch (e) {}
  },

  _chatProtected: false,
  enableChatProtection() {
    const box = document.getElementById('chatPopup');
    if (box) { box.style.webkitTouchCallout = 'none'; box.style.userSelect = 'none'; box.style.webkitUserSelect = 'none'; }
    if (this._chatProtected) return;
    this._chatProtected = true;
    document.addEventListener('contextmenu', e => { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
    document.addEventListener('copy', e => { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
    document.addEventListener('cut', e => { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
    document.addEventListener('dragstart', e => { if (document.getElementById('chatPopup')) e.preventDefault(); }, true);
  },

  toggleEmojiPanel() { const p = document.getElementById('emojiPanel'); if (!p) return; p.style.display = (p.style.display === 'none' || !p.style.display) ? 'flex' : 'none'; },
  closeEmojiPanel() { const p = document.getElementById('emojiPanel'); if (p) p.style.display = 'none'; },
  insertEmoji(e) { const inp = document.getElementById('chatInput'); if (inp) { inp.value += e; inp.focus(); } },

  startListening() {
    const cached = this.currentChatId ? getCachedMsgs(this.currentChatId) : [];
    this._msgs = cached;
    this.renderMessages(cached);
    const db = getDB();
    if (!db || !this.currentChatId) return;

    // Listen to ALL rooms, not just one
    const allIds = (typeof _allChatIds === 'function' && this.currentChatUser) ? _allChatIds(this.currentChatUser) : [this.currentChatId];
    if (allIds.indexOf(this.currentChatId) < 0) allIds.unshift(this.currentChatId);
    const self = this;
    this._listeners = [];

    allIds.forEach(cid => {
      const fn = snap => {
        const msgs = [];
        snap.forEach(c => { const v = c.val() || {}; v._key = c.key; msgs.push(v); });
        const pending = (self._msgs || []).filter(m => m && (m.status === 'sending' || m.status === 'failed') && m._tempId && !msgs.find(s => s.ts === m.ts && String(s.fromId) === String(m.fromId)));
        const all = [].concat(msgs, pending);
        const seen = {}, dedup = [];
        all.forEach(m => {
          const k = m._key || ('ts_' + (m.ts || 0) + '_' + (m.fromId || '') + '_' + (m.text || '') + '_' + (m.type || ''));
          if (!seen[k]) { seen[k] = 1; dedup.push(m); }
        });
        dedup.sort((a, b) => (a.ts || 0) - (b.ts || 0));
        self._msgs = dedup.slice(-30);
        saveCachedMsgs(self.currentChatId, self._msgs);
        self.renderMessages(self._msgs);
      };
      try {
        db.ref('chats/' + cid + '/messages').limitToLast(30).on('value', fn);
        self._listeners.push({ cid, fn });
      } catch (e) { console.log(e); }
    });
  },

  renderMessages(msgs) {
    const box = document.getElementById('chatMessages');
    if (!box) return;
    if (!msgs || msgs.length === 0) {
      box.innerHTML = '<div style="text-align:center;color:#8B949E;padding:30px">Say Hi to ' + getDisplayName(this.currentChatUser) + ' 👋<br><span style="font-size:12px">1st message FREE, then 10 coins</span></div>';
      return;
    }
    const seenCallMsg = new Set();
    msgs = (msgs || []).filter(m => {
      if (m && m.type === 'call-event' && m.callId) {
        const ck = m.callId + '_' + (m.callStatus || m.status || '');
        if (seenCallMsg.has(ck)) return false;
        seenCallMsg.add(ck);
      }
      return true;
    });

    box.innerHTML = msgs.map(function (m) {
      if (m.type === 'missed' || m.type === 'call-event') {
        const st = m.callStatus || m.status || 'missed';
        const bg = st === 'rejected' ? '#D32F2F' : st === 'insufficient' ? '#FF8C00' : st === 'ended' ? '#25D366' : st === 'held' ? '#FF9800' : '#333';
        const icon = st === 'rejected' ? '📵' : st === 'insufficient' ? '⚠️' : st === 'ended' ? '✅' : st === 'held' ? '⏳' : '📞';
        const caller = m.callerId || m.fromId;
        const isMyCall = (String(caller) === String(_myId()) || String(caller) === String(_myRawId()));
        const otherName = getDisplayName(this.currentChatUser);
        const typeLabel = (m.callType === 'video' || m.type === 'video') ? 'Video' : 'Voice';
        let displayText = String(m.text || 'Call event');
        if (st === 'missed') displayText = isMyCall ? 'You called ' + otherName + ' • No answer' : 'Missed ' + typeLabel + ' call from ' + otherName;
        else if (st === 'rejected') displayText = isMyCall ? otherName + ' declined your ' + typeLabel + ' call' : 'You declined ' + typeLabel + ' call from ' + otherName;
        else if (st === 'cancelled') displayText = isMyCall ? 'You called ' + otherName + ' • No answer' : 'Missed ' + typeLabel + ' call from ' + otherName;
        return '<div style="text-align:center;margin:10px 0"><span style="display:inline-block;background:' + bg + ';color:#fff;padding:8px 14px;border-radius:20px;font-size:13px">' + icon + ' ' + displayText.replace(/</g, '&lt;') + '<div style="font-size:10px;color:#eee;margin-top:2px">' + (m.time || '') + '</div></span></div>';
      }

      const mine = (String(m.fromId) === String(_myId()) || String(m.fromId) === String(_myRawId()));
      const mediaHtml = _mediaHtml(m, mine);
      let inner = mediaHtml ? mediaHtml : (m.type === 'voice' ? '<audio controls controlsList="nodownload noplaybackrate" src="' + m.audio + '" style="max-width:200px"></audio>' : String(m.text || '').replace(/</g, '&lt;'));
      if (m.giftCoins) inner += '<div style="background:#FFD700;color:#000;padding:10px;border-radius:12px;text-align:center;margin-top:8px;font-weight:800;font-size:15px">🎁 Gift sent • She got +' + m.giftCoins + ' coins</div>';
      if (m.status === 'sending') inner += '<div style="font-size:11px;color:#FFD700;margin-top:4px">⏳ Sending...</div>';
      if (m.status === 'failed') inner += '<div style="font-size:11px;color:#F44336;margin-top:4px">❌ Failed - tap Send again</div>';
      if (mine && (m.type === 'photo' || m.type === 'video' || m.type === 'videoMsg')) {
        inner += '<div style="font-size:11px;color:#FFD700;margin-top:4px">Sent • -' + (m.type === 'photo' ? PHOTO_SEND_COST_MALE : VIDEO_SEND_COST_MALE) + ' coins</div>';
      }
      if (!mine && m.lockedForMale && (m.type === 'photo' || m.type === 'video' || m.type === 'videoMsg')) {
        inner += '<div style="font-size:11px;color:#aaa;margin-top:4px">Locked - pay ' + (m.type === 'photo' ? PHOTO_VIEW_COST : VIDEO_VIEW_COST) + ' to view</div>';
      }

      let tickHtml = '';
      if (mine) {
        if (m.status === 'read') tickHtml = '<span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#111;color:#FFD700;font-size:13px;font-weight:900;margin-right:6px;flex-shrink:0">✔</span>';
        else if (m.status === 'delivered') tickHtml = '<span style="color:#888;font-size:13px;font-weight:900;margin-right:6px">✓✓</span>';
        else tickHtml = '<span style="color:#888;font-size:13px;margin-right:6px">✓</span>';
      }

      return '<div style="display:flex;align-items:flex-end;gap:6px;justify-content:' + (mine ? 'flex-end' : 'flex-start') + ';margin:8px 0">' +
        (mine ? tickHtml : '<img src="' + getAvatarUrl(this.currentChatUser) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">') +
        '<span style="display:inline-block;background:' + (mine ? '#2196F3' : '#161B22') + ';color:#fff;padding:10px 14px;border-radius:15px;max-width:75%;box-shadow:0 1px 3px rgba(0,0,0,0.1);text-align:left;user-select:none">' + inner + '<div style="font-size:10px;color:#aaa;margin-top:3px">' + (m.time || '') + '</div></span>' +
        (mine ? '<img src="' + getAvatarUrl(myProfile) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">' : '') +
        '</div>';
    }.bind(this)).join('');
    box.scrollTop = box.scrollHeight;
  },

  renderChat() { if (this._msgs) this.renderMessages(this._msgs); },

  closeChat() {
    if (this._listeners && this._listeners.length) {
      try { const db0 = getDB(); if (db0) this._listeners.forEach(L => db0.ref('chats/' + L.cid + '/messages').off('value', L.fn)); } catch (e) {}
      this._listeners = [];
    }
    const el = document.getElementById('chatPopup');
    if (el) el.remove();
    const ib = document.getElementById('chatInboxPopup');
    if (ib) { ib.style.display = ''; return; }
    if (window.ChatManager) window.ChatManager.openInbox();
  },

  async sendChatMessage() {
    const ep = document.getElementById('emojiPanel');
    if (ep) ep.style.display = 'none';
    const inp = document.getElementById('chatInput');
    if (!inp || !this.currentChatUser) return;
    const msg = inp.value;
    if (!msg.trim()) return;
    const ok = await this.sendMessage(this.currentChatUser, msg);
    if (ok) inp.value = '';
  },

  // TEXT - the main stuck fix: sending -> await writeAll -> sent OR remove + refund
  async sendMessage(toUser, message) {
    if (!message || !message.trim()) return false;
    let to = (typeof toUser === 'string') ? { name: toUser, id: toUser } : toUser;
    to.id = _otherId(to); to.displayId = _otherId(to);
    saveTalkedTo(to);
    const db = getDB();
    if (!db) { showToast('Firebase not loaded - reload page'); return false; }

    const isFirst = !hasSentBefore(_otherId(to));
    const cost = isFirst ? 0 : CHAT_COST;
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

    const chatId = getChatId(_myId(), _otherId(to));
    const newMsg = {
      fromId: _myId(), from: myProfile.name, toId: _otherId(to), to: to.name,
      text: message, type: 'text', time: new Date().toLocaleTimeString(), ts: Date.now(),
      status: 'sending', cost,
      _tempId: 'tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2)
    };
    this._msgs = [...(this._msgs || []), newMsg];
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    if (cost === 0 && typeof showToast !== 'undefined') showToast('✅ 1st message FREE - next messages 10 coins');

    try {
      const key = await writeAll(to, Object.assign({}, newMsg, { status: 'sent' }));
      newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId;
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(m => m !== newMsg);
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      if (cost > 0) { try { refundCoins(cost, 'Refund - send failed'); } catch (err) {} }
      if (typeof showToast !== 'undefined') showToast('❌ Send failed - check internet / Firebase rules. Try again');
      return false;
    }
  },

  loadChat() { return { messages: this._msgs || [], msgCount: (this._msgs || []).length }; },

  startVoiceCall(user) { try { _listenForIncomingCalls(); } catch (e) {} return _startRealCall(user, 'voice'); },
  startVideoCall(user) { try { _listenForIncomingCalls(); } catch (e) {} return _startRealCall(user, 'video'); },

  async acceptCall() {
    if ((myProfile.coins || 0) < 50) {
      if (typeof showToast !== 'undefined') showToast('⚠️ Insufficient coins! Need at least 50 coins to answer.');
      const db = _callDB();
      if (_currentCallId && db) {
        try {
          await db.ref('calls/' + _currentCallId + '/status').set('ended');
          await db.ref('calls/' + _currentCallId + '/rejectReason').set('insufficient_coins');
          const c = await db.ref('calls/' + _currentCallId).once('value');
          const cv = c.val() || {};
          window._activeCallIdForEvent = _currentCallId;
          if (typeof recordCallEvent === 'function') recordCallEvent({ id: cv.from, name: cv.fromName, avatar: cv.fromAvatar }, cv.type || _currentCallType || 'voice', 'insufficient', 0, cv.from);
        } catch (e) {}
      }
      _cleanupCall();
      if (typeof openRecharge === 'function') openRecharge();
      return;
    }
    _stopRingtone(); _callAnswered = true; _callConnected = false;
    const db = _callDB();
    if (!db || !_currentCallId) return;
    const st = document.getElementById('callStatusText');
    if (st) st.textContent = 'Connecting...';
    try { _localStream = await navigator.mediaDevices.getUserMedia(_hdConstraints(_currentCallType)); }
    catch (e) { if (typeof showToast !== 'undefined') showToast('Allow Mic/Camera'); this.endCall(); return; }
    if (_currentCallType === 'video') {
      const lv = document.getElementById('localVideo');
      if (lv) { lv.srcObject = _localStream; lv.style.display = 'block'; }
    }
    const snap = await db.ref('calls/' + _currentCallId).once('value');
    const call = snap.val();
    if (!call) return;
    if (!_currentCallOther && call) _currentCallOther = { id: call.from, name: call.fromName || '', avatar: call.fromAvatar || '' };
    try { await db.ref('calls/' + _currentCallId + '/status').set('connected'); } catch (e) {}
    _peerConn = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    _localStream.getTracks().forEach(t => _peerConn.addTrack(t, _localStream));
    _applyHDBitrate();
    _peerConn.ontrack = e => {
      _stopRingtone(); _callConnected = true;
      const rv = document.getElementById('remoteVideo'); if (rv) { rv.srcObject = e.streams[0]; rv.style.display = 'block'; }
      const s = document.getElementById('callStatusText'); if (s) s.textContent = '✅ Connected';
      _startCallBilling();
    };
    _peerConn.onicecandidate = e => { if (e.candidate) db.ref('calls/' + _currentCallId + '/calleeCandidates').push(e.candidate.toJSON()); };
    await _peerConn.setRemoteDescription(new RTCSessionDescription(call.offer));
    const answer = await _peerConn.createAnswer();
    await _peerConn.setLocalDescription(answer);
    await db.ref('calls/' + _currentCallId + '/answer').set({ type: answer.type, sdp: answer.sdp });
    const s2 = document.getElementById('callStatusText'); if (s2) s2.textContent = '✅ Connected';
    _startCallBilling();
    _attachCallStatusListener(_currentCallOther, _currentCallType);
    db.ref('calls/' + _currentCallId + '/callerCandidates').on('child_added', s => {
      if (_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(s.val())).catch(() => {});
    });
  },

  async endCall() {
    try {
      const db = _callDB();
      if (_currentCallId && db) {
        const callIdToEnd = _currentCallId;
        const snap = await db.ref('calls/' + callIdToEnd).once('value');
        const call = snap.val() || {};
        const otherUser = _currentCallOther || ChatManager.currentChatUser || { id: String(call.from) === String(_myId()) ? call.to : call.from, name: String(call.from) === String(_myId()) ? '' : call.fromName, avatar: call.fromAvatar || '' };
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
    document.querySelectorAll('#callScreen').forEach(el => { el.style.display = 'none'; el.remove(); });
    if (typeof showToast !== 'undefined') showToast('Call ended');
  },

  toggleMute() {
    if (!_localStream) return;
    _isMuted = !_isMuted;
    _localStream.getAudioTracks().forEach(t => { t.enabled = !_isMuted; });
    if (typeof showToast !== 'undefined') showToast(_isMuted ? 'Muted 🔇' : 'Unmuted 🎤');
  },

  showCallScreen(user, status) { _showCallUI(user, status, false); },
  openGallery(userName) { const i = document.getElementById('photoGalleryInput_' + userName); if (i) { i.value = ''; i.click(); } },
  openCamera(userName) { const i = document.getElementById('photoCameraInput_' + userName); if (i) { i.value = ''; i.click(); } },
  openVideoPicker(userName) { const i = document.getElementById('videoGalleryInput_' + userName); if (i) { i.value = ''; i.click(); } },

  handlePhotoSelected(file, userName) {
    if (!file) return;
    if (!file.type.startsWith('image/')) { showToast('Please select a photo.'); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let maxW = 1000, maxH = 1000, w = img.width, h = img.height;
        if (w > maxW) { h = h * (maxW / w); w = maxW; }
        if (h > maxH) { w = w * (maxH / h); h = maxH; }
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        this.sendPhoto(this.currentChatUser, c.toDataURL('image/jpeg', 0.7));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  },

  // Video: small -> send direct, big -> autocrop to 360p / 10s / <2MB
  handleVideoSelected(file, userName) {
    if (!file) return;
    if (!file.type.startsWith('video/')) { showToast('Please select a video.'); return; }
    const self = this;
    if (file.size <= 3 * 1024 * 1024) {
      const r = new FileReader();
      r.onload = e => self.sendVideo(self.currentChatUser, e.target.result);
      r.readAsDataURL(file);
      return;
    }
    showToast('⏳ Autocropping large video (' + (file.size / 1024 / 1024).toFixed(1) + 'MB)...');
    autoCropVideo(file).then(cropped => {
      if (!cropped) { showToast('❌ Could not compress - record 10 sec max'); return; }
      showToast('✅ Video cropped - sending...');
      self.sendVideo(self.currentChatUser, cropped);
    });
  },

  async sendPhoto(toUser, photoData) {
    if (!myProfile) return false;
    toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser);
    saveTalkedTo(toUser);
    const db = getDB();
    if (!db) { showToast('Firebase not loaded - reload'); return false; }
    const chatId = getChatId(_myId(), _otherId(toUser));
    if ((myProfile.coins || 0) < PHOTO_SEND_COST_MALE) { showToast('⚠️ Not enough coins - need 20 to send photo.'); if (typeof openRecharge === 'function') openRecharge(); return false; }
    if (!deductCoins(PHOTO_SEND_COST_MALE, 'Photo to ' + toUser.name, toUser)) return false;
    try { await createPendingEarning(toUser, PHOTO_SEND_COST_MALE, 'Photo'); } catch (e) {}
    const newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'photo', photo: photoData, text: '📷 Photo', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost: PHOTO_SEND_COST_MALE, lockedForMale: true, _tempId: 'tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2) };
    this._msgs = [...(this._msgs || []), newMsg];
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    try {
      const key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
      newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId;
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      try { markSent(_otherId(toUser)); } catch (e) {}
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(m => m !== newMsg);
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      try { refundCoins(PHOTO_SEND_COST_MALE, 'Refund - photo failed'); } catch (err) {}
      showToast('❌ Photo failed - check internet / Firebase rules');
      return false;
    }
  },

  async sendVideo(toUser, videoData) {
    if (!myProfile) return false;
    toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser);
    saveTalkedTo(toUser);
    const db = getDB();
    if (!db) { showToast('Firebase not loaded - reload'); return false; }
    const chatId = getChatId(_myId(), _otherId(toUser));
    if (videoData && videoData.length * 0.75 > 5 * 1024 * 1024) { showToast('❌ Video too big - max 5MB'); return false; }
    if ((myProfile.coins || 0) < VIDEO_SEND_COST_MALE) { showToast('⚠️ Not enough coins - need 30 to send video.'); if (typeof openRecharge === 'function') openRecharge(); return false; }
    if (!deductCoins(VIDEO_SEND_COST_MALE, 'Video to ' + toUser.name, toUser)) return false;
    try { await createPendingEarning(toUser, VIDEO_SEND_COST_MALE, 'Video'); } catch (e) {}
    const newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'video', video: videoData, text: '🎬 Video', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost: VIDEO_SEND_COST_MALE, lockedForMale: true, _tempId: 'tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2) };
    this._msgs = [...(this._msgs || []), newMsg];
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    try {
      const key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
      newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId;
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(m => m !== newMsg);
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      try { refundCoins(VIDEO_SEND_COST_MALE, 'Refund - video failed'); } catch (err) {}
      showToast('❌ Video failed - try shorter video (<5MB)');
      return false;
    }
  },

  // ---------- Voice ----------
  mediaRecorder: null,
  audioChunks: [],
  recordingUser: null,
  _recTimer: null,

  startVoiceMessage(userName) {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') { this.stopVoiceMessage(); return true; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { showToast('Voice recording not supported'); return false; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      this.audioChunks = []; this.recordingUser = userName;
      let mime = 'audio/webm;codecs=opus';
      try { if (!MediaRecorder.isTypeSupported(mime)) mime = 'audio/webm'; } catch (e) { mime = ''; }
      try { this.mediaRecorder = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32000 }) : new MediaRecorder(stream); }
      catch (e) { this.mediaRecorder = new MediaRecorder(stream); }
      const self = this;
      this.mediaRecorder.ondataavailable = e => { if (e.data.size > 0) self.audioChunks.push(e.data); };
      this.mediaRecorder.onstop = () => {
        const b = new Blob(self.audioChunks, { type: self.mediaRecorder.mimeType || 'audio/webm' });
        stream.getTracks().forEach(t => t.stop());
        self.finishVoiceMessage(userName, b);
      };
      this.mediaRecorder.start(250);
      const old = document.getElementById('voiceRecBar'); if (old) old.remove();
      const bar = document.createElement('div');
      bar.id = 'voiceRecBar';
      bar.style.cssText = 'position:fixed;bottom:110px;left:12px;right:12px;background:#D32F2F;color:#fff;padding:14px;border-radius:16px;z-index:999999;display:flex;align-items:center;gap:10px;justify-content:space-between';
      bar.innerHTML = '<span>🔴 <b>Recording...</b> <span id="voiceRecTime">0:00 / 1:00</span></span><button onclick="ChatManager.stopVoiceMessage()" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:20px;font-weight:800;cursor:pointer">✅ Send</button><button onclick="ChatManager.cancelVoiceMessage()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:700;cursor:pointer">✕ Cancel</button>';
      document.body.appendChild(bar);
      let sec = 0;
      this._recTimer = setInterval(() => {
        sec++;
        const el = document.getElementById('voiceRecTime');
        if (el) el.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') + ' / 1:00';
        if (sec >= 60) { showToast('⏱️ Max 1 minute - sending...'); self.stopVoiceMessage(); }
      }, 1000);
    }).catch(() => showToast('Microphone permission required'));
    return true;
  },

  stopVoiceMessage() {
    if (this._recTimer) clearInterval(this._recTimer);
    this._recTimer = null;
    const bar = document.getElementById('voiceRecBar'); if (bar) bar.remove();
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') this.mediaRecorder.stop();
  },

  cancelVoiceMessage() {
    if (this._recTimer) clearInterval(this._recTimer);
    this._recTimer = null;
    const bar = document.getElementById('voiceRecBar'); if (bar) bar.remove();
    this.audioChunks = [];
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.onstop = null;
      try { this.mediaRecorder.stop(); } catch (e) {}
      try { this.mediaRecorder.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    }
    showToast('Voice cancelled');
  },

  finishVoiceMessage(userName, audioBlob) {
    if (!audioBlob || audioBlob.size === 0) { showToast('No voice recording captured.'); return; }
    if (audioBlob.size > 800 * 1024) { showToast('❌ Voice too big - record shorter (max 1 min)'); return; }
    const reader = new FileReader();
    reader.onload = e => this.sendVoiceMessage(this.currentChatUser, e.target.result);
    reader.readAsDataURL(audioBlob);
  },

  async sendVoiceMessage(toUser, audioData) {
    if (typeof myProfile === 'undefined' || !myProfile) return false;
    toUser.id```js
    toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser);
    const isFirst = !hasSentBefore(_otherId(toUser));
    const cost = isFirst ? 0 : CHAT_COST;
    if (cost > 0) {
      if ((myProfile.coins || 0) < cost) { showToast('⚠️ Not enough coins - Top up (10 coins)'); return false; }
      if (!deductCoins(cost, 'Voice to ' + toUser.name, toUser)) return false;
      try { await createPendingEarning(toUser, cost, 'Voice'); } catch (e) {}
    } else { try { markSent(_otherId(toUser)); } catch (e) {} }
    saveTalkedTo(toUser);
    const chatId = getChatId(_myId(), _otherId(toUser));
    const newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'voice', audio: audioData, text: '🎤 Voice', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost, _tempId: 'voice_' + Date.now() };
    this._msgs = [...(this._msgs || []), newMsg];
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    try {
      const key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
      newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId;
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(m => m !== newMsg);
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      if (cost > 0) { try { refundCoins(cost, 'Refund - voice failed'); } catch (err) {} }
      showToast('❌ Voice failed - try again');
      return false;
    }
  },

  // ---------- Gifts ----------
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

  openGiftPanel(user) {
    const giftId = 'giftPanelPopup';
    if (document.getElementById(giftId)) document.getElementById(giftId).remove();
    const giftBtns = this.giftList.map((g, i) => {
      return '<button onclick="ChatManager.selectGift(' + i + ',\'' + giftId + '\')" style="background:#21262D;color:#fff;border:1px solid #30363D;border-radius:18px;min-height:140px;cursor:pointer;padding:8px 5px"><div style="font-size:50px">' + g.icon + '</div><div style="font-size:14px;font-weight:600;color:#F59E0B">' + g.coins + ' coins</div><div style="margin-top:5px;font-size:14px">' + g.name + '</div></button>';
    }).join('');
    const html = '<div id="' + giftId + '" style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:650px;max-height:90vh;background:#161B22;color:#fff;border-radius:25px 25px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:18px 20px 12px;display:flex;align-items:center;justify-content:space-between"><div style="font-size:22px;font-weight:800">Send Gift 🎁 - You pay</div><button onclick="document.getElementById(\'' + giftId + '\').remove()" style="width:40px;height:40px;border:none;border-radius:50%;background:#21262D;color:#fff;font-size:25px;cursor:pointer">×</button></div><div style="flex:1;overflow-y:auto;padding:0 12px 20px"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">' + giftBtns + '</div></div><div style="padding:12px 20px;border-top:1px solid #30363D;color:#8B949E;font-size:13px;text-align:center">Sending gift to <strong style="color:#fff">' + getDisplayName(user) + '</strong> • Balance: ' + (myProfile ? myProfile.coins || 0 : 0) + ' coins</div></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
  },

  selectGift(index, giftPanelId) { const g = this.giftList[index]; if (!g) return; this.sendGift(g, this.currentChatUser, giftPanelId); },

  async sendGift(gift, toUser, giftPanelId) {
    if (typeof myProfile === 'undefined' || !myProfile) return false;
    toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser);
    if ((myProfile.coins || 0) < gift.coins) { showToast('⚠️ Not enough coins for ' + gift.name + ' (' + gift.coins + ' coins)'); return false; }
    saveTalkedTo(toUser);
    const db = getDB();
    if (!db) { showToast('Firebase not loaded - reload'); return false; }
    const chatId = getChatId(_myId(), _otherId(toUser));
    if (!deductCoins(gift.coins, 'Gift ' + gift.name + ' to ' + toUser.name, toUser)) return false;
    try { await createPendingEarning(toUser, gift.coins, 'Gift ' + gift.name); } catch (e) {}
    const newMsg = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, text: gift.icon + ' Sent ' + gift.name + ' gift (' + gift.coins + ' coins)', type: 'text', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sending', cost: gift.coins, giftName: gift.name, giftCoins: gift.coins, giftIcon: gift.icon, _tempId: 'gift_' + Date.now() };
    this._msgs = [...(this._msgs || []), newMsg];
    saveCachedMsgs(chatId, this._msgs);
    this.renderMessages(this._msgs);
    try {
      const key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
      newMsg.status = 'sent'; newMsg._key = key; delete newMsg._tempId;
      saveCachedMsgs(chatId, this._msgs);
      this.renderMessages(this._msgs);
      if (document.getElementById(giftPanelId)) document.getElementById(giftPanelId).remove();
      showToast('🎁 Gift sent - ' + gift.coins + ' coins');
      return true;
    } catch (e) {
      this._msgs = this._msgs.filter(m => m !== newMsg);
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

setTimeout(function () { _callListening = false; try { _listenForIncomingCalls(); } catch (e) {} }, 1000);
setTimeout(function () { if (!_callListening) { try { _listenForIncomingCalls(); } catch (e) {} } }, 4000);
setTimeout(function () { try { _startGlobalCallWatcher(); } catch (e) {} }, 1000);
try { setTimeout(function () { if (typeof checkMissedCalls === 'function') checkMissedCalls(); }, 2000); } catch (e) {}
try { setTimeout(function () { if (typeof _listenGlobalNotifs === 'function') _listenGlobalNotifs(); }, 1500); } catch (e) {}
try { setTimeout(function () { if (typeof _listenForNewMessages === 'function') _listenForNewMessages(); }, 1200); } catch (e) {}
try { setTimeout(function () { checkExpiredPendingsOnLoad(); }, 2000); } catch (e) {}
try { setTimeout(function () { if (typeof pruneMaleUsage === 'function') pruneMaleUsage(); }, 2000); } catch (e) {}
try { setTimeout(function () { if (typeof _fetchUsersFromFirebase === 'function') _fetchUsersFromFirebase(); }, 800); } catch (e) {}
setInterval(function () { try { checkExpiredPendingsOnLoad(); } catch (e) {} }, 60000);
setInterval(function () {
  try {
    if (document.getElementById('callScreen')) return;
    const db = getDB(); if (!db || !_myId()) return;
    db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(s => {
      s.forEach(c => {
        const call = c.val() || {};
        const myIds = [_myId(), _myRawId(), myProfile.displayId].filter(Boolean);
        const toIds = [call.to, call.toDisplayId].filter(Boolean);
        if (toIds.some(x => myIds.indexOf(x) >= 0)) {
          if (typeof _handleIncomingCall === 'function') _handleIncomingCall(c);
          else if (typeof _showGlobalIncomingCall === 'function') _showGlobalIncomingCall(call, c.key);
        }
      });
    }).catch(() => {});
  } catch (e) {}
}, 5000);

// ---------- Back button ----------
(function () {
  let _handlingBack = false;
  function closeTopPopups() {
    let closed = false;
    ['giftPanelPopup', 'missedPopup', 'usagePopup', 'voiceRecBar', 'globalTopPopup'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.remove(); closed = true; }
    });
    const ep = document.getElementById('emojiPanel');
    if (ep && ep.style.display !== 'none') { ep.style.display = 'none'; closed = true; }
    return closed;
  }
  try { history.pushState({ patanisha: 'home' }, ''); } catch (e) {}
  window.addEventListener('popstate', function () {
    if (_handlingBack) return;
    _handlingBack = true;
    setTimeout(() => { _handlingBack = false; }, 100);
    if (closeTopPopups()) { try { history.pushState({ patanisha: 'stay' }, ''); } catch (e) {} return; }
    const call = document.getElementById('callScreen');
    if (call) { try { if (window.ChatManager) window.ChatManager.endCall(); } catch (e) { call.remove(); } try { history.pushState({ patanisha: 'stay' }, ''); } catch (e) {} return; }
    const chat = document.getElementById('chatPopup');
    if (chat) { try { if (window.ChatManager) window.ChatManager.closeChat(); } catch (e) { chat.remove(); } return; }
    const inbox = document.getElementById('chatInboxPopup');
    if (inbox) { inbox.remove(); if (typeof showPage === 'function') showPage('home'); try { history.pushState({ patanisha: 'home' }, ''); } catch (e) {} return; }
    if (typeof showPage === 'function') showPage('home');
    try { history.pushState({ patanisha: 'home' }, ''); } catch (e) {}
  });
})();
