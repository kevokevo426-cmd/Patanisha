// --- START OF PART 3 - Paste right after Part 2 ---
var ChatManager = {
getChatUsers: function() {
return getFemaleChatUsers();
},
_inboxList: [],
currentChatUser: null,
currentChatId: null,
_listeners: [],
_msgs: [],
_lastRenderKey: ''
};
ChatManager._renderInboxList = function(list) {
var content = document.getElementById('inboxContent');
if (!content) {
return;
}
this._inboxList = list;
if (!list.length) {
content.innerHTML = '<div style="text-align:center;padding:40px;color:#888">No chats yet<br><span style="font-size:12px">Boys will message you here</span></div>';
return;
}
list.sort(function(a, b) {
var ua = Number(a.unread || 0);
var ub = Number(b.unread || 0);
if (ub !== ua) {
return ub - ua;
}
return (b.lastTs || 0) - (a.lastTs || 0);
});
content.innerHTML = list.map(function(u, idx) {
var unread = Number(u.unread || 0);
var timeStr = '';
if (u.lastTs) {
timeStr = new Date(u.lastTs).toLocaleDateString([], { month: 'numeric', day: 'numeric' }) + ' ' + new Date(u.lastTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
var badge = '';
if (unread > 0) {
badge = '<span style="min-width:24px;height:24px;padding:0 6px;background:#F44336;color:#fff;border-radius:12px;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center">' + (unread > 99 ? '99+' : unread) + '</span>';
}
return '<div onclick="ChatManager.openInboxChat(' + idx + ')" style="display:flex;align-items:center;gap:12px;background:#161B22;padding:12px;border-radius:12px;margin-bottom:10px;cursor:pointer"><img src="' + getAvatarUrl(u) + '" style="width:55px;height:55px;border-radius:50%;object-fit:cover;border:2px solid ' + (unread > 0 ? '#F44336' : '#E91E63') + '"><div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff">' + getDisplayName(u) + ' ♂</b><span style="font-size:11px;color:#8B949E;white-space:nowrap">' + timeStr + '</span></div><div style="display:flex;justify-content:space-between;gap:8px;margin-top:2px"><span style="font-size:12px;color:' + (unread > 0 ? '#fff' : '#8B949E') + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (u.lastMsg ? String(u.lastMsg).replace(/</g, '<') : '📍 ' + (u.city || 'Ruiru')) + '</span>' + badge + '</div></div></div>';
}).join('');
};
ChatManager.openInbox = function() {
var old = document.getElementById('chatInboxPopup');
if (old) {
old.remove();
}
var html = '<div id="chatInboxPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;overflow-y:auto;color:#fff"><div style="display:flex;align-items:center;gap:10px;padding:15px;background:#E91E63;position:sticky;top:0"><button onclick="ChatManager.closeInbox()" style="background:#fff;color:#000;border:none;padding:10px 15px;border-radius:10px;font-weight:700;cursor:pointer">← Back</button><h3 style="flex:1;margin:0;color:#fff">💬 Chats - Boys</h3><button onclick="ChatManager.openInbox()" style="background:#fff;border:none;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer">↻</button></div><div id="inboxContent" style="padding:15px"></div></div>';
document.body.insertAdjacentHTML('beforeend', html);
_autoDeleteOldChats(true).then(function() {
var talked = getTalkedTo();
var all = ChatManager.getChatUsers();
var instant = talked.map(function(t) {
var u = all.find(function(x) {
return String(_otherId(x)) === String(_otherId(t));
}) || {};
return {
id: _otherId(t),
name: t.name || u.name || 'User',
avatar: u.avatar || t.avatar || 'https://via.placeholder.com/80',
city: u.city || '',
lastMsg: '',
lastTs: t.lastTs || 0
};
});
ChatManager._renderInboxList(instant);
_withTimeout(loadUnreadCounts(instant), 3000).then(function(updated) {
if (updated) {
ChatManager._renderInboxList(updated);
}
});
});
try {
checkMyExpiredPending();
} catch (e) {}
};
ChatManager.openInboxChat = function(idx) {
var u = this._inboxList && this._inboxList[idx];
if (u) {
this.openChat(u);
}
};
ChatManager.openChatById = function(id) {
if (typeof id === 'number') {
return this.openChatByIndex(id);
}
var u = this.getChatUsers().find(function(x) {
return String(_otherId(x)) === String(id);
});
if (u) {
this.openChat(u);
return;
}
var talked = getTalkedTo().find(function(x) {
return String(_otherId(x)) === String(id);
});
if (talked) {
this.openChat({ id: _otherId(talked), name: talked.name, avatar: talked.avatar || '' });
return;
}
if (typeof showToast !== 'undefined') {
showToast('❌ User not found - reload');
}
};
ChatManager.openChatByIndex = function(idx) {
var u = this.getChatUsers()[idx];
if (u) {
this.openChat(u);
return;
}
if (typeof showToast !== 'undefined') {
showToast('❌ User not found - reload');
}
};
ChatManager.closeInbox = function() {
var el = document.getElementById('chatInboxPopup');
if (el) {
el.remove();
}
};
ChatManager.openChat = async function(user) {
if (!user || !user.id) {
if (typeof showToast !== 'undefined') {
showToast('❌ Could not open chat');
}
return;
}
if (typeof myProfile === 'undefined' || !myProfile || !_myId()) {
if (typeof showToast !== 'undefined') {
showToast('❌ Please login / reload');
}
return;
}
_listenForIncomingCalls();
_startEarningsLiveListener();
saveTalkedTo(user);
if (typeof recordProfileVisit === 'function') {
try {
recordProfileVisit(user);
} catch (e) {}
}
this.currentChatUser = user;
this.closeInbox();
var old = document.getElementById('chatPopup');
if (old) {
old.remove();
}
if (this._listeners.length) {
try {
var dbL = getDB();
if (dbL) {
this._listeners.forEach(function(L) {
dbL.ref('chats/' + L.cid + '/messages').off('value', L.fn);
});
}
} catch (e) {}
this._listeners = [];
}
this.currentChatId = getChatId(_myId(), _otherId(user));
this._lastRenderKey = '';
var blocked = await _withTimeout(isBlocked(_otherId(user)), 2000);
var blockedBy = await _withTimeout(isBlockedByOther(_otherId(user)), 2000);
this._buildChatPopup(user, blocked, blockedBy);
};
ChatManager._buildChatPopup = function(user, blocked, blockedBy) {
var emojiBtns = ['😊', '😂', '❤️', '😍', '👋', '🔥', '😘', '🥰', '😉', '👍', '🙏', '💋', '😢', '😎', '🎉', '💖', '🌹', '😇', '🤗', '😜'].map(function(e) {
return '<button onclick="ChatManager.insertEmoji(this.textContent)" style="background:none;border:none;font-size:26px;cursor:pointer;padding:4px">' + e + '</button>';
}).join('');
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
if (typeof updateChatFollowUI === 'function') {
updateChatFollowUI();
}
updateBlockUI();
showPendingBanner(user);
try {
checkMyExpiredPending();
} catch (e) {}
var inp = document.getElementById('chatInput');
if (inp) {
inp.addEventListener('keydown', function(e) {
if (e.key === 'Enter') {
ChatManager.sendChatMessage();
}
});
}
};
ChatManager.markChatAsRead = function() {
try {
var db = getDB();
if (!db || !this.currentChatUser) {
return;
}
var ids = _allChatIds(this.currentChatUser);
ids.forEach(function(cid) {
db.ref('chats/' + cid + '/meta').update({ readByFemale: Date.now() }).catch(function() {});
db.ref('chats/' + cid + '/messages').once('value').then(function(snap) {
snap.forEach(function(c) {
var m = c.val() || {};
if (String(m.fromId) !== String(_myId()) && m.status !== 'read') {
db.ref('chats/' + cid + '/messages/' + c.key).update({ status: 'read' }).catch(function() {});
}
});
});
});
} catch (e) {}
};
ChatManager._chatProtected = false;
ChatManager.enableChatProtection = function() {
var box = document.getElementById('chatPopup');
if (box) {
box.style.webkitTouchCallout = 'none';
box.style.userSelect = 'none';
}
if (this._chatProtected) {
return;
}
this._chatProtected = true;
document.addEventListener('contextmenu', function(e) {
if (document.getElementById('chatPopup')) {
e.preventDefault();
}
}, true);
document.addEventListener('copy', function(e) {
if (document.getElementById('chatPopup')) {
e.preventDefault();
}
}, true);
};
ChatManager.toggleEmojiPanel = function() {
var p = document.getElementById('emojiPanel');
if (!p) {
return;
}
p.style.display = (p.style.display === 'none' || !p.style.display) ? 'flex' : 'none';
};
ChatManager.closeEmojiPanel = function() {
var p = document.getElementById('emojiPanel');
if (p) {
p.style.display = 'none';
}
};
ChatManager.insertEmoji = function(e) {
var inp = document.getElementById('chatInput');
if (inp) {
inp.value += e;
inp.focus();
}
};
ChatManager.startListening = function() {
var cached = this.currentChatId ? getCachedMsgs(this.currentChatId) : [];
this._msgs = cached;
this.renderMessages(cached, true);
var db = getDB();
if (!db || !this.currentChatId) {
return;
}
var self = this;
this.listeners = [];
var cid = this.currentChatId;
var fn = function(snap) {
var msgs = [];
snap.forEach(function(c) {
var v = c.val() || {};
v.key = c.key;
msgs.push(v);
});
var seen = {};
var dedup = [];
msgs.forEach(function(m) {
var k = m.key || ('ts' + (m.ts || 0) + '' + (m.fromId || ''));
if (!seen[k]) {
seen[k] = 1;
dedup.push(m);
}
});
dedup.sort(function(a, b) {
return (a.ts || 0) - (b.ts || 0);
});
self.msgs = dedup.slice(-25);
saveCachedMsgs(self.currentChatId, self.msgs);
self.renderMessages(self.msgs, false);
};
try {
db.ref('chats/' + cid + '/messages').limitToLast(25).on('value', fn);
self.listeners.push({ cid: cid, fn: fn });
} catch (e) {}
};
ChatManager.renderMessages = function(msgs, force) {
var box = document.getElementById('chatMessages');
if (!box) {
return;
}
var renderKey = (msgs || []).length + '' + ((msgs || []).length ? ((msgs[msgs.length - 1] || {}).ts || 0) + '' + ((msgs[msgs.length - 1] || {}).text || '') : '') + '' + ((msgs || []).map(function(x) {
return x.status || '';
}).join(''));
if (!force && renderKey === this.lastRenderKey) {
return;
}
this.lastRenderKey = renderKey;
(msgs || []).forEach(function(m) {
if (m.giftCoins && String(m.fromId) !== String(myId())) {
var gk = 'gift' + (m.ts || '') + '' + String(m.fromId || '') + '' + (m.giftName || '') + '' + Number(m.giftCoins || 0);
try {
var seenG = JSON.parse(localStorage.getItem('patanisha_gift_credited') || '[]');
if (seenG.indexOf(gk) < 0) {
seenG.push(gk);
localStorage.setItem('patanisha_gift_credited', JSON.stringify(seenG.slice(-200)));
if (typeof creditLadyCoins === 'function') {
creditLadyCoins(Number(m.giftCoins), 'Gift - ' + (m.giftName || 'Gift'), gk);
}
}
} catch (e) {}
}
});
if (!msgs || msgs.length === 0) {
box.innerHTML = '<div style="text-align:center;color:#8B949E;padding:30px">Say Hi to ' + getDisplayName(this.currentChatUser) + ' 👋<br><span style="font-size:12px">FREE for you - reply to earn HELD coins</span></div>';
return;
}
var seenCallMsg = new Set();
var filtered = (msgs || []).filter(function(m) {
if (m && m.type === 'call-event' && m.callId) {
var ck = m.callId + '' + (m.callStatus || m.status || '');
if (seenCallMsg.has(ck)) {
return false;
}
seenCallMsg.add(ck);
}
return true;
});
function earnStateFor(boyMsg, boyIndex) {
for (var i = boyIndex + 1; i < filtered.length; i++) {
if (String(filtered[i].fromId) === String(_myId()) && filtered[i].type !== 'call-event') {
return 'replied';
}
}
if (Date.now() - (boyMsg.ts || 0) > 60 * 60 * 1000) {
return 'timeout';
}
return 'pending';
}
var wasAtBottom = (box.scrollHeight - box.scrollTop - box.clientHeight) < 80;
box.innerHTML = filtered.map(function(m, idx) {
if (m.type === 'missed' || m.type === 'call-event') {
var st = m.callStatus || m.status || 'missed';
var bg = '#333';
var icon = '📞';
if (st === 'rejected') {
bg = '#D32F2F';
icon = '📵';
} else if (st === 'ended') {
bg = '#25D366';
icon = '✅';
}
return '<div style="text-align:center;margin:10px 0"><span style="display:inline-block;background:' + bg + ';color:#fff;padding:8px 14px;border-radius:20px;font-size:13px">' + icon + ' ' + String(m.text || 'Call event').replace(/</g, '<') + '</span></div>';
}
var mine = (String(m.fromId) === String(_myId()));
var mediaHtml = _mediaHtml(m, mine);
var inner = '';
if (mediaHtml) {
inner = mediaHtml;
} else if (m.type === 'voice') {
inner = '<audio controls controlsList="nodownload" src="' + (m.audio || '') + '" style="max-width:200px"></audio>';
} else {
inner = String(m.text || '').replace(/</g, '<');
}
if (mine && m.lockedForMale && (m.type === 'photo' || m.type === 'video')) {
inner += '<div style="font-size:11px;color:#FFD700;margin-top:4px">🔒 Male pays ' + (m.type === 'photo' ? PHOTO_VIEW_COST : VIDEO_VIEW_COST) + ' to view • You earn it</div>';
}
if (m.giftCoins && !mine) {
inner += '<div style="background:#FFD700;color:#000;padding:10px;border-radius:12px;text-align:center;margin-top:8px;font-weight:800">🎁 You got gift • +' + m.giftCoins + ' coins</div>';
}
if (m.giftCoins && mine) {
inner += '<div style="font-size:11px;color:#aaa;margin-top:4px">Gift sent • -' + m.giftCoins + ' coins</div>';
}
if (m.status === 'sending') {
inner += '<div style="font-size:11px;color:#FFD700">⏳ Sending...</div>';
}
if (mine) {
if (m.status === 'read') {
inner += '<div style="font-size:12px;color:#4FC3F7;font-weight:800;margin-top:3px;text-align:right">✓✓</div>';
} else if (m.status === 'sent') {
inner += '<div style="font-size:12px;color:#aaa;margin-top:3px;text-align:right">✓✓</div>';
} else if (m.status === 'sending') {
inner += '<div style="font-size:12px;color:#aaa;margin-top:3px;text-align:right">✓</div>';
}
}
var earnHtml = '';
if (!mine && m.type !== 'call-event' && !m.giftCoins) {
var st2 = earnStateFor(m, idx);
var realAmt = Number(m.cost || m.coins || 0);
if (st2 === 'replied') {
earnHtml = '<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px">Replied, got ' + realAmt + ' coins 🪙</div>';
} else if (st2 === 'timeout') {
earnHtml = '<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px">Timeout, Missed ' + realAmt + ' coins • Refunded to him 🪙</div>';
} else {
earnHtml = '<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px">Reply to get ' + realAmt + ' coins 🪙</div>';
}
}
return '<div style="display:flex;align-items:flex-end;gap:6px;justify-content:' + (mine ? 'flex-end' : 'flex-start') + ';margin:8px 0"><span style="display:inline-block;background:' + (mine ? '#E91E63' : '#161B22') + ';color:#fff;padding:10px 14px;border-radius:15px;max-width:75%;text-align:left">' + inner + earnHtml + '<div style="font-size:10px;color:#aaa;margin-top:3px">' + (m.time || '') + '</div></span></div>';
}).join('');
if (wasAtBottom || force) {
box.scrollTop = box.scrollHeight;
}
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
if (el) {
el.remove();
}
};
ChatManager.sendChatMessage = async function() {
var ep = document.getElementById('emojiPanel');
if (ep) {
ep.style.display = 'none';
}
var inp = document.getElementById('chatInput');
if (!inp || !this.currentChatUser) {
return;
}
var msg = inp.value;
if (!msg.trim()) {
return;
}
inp.value = '';
var ok = await this.sendMessage(this.currentChatUser, msg);
if (!ok) {
inp.value = msg;
}
};
ChatManager.sendMessage = async function(toUser, message) {
if (!message || !message.trim()) {
return false;
}
var to = (typeof toUser === 'string') ? { name: toUser, id: toUser } : toUser;
to.id = _otherId(to);
to.displayId = _otherId(to);
var blocked = await _withTimeout(isBlocked(to.id), 2000);
if (blocked) {
if (typeof showToast !== 'undefined') {
showToast('You blocked ' + to.name);
}
return false;
}
var blockedBy = await _withTimeout(isBlockedByOther(to.id), 2000);
if (blockedBy) {
if (typeof showToast !== 'undefined') {
showToast('You are blocked by ' + to.name);
}
return false;
}
saveTalkedTo(to);
var db = getDB();
if (!db) {
if (typeof showToast !== 'undefined') {
showToast('Firebase not loaded - reload page');
}
return false;
}
try {
await claimMyPendings(_otherId(to));
} catch (e) {}
try {
_claimTextFromLastBoyMsg();
} catch (e) {}
var chatId = getChatId(_myId(), _otherId(to));
var newMsg = {
fromId: _myId(),
from: myProfile.name,
toId: _otherId(to),
to: to.name,
text: message,
type: 'text',
time: new Date().toLocaleTimeString(),
ts: Date.now(),
status: 'sending',
cost: 0,
tempId: 'tmp' + Date.now()
};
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
try {
showPendingBanner(to);
} catch (e) {}
return true;
} catch (e) {
this._msgs = this._msgs.filter(function(m) {
return m !== newMsg;
});
saveCachedMsgs(chatId, this._msgs);
this.renderMessages(this._msgs, true);
if (typeof showToast !== 'undefined') {
showToast('❌ Send failed - try again');
}
return false;
}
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
if (!db || !_currentCallId) {
return;
}
var st = document.getElementById('callStatusText');
if (st) {
st.textContent = 'Connecting...';
}
try {
_localStream = await navigator.mediaDevices.getUserMedia({
audio: true,
video: _currentCallType === 'video' ? { facingMode: 'user' } : false
});
} catch (e) {
if (typeof showToast !== 'undefined') {
showToast('Allow Mic/Camera');
}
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
if (!call) {
return;
}
if (!_currentCallOther && call) {
_currentCallOther = { id: call.from, name: call.fromName || '', avatar: call.fromAvatar || '' };
}
try {
await db.ref('calls/' + _currentCallId + '/status').set('connected');
} catch (e) {}
_peerConn = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
_localStream.getTracks().forEach(function(t) {
_peerConn.addTrack(t, _localStream);
});
_peerConn.ontrack = function(e) {
_callConnected = true;
var rv = document.getElementById('remoteVideo');
if (rv) {
rv.srcObject = e.streams[0];
rv.style.display = 'block';
}
var s = document.getElementById('callStatusText');
if (s) {
s.textContent = '✅ Connected';
}
_startCallBilling();
};
_peerConn.onicecandidate = function(e) {
if (e.candidate) {
db.ref('calls/' + _currentCallId + '/calleeCandidates').push(e.candidate.toJSON());
}
};
await _peerConn.setRemoteDescription(new RTCSessionDescription(call.offer));
var answer = await _peerConn.createAnswer();
await _peerConn.setLocalDescription(answer);
await db.ref('calls/' + _currentCallId + '/answer').set({ type: answer.type, sdp: answer.sdp });
var s2 = document.getElementById('callStatusText');
if (s2) {
s2.textContent = '✅ Connected';
}
_startCallBilling();
_attachCallStatusListener();
db.ref('calls/' + _currentCallId + '/callerCandidates').on('child_added', function(s) {
if (_peerConn) {
_peerConn.addIceCandidate(new RTCIceCandidate(s.val())).catch(function() {});
}
});
};
ChatManager.endCall = async function() {
try {
var db = getDB();
if (_currentCallId && db) {
var callIdToEnd = _currentCallId;
var snap = await db.ref('calls/' + callIdToEnd).once('value');
var call = snap.val() || {};
var otherUser = _currentCallOther || ChatManager.currentChatUser || {
id: String(call.from) === String(_myId()) ? call.to : call.from,
name: call.fromName || '',
avatar: call.fromAvatar || ''
};
window._activeCallIdForEvent = callIdToEnd;
if (call.status === 'ringing' && String(call.to) === String(_myId()) && !_callAnswered) {
if (!_callEventRecorded) {
_callEventRecorded = true;
recordCallEvent({ id: call.from, name: call.fromName, avatar: call.fromAvatar }, call.type || _currentCallType || 'voice', 'rejected', 0);
}
} else if ((_callConnected || _callAnswered) && _callSeconds > 5) {
if (!_callEventRecorded) {
_callEventRecorded = true;
recordCallEvent(otherUser, call.type || _currentCallType || 'voice', 'ended', _callSeconds);
}
setTimeout(function() {
refreshMyEarningsFromFirebase();
}, 1200);
} else if (call.status === 'ringing' && String(call.from) === String(_myId()) && !_callAnswered) {
if (!_callEventRecorded) {
_callEventRecorded = true;
recordCallEvent(otherUser, call.type || _currentCallType || 'voice', 'missed', 0);
}
}
await db.ref('calls/' + callIdToEnd + '/status').set('ended');
}
} catch (e) {}
_cleanupCall();
if (typeof showToast !== 'undefined') {
showToast('Call ended');
}
};
ChatManager.toggleMute = function() {
if (!_localStream) {
return;
}
_isMuted = !_isMuted;
_localStream.getAudioTracks().forEach(function(t) {
t.enabled = !_isMuted;
});
if (typeof showToast !== 'undefined') {
showToast(_isMuted ? 'Muted 🔇' : 'Unmuted 🎤');
}
};
ChatManager.openGallery = function() {
var i = document.getElementById('photoGalleryInput');
if (i) {
i.value = '';
i.click();
}
};
ChatManager.openCamera = function() {
var i = document.getElementById('photoCameraInput');
if (i) {
i.value = '';
i.click();
}
};
ChatManager.openVideoPicker = function() {
var i = document.getElementById('videoGalleryInput');
if (i) {
i.value = '';
i.click();
}
};
ChatManager.handlePhotoSelected = function(file) {
if (!file) {
return;
}
if (!file.type.startsWith('image/')) {
if (typeof showToast !== 'undefined') {
showToast('Please select a photo.');
}
return;
}
var self = this;
var reader = new FileReader();
reader.onload = function(e) {
var img = new Image();
img.onload = function() {
var maxW = 1000;
var maxH = 1000;
var w = img.width;
var h = img.height;
if (w > maxW) {
h = h * (maxW / w);
w = maxW;
}
if (h > maxH) {
w = w * (maxH / h);
h = maxH;
}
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
if (!file) {
return;
}
var self = this;
var name = String(file.name || '').toLowerCase();
var isVideoByName = name.indexOf('.mp4') >= 0 || name.indexOf('.webm') >= 0 || name.indexOf('.mov') >= 0 || name.indexOf('.3gp') >= 0 || name.indexOf('.mkv') >= 0;
var isVideoByType = file.type && String(file.type).indexOf('video/') === 0;
if (!isVideoByType && !isVideoByName) {
if (typeof showToast !== 'undefined') {
showToast('Please select a video. Got: ' + (file.type || 'unknown') + ' / ' + (file.name || 'no name'));
}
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
r.onload = function(e) {
self.sendVideo(self.currentChatUser, e.target.result);
};
r.readAsDataURL(file);
return;
}
if (typeof showToast !== 'undefined') {
showToast('✂️ Autotrimming video to 30s to fit...');
}
ChatManager._autoTrimVideo(file, 30, function(dataUrl) {
if (!dataUrl) {
if (typeof showToast !== 'undefined') {
showToast('❌ Trim failed - try a shorter video');
}
return;
}
self.sendVideo(self.currentChatUser, dataUrl);
});
};
probe.onerror = function() {
URL.revokeObjectURL(url);
var r2 = new FileReader();
r2.onload = function(e) {
self.sendVideo(self.currentChatUser, e.target.result);
};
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
canvas.width = cw;
canvas.height = ch;
var ctx = canvas.getContext('2d');
var stream = canvas.captureStream(24);
var rec = null;
try {
rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 500000 });
} catch (e) {
try {
rec = new MediaRecorder(stream, { videoBitsPerSecond: 500000 });
} catch (e2) {
URL.revokeObjectURL(url);
cb(null);
return;
}
}
var chunks = [];
rec.ondataavailable = function(e) {
if (e.data.size) {
chunks.push(e.data);
}
};
rec.onstop = function() {
URL.revokeObjectURL(url);
var blob = new Blob(chunks, { type: 'video/webm' });
if (blob.size > 15 * 1024 * 1024) {
cb(null);
return;
}
var fr = new FileReader();
fr.onload = function(e) {
cb(e.target.result);
};
fr.readAsDataURL(blob);
};
try {
video.playbackRate = 2.0;
} catch (e) {}
video.play().catch(function() {});
rec.start(500);
var drawTimer = setInterval(function() {
try {
ctx.drawImage(video, 0, 0, cw, ch);
} catch (e) {}
if (video.currentTime >= maxSec || video.ended) {
clearInterval(drawTimer);
try {
rec.stop();
} catch (e) {}
try {
video.pause();
} catch (e) {}
}
}, 40);
setTimeout(function() {
if (rec.state === 'recording') {
clearInterval(drawTimer);
try {
rec.stop();
} catch (e) {}
}
}, (maxSec + 2) * 1000);
};
video.onerror = function() {
URL.revokeObjectURL(url);
cb(null);
};
} catch (e) {
cb(null);
}
};
ChatManager.sendPhoto = async function(toUser, photoData) {
if (!myProfile) {
return false;
}
toUser.id = _otherId(toUser);
saveTalkedTo(toUser);
var chatId = getChatId(_myId(), _otherId(toUser));
var newMsg = {
fromId: _myId(),
from: myProfile.name,
toId: _otherId(toUser),
to: toUser.name,
type: 'photo',
photo: photoData,
text: '📷 Photo - 10 coins to view',
time: new Date().toLocaleTimeString(),
ts: Date.now(),
status: 'sending',
lockedForMale: true,
viewCost: PHOTO_VIEW_COST,
viewedBy: {},
cost: 0,
tempId: 'tmp' + Date.now()
};
this._msgs = [].concat(this._msgs || [], [newMsg]);
saveCachedMsgs(chatId, this._msgs);
this.renderMessages(this._msgs, true);
try {
var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
newMsg.status = 'sent';
newMsg._key = key;
delete newMsg._tempId;
saveCachedMsgs(chatId, this._msgs);
this.renderMessages(this._msgs, true);
return true;
} catch (e) {
return false;
}
};
ChatManager.sendVideo = async function(toUser, videoData) {
if (!myProfile) {
return false;
}
toUser.id = _otherId(toUser);
saveTalkedTo(toUser);
var chatId = getChatId(_myId(), _otherId(toUser));
var newMsg = {
fromId: _myId(),
from: myProfile.name,
toId: _otherId(toUser),
to: toUser.name,
type: 'video',
video: videoData,
text: '🎬 Video - 20 coins to watch',
time: new Date().toLocaleTimeString(),
ts: Date.now(),
status: 'sending',
lockedForMale: true,
viewCost: VIDEO_VIEW_COST,
viewedBy: {},
cost: 0,
tempId: 'tmp' + Date.now()
};
this._msgs = [].concat(this._msgs || [], [newMsg]);
saveCachedMsgs(chatId, this._msgs);
this.renderMessages(this._msgs, true);
if (typeof showToast !== 'undefined') {
showToast('📤 Uploading video... please wait');
}
try {
var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
newMsg.status = 'sent';
newMsg._key = key;
delete newMsg._tempId;
saveCachedMsgs(chatId, this._msgs);
this.renderMessages(this._msgs, true);
return true;
} catch (e) {
return false;
}
};
ChatManager.mediaRecorder = null;
ChatManager.audioChunks = [];
ChatManager._recTimer = null;
ChatManager.startVoiceMessage = function() {
if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
this.stopVoiceMessage();
return true;
}
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
if (typeof showToast !== 'undefined') {
showToast('Voice recording not supported');
}
return false;
}
var self = this;
navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
self.audioChunks = [];
self.mediaRecorder = new MediaRecorder(stream);
self.mediaRecorder.ondataavailable = function(e) {
if (e.data.size > 0) {
self.audioChunks.push(e.data);
}
};
self.mediaRecorder.onstop = function() {
var b = new Blob(self.audioChunks, { type: self.mediaRecorder.mimeType || 'audio/webm' });
stream.getTracks().forEach(function(t) {
t.stop();
});
self.finishVoiceMessage(b);
};
self.mediaRecorder.start();
var old = document.getElementById('voiceRecBar');
if (old) {
old.remove();
}
var bar = document.createElement('div');
bar.id = 'voiceRecBar';
bar.style.cssText = 'position:fixed;bottom:110px;left:12px;right:12px;background:#D32F2F;color:#fff;padding:14px;border-radius:16px;z-index:999999;display:flex;align-items:center;gap:10px;justify-content:space-between';
bar.innerHTML = '<span>🔴 <b>Recording...</b> <span id="voiceRecTime">0:00</span></span><button onclick="ChatManager.stopVoiceMessage()" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:20px;font-weight:800;cursor:pointer">✅ Send</button><button onclick="ChatManager.cancelVoiceMessage()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:700;cursor:pointer">✕ Cancel</button>';
document.body.appendChild(bar);
var sec = 0;
self._recTimer = setInterval(function() {
sec++;
var el = document.getElementById('voiceRecTime');
if (el) {
el.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}
if (sec >= 3600) {
self.stopVoiceMessage();
}
}, 1000);
}).catch(function() {
if (typeof showToast !== 'undefined') {
showToast('Microphone permission required');
}
});
return true;
};
ChatManager.stopVoiceMessage = function() {
if (this._recTimer) {
clearInterval(this._recTimer);
}
this._recTimer = null;
var bar = document.getElementById('voiceRecBar');
if (bar) {
bar.remove();
}
if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
this.mediaRecorder.stop();
}
};
ChatManager.cancelVoiceMessage = function() {
if (this._recTimer) {
clearInterval(this._recTimer);
}
this._recTimer = null;
var bar = document.getElementById('voiceRecBar');
if (bar) {
bar.remove();
}
this.audioChunks = [];
if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
this.mediaRecorder.onstop = null;
try {
this.mediaRecorder.stop();
} catch (e) {}
}
if (typeof showToast !== 'undefined') {
showToast('Voice cancelled');
}
};
ChatManager.finishVoiceMessage = function(b) {
if (!b || b.size === 0) {
if (typeof showToast !== 'undefined') {
showToast('No voice recording captured.');
}
return;
}
var self = this;
var r = new FileReader();
r.onload = function(e) {
self.sendVoiceMessage(self.currentChatUser, e.target.result);
};
r.readAsDataURL(b);
};
ChatManager.sendVoiceMessage = async function(toUser, audioData) {
if (typeof myProfile === 'undefined' || !myProfile) {
return false;
}
toUser.id = _otherId(toUser);
saveTalkedTo(toUser);
var chatId = getChatId(_myId(), _otherId(toUser));
var newMsg = {
fromId: _myId(),
from: myProfile.name,
toId: _otherId(toUser),
to: toUser.name,
type: 'voice',
audio: audioData,
text: '🎤 Voice',
time: new Date().toLocaleTimeString(),
ts: Date.now(),
status: 'sending',
cost: 0,
tempId: 'voice' + Date.now()
};
this._msgs = [].concat(this._msgs || [], [newMsg]);
saveCachedMsgs(chatId, this._msgs);
this.renderMessages(this._msgs, true);
try {
var key = await writeAll(toUser, Object.assign({}, newMsg, { status: 'sent' }));
newMsg.status = 'sent';
newMsg._key = key;
delete newMsg._tempId;
saveCachedMsgs(chatId, this._msgs);
this.renderMessages(this._msgs, true);
try {
await releaseMyPending(toUser);
} catch (e) {}
return true;
} catch (e) {
return false;
}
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
var gid = 'giftPanelPopup';
if (document.getElementById(gid)) {
document.getElementById(gid).remove();
}
var btns = this.giftList.map(function(g, i) {
return '<button data-idx="' + i + '" data-panel="' + gid + '" onclick="selectGiftBtn(this)" style="background:#21262D;color:#fff;border:1px solid #30363D;border-radius:18px;min-height:140px;cursor:pointer;padding:8px 5px"><div style="font-size:50px">' + g.icon + '</div><div style="font-size:14px;font-weight:600;color:#F59E0B">' + g.coins + ' coins</div><div style="margin-top:5px;font-size:14px">' + g.name + '</div></button>';
}).join('');
var html = '<div id="' + gid + '" style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:650px;max-height:90vh;background:#161B22;color:#fff;border-radius:25px 25px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:18px 20px 12px;display:flex;align-items:center;justify-content:space-between"><div style="font-size:22px;font-weight:800">Send Gift 🎁 - You pay</div><button onclick="giftClosePanel()" style="background:#21262D;color:#fff;border:none;border-radius:50%;font-size:25px;cursor:pointer">×</button></div><div style="flex:1;overflow-y:auto;padding:0 12px 20px"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">' + btns + '</div></div><div style="padding:12px 20px;border-top:1px solid #30363D;color:#8B949E;font-size:13px;text-align:center">Sending gift to <strong style="color:#fff">' + getDisplayName(user) + '</strong> • Balance: ' + (myProfile ? (myProfile.earnings || myProfile.coins || 0) : 0) + ' coins</div></div></div>';
document.body.insertAdjacentHTML('beforeend', html);
};
ChatManager.selectGift = function(i, pid) {
var g = this.giftList[i];
if (!g) {
return;
}
this.sendGift(g, this.currentChatUser, pid);
};
ChatManager.sendGift = async function(gift, toUser, pid) {
if (typeof myProfile === 'undefined' || !myProfile) {
return false;
}
var bal = Number(myProfile.earnings || myProfile.coins || 0);
if (bal < Number(gift.coins || 0)) {
if (typeof showToast !== 'undefined') {
showToast('❌ Not enough coins for ' + gift.name + ' - need ' + gift.coins);
}
return false;
}
saveTalkedTo(toUser);
var chatId = getChatId(_myId(), _otherId(toUser));
var newMsg = {
fromId: _myId(),
from: myProfile.name,
toId: _otherId(toUser),
to: toUser.name,
text: gift.icon + ' Sent ' + gift.name + ' gift (' + gift.coins + ' coins)',
type: 'text',
giftName: gift.name,
giftCoins: gift.coins,
giftIcon: gift.icon,
time: new Date().toLocaleTimeString(),
ts: Date.now(),
status: 'sent',
cost: gift.coins,
_isMyGift: 1
};
this._msgs = [].concat(this._msgs || [], [newMsg]);
saveCachedMsgs(chatId, this._msgs);
this._lastRenderKey = '';
this.renderMessages(this._msgs, true);
try {
await writeAll(toUser, newMsg);
} catch (e) {
this._msgs = this._msgs.filter(function(m) {
return m !== newMsg;
});
saveCachedMsgs(chatId, this._msgs);
this.renderMessages(this._msgs, true);
if (typeof showToast !== 'undefined') {
showToast('❌ Gift failed - no coins taken, try again');
}
return false;
}
myProfile.earnings = Math.max(0, Number(myProfile.earnings || 0) - Number(gift.coins || 0));
myProfile.coins = Math.max(0, Number(myProfile.coins || 0) - Number(gift.coins || 0));
saveMyProfileFemale();
try {
var dbD = getDB();
if (dbD) {
dbD.ref('users/' + _safeFbId(_myRawId()) + '/earnings').transaction(function(c) {
return Math.max(0, (Number(c || 0) - Number(gift.coins || 0)));
});
dbD.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(function(c) {
return Math.max(0, (Number(c || 0) - Number(gift.coins || 0)));
});
}
} catch (e) {}
if (document.getElementById(pid)) {
document.getElementById(pid).remove();
}
if (typeof showToast !== 'undefined') {
showToast('🎁 Gift sent - ' + gift.coins + ' coins');
}
};
function giftClosePanel() {
var p = document.getElementById('giftPanelPopup');
if (p) {
p.remove();
}
}
window.giftClosePanel = giftClosePanel;
window.ChatManager = ChatManager;
window.chatsLoading = false;
window.openChatById = function(id) {
if (typeof id === 'number') {
return ChatManager.openChatByIndex(id);
}
return ChatManager.openChatById(id);
};
window.openChatByIndex = function(idx) {
return ChatManager.openChatByIndex(idx);
};
window.openChatFromProfile = function(id) {
return window.openChatById(id);
};
window.openChatFromHome = function(id) {
return window.openChatById(id);
};
window.openChats = function() {
return ChatManager.openInbox();
};
window.showChats = function() {
return ChatManager.openInbox();
};
window.openInbox = function() {
return ChatManager.openInbox();
};
window.openInboxSafe = function() {
if (window.ChatManager && ChatManager.openInbox) {
ChatManager.openInbox();
} else {
alert('Chat not loaded - female.js failed. Check script line is female.js?v=1056');
}
};
window.toggleFollowInChat = async function(btn) {
var u = ChatManager.currentChatUser;
if (!u) {
return;
}
var b = btn || document.getElementById('chatFollowBtn');
var isF = b && b.textContent.indexOf('Following') >= 0;
if (b) {
b.textContent = isF ? '+ Follow' : '✓ Following';
b.style.background = isF ? '#E91E63' : '#25D366';
b.disabled = true;
}
try {
if (typeof toggleFollow === 'function') {
await toggleFollow(u);
}
} catch (e) {}
if (b) {
b.disabled = false;
}
if (typeof updateChatFollowUI === 'function') {
try {
updateChatFollowUI();
} catch (e) {}
}
setTimeout(function() {
var bb = document.getElementById('chatFollowBtn');
if (bb && !isF && bb.textContent.indexOf('Following') < 0) {
bb.textContent = '✓ Following';
bb.style.background = '#25D366';
}
}, 300);
};
window.sendFriendRequestInChat = function() {
var u = ChatManager.currentChatUser;
if (!u) {
return;
}
if (typeof sendFriendRequest === 'function') {
sendFriendRequest(u);
}
};
window.selectGiftBtn = function(el) {
if (!el) {
return;
}
ChatManager.selectGift(Number(el.getAttribute('data-idx') || 0), el.getAttribute('data-panel') || 'giftPanelPopup');
};
window.releaseMyPending = releaseMyPending;
window.showPendingBanner = showPendingBanner;
window.refreshMyEarningsFromFirebase = refreshMyEarningsFromFirebase;
try {
_listenForIncomingCalls();
} catch (e) {}
try {
setTimeout(function() {
if (typeof _listenGlobalNotifs === 'function') {
_listenGlobalNotifs();
}
}, 1500);
} catch (e) {}
try {
setInterval(function() {
if (typeof checkMyExpiredPending === 'function') {
checkMyExpiredPending();
}
}, 60000);
} catch (e) {}
try {
setTimeout(function() {
_autoDeleteOldChats(true);
}, 5000);
} catch (e) {}
try {
setInterval(function() {
_autoDeleteOldChats(true);
}, 60 * 60 * 1000);
} catch (e) {}
(function() {
function closeTopPopups() {
var closed = false;
var ids = ['giftPanelPopup', 'incomePopup', 'voiceRecBar', 'callScreen'];
for (var i = 0; i < ids.length; i++) {
var el = document.getElementById(ids[i]);
if (el && el.style.display !== 'none' && el.style.display !== '') {
el.style.display = 'none';
closed = true;
}
}
return closed;
}
window.addEventListener('popstate', function() {
var was = closeTopPopups();
if (was) {
return;
}
var chat = document.getElementById('chatPopup');
if (chat) {
try {
ChatManager.closeChat();
} catch (e2) {
chat.remove();
}
return;
}
var inbox = document.getElementById('chatInboxPopup');
if (inbox) {
inbox.remove();
return;
}
});
})();
// --- END OF FILE - v1056 SPACED FINAL ---
