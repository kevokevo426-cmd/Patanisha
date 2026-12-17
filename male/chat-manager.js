// male/chat-manager.js v1061 - SHORT, guaranteed to parse. No split.
function getDB(){ return window.PatanishaDB || null; }
function getChatId(a,b){ return [String(a),String(b)].sort().join('_'); }
function getDisplayName(u){ return (u && (u.name || u.displayName)) || 'User'; }
function getAvatarUrl(u){ return (u && (u.avatar || u.photoURL || u.photo)) || 'https://via.placeholder.com/80'; }
function _safeFbId(id){ return String(id||'').replace(/[.$#\[\]\/]/g,'_'); }
function _normId(id){ return String(id||'').trim(); }
function _myId(){ return _normId((typeof myProfile!=='undefined' && myProfile && (myProfile.displayId || myProfile.id || myProfile.userId)) || ''); }
function _myRawId(){ return _normId((typeof myProfile!=='undefined' && myProfile && (myProfile.id || myProfile.displayId)) || ''); }
function _otherId(u){ return _normId(typeof u==='string' ? u : (u && (u.displayId || u.id || u.userId) || '')); }
function _canonical(toUser){ return getChatId(_myId(), _otherId(toUser)); }
function _allChatIds(toUser){ return [_canonical(toUser)]; }
async function writeAll(toUser, msg){
  var db = getDB(); if (!db) throw new Error('Firebase not loaded');
  var cid = _canonical(toUser);
  var ref = db.ref('chats/' + cid + '/messages').push();
  await ref.set(msg);
  _bumpUnread(cid, toUser, msg.text || 'Message');
  return ref.key;
}
function saveMyProfileMale(){
  if (typeof myProfile==='undefined' || !myProfile) return;
  myProfile.gender = 'Male';
  try{ localStorage.setItem('patanisha_myProfile_male', JSON.stringify(myProfile)); }catch(e){}
  try{ localStorage.setItem('patanisha_myProfile', JSON.stringify(myProfile)); }catch(e){}
}
function saveTalkedTo(o){
  if (!myProfile || !_myId() || !o || !o.id) return;
  try{
    var k = 'patanisha_talkedTo_' + _myId();
    var a = JSON.parse(localStorage.getItem(k) || '[]');
    var ex = a.find(function(x){ return String(_otherId(x)) === String(_otherId(o)); });
    if (ex){ ex.name = o.name; ex.avatar = o.avatar || ex.avatar; ex.lastTs = Date.now(); }
    else a.unshift({ id: _otherId(o), name: o.name, avatar: o.avatar || '', lastTs: Date.now() });
    localStorage.setItem(k, JSON.stringify(a.slice(0,100)));
  }catch(e){}
}
function getTalkedTo(){ if (!myProfile || !_myId()) return []; try{ return JSON.parse(localStorage.getItem('patanisha_talkedTo_' + _myId()) || '[]'); }catch(e){ return []; } }
function getCachedMsgs(id){ try{ return JSON.parse(localStorage.getItem('patanisha_msgs_' + id) || '[]'); }catch(e){ return []; } }
function saveCachedMsgs(id, msgs){
  try{
    var c = (msgs||[]).slice(-30).map(function(m){
      if (m && (m.type==='video' || m.type==='videoMsg') && m.video && String(m.video).length > 2000) return Object.assign({}, m, { video:'' });
      if (m && m.type==='voice' && m.audio && String(m.audio).length > 2000) return Object.assign({}, m, { audio:'' });
      return m;
    });
    localStorage.setItem('patanisha_msgs_' + id, JSON.stringify(c));
  }catch(e){}
}
var CHAT_COST = 10, VOICE_MSG_COST = 30, ESCROW_MS = 3600000;
var PHOTO_VIEW_COST = 10, VIDEO_VIEW_COST = 30, PHOTO_SEND_COST_MALE = 10, VIDEO_SEND_COST_MALE = 20, INBOX_MAX = 20;
function hasSentBefore(o){ if (getCachedMsgs(getChatId(_myId(), o)).length > 0) return true; try{ return localStorage.getItem('patanisha_firstMsg_' + _myId() + '_' + o) === '1'; }catch(e){ return false; } }
function markSent(o){ try{ localStorage.setItem('patanisha_firstMsg_' + _myId() + '_' + o, '1'); }catch(e){} }
function _syncCoins(){
  var el = document.getElementById('meCoins'); if (el) el.innerText = myProfile.coins;
  var hc = document.getElementById('chatHeaderCoins'); if (hc) hc.textContent = '🪙 ' + (myProfile.coins || 0);
  if (typeof syncTopCoins === 'function') syncTopCoins();
}
function deductCoins(a, reason, toUser){
  if (!myProfile) return false; myProfile.coins = myProfile.coins || 0;
  if (myProfile.coins < a) return false;
  myProfile.coins -= a;
  if (!myProfile.usage) myProfile.usage = [];
  myProfile.usage.unshift({ coins: a, reason: reason || 'Chat', to: toUser ? toUser.name : '', date: new Date().toLocaleString(), ts: Date.now() });
  myProfile.usage = myProfile.usage.slice(0,20);
  saveMyProfileMale();
  try{ var db = getDB(); if (db && _myId()) db.ref('users/' + _safeFbId(_myRawId()) + '/coins').set(myProfile.coins); }catch(e){}
  _syncCoins(); return true;
}
function refundCoins(a, reason){
  if (!myProfile) return; myProfile.coins = (myProfile.coins || 0) + a;
  if (!myProfile.usage) myProfile.usage = [];
  myProfile.usage.unshift({ coins: a, reason: reason || 'Refund', date: new Date().toLocaleString(), ts: Date.now() });
  myProfile.usage = myProfile.usage.slice(0,20);
  saveMyProfileMale();
  try{ var db = getDB(); if (db && _myId()) db.ref('users/' + _safeFbId(_myRawId()) + '/coins').set(myProfile.coins); }catch(e){}
  _syncCoins();
}
function showTopPopup(t, bg){
  var o = document.getElementById('globalTopPopup'); if (o) o.remove();
  var d = document.createElement('div'); d.id = 'globalTopPopup';
  d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999999;background:' + (bg || '#25D366') + ';color:#fff;padding:14px 16px;text-align:center;font-weight:800;font-size:14px;cursor:pointer';
  d.textContent = t; d.onclick = function(){ d.remove(); };
  document.body.appendChild(d); setTimeout(function(){ if (d.parentNode) d.remove(); }, 8000);
}
window.showTopPopup = showTopPopup;
async function createPendingEarning(toUser, amount, reason){
  try{
    var db = getDB(); if (!db || !toUser || !toUser.id || !amount) return null;
    var ref = db.ref('pendingEarnings/' + _safeFbId(_otherId(toUser))).push();
    await ref.set({ fromId: _myId(), fromName: myProfile.name, toId: _otherId(toUser), amount: Number(amount), reason: reason, status: 'pending', ts: Date.now(), expiresAt: Date.now() + ESCROW_MS });
    return ref.key;
  }catch(e){ return null; }
}
window.createPendingEarning = createPendingEarning;
var _releasing = new Set();
async function releaseMyPendingsTo(otherId){
  if (!otherId || _releasing.has(otherId)) return; _releasing.add(otherId);
  try{
    var db = getDB(); if (!db) return;
    var snap = await db.ref('pendingEarnings/' + _safeFbId(otherId)).once('value');
    var jobs = []; snap.forEach(function(c){ var v = c.val() || {}; if (String(v.fromId) === String(_myId()) && v.status === 'pending') jobs.push({ key: c.key, v: v }); });
    for (var i = 0; i < jobs.length; i++){
      var j = jobs[i], done = false;
      await db.ref('pendingEarnings/' + _safeFbId(otherId) + '/' + j.key).transaction(function(cur){ if (!cur || cur.status !== 'pending') return cur; done = true; cur.status = 'released'; cur.releasedAt = Date.now(); return cur; });
      if (!done) continue;
      var amt = Number(j.v.amount || 0);
      if (amt > 0){
        await db.ref('users/' + _safeFbId(otherId) + '/coins').transaction(function(c){ return (Number(c) || 0) + amt; });
        await db.ref('users/' + _safeFbId(otherId) + '/earnings').transaction(function(c){ return (Number(c) || 0) + amt; });
        var h = { amount: amt, reason: j.v.reason || 'Chat', fromId: _myId(), fromName: myProfile.name || '', date: new Date().toLocaleString(), ts: Date.now(), pendingKey: j.key };
        await db.ref('users/' + _safeFbId(otherId) + '/earningsHistory/' + j.key).set(h);
        await db.ref('users/' + _safeFbId(otherId) + '/incomeHistory/' + j.key).set(h);
      }
    }
  }catch(e){}
  setTimeout(function(){ _releasing.delete(otherId); }, 3000);
}
function _bumpUnread(cid, toUser, lastMsg){
  try{
    var db = getDB(); if (!db || !toUser || !toUser.id) return;
    if (String(_otherId(toUser)) === String(_myId())) return;
    var now = Date.now();
    db.ref('chats/' + cid + '/meta').update({ aId: _myId(), bId: _otherId(toUser), aName: myProfile.name, bName: toUser.name, lastMsg: lastMsg, lastTs: now }).catch(function(){});
    db.ref('chats/' + cid + '/meta/unread_' + _otherId(toUser)).transaction(function(c){ return (Number(c) || 0) + 1; }).catch(function(){});
    db.ref('userInbox/' + _safeFbId(_otherId(toUser)) + '/' + _safeFbId(_myId())).set({ id: _myId(), name: myProfile.name, avatar: myProfile.avatar || '', lastMsg: lastMsg, lastTs: now }).catch(function(){});
    db.ref('userInbox/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(toUser))).set({ id: _otherId(toUser), name: toUser.name, avatar: toUser.avatar || '', lastMsg: lastMsg, lastTs: now }).catch(function(){});
  }catch(e){}
}
function _clearUnread(cid){
  try{ var db = getDB(); if (!db || !cid) return; db.ref('chats/' + cid + '/meta/unread_' + _myId()).set(0).catch(function(){}); db.ref('chats/' + cid + '/meta/unread_' + _myRawId()).set(0).catch(function(){}); }catch(e){}
}
function _msgKeyFor(m){ return m._key || m.key || m.id || ('ts_' + (m.ts || 0) + '_' + (m.fromId || '')); }
function _isMediaUnlockedForMe(m){
  if (!m || !m.lockedForMale) return true;
  try{ var vb = m.viewedBy || {}; if (Array.isArray(vb)) return vb.indexOf(_myId()) >= 0; return !!vb[_myId()] || !!vb[_myRawId()]; }catch(e){ return false; }
}
async function unlockMedia(key, cost, label){
  try{
    var db = getDB(); if (!db || !ChatManager.currentChatId) return false; cost = Number(cost || 0);
    var myCoins = Number(myProfile.coins || 0);
    try{ var s = await db.ref('users/' + _safeFbId(_myRawId()) + '/coins').once('value'); if (s.val() != null) myCoins = Number(s.val()); }catch(e){}
    if (myCoins < cost){ if (typeof showToast !== 'undefined') showToast('❌ Need ' + cost + ' coins to view ' + label); if (confirm('Not enough coins (' + cost + '). Recharge now?') && typeof openRecharge === 'function') openRecharge(); return false; }
    var ok = false;
    await db.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(function(c){ c = Number(c || 0); if (c < cost) return c; ok = true; return c - cost; });
    if (!ok) return false;
    myProfile.coins = myCoins - cost; saveMyProfileMale();
    try{
      var t = (ChatManager._msgs || []).find(function(x){ return _msgKeyFor(x) === String(key); });
      var sid = t ? t.fromId : (ChatManager.currentChatUser ? _otherId(ChatManager.currentChatUser) : null);
      if (sid && sid !== _myId()){
        var hk = 'view_' + key;
        var ex = await db.ref('users/' + _safeFbId(sid) + '/earningsHistory/' + hk).once('value');
        if (!ex.val()){
          await db.ref('users/' + _safeFbId(sid) + '/earnings').transaction(function(c){ return (Number(c) || 0) + cost; });
          await db.ref('users/' + _safeFbId(sid) + '/coins').transaction(function(c){ return (Number(c) || 0) + cost; });
          var h = { amount: cost, reason: 'View ' + label, fromId: _myId(), fromName: myProfile.name || '', date: new Date().toLocaleString(), ts: Date.now() };
          await db.ref('users/' + _safeFbId(sid) + '/earningsHistory/' + hk).set(h);
          await db.ref('users/' + _safeFbId(sid) + '/incomeHistory/' + hk).set(h);
        }
      }
    }catch(e){}
    try{ await db.ref('chats/' + ChatManager.currentChatId + '/messages/' + key + '/viewedBy/' + _myId()).set(true); }catch(e){}
    try{ var mm = (ChatManager._msgs || []).find(function(x){ return _msgKeyFor(x) === String(key); }); if (mm){ if (!mm.viewedBy || typeof mm.viewedBy !== 'object') mm.viewedBy = {}; mm.viewedBy[_myId()] = true; saveCachedMsgs(ChatManager.currentChatId, ChatManager._msgs); } }catch(e){}
    if (typeof showToast !== 'undefined') showToast('✅ -' + cost + ' coins - ' + label + ' unlocked');
    ChatManager.renderMessages(ChatManager._msgs || []); return true;
  }catch(e){ return false; }
}
window.unlockMedia = unlockMedia;
function _mediaHtml(m, mine){
  var isP = (m.type === 'photo'), isV = (m.type === 'video' || m.type === 'videoMsg');
  if (!isP && !isV) return null;
  var key = _msgKeyFor(m), un = _isMediaUnlockedForMe(m);
  if (isP){
    var src = m.photo || m.url || m.media || '';
    if (!m.lockedForMale || un || mine) return '<img src="' + src + '" style="max-width:200px;border-radius:10px">';
    return '<div style="width:200px;height:140px;border-radius:10px;background:#222;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px"><div style="font-size:36px">📷</div><b>🔒 Locked Photo</b><span style="font-size:11px;color:#ccc">Pay ' + PHOTO_VIEW_COST + ' coins</span><button onclick="unlockMedia(\'' + key + '\',' + PHOTO_VIEW_COST + ',\'photo\')" style="margin-top:8px;background:#2196F3;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">👁️ View - ' + PHOTO_VIEW_COST + '</button></div>';
  }
  var vs = m.video || m.url || m.media || '';
  if (!m.lockedForMale || un || mine) return '<video controls controlsList="nodownload" src="' + vs + '" style="max-width:220px;border-radius:10px"></video>';
  return '<div style="width:220px;height:140px;border-radius:10px;background:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px"><div style="font-size:36px">🎬</div><b>🔒 Locked Video</b><span style="font-size:11px;color:#ccc">Pay ' + VIDEO_VIEW_COST + ' coins</span><button onclick="unlockMedia(\'' + key + '\',' + VIDEO_VIEW_COST + ',\'video\')" style="margin-top:8px;background:#2196F3;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">▶️ Watch - ' + VIDEO_VIEW_COST + '</button></div>';
}
async function isBlocked(o){ if (!myProfile || !o) return false; try{ var db = getDB(); if (!db) return false; var s = await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(o)).once('value'); return !!s.val(); }catch(e){ return false; } }
async function toggleBlockUser(){
  var u = window.ChatManager && ChatManager.currentChatUser; if (!u) return;
  var db = getDB(); if (!db) return;
  var bl = await isBlocked(_otherId(u));
  if (bl){ await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).remove(); if (typeof showToast !== 'undefined') showToast('✅ Unblocked ' + u.name); }
  else { if (!confirm('Block ' + u.name + '?')) return; await db.ref('blocks/' + _safeFbId(_myId()) + '/' + _safeFbId(_otherId(u))).set({ blockedId: _otherId(u), blockedName: u.name, ts: Date.now() }); if (typeof showToast !== 'undefined') showToast('🚫 Blocked ' + u.name); }
  var b = document.getElementById('chatBlockBtn'); if (b) b.textContent = bl ? 'Block' : 'Unblock';
}
window.toggleBlockUser = toggleBlockUser;
function getMaleChatUsers(){
  var list = [];
  try{ list = JSON.parse(localStorage.getItem('patanisha_allAccounts') || '[]'); }catch(e){ list = []; }
  if (!list.length){ try{ list = JSON.parse(localStorage.getItem('patanishaUsers') || '[]'); }catch(e){} }
  try{ (typeof users !== 'undefined' ? users : []).forEach(function(x){ if (x && !list.find(function(y){ return String(_otherId(y)) === String(_otherId(x)); })) list.push(x); }); }catch(e){}
  try{ getTalkedTo().forEach(function(t){ if (!list.find(function(x){ return String(_otherId(x)) === String(_otherId(t)); })) list.push(t); }); }catch(e){}
  return list.filter(function(u){ if (!u || !u.id) return false; if (getTalkedTo().find(function(x){ return String(_otherId(x)) === String(_otherId(u)); })) return true; if (u.gender && u.gender.toLowerCase().trim() !== 'female') return false; return true; });
}
async function loadUnreadCounts(list){
  var db = getDB(); if (!db || !myProfile || !list) return list;
  for (var i = 0; i < list.length; i++){
    var u = list[i];
    try{
      var snap = await db.ref('chats/' + _canonical(u) + '/meta').once('value');
      var meta = snap.val() || {}; var c = meta['unread_' + _myId()]; if (c == null) c = meta['unread_' + _myRawId()];
      u.unread = c != null ? Number(c) || 0 : 0; if (meta.lastMsg) u.lastMsg = meta.lastMsg; if (meta.lastTs) u.lastTs = meta.lastTs;
    }catch(e){ u.unread = u.unread || 0; }
  }
  return list;
}
async function buildMaleInboxFromFirebase(){
  var db = getDB(), out = [], seen = {};
  function add(id, name, last, ts, unread, lastFromMe){
    if (!id || String(id) === String(_myId()) || seen[id]) return; seen[id] = 1;
    out.push({ id: id, displayId: id, name: name || 'Lady', lastMsg: last || '', lastTs: ts || 0, unread: Number(unread || 0), lastFromMe: !!lastFromMe });
    try{ saveTalkedTo({ id: id, name: name || 'Lady' }); }catch(e){}
  }
  if (!db || !myProfile) return out;
  try{
    var snap = await db.ref('chats').once('value');
    snap.forEach(function(cs){
      var v = cs.val() || {}, meta = v.meta || {}, msgs = v.messages || {}, me = _myId(), meRaw = _myRawId();
      var oid = null, on = '', last = meta.lastMsg || '', ts = meta.lastTs || 0, un = Number(meta['unread_' + me] || meta['unread_' + meRaw] || 0), lastFromMe = false;
      if (String(meta.aId) === String(me) || String(meta.aId) === String(meRaw)){ oid = meta.bId; on = meta.bName; }
      else if (String(meta.bId) === String(me) || String(meta.bId) === String(meRaw)){ oid = meta.aId; on = meta.aName; }
      Object.keys(msgs).forEach(function(k){
        var m = msgs[k] || {};
        if (String(m.fromId) === String(me) || String(m.fromId) === String(meRaw)){
          if (!oid){ oid = m.toId || m.to; on = m.to || on; }
          if ((m.ts || 0) >= ts){ ts = m.ts; last = m.text || last; lastFromMe = true; }
        } else if (String(m.toId) === String(me) || String(m.toId) === String(meRaw)){
          if (!oid){ oid = m.fromId; on = m.from || m.fromName || on; }
          if ((m.ts || 0) >= ts){ ts = m.ts; last = m.text || last; lastFromMe = false; }
          un = Math.max(un, 1);
        }
      });
      if (oid) add(oid, on, last, ts, un, lastFromMe);
    });
  }catch(e){}
  return out;
}
window.openChatFromProfile = function(id){
  try{ ['profilePopup','userProfilePopup','viewProfilePopup'].forEach(function(p){ var e = document.getElementById(p); if (e) e.remove(); }); }catch(e){}
  if (window.ChatManager && ChatManager.openChatById) ChatManager.openChatById(id);
  else if (typeof showToast !== 'undefined') showToast('❌ Chat not loaded - reload page');
};
var ChatManager = {
  getChatUsers: function(){ return getMaleChatUsers(); },
  _inboxList: [],
  _preview: function(u){
    if (!u.lastMsg && u.lastTs) return '';
    if (u.lastFromMe){ if (u.replied) return 'You: ' + (u.lastMsg || ''); return "Didn't reply to the other person..."; }
    return u.lastMsg || '';
  },
  _renderInboxList: function(list){
    var c = document.getElementById('inboxContent'); if (!c) return; this._inboxList = list;
    if (!list.length){ c.innerHTML = '<div style="text-align:center;padding:40px;color:#888">No chats yet<br><span style="font-size:12px">Ladies will message you here</span></div>'; return; }
    list.sort(function(a,b){ var ua = Number(a.unread || 0), ub = Number(b.unread || 0); if (ub !== ua) return ub - ua; return (b.lastTs || 0) - (a.lastTs || 0); });
    c.innerHTML = list.map(function(u){
      var un = Number(u.unread || 0);
      var time = u.lastTs ? new Date(u.lastTs).toLocaleDateString([], { month:'numeric', day:'numeric' }) + ' ' + new Date(u.lastTs).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }) : '';
      var badge = un > 0 ? '<span style="display:flex;align-items:center;justify-content:center;min-width:24px;height:24px;padding:0 6px;background:#F44336;color:#fff;border-radius:50%;font-size:13px;font-weight:800;flex-shrink:0">' + (un > 99 ? '99+' : un) + '</span>' : '';
      var prev = ChatManager._preview(u);
      return '<div onclick="ChatManager.openInboxChatById(\'' + String(_otherId(u)).replace(/\'/g,'') + '\')" style="display:flex;align-items:center;gap:12px;background:#fff;padding:12px 10px;border-bottom:1px solid #eee;cursor:pointer"><img src="' + getAvatarUrl(u) + '" style="width:56px;height:56px;border-radius:50%;object-fit:cover;flex-shrink:0"><div style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:8px"><span style="background:#E3F2FD;color:#2196F3;font-size:10px;font-weight:800;padding:3px 7px;border-radius:10px">🌱 NEW</span><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#111;font-size:16px">' + getDisplayName(u) + '</b><span style="margin-left:auto;font-size:12px;color:#999;white-space:nowrap">' + time + '</span></div><div style="display:flex;align-items:center;gap:8px;margin-top:4px"><span style="font-size:14px;color:#888;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1">' + String(prev || '').replace(/</g,'&lt;') + '</span>' + badge + '</div></div></div>';
    }).join('');
  },
  openInbox: function(){
    var old = document.getElementById('chatInboxPopup'); if (old) old.remove();
    document.body.insertAdjacentHTML('beforeend', '<div id="chatInboxPopup" style="position:fixed;inset:0;background:#fff;z-index:99999;overflow-y:auto;color:#111"><div style="display:flex;align-items:center;gap:10px;padding:15px;background:#2196F3;position:sticky;top:0"><button onclick="ChatManager.closeInbox()" style="background:#fff;color:#000;border:none;padding:10px 15px;border-radius:10px;font-weight:700;cursor:pointer">← Back</button><h3 style="flex:1;margin:0;color:#fff">💬 Chats</h3><button onclick="ChatManager.openInbox()" style="background:#fff;border:none;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer">↻</button></div><div id="inboxContent" style="padding:0"></div></div>');
    var talked = getTalkedTo(), all = this.getChatUsers();
    var instant = talked.map(function(t){ var u = all.find(function(x){ return String(_otherId(x)) === String(_otherId(t)); }) || {}; return { id: _otherId(t), name: t.name || u.name || 'User', avatar: u.avatar || t.avatar || 'https://via.placeholder.com/80', lastMsg: t.lastMsg || '', lastTs: t.lastTs || 0, lastFromMe: !!t.lastFromMe, replied: !!t.replied }; });
    this._renderInboxList(instant);
    loadUnreadCounts(instant).then(function(up){ ChatManager._renderInboxList(up); });
    buildMaleInboxFromFirebase().then(function(f){ if (f.length) ChatManager._mergeInboxList(f, all); });
  },
  _mergeInboxList: function(from, all){
    try{
      var list = ChatManager._inboxList || [];
      from.forEach(function(f){
        var u = (all || []).find(function(x){ return String(_otherId(x)) === String(_otherId(f)); });
        if (u){ f.avatar = u.avatar || f.avatar; f.name = u.name || f.name; }
        var ex = list.find(function(x){ return String(_otherId(x)) === String(_otherId(f)); });
        if (!ex) list.push(f); else { ex.lastMsg = f.lastMsg || ex.lastMsg; ex.lastTs = Math.max(ex.lastTs || 0, f.lastTs || 0); if (f.lastFromMe !== undefined) ex.lastFromMe = f.lastFromMe; }
      });
      loadUnreadCounts(list.slice(0, INBOX_MAX)).then(function(up){ ChatManager._renderInboxList(up); });
    }catch(e){}
  },
  openInboxChatById: function(id){
    var u = (this._inboxList || []).find(function(x){ return String(_otherId(x)) === String(id); }) || this.getChatUsers().find(function(x){ return String(_otherId(x)) === String(id); });
    if (u) this.openChat(u); else if (typeof showToast !== 'undefined') showToast('❌ User not found - reload');
  },
  openChatById: function(id){ this.openInboxChatById(id); },
  closeInbox: function(){ var e = document.getElementById('chatInboxPopup'); if (e) e.remove(); },
  currentChatUser: null, currentChatId: null, _listeners: [], _msgs: [],
  openChat: function(user){
    if (!user || !user.id){ if (typeof showToast !== 'undefined') showToast('❌ Could not open chat - reload'); return; }
    if (typeof myProfile === 'undefined' || !myProfile || !_myId()){ if (typeof showToast !== 'undefined') showToast('❌ Please login / reload'); return; }
    user.id = _otherId(user); user.displayId = _otherId(user);
    try{ _clearUnread(_canonical(user)); }catch(e){}
    saveTalkedTo(user);
    this.currentChatUser = user;
    var ib = document.getElementById('chatInboxPopup'); if (ib) ib.style.display = 'none';
    var old = document.getElementById('chatPopup'); if (old) old.remove();
    if (this._listeners && this._listeners.length){ try{ var db0 = getDB(); if (db0) this._listeners.forEach(function(L){ db0.ref('chats/' + L.cid + '/messages').off('value', L.fn); }); }catch(e){} this._listeners = []; }
    this.currentChatId = _canonical(user);
    this._msgs = getCachedMsgs(this.currentChatId);
    var em = ['😊','😂','❤️','😍','👋','🔥','😘','🥰','😉','👍','🙏','💋','😢','😎','🎉','💖','🌹','😇','🤗','😜'].map(function(e){ return '<button onclick="ChatManager.insertEmoji(\'' + e + '\')" style="background:none;border:none;font-size:26px;cursor:pointer;padding:4px">' + e + '</button>'; }).join('');
    document.body.insertAdjacentHTML('beforeend',
      '<div id="chatPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;display:flex;flex-direction:column;color:#fff;height:100dvh">'
      + '<div style="display:flex;align-items:center;gap:6px;padding:8px;background:#2196F3"><button onclick="ChatManager.closeChat()" style="background:#fff;color:#000;border:none;padding:8px 10px;border-radius:10px;font-weight:800;cursor:pointer">← Back</button><img src="' + getAvatarUrl(user) + '" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid #fff"><div style="flex:1;min-width:0"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">' + getDisplayName(user).replace(/</g,'&lt;') + '</b><div style="font-size:11px;color:#E3F2FD">● Online • 1st msg FREE • Then 10 coins/msg</div><div id="chatHeaderCoins" style="font-size:12px;color:#FFD700;font-weight:800">🪙 ' + (myProfile ? myProfile.coins || 0 : 0) + '</div></div><button id="chatBlockBtn" onclick="toggleBlockUser()" style="background:#333;color:#fff;border:1px solid #fff;padding:7px 8px;border-radius:18px;font-weight:800;font-size:11px;cursor:pointer">Block</button></div>'
      + '<div id="chatMessages" style="flex:1;overflow-y:auto;padding:15px;background:#0D1117"></div>'
      + '<div style="background:#161B22;border-top:1px solid #30363D;padding:8px 10px"><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><button onclick="ChatManager.startVoiceMessage(ChatManager.currentChatUser.name)" style="width:42px;height:42px;border:none;border-radius:50%;background:#21262D;font-size:20px;cursor:pointer">🎤</button><input id="chatInput" placeholder="Type message... 10 coins (1st FREE)" style="flex:1;min-width:0;padding:13px 16px;border-radius:25px;border:none;background:#21262D;color:#fff;font-size:15px;outline:none"><button onclick="ChatManager.toggleEmojiPanel()" style="width:42px;height:42px;border:none;border-radius:50%;background:none;font-size:26px;cursor:pointer">😊</button><button onclick="ChatManager.sendChatMessage()" style="width:42px;height:42px;border:none;border-radius:50%;background:#2196F3;color:#fff;font-size:18px;cursor:pointer">✈️</button></div>'
      + '<div id="emojiPanel" style="display:none;flex-wrap:wrap;gap:8px;padding:8px 4px;border-top:1px solid #30363D">' + em + '</div>'
      + '<div style="display:flex;justify-content:space-around;padding:6px 2px"><button onclick="ChatManager.startVoiceCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer">📞</button><button onclick="ChatManager.startVideoCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer">📹</button><button onclick="ChatManager.openGiftPanel(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer">🎁</button><button onclick="ChatManager.openGallery(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer">🖼️</button><button onclick="ChatManager.openCamera(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer">📷</button><button onclick="ChatManager.openVideoPicker(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer">🎬</button></div></div></div>'
      + '<input type="file" id="photoCameraInput_' + user.name + '" accept="image/*" capture="environment" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\'' + user.name + '\')">'
      + '<input type="file" id="photoGalleryInput_' + user.name + '" accept="image/*" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\'' + user.name + '\')">'
      + '<input type="file" id="videoGalleryInput_' + user.name + '" accept="video/*" style="display:none" onchange="ChatManager.handleVideoSelected(this.files[0],\'' + user.name + '\')">');
    this.startListening(); this.markChatAsRead();
    var inp = document.getElementById('chatInput'); if (inp) inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') ChatManager.sendChatMessage(); });
  },
  markChatAsRead: function(){
    try{
      var db = getDB(); if (!db || !this.currentChatId) return; var cid = this.currentChatId;
      db.ref('chats/' + cid + '/messages').once('value').then(function(snap){
        snap.forEach(function(c){ var m = c.val() || {}; if (String(m.fromId) !== String(_myId()) && String(m.fromId) !== String(_myRawId()) && m.status !== 'read') db.ref('chats/' + cid + '/messages/' + c.key).update({ status: 'read' }).catch(function(){}); });
      });
    }catch(e){}
  },
  toggleEmojiPanel: function(){ var p = document.getElementById('emojiPanel'); if (!p) return; p.style.display = (p.style.display === 'none' || !p.style.display) ? 'flex' : 'none'; },
  insertEmoji: function(e){ var i = document.getElementById('chatInput'); if (i){ i.value += e; i.focus(); } },
  startListening: function(){
    this.renderMessages(this._msgs);
    var db = getDB(); if (!db || !this.currentChatId) return;
    var self = this, cid = this.currentChatId;
    var fn = function(snap){
      var msgs = []; snap.forEach(function(c){ var v = c.val() || {}; v._key = c.key; msgs.push(v); });
      msgs.sort(function(a,b){ return (a.ts || 0) - (b.ts || 0); });
      var hadIncoming = msgs.some(function(m){ return String(m.fromId) !== String(_myId()) && String(m.fromId) !== String(_myRawId()) && m.type !== 'call-event'; });
      self._msgs = msgs.slice(-30); saveCachedMsgs(self.currentChatId, self._msgs); self.renderMessages(self._msgs);
      if (hadIncoming && self.currentChatUser){ releaseMyPendingsTo(_otherId(self.currentChatUser)); self.markChatAsRead(); }
    };
    try{ db.ref('chats/' + cid + '/messages').limitToLast(30).on('value', fn); self._listeners = [{ cid: cid, fn: fn }]; }catch(e){ console.log(e); }
  },
  renderMessages: function(msgs){
    var box = document.getElementById('chatMessages'); if (!box) return;
    if (!msgs || !msgs.length){ box.innerHTML = '<div style="text-align:center;color:#8B949E;padding:30px">Say Hi to ' + getDisplayName(this.currentChatUser) + ' 👋<br><span style="font-size:12px">1st message FREE, then 10 coins</span></div>'; return; }
    var self = this;
    box.innerHTML = msgs.map(function(m){
      if (m.type === 'call-event'){ return '<div style="text-align:center;margin:10px 0"><span style="display:inline-block;background:#333;color:#fff;padding:8px 14px;border-radius:20px;font-size:13px">📞 ' + String(m.text || 'Call').replace(/</g,'&lt;') + '</span></div>'; }
      var mine = (String(m.fromId) === String(_myId()) || String(m.fromId) === String(_myRawId()));
      var mh = _mediaHtml(m, mine);
      var inner = mh ? mh : (m.type === 'voice' ? '<audio controls controlsList="nodownload" src="' + m.audio + '" style="max-width:200px"></audio>' : String(m.text || '').replace(/</g,'&lt;'));
      if (m.giftCoins) inner += '<div style="background:#FFD700;color:#000;padding:10px;border-radius:12px;text-align:center;margin-top:8px;font-weight:800">🎁 Gift • She got +' + m.giftCoins + ' coins</div>';
      if (m.status === 'failed') inner += '<div style="font-size:11px;color:#F44336;margin-top:4px">❌ Failed - tap Send again</div>';
      if (mine && (m.type === 'photo' || m.type === 'video' || m.type === 'videoMsg')) inner += '<div style="font-size:11px;color:#FFD700;margin-top:4px">Sent • -' + (m.type === 'photo' ? PHOTO_SEND_COST_MALE : VIDEO_SEND_COST_MALE) + ' coins</div>';
      if (!mine && m.lockedForMale && (m.type === 'photo' || m.type === 'video' || m.type === 'videoMsg')) inner += '<div style="font-size:11px;color:#aaa;margin-top:4px">Locked - pay ' + (m.type === 'photo' ? PHOTO_VIEW_COST : VIDEO_VIEW_COST) + ' to view</div>';
      var tick = '';
      if (mine){ if (m.status === 'read' || m.read === true || m.seen === true) tick = '<span style="color:#4FC3F7;font-size:13px;font-weight:900;margin-right:6px">✓✓</span>'; else tick = '<span style="color:#aaa;font-size:13px;margin-right:6px">✓</span>'; }
      return '<div style="display:flex;align-items:flex-end;gap:6px;justify-content:' + (mine ? 'flex-end' : 'flex-start') + ';margin:8px 0">' + (mine ? tick : '<img src="' + getAvatarUrl(self.currentChatUser) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">') + '<span style="display:inline-block;background:' + (mine ? '#2196F3' : '#161B22') + ';color:#fff;padding:10px 14px;border-radius:15px;max-width:75%">' + inner + '<div style="font-size:10px;color:#aaa;margin-top:3px">' + (m.time || '') + '</div></span>' + (mine ? '<img src="' + getAvatarUrl(myProfile) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">' : '') + '</div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  },
  closeChat: function(){
    if (this._listeners && this._listeners.length){ try{ var db0 = getDB(); if (db0) this._listeners.forEach(function(L){ db0.ref('chats/' + L.cid + '/messages').off('value', L.fn); }); }catch(e){} this._listeners = []; }
    var e = document.getElementById('chatPopup'); if (e) e.remove();
    var ib = document.getElementById('chatInboxPopup'); if (ib){ ib.style.display = ''; return; }
  },
  sendChatMessage: async function(){
    var inp = document.getElementById('chatInput'); if (!inp || !this.currentChatUser) return;
    var msg = inp.value; if (!msg.trim()) return;
    var ok = await this.sendMessage(this.currentChatUser, msg); if (ok) inp.value = '';
  },
  sendMessage: function(toUser, message){
    if (!message || !message.trim()) return Promise.resolve(false);
    var to = (typeof toUser === 'string') ? { name: toUser, id: toUser } : toUser;
    to.id = _otherId(to); to.displayId = _otherId(to); saveTalkedTo(to);
    var db = getDB(); if (!db){ showToast('Firebase not loaded - reload'); return Promise.resolve(false); }
    var first = !hasSentBefore(_otherId(to)), cost = first ? 0 : CHAT_COST;
    if (cost > 0 && (myProfile.coins || 0) < cost){ showToast('Not enough coins! Recharge: KES 100 = 1000 Coins'); if (typeof openRecharge === 'function') openRecharge(); return Promise.resolve(false); }
    if (cost > 0){ if (!deductCoins(cost, 'Chat message', to)) return Promise.resolve(false); createPendingEarning(to, cost, 'Chat from ' + myProfile.name).catch(function(){}); }
    else { try{ markSent(_otherId(to)); }catch(e){} }
    var cid = _canonical(to);
    var nm = { fromId: _myId(), from: myProfile.name, toId: _otherId(to), to: to.name, text: message, type: 'text', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sent', cost: cost };
    this._msgs = (this._msgs || []).concat([nm]); saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs);
    if (cost === 0 && typeof showToast !== 'undefined') showToast('✅ 1st message FREE - next messages 10 coins');
    var self = this;
    writeAll(to, Object.assign({}, nm)).then(function(k){ nm._key = k; saveCachedMsgs(cid, self._msgs); self.renderMessages(self._msgs); }).catch(function(){ nm.status = 'failed'; saveCachedMsgs(cid, self._msgs); self.renderMessages(self._msgs); if (cost > 0){ try{ refundCoins(cost, 'Refund - send failed'); }catch(e){} } if (typeof showToast !== 'undefined') showToast('❌ Send failed - check internet'); });
    return Promise.resolve(true);
  },
  giftList: [{ name:'Rose', coins:20, icon:'🌹' },{ name:'Heart', coins:50, icon:'❤️' },{ name:'Teddy', coins:80, icon:'🧸' },{ name:'Flower', coins:100, icon:'🌸' },{ name:'Chocolate', coins:150, icon:'🍫' },{ name:'Butterfly', coins:200, icon:'🦋' },{ name:'Star', coins:300, icon:'⭐' },{ name:'Crown', coins:500, icon:'👑' },{ name:'Ring', coins:1000, icon:'💍' },{ name:'Car', coins:2000, icon:'🚗' },{ name:'House', coins:5000, icon:'🏠' }],
  openGiftPanel: function(user){
    var gid = 'giftPanelPopup'; if (document.getElementById(gid)) document.getElementById(gid).remove();
    var btns = this.giftList.map(function(g,i){ return '<button onclick="ChatManager.selectGift(' + i + ',\'' + gid + '\')" style="background:#21262D;color:#fff;border:1px solid #30363D;border-radius:18px;min-height:140px;cursor:pointer;padding:8px 5px"><div style="font-size:50px">' + g.icon + '</div><div style="font-size:14px;font-weight:600;color:#F59E0B">' + g.coins + ' coins</div><div style="margin-top:5px;font-size:14px">' + g.name + '</div></button>'; }).join('');
    document.body.insertAdjacentHTML('beforeend', '<div id="' + gid + '" style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:650px;max-height:90vh;background:#161B22;color:#fff;border-radius:25px 25px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:18px 20px 12px;display:flex;align-items:center;justify-content:space-between"><div style="font-size:22px;font-weight:800">Send Gift 🎁 - You pay</div><button onclick="document.getElementById(\'' + gid + '\').remove()" style="width:40px;height:40px;border:none;border-radius:50%;background:#21262D;color:#fff;font-size:25px;cursor:pointer">×</button></div><div style="flex:1;overflow-y:auto;padding:0 12px 20px"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">' + btns + '</div></div><div style="padding:12px 20px;border-top:1px solid #30363D;color:#8B949E;font-size:13px;text-align:center">Sending gift to <strong style="color:#fff">' + getDisplayName(user) + '</strong> • Balance: ' + (myProfile ? myProfile.coins || 0 : 0) + ' coins</div></div></div>');
  },
  selectGift: function(index, gid){ var g = this.giftList[index]; if (!g) return; this.sendGift(g, this.currentChatUser, gid); },
  sendGift: async function(gift, toUser, gid){
    if (typeof myProfile === 'undefined' || !myProfile) return false;
    toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser);
    if ((myProfile.coins || 0) < gift.coins){ showToast('⚠️ Not enough coins for ' + gift.name); return false; }
    saveTalkedTo(toUser); var db = getDB(); if (!db){ showToast('Firebase not loaded - reload'); return false; }
    var cid = _canonical(toUser);
    if (!deductCoins(gift.coins, 'Gift ' + gift.name + ' to ' + toUser.name, toUser)) return false;
    var nm = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, text: gift.icon + ' Sent ' + gift.name + ' gift (' + gift.coins + ' coins)', type: 'text', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sent', cost: gift.coins, giftName: gift.name, giftCoins: gift.coins, giftIcon: gift.icon };
    this._msgs = (this._msgs || []).concat([nm]); saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs);
    try{ var k = await writeAll(toUser, Object.assign({}, nm)); nm._key = k; saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs); if (document.getElementById(gid)) document.getElementById(gid).remove(); showToast('🎁 Gift sent - ' + gift.coins + ' coins'); return true; }
    catch(e){ this._msgs = this._msgs.filter(function(m){ return m !== nm; }); saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs); try{ refundCoins(gift.coins, 'Refund - gift failed'); }catch(err){} showToast('❌ Gift failed'); return false; }
  },
  startVoiceCall: function(u){ showToast('Voice call - use v1057 call code if needed, or tap again after reload'); return false; },
  startVideoCall: function(u){ showToast('Video call - use v1057 call code if needed, or tap again after reload'); return false; },
  openGallery: function(n){ var i = document.getElementById('photoGalleryInput_' + n); if (i){ i.value = ''; i.click(); } },
  openCamera: function(n){ var i = document.getElementById('photoCameraInput_' + n); if (i){ i.value = ''; i.click(); } },
  openVideoPicker: function(n){ var i = document.getElementById('videoGalleryInput_' + n); if (i){ i.value = ''; i.click(); } },
  handlePhotoSelected: function(file, n){
    if (!file) return; if (!file.type.startsWith('image/')){ showToast('Please select a photo.'); return; }
    var self = this, r = new FileReader();
    r.onload = function(e){ var img = new Image(); img.onload = function(){ var mw = 1000, w = img.width, h = img.height; if (w > mw){ h = h * (mw / w); w = mw; } var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); self.sendPhoto(self.currentChatUser, c.toDataURL('image/jpeg', 0.7)); }; img.src = e.target.result; };
    r.readAsDataURL(file);
  },
  handleVideoSelected: function(file, n){
    if (!file) return; var self = this; if (file.size > 15 * 1024 * 1024){ showToast('❌ Video too big - max 15MB, record 30s'); return; }
    var r = new FileReader(); r.onload = function(e){ self.sendVideo(self.currentChatUser, e.target.result); }; r.readAsDataURL(file);
  },
  sendPhoto: async function(toUser, photoData){
    if (!myProfile) return false; toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser); saveTalkedTo(toUser);
    if ((myProfile.coins || 0) < PHOTO_SEND_COST_MALE){ showToast('⚠️ Need 10 coins to send photo.'); if (typeof openRecharge === 'function') openRecharge(); return false; }
    if (!deductCoins(PHOTO_SEND_COST_MALE, 'Photo to ' + toUser.name, toUser)) return false;
    try{ await createPendingEarning(toUser, PHOTO_SEND_COST_MALE, 'Photo'); }catch(e){}
    var cid = _canonical(toUser);
    var nm = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'photo', photo: photoData, text: '📷 Photo', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sent', cost: PHOTO_SEND_COST_MALE, lockedForMale: true };
    this._msgs = (this._msgs || []).concat([nm]); saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs);
    try{ var k = await writeAll(toUser, Object.assign({}, nm)); nm._key = k; saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs); return true; }catch(e){ this._msgs = this._msgs.filter(function(m){ return m !== nm; }); saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs); try{ refundCoins(PHOTO_SEND_COST_MALE, 'Refund - photo failed'); }catch(err){} showToast('❌ Photo failed'); return false; }
  },
  sendVideo: async function(toUser, videoData){
    if (!myProfile) return false; toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser); saveTalkedTo(toUser);
    if ((myProfile.coins || 0) < VIDEO_SEND_COST_MALE){ showToast('⚠️ Need 20 coins to send video.'); if (typeof openRecharge === 'function') openRecharge(); return false; }
    if (!deductCoins(VIDEO_SEND_COST_MALE, 'Video to ' + toUser.name, toUser)) return false;
    try{ await createPendingEarning(toUser, VIDEO_SEND_COST_MALE, 'Video'); }catch(e){}
    var cid = _canonical(toUser);
    var nm = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'video', video: videoData, text: '🎬 Video', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sent', cost: VIDEO_SEND_COST_MALE, lockedForMale: true };
    this._msgs = (this._msgs || []).concat([nm]); saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs);
    try{ var k = await writeAll(toUser, Object.assign({}, nm)); nm._key = k; saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs); return true; }catch(e){ this._msgs = this._msgs.filter(function(m){ return m !== nm; }); saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs); try{ refundCoins(VIDEO_SEND_COST_MALE, 'Refund - video failed'); }catch(err){} showToast('❌ Video failed'); return false; }
  },
  mediaRecorder: null, audioChunks: [], _recTimer: null,
  startVoiceMessage: function(userName){
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording'){ this.stopVoiceMessage(); return true; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ showToast('Voice recording not supported'); return false; }
    if ((myProfile.coins || 0) < VOICE_MSG_COST){ showToast('❌ Need 30 coins for voice.'); if (typeof openRecharge === 'function') openRecharge(); return false; }
    var self = this;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream){
      self.audioChunks = [];
      try{ self.mediaRecorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 }); }catch(e){ self.mediaRecorder = new MediaRecorder(stream); }
      self.mediaRecorder.ondataavailable = function(e){ if (e.data.size > 0) self.audioChunks.push(e.data); };
      self.mediaRecorder.onstop = function(){ var b = new Blob(self.audioChunks, { type: self.mediaRecorder.mimeType || 'audio/webm' }); stream.getTracks().forEach(function(t){ t.stop(); }); var r = new FileReader(); r.onload = function(e){ self.sendVoiceMessage(self.currentChatUser, e.target.result); }; r.readAsDataURL(b); };
      self.mediaRecorder.start(250);
      var old = document.getElementById('voiceRecBar'); if (old) old.remove();
      var bar = document.createElement('div'); bar.id = 'voiceRecBar';
      bar.style.cssText = 'position:fixed;bottom:110px;left:12px;right:12px;background:#D32F2F;color:#fff;padding:14px;border-radius:16px;z-index:999999;display:flex;align-items:center;gap:10px;justify-content:space-between';
      bar.innerHTML = '<span>🔴 <b>Recording... -30 coins</b> <span id="voiceRecTime">0:00 / 1:00</span></span><button onclick="ChatManager.stopVoiceMessage()" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:20px;font-weight:800;cursor:pointer">✅ Send</button><button onclick="ChatManager.cancelVoiceMessage()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:700;cursor:pointer">✕ Cancel</button>';
      document.body.appendChild(bar);
      var sec = 0; self._recTimer = setInterval(function(){ sec++; var el = document.getElementById('voiceRecTime'); if (el) el.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2,'0') + ' / 1:00'; if (sec >= 60){ self.stopVoiceMessage(); } }, 1000);
    }).catch(function(){ showToast('Microphone permission required'); });
    return true;
  },
  stopVoiceMessage: function(){ if (this._recTimer) clearInterval(this._recTimer); this._recTimer = null; var b = document.getElementById('voiceRecBar'); if (b) b.remove(); if (this.mediaRecorder && this.mediaRecorder.state === 'recording') this.mediaRecorder.stop(); },
  cancelVoiceMessage: function(){ if (this._recTimer) clearInterval(this._recTimer); this._recTimer = null; var b = document.getElementById('voiceRecBar'); if (b) b.remove(); this.audioChunks = []; if (this.mediaRecorder && this.mediaRecorder.state === 'recording'){ this.mediaRecorder.onstop = null; try{ this.mediaRecorder.stop(); }catch(e){} } showToast('Voice cancelled'); },
  sendVoiceMessage: async function(toUser, audioData){
    if (typeof myProfile === 'undefined' || !myProfile) return false;
    toUser.id = _otherId(toUser); toUser.displayId = _otherId(toUser);
    if ((myProfile.coins || 0) < VOICE_MSG_COST){ showToast('⚠️ Need 30 coins for voice'); return false; }
    if (!deductCoins(VOICE_MSG_COST, 'Voice to ' + toUser.name, toUser)) return false;
    try{ await createPendingEarning(toUser, VOICE_MSG_COST, 'Voice'); }catch(e){}
    saveTalkedTo(toUser); var cid = _canonical(toUser);
    var nm = { fromId: _myId(), from: myProfile.name, toId: _otherId(toUser), to: toUser.name, type: 'voice', audio: audioData, text: '🎤 Voice', time: new Date().toLocaleTimeString(), ts: Date.now(), status: 'sent', cost: VOICE_MSG_COST };
    this._msgs = (this._msgs || []).concat([nm]); saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs);
    try{ var k = await writeAll(toUser, Object.assign({}, nm)); nm._key = k; saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs); return true; }catch(e){ this._msgs = this._msgs.filter(function(m){ return m !== nm; }); saveCachedMsgs(cid, this._msgs); this.renderMessages(this._msgs); try{ refundCoins(VOICE_MSG_COST, 'Refund - voice failed'); }catch(err){} showToast('❌ Voice failed'); return false; }
  }
};
window.ChatManager = ChatManager;
