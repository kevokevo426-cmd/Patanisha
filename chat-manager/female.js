// ===== chat-manager/female.js - FEMALE = ROOT index.html =====
// v1056 SPACED FINAL - v1055 + 6 patches only. Do NOT edit after this.
// PART 1 of 3 - Paste Part 1, then Part 2, then Part 3, in one file.
window.FEMALE_RUNS = true;
(function() {
  try {
    var p = JSON.parse(localStorage.getItem('patanisha_myProfile_female') || 'null');
    if (!p) {
      var g = JSON.parse(localStorage.getItem('patanisha_myProfile') || 'null');
      if (g && String(g.gender || '').toLowerCase().startsWith('female')) {
        p = g;
      }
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
  try {
    return _normId((typeof myProfile !== 'undefined' && myProfile && (myProfile.displayId || myProfile.id || myProfile.userId)) || '');
  } catch (e) {
    return '';
  }
}
function _myRawId() {
  try {
    return _normId((typeof myProfile !== 'undefined' && myProfile && (myProfile.id || myProfile.displayId)) || '');
  } catch (e) {
    return '';
  }
}
function _otherId(u) {
  return _normId(typeof u === 'string' ? u : (u && (u.displayId || u.id || u.userId) || ''));
}
function _msgKeyFor(m) {
  return m._key || m.key || m.id || ('ts_' + (m.ts || 0) + '_' + (m.fromId || ''));
}
function _withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise(function(resolve) {
      setTimeout(function() {
        resolve(null);
      }, ms);
    })
  ]);
}
function formatCallTime(s) {
  s = Math.floor(s || 0);
  if (s < 60) {
    return s + ' sec';
  }
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function saveMyProfileFemale() {
  if (typeof myProfile === 'undefined' || !myProfile) {
    return;
  }
  myProfile.gender = 'Female';
  try {
    localStorage.setItem('patanisha_myProfile_female', JSON.stringify(myProfile));
  } catch (e) {}
  try {
    localStorage.setItem('patanisha_myProfile', JSON.stringify(myProfile));
  } catch (e) {}
}
// SINGLE SOURCE: _myRawId() ONLY
var _ladyCreditKeys = {};
function creditLadyCoins(amount, reason, dedupeKey) {
  try {
    amount = Number(amount || 0);
    if (!amount) {
      return 0;
    }
    if (!myProfile || !_myId()) {
      return 0;
    }
    if (dedupeKey) {
      if (_ladyCreditKeys[dedupeKey]) {
        return 0;
      }
      _ladyCreditKeys[dedupeKey] = 1;
    }
    var db = getDB();
    myProfile.earnings = Number(myProfile.earnings || 0) + amount;
    myProfile.coins = Number(myProfile.coins || 0) + amount;
    myProfile.earningsBalance = myProfile.earnings;
    saveMyProfileFemale();
    if (db) {
      try {
        db.ref('users/' + _safeFbId(_myRawId()) + '/earnings').transaction(function(cur) {
          return (Number(cur || 0) + amount);
        });
      } catch (e) {}
      try {
        db.ref('users/' + _safeFbId(_myRawId()) + '/coins').transaction(function(cur) {
          return (Number(cur || 0) + amount);
        });
      } catch (e) {}
      try {
        db.ref('earnings/' + _safeFbId(_myRawId())).push({
          amount: amount,
          reason: reason || 'Gift',
          fromName: (window.ChatManager && ChatManager.currentChatUser) ? ChatManager.currentChatUser.name : '',
          ts: Date.now()
        });
      } catch (e) {}
    }
    var hc = document.getElementById('chatHeaderCoins');
    if (hc) {
      hc.textContent = '💰 ' + (myProfile.earnings || 0);
    }
    if (typeof syncTopEarnings === 'function') {
      try {
        syncTopEarnings();
      } catch (e) {}
    }
    if (typeof loadEarnings === 'function') {
      try {
        loadEarnings();
      } catch (e) {}
    }
    return amount;
  } catch (e) {
    return 0;
  }
}
window.creditLadyCoins = creditLadyCoins;
function saveTalkedTo(o) {
  if (!myProfile || !_myId() || !o || !o.id) {
    return;
  }
  try {
    var kk = 'patanisha_talkedTo_' + _myId();
    var a = JSON.parse(localStorage.getItem(kk) || '[]');
    var ex = a.find(function(x) {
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
    localStorage.setItem(kk, JSON.stringify(a.slice(0, 100)));
  } catch (e) {}
}
function getTalkedTo() {
  if (!myProfile || !_myId()) {
    return [];
  }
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
    localStorage.setItem('patanisha_msgs_' + id, JSON.stringify((msgs || []).slice(-100)));
  } catch (e) {}
}
// ---- AUTODELETE SAFE: local only, never delete shared Firebase chats ----
var _autoDeleteRunning = false;
async function _autoDeleteOldChats(silent) {
  try {
    if (_autoDeleteRunning) {
      return 0;
    }
    if (!myProfile || !_myId()) {
      return 0;
    }
    _autoDeleteRunning = true;
    var talked = getTalkedTo();
    if (!talked.length) {
      _autoDeleteRunning = false;
      return 0;
    }
    var now = Date.now();
    var WEEK = 7 * 24 * 60 * 60 * 1000;
    var currentId = (window.ChatManager && ChatManager.currentChatUser) ? String(_otherId(ChatManager.currentChatUser)) : '';
    var sorted = talked.slice().sort(function(a, b) {
      return (b.lastTs || 0) - (a.lastTs || 0);
    });
    var toDelete = [];
    var seenDel = {};
    sorted.forEach(function(t) {
      var tid = String(_otherId(t));
      if (tid === currentId) {
        return;
      }
      if ((now - (t.lastTs || 0)) > WEEK) {
        if (!seenDel[tid]) {
          seenDel[tid] = 1;
          toDelete.push(t);
        }
      }
    });
    var over = sorted.slice(10);
    over.forEach(function(t) {
      var tid = String(_otherId(t));
      if (tid === currentId) {
        return;
      }
      if (!seenDel[tid]) {
        seenDel[tid] = 1;
        toDelete.push(t);
      }
    });
    if (!toDelete.length) {
      _autoDeleteRunning = false;
      return 0;
    }
    var delIds = toDelete.map(function(t) {
      return String(_otherId(t));
    });
    var remaining = talked.filter(function(t) {
      return delIds.indexOf(String(_otherId(t))) < 0;
    });
    try {
      localStorage.setItem('patanisha_talkedTo_' + _myId(), JSON.stringify(remaining));
    } catch (e) {}
    var db = getDB();
    for (var i = 0; i < toDelete.length; i++) {
      var u = toDelete[i];
      try {
        var cids = _allChatIds(u);
        for (var c = 0; c < cids.length; c++) {
          try {
            localStorage.removeItem('patanisha_msgs_' + cids[c]);
          } catch (e) {}
          // SAFE: never delete shared Firebase chats
        }
      } catch (e) {}
      try {
        if (db) {
          await db.ref('pendingEarnings/' + _safeFbId(_myId())).once('value').then(function(snap) {
            snap.forEach(function(ch) {
              var v = ch.val() || {};
              if (String(v.fromId) === String(_otherId(u)) && v.status === 'pending') {
                db.ref('pendingEarnings/' + _safeFbId(_myId()) + '/' + ch.key).remove().catch(function() {});
              }
            });
          });
        }
      } catch (e) {}
    }
    _autoDeleteRunning = false;
    if (!silent && typeof showToast !== 'undefined' && toDelete.length) {
      showToast('🧹 Autodeleted ' + toDelete.length + ' old chat(s)');
    }
    return toDelete.length;
  } catch (e) {
    _autoDeleteRunning = false;
    return 0;
  }
}
window._autoDeleteOldChats = _autoDeleteOldChats;
function showTopPopup(t, bg) {
  var o = document.getElementById('globalTopPopup');
  if (o) {
    o.remove();
  }
  var d = document.createElement('div');
  d.id = 'globalTopPopup';
  d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999999;background:' + (bg || '#E91E63') + ';color:#fff;padding:14px 16px;text-align:center;font-weight:800;font-size:14px;cursor:pointer';
  d.textContent = t;
  d.onclick = function() {
    d.remove();
    if (window._lastNotifyUser && window.ChatManager) {
      try {
        ChatManager.openChat(window._lastNotifyUser);
      } catch (e) {}
    }
  };
  document.body.appendChild(d);
  setTimeout(function() {
    if (d.parentNode) {
      d.remove();
    }
  }, 8000);
}
window.showTopPopup = showTopPopup;
function _notifyEverywhere(type, fromName, preview, fromUser) {
  if (fromUser) {
    window._lastNotifyUser = fromUser;
  }
  var icon = '💬';
  if (type === 'voice_call') {
    icon = '📞';
  }
  if (type === 'video_call') {
    icon = '📹';
  }
  if (type === 'voice_note') {
    icon = '🎤';
  }
  if (type === 'photo') {
    icon = '📷';
  }
  if (type === 'video') {
    icon = '🎬';
  }
  if (type === 'gift') {
    icon = '🎁';
  }
  showTopPopup(icon + ' ' + fromName + ': ' + preview, '#E91E63');
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(icon + ' ' + fromName, { body: preview, icon: 'logo-192.png' });
    }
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
      if (m === x) {
        return;
      }
      var c = getChatId(m, x);
      if (!s[c]) {
        s[c] = 1;
        o.push(c);
      }
    });
  });
  if (!o.length) {
    o.push(getChatId(_myId(), _otherId(toUser)));
  }
  return o;
}
async function writeAll(toUser, msg) {
  var db = getDB();
  if (!db) {
    throw new Error('Firebase not loaded');
  }
  var ids = _allChatIds(toUser);
  var k = null;
  for (var i = 0; i < ids.length; i++) {
    var r = db.ref('chats/' + ids[i] + '/messages').push();
    if (i === 0) {
      k = r.key;
    }
    await r.set(msg);
    try {
      var now = Date.now();
      db.ref('chats/' + ids[i] + '/meta').update({
        aId: _myId(),
        bId: _otherId(toUser),
        aName: myProfile.name,
        bName: toUser.name,
        lastMsg: msg.text || 'Message',
        lastTs: now
      }).catch(function() {});
      db.ref('chats/' + ids[i] + '/meta/unread_' + _otherId(toUser)).transaction(function(c) {
        return (Number(c) || 0) + 1;
      }).catch(function() {});
      db.ref('chats/' + ids[i] + '/meta/unread_' + _myId()).set(0).catch(function() {});
    } catch (e) {}
  }
  return k;
}
function _listenGlobalNotifs() {
  var db = getDB();
  if (!db || !myProfile || !_myId()) {
    return;
  }
  if (window._globalNotifsOn) {
    return;
  }
  window._globalNotifsOn = true;
  try {
    db.ref('refundNotifications/' + _safeFbId(_myId())).on('child_added', function(snap) {
      var v = snap.val() || {};
      if (v._seen) {
        return;
      }
      db.ref('refundNotifications/' + _safeFbId(_myId()) + '/' + snap.key + '/_seen').set(1).catch(function() {});
      if (v.type === 'refund') {
        showTopPopup('⏰ ' + (v.toName || 'She') + ' did not reply, your ' + v.amount + ' coins is back 💰', '#FF9800');
      }
    });
    db.ref('missedCalls/' + _safeFbId(_myId())).on('child_added', function(snap) {
      var v = snap.val() || {};
      if (document.getElementById('callScreen') || document.getElementById('chatPopup')) {
        return;
      }
      if (v._topShown) {
        return;
      }
      db.ref('missedCalls/' + _safeFbId(_myId()) + '/' + snap.key + '/_topShown').set(1).catch(function() {});
      _notifyEverywhere(v.type === 'video' ? 'video_call' : 'voice_call', v.fromName || 'Someone', 'Missed ' + (v.type === 'video' ? 'Video' : 'Voice') + ' Call');
    });
  } catch (e) {}
}
window._listenGlobalNotifs = _listenGlobalNotifs;
async function refreshMyEarningsFromFirebase() {
  try {
    var db = getDB();
    if (!db || !myProfile) {
      return;
    }
    var s = await db.ref('users/' + _safeFbId(_myRawId())).once('value');
    var v = s.val() || {};
    myProfile.coins = Number(v.coins || 0);
    myProfile.earnings = Number(v.earnings || 0);
    saveMyProfileFemale();
    var hc = document.getElementById('chatHeaderCoins');
    if (hc) {
      hc.textContent = '💰 ' + (myProfile.earnings || 0);
    }
    if (typeof loadEarnings === 'function') {
      loadEarnings();
    }
    if (typeof syncTopEarnings === 'function') {
      syncTopEarnings();
    }
  } catch (e) {}
}
var _earningsListenerOn = false;
function _startEarningsLiveListener() {
  try {
    if (_earningsListenerOn) {
      return;
    }
    _earningsListenerOn = true;
    var db = getDB();
    if (!db || !myProfile) {
      return;
    }
    db.ref('users/' + _safeFbId(_myRawId()) + '/earnings').on('value', function(s) {
      var v = Number(s.val() || 0);
      if (myProfile) {
        myProfile.earnings = v;
      }
      var hc = document.getElementById('chatHeaderCoins');
      if (hc) {
        hc.textContent = '💰 ' + v;
      }
      if (typeof syncTopEarnings === 'function') {
        syncTopEarnings();
      }
    });
    db.ref('users/' + _safeFbId(_myRawId()) + '/coins').on('value', function(s) {
      var v = Number(s.val() || 0);
      if (myProfile) {
        myProfile.coins = v;
      }
    });
  } catch (e) {}
}
