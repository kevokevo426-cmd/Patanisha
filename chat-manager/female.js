// ===== chat-manager/female.js - FEMALE = ROOT index.html =====
// v1021n CLEAN: v1021i + v1021j (Chat taps by ID, no throw) + v1021k (video Sending never sticks) + v1021m (Back: Chat->Inbox->Home)
// 1) Batch credit - 1 reply = sum of batch 2) Dedupe AFTER success 3) Claim ALL pendings, both IDs, atomic 4) Unread receiver-only 5) Missed call direction per viewer 6) Incoming retry + poll + 60s 7) Video compress + awaited + never disappears 8) Female NEVER self-credits calls - Male settles once 9) Inbox max 20, msgs/income >7 days pruned
(function(){
  try{
    var p = JSON.parse(localStorage.getItem('patanisha_myProfile_female') || 'null');
    if(!p){
      var g = JSON.parse(localStorage.getItem('patanisha_myProfile') || 'null');
      if(g && String(g.gender||'').toLowerCase().startsWith('female')) p = g;
    }
    if(p && String(p.gender||'').toLowerCase().startsWith('male')){
      window.location.replace('/male/index.html');
    }
  }catch(e){}
})();
function getDB(){ return window.PatanishaDB || null; }
function getChatId(aId,bId){ return [String(aId),String(bId)].sort().join('_'); }
function getDisplayName(u){ return (u && (u.name || u.displayName)) || 'User'; }
function getAvatarUrl(u){ return (u && (u.avatar || u.photoURL || u.photo)) || 'https://via.placeholder.com/80'; }
function _safeFbId(id){ return String(id||'').replace(/[.$#\[\]\/]/g, '_'); }
function formatLastSeen(ts){
  if(!ts) return 'Offline';
  var diff = Date.now() - Number(ts); if(diff < 0) diff = 0;
  var min = Math.floor(diff / 60000);
  if(min < 10) return 'Online';
  if(min < 60) return min + 'min ago';
  var hrs = Math.floor(min / 60);
  if(hrs < 24) return hrs + (hrs===1 ? 'hr ago' : 'hrs ago');
  var days = Math.floor(hrs / 24);
  if(days === 1) return '1day ago';
  if(days < 7) return days + 'days ago';
  var weeks = Math.floor(days / 7);
  return weeks + (weeks===1 ? 'week ago' : 'weeks ago');
}
function isOnlineNow(u){
  if(!u) return false;
  if(u.online===true) return true;
  var ls = u.lastSeen || u.onlineAt || u.lastActive || u.lastTs || 0;
  return ls && (Date.now() - Number(ls) < 10*60*1000);
}
function saveMyProfileFemale(){
  if(typeof myProfile==='undefined'||!myProfile) return;
  myProfile.gender='Female';
  try{ localStorage.setItem('patanisha_myProfile_female', JSON.stringify(myProfile)); }catch(e){}
  try{ localStorage.setItem('patanisha_myProfile', JSON.stringify(myProfile)); }catch(e){}
}
function saveTalkedTo(other){
  if(!myProfile || !myProfile.id || !other || !other.id) return;
  try{
    let k='patanisha_talkedTo_'+myProfile.id;
    let arr=JSON.parse(localStorage.getItem(k)||'[]');
    let ex=arr.find(x=>x.id===other.id);
    if(ex){ ex.name=other.name; ex.avatar=other.avatar||ex.avatar; ex.lastTs=Date.now(); }
    else arr.unshift({id:other.id,name:other.name,avatar:other.avatar||'',lastTs:Date.now()});
    localStorage.setItem(k, JSON.stringify(arr.slice(0,100)));
  }catch(e){}
}
function getTalkedTo(){
  if(!myProfile || !myProfile.id) return [];
  try{ return JSON.parse(localStorage.getItem('patanisha_talkedTo_'+myProfile.id)||'[]'); }catch(e){ return []; }
}
function getCachedMsgs(chatId){
  try{ return JSON.parse(localStorage.getItem('patanisha_msgs_'+chatId)||'[]'); }catch(e){ return []; }
}
function saveCachedMsgs(chatId, msgs){
  try{
    var toCache = (msgs||[]).slice(-30).map(function(m){
      if(m && (m.type==='video' || m.type==='videoMsg') && m.video && String(m.video).length>2000) return Object.assign({}, m, {video:'', _videoTooBigForCache:1});
      if(m && m.type==='voice' && m.audio && String(m.audio).length>2000) return Object.assign({}, m, {audio:'', _audioTooBigForCache:1});
      return m;
    });
    localStorage.setItem('patanisha_msgs_'+chatId, JSON.stringify(toCache));
  }catch(e){}
}
const ESCROW_MS = 60 * 60 * 1000;
const VOICE_COST_PER_MIN = 50;
const VIDEO_COST_PER_MIN = 100;
const PHOTO_VIEW_COST = 20;
const VIDEO_VIEW_COST = 30;
const PHOTO_SEND_COST_MALE = 20;
const VIDEO_SEND_COST_MALE = 30;
const INBOX_MAX = 20;
const MSG_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
function showTopPopup(text, bg){
  var old=document.getElementById('globalTopPopup');
  if(old) old.remove();
  var d=document.createElement('div'); d.id='globalTopPopup';
  d.style.cssText='position:fixed;top:0;left:0;right:0;z-index:9999999;background:'+(bg||'#25D366')+';color:#fff;padding:14px 16px;text-align:center;font-weight:800;font-size:14px;box-shadow:0 4px 12px rgba(0,0,0,.3);cursor:pointer';
  d.textContent=text;
  d.onclick=function(){ d.remove(); };
  document.body.appendChild(d);
  setTimeout(function(){ if(d.parentNode) d.remove(); }, 8000);
}
window.showTopPopup=showTopPopup;
function _listenGlobalNotifs(){
  var db=getDB(); if(!db||!myProfile||!myProfile.id) return;
  if(window._globalNotifsOn) return; window._globalNotifsOn=true;
  try{
    db.ref('refundNotifications/'+myProfile.id).on('child_added', function(snap){
      var v=snap.val()||{};
      if(v._seen) return;
      db.ref('refundNotifications/'+myProfile.id+'/'+snap.key+'/_seen').set(1).catch(function(){});
      if(v.type==='refund'){
        showTopPopup('⏰ '+(v.toName||'She')+" didn't reply, your "+v.amount+" coins is back 💰", '#FF9800');
      }
    });
    db.ref('missedCalls/'+myProfile.id).on('child_added', function(snap){
      var v=snap.val()||{};
      if(document.getElementById('callScreen')||document.getElementById('chatPopup')) return;
      if(v._topShown) return;
      db.ref('missedCalls/'+myProfile.id+'/'+snap.key+'/_topShown').set(1).catch(function(){});
      showTopPopup('📞 Missed '+(v.type==='video'?'Video':'Voice')+' Call from '+(v.fromName||'Someone'), '#E91E63');
    });
  }catch(e){}
}
window._listenGlobalNotifs=_listenGlobalNotifs;
async function refreshMyEarningsFromFirebase(){
  try{
    const db=getDB(); if(!db||!myProfile) return;
    const s=await db.ref('users/'+myProfile.id).once('value');
    const v=s.val()||{};
    myProfile.coins=Number(v.coins||0); myProfile.earnings=Number(v.earnings||0);
    saveMyProfileFemale();
    const hc=document.getElementById('chatHeaderCoins'); if(hc) hc.textContent='💰 '+(myProfile.earnings||0);
    if(typeof loadEarnings==='function') loadEarnings();
    if(typeof syncTopEarnings==='function') syncTopEarnings();
  }catch(e){}
}
let _earningsListenerOn = false;
function _startEarningsLiveListener(){
  try{
    if(_earningsListenerOn) return; _earningsListenerOn=true;
    const db=getDB(); if(!db||!myProfile) return;
    db.ref('users/'+myProfile.id+'/earnings').on('value', function(s){
      var v = Number(s.val()||0);
      if(myProfile) myProfile.earnings=v;
      saveMyProfileFemale();
      var hc=document.getElementById('chatHeaderCoins'); if(hc) hc.textContent='💰 '+v;
      if(typeof syncTopEarnings==='function') syncTopEarnings();
    });
    db.ref('users/'+myProfile.id+'/coins').on('value', function(s){
      var v = Number(s.val()||0);
      if(myProfile) myProfile.coins=v;
    });
  }catch(e){}
}
function _bumpUnread(chatId, toUser, lastMsg){
  try{
    var db=getDB(); if(!db||!toUser||!toUser.id) return;
    if(String(toUser.id)===String(myProfile.id)) return;
    var now=Date.now();
    db.ref('chats/'+chatId+'/meta').update({aId:myProfile.id,bId:toUser.id,aName:myProfile.name,bName:toUser.name,lastMsg:lastMsg,lastTs:now}).catch(()=>{});
    db.ref('chats/'+chatId+'/meta/unread_'+toUser.id).transaction(function(c){ return (Number(c)||0)+1; }).catch(()=>{});
    db.ref('chats/'+chatId+'/meta/unread_'+myProfile.id).set(0).catch(()=>{});
    db.ref('userInbox/'+toUser.id+'/'+myProfile.id).set({id:myProfile.id,name:myProfile.name,avatar:myProfile.avatar||'',lastMsg:lastMsg,lastTs:now}).catch(()=>{});
    db.ref('userInbox/'+myProfile.id+'/'+toUser.id).set({id:toUser.id,name:toUser.name,avatar:toUser.avatar||'',lastMsg:lastMsg,lastTs:now}).catch(()=>{});
  }catch(e){}
}
function _clearUnread(chatId){
  try{
    var db=getDB(); if(!db||!chatId) return;
    db.ref('chats/'+chatId+'/meta/unread_'+myProfile.id).set(0).catch(()=>{});
    db.ref('chats/'+chatId+'/messages').once('value').then(function(snap){
      var updates={};
      snap.forEach(function(c){ var m=c.val()||{}; if(m.fromId!==myProfile.id && m.status!=='read') updates[c.key+'/status']='read'; });
      if(Object.keys(updates).length) db.ref('chats/'+chatId+'/messages').update(updates).catch(()=>{});
    }).catch(()=>{});
  }catch(e){}
}
async function pruneOldChats(){
  try{
    var db=getDB(); if(!db||!myProfile) return;
    var talked=getTalkedTo();
    if(talked.length>INBOX_MAX){
      talked.sort(function(a,b){ return (b.lastTs||0)-(a.lastTs||0); });
      var keep=talked.slice(0,INBOX_MAX);
      try{ localStorage.setItem('patanisha_talkedTo_'+myProfile.id, JSON.stringify(keep)); }catch(e){}
    }
    if(ChatManager.currentChatId){
      var cutoff=Date.now()-MSG_RETENTION_MS;
      var snap=await db.ref('chats/'+ChatManager.currentChatId+'/messages').orderByChild('ts').endAt(cutoff).once('value');
      var updates={}; snap.forEach(function(c){ updates[c.key]=null; });
      if(Object.keys(updates).length) await db.ref('chats/'+ChatManager.currentChatId+'/messages').update(updates);
    }
  }catch(e){}
}
let _releasing = {};
async function releaseMyPending(fromUser){
  const db = getDB(); if(!db || !myProfile || !fromUser || !fromUser.id) return 0;
  var msgs = (ChatManager._msgs||[]).slice();
  var fromIds = [String(fromUser.id)];
  if(fromUser.displayId) fromIds.push(String(fromUser.displayId));
  var lastBoy = null;
  for(var i=msgs.length-1;i>=0;i--){
    var m=msgs[i]||{};
    if(m.type==='call-event') continue;
    if(fromIds.indexOf(String(m.fromId||''))>=0){ lastBoy=m; break; }
    if(String(m.toId||'')===String(myProfile.id) && String(m.fromId||'')!==String(myProfile.id)){ lastBoy=m; break; }
  }
  if(!lastBoy) return 0;
  var dedupeKey = 'reply_'+fromUser.id+'_'+(lastBoy.ts||'');
  if(_releasing[dedupeKey]) return 0;
  _releasing[dedupeKey] = true;
  try{
    var seen = [];
    try{ seen = JSON.parse(localStorage.getItem('patanisha_replied_credit')||'[]'); }catch(e){ seen=[]; }
    if(seen.indexOf(dedupeKey)>=0) return 0;
    var batchTotal = 0;
    var _lastBoyIdx = -1;
    for(var _fi=msgs.length-1;_fi>=0;_fi--){ if(msgs[_fi]===lastBoy){ _lastBoyIdx=_fi; break; } }
    if(_lastBoyIdx<0){
      for(var _fi2=msgs.length-1;_fi2>=0;_fi2--){ if(msgs[_fi2] && msgs[_fi2].ts===lastBoy.ts && fromIds.indexOf(String(msgs[_fi2].fromId||''))>=0){ _lastBoyIdx=_fi2; break; } }
    }
    for(var b=_lastBoyIdx;b>=0;b--){
      var bm=msgs[b]||{};
      if(bm.type==='call-event') continue;
      if(String(bm.fromId||'')===String(myProfile.id)) break;
      if(fromIds.indexOf(String(bm.fromId||''))<0 && String(bm.toId||'')!==String(myProfile.id)) break;
      batchTotal += (bm.cost!=null ? Number(bm.cost) : (bm.coins!=null ? Number(bm.coins) : (bm.giftCoins!=null ? Number(bm.giftCoins) : 10)));
      if(batchTotal>10000) break;
    }
    if(batchTotal<=0) batchTotal = 10;
    var total = 0;
    var myIds = [myProfile.id, myProfile.displayId].filter(Boolean);
    myIds = myIds.filter(function(v,i){ return myIds.indexOf(v)===i; });
    for(var k=0;k<myIds.length;k++){
      try{
        var bucket = _safeFbId(myIds[k]);
        var snap = await db.ref('pendingEarnings/'+bucket).once('value');
        var toClaim = [];
        snap.forEach(function(c){
          var v=c.val()||{};
          if(v.status==='pending' && fromIds.indexOf(String(v.fromId||''))>=0){ toClaim.push({key:c.key, amount:Number(v.amount)||0, bucket:bucket}); }
        });
        for(var j=0;j<toClaim.length;j++){
          var item = toClaim[j];
          var claimed = false;
          try{
            await db.ref('pendingEarnings/'+item.bucket+'/'+item.key+'/status').transaction(function(cur){
              if(cur==='pending'){ claimed=true; return 'released'; }
              return cur;
            });
          }catch(e){ claimed=false; }
          if(claimed) total += item.amount;
        }
      }catch(e){ console.log('release bucket skipped', myIds[k], e && e.message); }
    }
    if(total===0) total = batchTotal;
    var credited = false;
    try{
      await db.ref('users/'+_safeFbId(myProfile.id)+'/earnings').transaction(function(c){ return (Number(c)||0)+total; });
      credited = true;
    }catch(e){ console.log('earnings txn failed', e); }
    try{ await db.ref('users/'+_safeFbId(myProfile.id)+'/coins').transaction(function(c){ return (Number(c)||0)+total; }); }catch(e){}
    try{ await db.ref('earnings/'+_safeFbId(myProfile.id)).push({amount:total, reason:'Chat reply to '+fromUser.name, fromId:fromUser.id, fromName:fromUser.name, ts:Date.now()}); }catch(e){}
    try{ await db.ref('coinHistory/'+_safeFbId(myProfile.id)).push({amount:total, reason:'Chat reply to '+fromUser.name, fromId:fromUser.id, fromName:fromUser.name, ts:Date.now()}); }catch(e){}
    if(!credited) console.log('release: Firebase earnings txn blocked, crediting locally');
    myProfile.earnings = (myProfile.earnings||0) + total;
    myProfile.coins = (myProfile.coins||0) + total;
    saveMyProfileFemale();
    seen.push(dedupeKey); if(seen.length>300) seen=seen.slice(-300);
    try{ localStorage.setItem('patanisha_replied_credit', JSON.stringify(seen)); }catch(e){}
    try{
      var _amounts = JSON.parse(localStorage.getItem('patanisha_credit_amounts')||'{}');
      _amounts[dedupeKey] = total;
      localStorage.setItem('patanisha_credit_amounts', JSON.stringify(_amounts));
    }catch(e){}
    var hc = document.getElementById('chatHeaderCoins'); if(hc) hc.textContent = '💰 '+(myProfile.earnings||0);
    if(typeof showToast!=='undefined') showToast('✅ +'+total+' coins - you replied to '+fromUser.name);
    if(typeof loadEarnings==='function') loadEarnings();
    if(typeof syncTopEarnings==='function') syncTopEarnings();
    if(ChatManager._msgs) ChatManager.renderMessages(ChatManager._msgs);
    return total;
  }catch(e){
    console.log('releaseMyPending outer FAILED', e);
    return 0;
  } finally {
    delete _releasing[dedupeKey];
  }
}
function _msgKeyFor(m){ return m._key || m.key || m.id || ('ts_'+(m.ts||0)+'_'+(m.fromId||'')); }
function _isMediaUnlockedForMe(m){
  if(!m) return true;
  if(!m.lockedForMale) return true;
  if(typeof myProfile!=='undefined' && myProfile && String(myProfile.gender||'').toLowerCase().startsWith('female')) return true;
  try{
    var vb = m.viewedBy || {};
    if(Array.isArray(vb)) return vb.indexOf(myProfile.id)>=0;
    if(typeof vb==='object') return !!vb[myProfile.id];
  }catch(e){}
  return false;
}
async function unlockMedia(msgKey, cost, typeLabel){
  try{
    const db = getDB();
    if(!db || !ChatManager.currentChatId) return false;
    if(typeof myProfile!=='undefined' && myProfile && String(myProfile.gender||'').toLowerCase().startsWith('female')) return true;
    cost = Number(cost||0);
    var myCoins = Number(myProfile.coins||0);
    try{
      var s = await db.ref('users/'+myProfile.id+'/coins').once('value');
      if(s.val()!=null) myCoins = Number(s.val());
    }catch(e){}
    if(myCoins < cost){
      if(typeof showToast!=='undefined') showToast('❌ Not enough coins - need '+cost+' to view this '+typeLabel+'. Recharge to view.');
      if(confirm('Not enough coins to view this '+typeLabel+' ('+cost+' coins). Recharge now?')){ if(typeof openTopUp==='function') openTopUp(); else if(typeof showToast!=='undefined') showToast('Go to Top Up to recharge'); }
      return false;
    }
    var ok = false;
    await db.ref('users/'+myProfile.id+'/coins').transaction(function(cur){
      cur = Number(cur||0);
      if(cur < cost) return cur;
      ok = true;
      return cur - cost;
    });
    if(!ok){
      if(typeof showToast!=='undefined') showToast('❌ Not enough coins - recharge to view.');
      return false;
    }
    myProfile.coins = myCoins - cost;
    try{ localStorage.setItem('patanisha_myProfile_male', JSON.stringify(myProfile)); localStorage.setItem('patanisha_myProfile', JSON.stringify(myProfile)); }catch(e){}
    try{
      var chatMsgs = ChatManager._msgs||[];
      var target = chatMsgs.find(function(x){ return _msgKeyFor(x)===String(msgKey); });
      var senderId = target ? target.fromId : (ChatManager.currentChatUser ? ChatManager.currentChatUser.id : null);
      if(senderId && senderId!==myProfile.id){
        await db.ref('users/'+senderId+'/earnings').transaction(function(c){ return (Number(c)||0)+cost; });
        await db.ref('users/'+senderId+'/coins').transaction(function(c){ return (Number(c)||0)+cost; });
        var _viewerName = myProfile.name||'Viewer';
        await db.ref('earnings/'+senderId).push({amount:cost, reason:(typeLabel==='video'?'Video':'Photo')+' view - paid by '+_viewerName, fromId:myProfile.id, fromName:_viewerName, ts:Date.now()});
        await db.ref('coinHistory/'+senderId).push({amount:cost, reason:(typeLabel==='video'?'Video':'Photo')+' view - paid by '+_viewerName, fromId:myProfile.id, fromName:_viewerName, ts:Date.now()});
      }
    }catch(e){}
    try{ await db.ref('chats/'+ChatManager.currentChatId+'/messages/'+msgKey+'/viewedBy/'+myProfile.id).set(true); }catch(e){}
    try{
      var mm = (ChatManager._msgs||[]).find(function(x){ return _msgKeyFor(x)===String(msgKey); });
      if(mm){ if(!mm.viewedBy || typeof mm.viewedBy!=='object') mm.viewedBy={}; mm.viewedBy[myProfile.id]=true; saveCachedMsgs(ChatManager.currentChatId, ChatManager._msgs); }
    }catch(e){}
    if(typeof showToast!=='undefined') showToast('✅ -'+cost+' coins - '+typeLabel+' unlocked');
    ChatManager.renderMessages(ChatManager._msgs||[]);
    return true;
  }catch(e){ console.log('unlockMedia',e); return false; }
}
window.unlockMedia = unlockMedia;
function _mediaHtml(m, mine){
  var isPhoto = (m.type==='photo');
  var isVideo = (m.type==='video' || m.type==='videoMsg');
  if(!isPhoto && !isVideo) return null;
  var key = _msgKeyFor(m);
  var unlocked = _isMediaUnlockedForMe(m);
  if(isPhoto){
    var src = m.photo || m.url || m.media || '';
    if(!m.lockedForMale || unlocked || mine){
      return '<div style="position:relative;display:inline-block;max-width:200px"><img src="'+src+'" draggable="false" style="max-width:200px;border-radius:10px;pointer-events:none;user-select:none"><div style="position:absolute;inset:0;background:transparent;z-index:2"></div><div style="position:absolute;bottom:6px;right:6px;background:rgba(0,0,0,0.6);color:#fff;font-size:10px;padding:2px 6px;border-radius:8px">🔒 Private</div></div>';
    }
    return '<div style="position:relative;width:200px;height:140px;border-radius:10px;overflow:hidden;background:#222;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px">'
      + '<div style="font-size:36px;filter:blur(1px)">📷</div><b style="font-size:13px;margin-top:6px">🔒 Locked Photo</b><span style="font-size:11px;color:#ccc">Pay '+PHOTO_VIEW_COST+' coins to view</span>'
      + '<button onclick="unlockMedia(\''+key+'\','+PHOTO_VIEW_COST+',\'photo\')" style="margin-top:8px;background:#FF8C00;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">👁️ View - '+PHOTO_VIEW_COST+' coins</button></div>';
  }
  if(isVideo){
    var vsrc = m.video || m.url || m.media || '';
    if(!m.lockedForMale || unlocked || mine){
      return '<video controls controlsList="nodownload" src="'+vsrc+'" style="max-width:220px;border-radius:10px"></video>';
    }
    return '<div style="position:relative;width:220px;height:140px;border-radius:10px;overflow:hidden;background:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;padding:10px">'
      + '<div style="font-size:36px">🎬</div><b style="font-size:13px;margin-top:6px">🔒 Locked Video</b><span style="font-size:11px;color:#ccc">Pay '+VIDEO_VIEW_COST+' coins to watch</span>'
      + '<button onclick="unlockMedia(\''+key+'\','+VIDEO_VIEW_COST+',\'video\')" style="margin-top:8px;background:#FF8C00;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;cursor:pointer">▶️ Watch - '+VIDEO_VIEW_COST+' coins</button></div>';
  }
  return null;
}
async function showPendingBanner(otherUser){
  try{
    const db = getDB(); if(!db || !myProfile || !otherUser) return;
    const snap = await db.ref('pendingEarnings/'+_safeFbId(myProfile.id)).once('value');
    let total=0, soonest=0;
    snap.forEach(c=>{
      const v=c.val()||{};
      if(v.status==='pending' && (String(v.fromId||'')===String(otherUser.id) || (otherUser.displayId && String(v.fromId||'')===String(otherUser.displayId)))){ total+=Number(v.amount)||0; if(!soonest||v.expiresAt<soonest) soonest=v.expiresAt; }
    });
    const el=document.getElementById('pendingBanner');
    if(!el) return;
    if(total>0){
      const minsLeft=Math.max(0, Math.ceil((soonest-Date.now())/60000));
      el.style.display='block';
      el.innerHTML='⏳ <b>'+total+' coins HELD</b> from '+otherUser.name+' - reply within '+minsLeft+' min to earn! If you don\'t reply, they go back to him.';
    } else { el.style.display='none'; }
  }catch(e){}
}
async function checkMyExpiredPending(){
  try{
    const db=getDB(); if(!db||!myProfile) return;
    const snap=await db.ref('pendingEarnings/'+_safeFbId(myProfile.id)).once('value');
    snap.forEach(function(c){
      const v=c.val()||{};
      if(v.status==='refunded' && v._notified!==1){
        db.ref('pendingEarnings/'+_safeFbId(myProfile.id)+'/'+c.key+'/_notified').set(1).catch(function(){});
        return;
      }
      if(v.status==='pending' && v.expiresAt && Date.now() > Number(v.expiresAt)){
        db.ref('pendingEarnings/'+_safeFbId(myProfile.id)+'/'+c.key+'/status').set('refunded').catch(function(){});
        db.ref('users/'+v.fromId+'/coins').transaction(function(cur){ return (Number(cur)||0) + Number(v.amount||0); }).catch(function(){});
        db.ref('coinHistory/'+v.fromId).push({amount:Number(v.amount||0), reason:'Refund - '+(myProfile.name||'Lady')+" didn't reply in 60 min", ts:Date.now()}).catch(function(){});
        db.ref('refundNotifications/'+v.fromId).push({type:'refund', amount:Number(v.amount||0), toName:myProfile.name||'She', toId:myProfile.id, fromId:v.fromId, reason:v.reason||'Chat', ts:Date.now(), _seen:0}).catch(function(){});
      }
    });
  }catch(e){}
}
async function isBlocked(otherId){
  if(!myProfile || !otherId) return false;
  try{ const db=getDB(); if(!db) return false; const s=await db.ref('blocks/'+myProfile.id+'/'+otherId).once('value'); return !!s.val(); }catch(e){ return false; }
}
async function isBlockedByOther(otherId){
  if(!myProfile || !otherId) return false;
  try{ const db=getDB(); if(!db) return false; const s=await db.ref('blocks/'+otherId+'/'+myProfile.id).once('value'); return !!s.val(); }catch(e){ return false; }
}
async function updateBlockUI(){
  const btn=document.getElementById('chatBlockBtn'); const u=(window.ChatManager && ChatManager.currentChatUser);
  if(!btn||!u) return;
  const blocked=await isBlocked(u.id);
  btn.textContent = blocked ? 'Unblock' : 'Block';
  btn.style.background = blocked ? '#D32F2F' : '#333';
  const inp=document.getElementById('chatInput');
  if(inp){ inp.disabled=blocked; inp.placeholder = blocked ? 'You blocked this user - Unblock to chat' : inp.placeholder; }
}
async function toggleBlockUser(){
  const u=(window.ChatManager && ChatManager.currentChatUser); if(!u) return;
  const db=getDB(); if(!db) return;
  const blocked=await isBlocked(u.id);
  if(blocked){
    await db.ref('blocks/'+myProfile.id+'/'+u.id).remove();
    showToast('✅ Unblocked '+u.name);
  } else {
    if(!confirm('Block '+u.name+'? You will not receive their messages or calls.')) return;
    await db.ref('blocks/'+myProfile.id+'/'+u.id).set({blockedId:u.id, blockedName:u.name, ts:Date.now()});
    showToast('🚫 Blocked '+u.name);
  }
  updateBlockUI();
}
window.toggleBlockUser = toggleBlockUser;
const INCOME_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
function incomeCutoff(){ return Date.now() - INCOME_RETENTION_MS; }
async function pruneOldIncome(){
  if(!myProfile || !myProfile.id) return;
  const db = getDB(); if(!db) return;
  const cutoff = incomeCutoff();
  const ids = [myProfile.id];
  if(myProfile.displayId && myProfile.displayId !== myProfile.id) ids.push(myProfile.displayId);
  for(const uid of ids){
    for(const node of ['earnings','coinHistory']){
      try{
        const snap = await db.ref(node+'/'+_safeFbId(uid)).once('value');
        const updates = {}; let hasOld=false;
        snap.forEach(c => {
          const v = c.val() || {}; const ts = v.ts || v.createdAt || 0;
          if(ts && ts < cutoff){ updates[c.key] = null; hasOld=true; }
        });
        if(hasOld) await db.ref(node+'/'+_safeFbId(uid)).update(updates);
      }catch(e){ console.log('prune income', e); }
    }
    try{
      const psnap = await db.ref('pendingEarnings/'+_safeFbId(uid)).once('value');
      const pu={}; let hasP=false;
      psnap.forEach(c=>{ const v=c.val()||{}; if(v.status!=='pending' && (v.ts||0) < cutoff){ pu[c.key]=null; hasP=true; } });
      if(hasP) await db.ref('pendingEarnings/'+_safeFbId(uid)).update(pu);
    }catch(e){}
  }
  try{
    ['patanisha_earnings_','patanisha_income_'].forEach(prefix => {
      const k = prefix + myProfile.id;
      let arr = JSON.parse(localStorage.getItem(k) || '[]');
      const kept = arr.filter(x => (x.ts||0) >= cutoff);
      if(kept.length !== arr.length) localStorage.setItem(k, JSON.stringify(kept));
    });
  }catch(e){}
}
window.pruneOldIncome = pruneOldIncome;
async function deleteIncomeEntry(fbKey, node){
  if(!myProfile || !myProfile.id) return;
  const db = getDB(); const targetNode = node || 'earnings';
  try{
    if(db) await db.ref(targetNode+'/'+_safeFbId(myProfile.id)+'/'+fbKey).remove();
    if(db && targetNode === 'earnings') await db.ref('coinHistory/'+_safeFbId(myProfile.id)+'/'+fbKey).remove().catch(()=>{});
    if(db && targetNode === 'coinHistory') await db.ref('earnings/'+_safeFbId(myProfile.id)+'/'+fbKey).remove().catch(()=>{});
  }catch(e){}
  const row = document.getElementById('income-row-'+fbKey); if(row) row.remove();
  if(typeof showToast !== 'undefined') showToast('🗑️ Income entry deleted');
}
window.deleteIncomeEntry = deleteIncomeEntry;
async function clearIncomeHistory(){
  if(!confirm('Clear all income history? Your total coins / earnings balance will NOT change, only this list will be cleared.')) return;
  try{
    const db = getDB();
    if(db && myProfile && myProfile.id){
      await db.ref('earnings/'+_safeFbId(myProfile.id)).remove();
      await db.ref('coinHistory/'+_safeFbId(myProfile.id)).remove();
    }
    try{
      ['patanisha_earnings_','patanisha_income_'].forEach(function(prefix){
        localStorage.removeItem(prefix + myProfile.id);
      });
    }catch(e){}
    var pop = document.getElementById('incomePopup'); if(pop) pop.remove();
    if(typeof showToast!=='undefined') showToast('🧹 Income history cleared');
    if(typeof loadEarnings==='function') loadEarnings();
  }catch(e){ console.log('clearIncome', e); }
}
window.clearIncomeHistory = clearIncomeHistory;
let _swipeStartX = 0, _swipeRow = null;
function incomeTouchStart(e, key){ _swipeStartX = (e.touches ? e.touches[0].clientX : e.clientX); _swipeRow = document.getElementById('income-row-'+key); }
function incomeTouchMove(e, key){
  if(!_swipeRow) return;
  const x = (e.touches ? e.touches[0].clientX : e.clientX);
  const dx = x - _swipeStartX;
  if(dx < 0 && dx > -90){ const inner = _swipeRow.querySelector('.income-inner'); if(inner) inner.style.transform = 'translateX('+dx+'px)'; }
}
function incomeTouchEnd(e, key){
  if(!_swipeRow) return;
  const inner = _swipeRow.querySelector('.income-inner'); if(!inner) return;
  const m = /translateX\((-?\d+)px\)/.exec(inner.style.transform || ''); const dx = m ? parseInt(m[1]) : 0;
  if(dx < -45){ inner.style.transform = 'translateX(-80px)'; inner.style.transition = 'transform .2s'; }
  else { inner.style.transform = 'translateX(0px)'; inner.style.transition = 'transform .2s'; }
  _swipeRow = null;
}
window.incomeTouchStart = incomeTouchStart; window.incomeTouchMove = incomeTouchMove; window.incomeTouchEnd = incomeTouchEnd;
async function showIncomeHistory(){
  if(document.getElementById('incomePopup')) return;
  await pruneOldIncome();
  const db = getDB(); let list=[]; let pendingTotal=0;
  if(db && myProfile && myProfile.id){
    try{ const snap = await db.ref('earnings/'+_safeFbId(myProfile.id)).once('value'); snap.forEach(c => { const v = c.val() || {}; v._key = c.key; v._node = 'earnings'; list.push(v); }); }catch(e){}
    try{ const psnap = await db.ref('pendingEarnings/'+_safeFbId(myProfile.id)).once('value'); psnap.forEach(c=>{ const v=c.val()||{}; if(v.status==='pending') pendingTotal+=Number(v.amount)||0; }); }catch(e){}
  }
  const cutoff = incomeCutoff();
  list = list.filter(x => (x.ts||0) >= cutoff).sort((a,b) => (b.ts||0)-(a.ts||0));
  const total = list.reduce((s,x) => s + (Number(x.amount)||0), 0);
  var rowsHtml = '';
  if(list.length){
    rowsHtml = list.map(function(x){
      const when = new Date(x.ts||Date.now()).toLocaleString([], {day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'});
      const label = x.reason || 'Chat';
      var icon = label.includes('Video')?'📹':label.includes('Voice')?'📞':label.includes('Gift')?'🎁':'💬';
      return '<div id="income-row-'+x._key+'" style="position:relative;overflow:hidden;background:#fff;border-radius:12px;margin-bottom:8px">'
            + '<div style="position:absolute;right:0;top:0;bottom:0;width:80px;background:#D32F2F;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;cursor:pointer" onclick="deleteIncomeEntry(\''+x._key+'\',\''+x._node+'\')">🗑️ Delete</div>'
            + '<div class="income-inner" style="position:relative;background:#fff;padding:12px;display:flex;gap:10px;align-items:center;touch-action:pan-y"'
            + ' ontouchstart="incomeTouchStart(event,\''+x._key+'\')" ontouchmove="incomeTouchMove(event,\''+x._key+'\')" ontouchend="incomeTouchEnd(event,\''+x._key+'\')"'
            + ' onmousedown="incomeTouchStart(event,\''+x._key+'\')" onmousemove="incomeTouchMove(event,\''+x._key+'\')" onmouseup="incomeTouchEnd(event,\''+x._key+'\')">'
            + '<div style="font-size:26px">'+icon+'</div>'
            + '<div style="flex:1;min-width:0"><b style="display:block;font-size:14px">'+String(label).replace(/</g,'&lt;')+'</b><span style="font-size:12px;color:#888">'+when+(String(label).includes(String(x.fromName||'___')) ? '' : ' • From '+String(x.fromName||'').replace(/</g,'&lt;'))+'</span></div>'
            + '<b style="color:#25D366;font-size:16px;white-space:nowrap">+'+(Number(x.amount)||0)+'</b>'
            + '<span style="font-size:12px;color:#999">← swipe</span>'
            + '</div></div>';
    }).join('');
  } else {
    rowsHtml = '<div style="text-align:center;padding:30px;color:#888">No income in last 7 days<br><span style="font-size:12px">Older income is auto-deleted after 7 days</span></div>';
  }
  const div = document.createElement('div'); div.id = 'incomePopup';
  div.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
  div.innerHTML = '<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:19px">💰 Income - Last 7 Days</b><div style="display:flex;gap:8px;align-items:center"><button onclick="clearIncomeHistory()" style="background:#D32F2F;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-weight:800;font-size:13px;cursor:pointer">🧹 Clear</button><button onclick="document.getElementById(\'incomePopup\').remove()" style="border:none;background:none;font-size:28px;cursor:pointer">×</button></div></div>'
        + '<div style="background:#25D366;color:#fff;padding:12px;border-radius:12px;text-align:center;margin-bottom:8px"><b style="font-size:20px">Total Earned: +'+total+' coins</b><div style="font-size:12px;opacity:.9">'+list.length+' entries • Older than 7 days auto-deleted • Swipe left to delete</div></div>'
        + (pendingTotal>0?'<div style="background:#FF9800;color:#fff;padding:10px;border-radius:12px;text-align:center;margin-bottom:12px">⏳ HELD: '+pendingTotal+' coins - reply to boys to release them (60 min)</div>':'')
        + rowsHtml
        + '<button onclick="document.getElementById(\'incomePopup\').remove()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;cursor:pointer;margin-top:4px">Close</button>'
        + '</div>';
  document.body.appendChild(div);
}
window.showIncomeHistory = showIncomeHistory;
function formatCallTime(s){ s=Math.floor(s||0); if(s<60) return s+' sec'; return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
const _recordedCallEvents = new Set();
function recordCallEvent(toUser, type, status, seconds, callerId){
  if(!myProfile || !toUser || !toUser.id) return;
  const callId = window._activeCallIdForEvent || _currentCallId || 'unknown';
  const key = callId+'_'+status+'_'+toUser.id;
  if(_recordedCallEvents.has(key)) return;
  _recordedCallEvents.add(key);
  if(_recordedCallEvents.size>50){ const first=_recordedCallEvents.values().next().value; _recordedCallEvents.delete(first); }
  var caller = callerId || myProfile.id;
  var isOutgoing = (String(caller)===String(myProfile.id));
  var isVideo = (type==='video');
  var typeLabel = isVideo ? 'Video' : 'Voice';
  var labels={
    missed: isOutgoing ? 'You called '+(toUser.name||'')+' • No answer' : 'Missed '+typeLabel+' call from '+(toUser.name||''),
    rejected: isOutgoing ? typeLabel+' call declined by '+(toUser.name||'') : 'You declined '+typeLabel+' call from '+(toUser.name||''),
    insufficient:'Call ended - No coins (<50)',
    ended: typeLabel+' Call Ended • '+formatCallTime(seconds||0),
    cancelled: isOutgoing ? 'You called '+(toUser.name||'')+' • No answer' : 'Missed '+typeLabel+' call from '+(toUser.name||'')
  };
  var text=labels[status]||labels.missed;
  var entry={fromId:caller,fromName:isOutgoing?myProfile.name:toUser.name,fromAvatar:isOutgoing?(myProfile.avatar||''):toUser.avatar||'',toId:isOutgoing?toUser.id:myProfile.id,toName:isOutgoing?toUser.name:myProfile.name,type:type||'voice',status:status||'missed',seconds:seconds||0,text:text,ts:Date.now(),callId:callId,callerId:caller};
  try{
    if(window.PatanishaDB){
      window.PatanishaDB.ref('missedCalls/'+toUser.id).push(entry);
      var chatId=[String(myProfile.id),String(toUser.id)].sort().join('_');
      var msgKey = (callId+'_'+status).replace(/[.$#\[\]\/]/g,'_');
      window.PatanishaDB.ref('chats/'+chatId+'/messages/'+msgKey).set({fromId:caller,from:'System',toId:isOutgoing?toUser.id:myProfile.id,text:text,type:'call-event',callType:type,callStatus:status,seconds:seconds||0,ts:Date.now(),time:new Date().toLocaleTimeString(),callId:callId,callerId:caller});
      window.PatanishaDB.ref('chats/'+chatId+'/meta').update({lastMsg:text,lastTs:Date.now()}).catch(()=>{});
      if(status==='missed' && isOutgoing) _bumpUnread(chatId, toUser, text);
    }
  }catch(e){}
  try{
    var k='patanisha_missed_'+toUser.id;
    var arr=JSON.parse(localStorage.getItem(k)||'[]');
    if(!arr.find(x=>x.callId===callId && x.status===status)){ arr.unshift(entry); localStorage.setItem(k, JSON.stringify(arr.slice(0,30))); }
  }catch(e){}
}
function recordMissedCall(toUser, type){ return recordCallEvent(toUser, type, 'missed', 0, myProfile.id); }
function getMissedCalls(){ if(!myProfile) return []; try{ return JSON.parse(localStorage.getItem('patanisha_missed_'+myProfile.id)||'[]'); }catch(e){ return []; } }
function clearMissedCalls(){ if(!myProfile) return; try{ localStorage.removeItem('patanisha_missed_'+myProfile.id); }catch(e){} try{ if(window.PatanishaDB) window.PatanishaDB.ref('missedCalls/'+myProfile.id).remove(); }catch(e){} }
function callEventIcon(e){ if(e.status==='rejected'||e.callStatus==='rejected') return '📵'; if(e.status==='insufficient'||e.callStatus==='insufficient') return '↩️'; if(e.status==='ended'||e.callStatus==='ended') return '✅'; if(e.callType==='escrow') return '⏳'; return (e.type==='video'||e.callType==='video')?'📹':'📞'; }
function callEventTitle(e){ if(e.status==='rejected'||e.callStatus==='rejected') return 'Rejected'; if(e.status==='insufficient'||e.callStatus==='insufficient') return 'Refund'; if(e.status==='ended'||e.callStatus==='ended') return 'Call Ended'; return 'Missed '+(e.type==='video'||e.callType==='video'?'Video':'Voice')+' Call'; }
function showMissedCallsPopup(list){
  if(!list||!list.length) return; if(document.getElementById('missedPopup')) return;
  const seenCallIds = new Set(); const cleaned=[];
  list.forEach(m=>{ if(!m) return; if(m.callId && seenCallIds.has(m.callId)) return; if(m.callId) seenCallIds.add(m.callId); cleaned.push(m); });
  cleaned.sort((a,b)=>(b.ts||0)-(a.ts||0));
  const show = cleaned.slice(0,5);
  if(!show.length) return;
  var html=show.map(function(m,i){
    var when = new Date(m.ts||Date.now()).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) + ' • ' + new Date(m.ts||Date.now()).toLocaleDateString([], {day:'numeric', month:'short'});
    var isVideo = (m.type==='video' || m.callType==='video');
    var icon = m.status==='rejected' ? '📵' : m.status==='insufficient' ? '⚠️' : m.status==='ended' ? '✅' : isVideo ? '📹' : '📞';
    var title = m.status==='rejected' ? 'Call Declined' : m.status==='insufficient' ? 'No Coins' : m.status==='ended' ? 'Call Ended' : 'Missed '+(isVideo?'Video':'Voice')+' Call';
    var otherName = (m.fromId===myProfile.id) ? (m.toName||'User') : (m.fromName||'User');
    var otherAvatar = (m.fromId===myProfile.id) ? '' : (m.fromAvatar||'');
    var sub = (m.fromId===myProfile.id) ? 'You called '+otherName+' • No answer' : otherName+' called you • No answer';
    if(m.status==='ended') sub = (m.fromId===myProfile.id ? 'You called ' : '') + otherName + ' • ' + formatCallTime(m.seconds||0);
    if(m.status==='rejected') sub = otherName+' declined your call';
    if(m.status==='insufficient') sub = 'Call ended - not enough coins';
    var avatarHtml = otherAvatar ? '<img src="'+otherAvatar+'" style="width:100%;height:100%;object-fit:cover">' : icon;
    return '<div style="display:flex;gap:12px;align-items:center;background:#fff;padding:12px;border-radius:14px;margin-bottom:10px">'
            + '<div style="width:48px;height:48px;border-radius:50%;background:#F1F1F1;display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0;overflow:hidden">'+avatarHtml+'</div>'
            + '<div style="flex:1;min-width:0">'
            + '<b style="display:block;font-size:15px;color:#111;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+icon+' '+title+'</b>'
            + '<span style="font-size:13px;color:#555;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+sub+'</span>'
            + '<span style="font-size:12px;color:#999">'+when+'</span>'
            + '</div>'
            + '<button onclick="callBackMissed('+i+')" style="background:#25D366;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap;flex-shrink:0">Call Back</button>'
            + '</div>';
  }).join('');
  var div=document.createElement('div'); div.id='missedPopup';
  div.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
  div.innerHTML='<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><b style="font-size:19px;color:#111">📞 Call Log ('+show.length+')</b><button onclick="closeMissedPopup()" style="border:none;background:none;font-size:28px;cursor:pointer;color:#111">×</button></div>'
        + html
        + '<button onclick="closeMissedPopup()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;cursor:pointer;margin-top:4px;color:#111">Dismiss</button>'
        + '</div>';
  document.body.appendChild(div); window._missedList=show;
}
function closeMissedPopup(){ var el=document.getElementById('missedPopup'); if(el) el.remove(); clearMissedCalls(); }
function callBackMissed(i){
  var m=(window._missedList||[])[i]; if(!m) return; closeMissedPopup();
  if(window.ChatManager){
    var all=ChatManager.getChatUsers?ChatManager.getChatUsers():[];
    var otherId=(m.fromId===myProfile.id)?m.toId:m.fromId;
    var otherName=(m.fromId===myProfile.id)?m.toName:m.fromName;
    var otherAvatar=(m.fromId===myProfile.id)?'':(m.fromAvatar||'');
    var u=all.find(x=>x.id===otherId)||{id:otherId,name:otherName,avatar:otherAvatar};
    ChatManager.openChat(u);
    setTimeout(function(){ if(m.type==='video') ChatManager.startVideoCall(u); else ChatManager.startVoiceCall(u); },600);
  }
}
function checkMissedCalls(){
  if(!myProfile) return;
  if(window.PatanishaDB){
    try{
      window.PatanishaDB.ref('missedCalls/'+myProfile.id).once('value').then(function(s){
        var list=[]; s.forEach(function(c){ list.push(c.val()); });
        list.sort(function(a,b){ return (b.ts||0)-(a.ts||0); });
        if(list.length){ showMissedCallsPopup(list); return; }
        var local=getMissedCalls(); if(local.length) showMissedCallsPopup(local);
      }).catch(function(){ var l=getMissedCalls(); if(l.length) showMissedCallsPopup(l); });
      return;
    }catch(e){}
  }
  var local2=getMissedCalls(); if(local2.length) showMissedCallsPopup(local2);
}
function getFemaleChatUsers(){
  let list=[];
  try{ list=JSON.parse(localStorage.getItem('patanisha_allAccounts')||'[]'); }catch(e){ list=[]; }
  if(list.length===0){ try{ list=JSON.parse(localStorage.getItem('patanishaUsers')||'[]'); }catch(e){} }
  try{
    let pageUsers=(typeof users!=='undefined'?users:[]);
    pageUsers.forEach(pu=>{ if(pu && !list.find(x=>x.id===pu.id)) list.push(pu); });
  }catch(e){}
  try{ getTalkedTo().forEach(t=>{ if(!list.find(x=>x.id===t.id)) list.push(t); }); }catch(e){}
  try{ (window.ChatManager && window.ChatManager._firebaseChatUsers||[]).forEach(t=>{ if(!list.find(x=>x.id===t.id)) list.push(t); }); }catch(e){}
  return list.filter(u=>{
    if(!u || !u.id) return false;
    if(getTalkedTo().find(x=>x.id===u.id)) return true;
    try{ if((window.ChatManager && window.ChatManager._firebaseChatUsers||[]).find(x=>x.id===u.id)) return true; }catch(e){}
    if(u.gender && u.gender.toLowerCase().trim()!=='male') return false;
    if(typeof myProfile!=='undefined' && myProfile){
      if(u.email && myProfile.email && u.email.toLowerCase()===myProfile.email.toLowerCase()) return false;
      if(u.id && myProfile.id && u.id===myProfile.id) return false;
    }
    return true;
  });
}
async function updateChatFollowUI(){
  let btn=document.getElementById('chatFollowBtn'); let u=(window.ChatManager && ChatManager.currentChatUser);
  if(!btn||!u||!myProfile) return;
  let db=getDB(); if(!db) return;
  try{
    let s=await db.ref('follows/'+myProfile.id+'/'+u.id).once('value');
    let isF=!!s.val();
    btn.textContent=isF?'✓ Following':'+ Follow';
    btn.style.background=isF?'#666':'#2196F3';
  }catch(e){}
}
async function toggleFollowInChat(){
  let u=(window.ChatManager && ChatManager.currentChatUser); if(!u) return;
  if(typeof toggleFollow==='function'){ await toggleFollow(u); updateChatFollowUI(); return; }
  if(typeof showToast!=='undefined') showToast('Reload page - social.js missing');
}
async function sendFriendRequestInChat(){
  let u=(window.ChatManager && ChatManager.currentChatUser); if(!u) return;
  if(typeof sendFriendRequest==='function'){ sendFriendRequest(u); return; }
}
function getLastReadTs(chatId){ try{ return Number(localStorage.getItem('patanisha_read_'+chatId)||0); }catch(e){ return 0; } }
function setLastReadTs(chatId){ try{ localStorage.setItem('patanisha_read_'+chatId, String(Date.now())); }catch(e){} }
async function loadUnreadCounts(list){
  var db=getDB(); if(!db||!myProfile||!list) return list;
  for(var i=0;i<list.length;i++){
    var u=list[i];
    try{
      var chatId=getChatId(myProfile.id, u.id);
      var snap=await db.ref('chats/'+chatId+'/meta').once('value');
      var meta=snap.val()||{};
      var c = meta['unread_'+myProfile.id];
      if(c!=null){ u.unread=Number(c)||0; }
      else {
        var s2=await db.ref('chats/'+chatId+'/messages').once('value');
        var cnt=0; s2.forEach(function(ch){
          var m=ch.val()||{};
          var fromOther = m.fromId && String(m.fromId)!==String(myProfile.id) && (!myProfile.displayId || String(m.fromId)!==String(myProfile.displayId));
          var toMe = !m.toId || String(m.toId)===String(myProfile.id) || (myProfile.displayId && String(m.toId)===String(myProfile.displayId));
          if(fromOther && toMe && m.status!=='read' && m.type!=='call-event') cnt++;
        });
        u.unread=cnt;
        db.ref('chats/'+chatId+'/meta/unread_'+myProfile.id).set(cnt).catch(()=>{});
      }
      if(meta.lastMsg) u.lastMsg=meta.lastMsg;
      if(meta.lastTs) u.lastTs=meta.lastTs;
    }catch(e){ u.unread=u.unread||0; }
  }
  return list;
}
let _peerConn=null, _localStream=null, _currentCallId=null, _currentCallType='voice', _isMuted=false, _callListening=false, _callTimer=null, _callSeconds=0;
let _ringtoneTimer=null, _ringCtx=null;
let _callConnected=false, _callAnswered=false, _callEventRecorded=false;
let _billingStarted=false;
let _currentCallOther=null;
let _callStatusListener=null;
let _incomingPollTimer=null;
function _callDB(){ return getDB(); }
function _playRingtone(){
  try{
    if(_ringCtx) return;
    _ringCtx = new (window.AudioContext||window.webkitAudioContext)();
    let i=0;
    _ringtoneTimer=setInterval(()=>{
      if(i%2===0){
        try{
          let o=_ringCtx.createOscillator(), g=_ringCtx.createGain();
          o.connect(g); g.connect(_ringCtx.destination);
          o.frequency.value=880; g.gain.value=0.15;
          o.start(); o.stop(_ringCtx.currentTime+0.4);
        }catch(e){}
      }
      i++;
    },800);
  }catch(e){}
}
function _stopRingtone(){
  try{ if(_ringtoneTimer) clearInterval(_ringtoneTimer); }catch(e){}
  _ringtoneTimer=null;
  try{ if(_ringCtx) _ringCtx.close(); }catch(e){}
  _ringCtx=null;
}
function _hdConstraints(type){
  return {
    audio:{echoCancellation:true, noiseSuppression:true, autoGainControl:true},
    video: type==='video' ? {width:{ideal:1280, max:1920}, height:{ideal:720, max:1080}, frameRate:{ideal:30, max:30}, facingMode:'user'} : false
  };
}
function _applyHDBitrate(){
  try{
    _peerConn.getSenders().forEach(function(s){
      if(s.track && s.track.kind==='video'){
        let p=s.getParameters();
        if(!p.encodings) p.encodings=[{}];
        p.encodings[0].maxBitrate=2500000;
        p.encodings[0].maxFramerate=30;
        p.degradationPreference='maintain-resolution';
        s.setParameters(p).catch(()=>{});
      }
    });
  }catch(e){}
}
function _showCallUI(user, status, isIncoming){
  _stopRingtone(); _playRingtone();
  document.querySelectorAll('#callScreen').forEach(function(el){ el.remove(); });
  let cs=document.createElement('div'); cs.id='callScreen';
  cs.style.cssText='position:fixed;inset:0;background:#000;z-index:999999;display:flex;flex-direction:column;color:#fff;overflow:hidden';
  document.body.appendChild(cs);
  cs.innerHTML='<video id="remoteVideo" autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;display:none;filter:brightness(1.1) contrast(1.05)"></video>'
    + '<div id="callTopInfo" style="position:absolute;top:0;left:0;right:0;padding:18px;text-align:center;z-index:3;background:linear-gradient(to bottom,rgba(0,0,0,0.7),transparent)">'
    + '<img src="'+getAvatarUrl(user)+'" onerror="this.onerror=null;this.src=\'https://via.placeholder.com/80\'" style="width:80px;height:80px;border-radius:50%;border:3px solid #25D366;object-fit:cover;margin:0 auto">'
    + '<div style="font-size:22px;font-weight:700;margin-top:8px">'+getDisplayName(user)+'</div>'
    + '<div id="callStatusText" style="color:#fff;font-size:15px;margin-top:4px">'+status+'</div>'
    + '<div id="callCoinText" style="color:#F59E0B;font-size:15px;font-weight:800;margin-top:4px">This call: +0 coins • 0 sec</div>'
    + '</div>'
    + '<video id="localVideo" autoplay muted playsinline style="position:absolute;bottom:110px;right:14px;width:120px;height:170px;object-fit:cover;border-radius:14px;border:2px solid #fff;display:none;z-index:4;background:#222;filter:brightness(1.25) contrast(1.1)"></video>'
    + '<div style="position:absolute;bottom:0;left:0;right:0;padding:18px;display:flex;gap:16px;justify-content:center;z-index:5;background:linear-gradient(to top,rgba(0,0,0,0.8),transparent)">'
    + (isIncoming?'<button onclick="ChatManager.acceptCall()" style="width:70px;height:70px;background:green;border:none;border-radius:50%;font-size:30px;cursor:pointer">📞</button>':'')
    + '<button onclick="ChatManager.toggleMute()" style="width:60px;height:60px;background:#333;color:#fff;border:none;border-radius:50%;font-size:20px;cursor:pointer">🎤</button>'
    + '<button onclick="ChatManager.endCall()" style="width:70px;height:70px;background:red;border:none;border-radius:50%;font-size:30px;cursor:pointer">📵</button>'
    + '</div>'
    + '<div style="position:absolute;bottom:96px;left:0;right:0;text-align:center;font-size:12px;color:#ccc;z-index:4">Man pays • You earn on calls • FREE for you</div>';
  cs.style.display='flex';
}
function _cleanupCall(){
  _stopRingtone();
  if(_callTimer){ clearInterval(_callTimer); _callTimer=null; }
  if(_peerConn){ try{_peerConn.close();}catch(e){} _peerConn=null; }
  if(_localStream){ try{ _localStream.getTracks().forEach(function(t){ t.stop(); }); }catch(e){} _localStream=null; }
  if(_callStatusListener && _currentCallId){
    try{ getDB().ref('calls/'+_currentCallId+'/status').off('value', _callStatusListener); }catch(e){}
  }
  _callStatusListener=null;
  document.querySelectorAll('#callScreen').forEach(function(el){ el.style.display='none'; el.remove(); });
  window._activeCallIdForEvent = _currentCallId;
  _currentCallId=null; _callConnected=false; _callAnswered=false; _billingStarted=false; _currentCallOther=null;
}
function _startCallBilling(){
  if(_billingStarted) return; _billingStarted=true;
  _callSeconds=0;
  if(_callTimer) clearInterval(_callTimer);
  _callTimer=setInterval(()=>{
    _callSeconds++;
    var _rate = (_currentCallType==='video') ? 100 : 50;
    var _thisCall = Math.ceil(_callSeconds * _rate / 60);
    let ct=document.getElementById('callCoinText'); if(ct) ct.textContent='This call: +'+_thisCall+' coins • '+formatCallTime(_callSeconds);
  },1000);
}
function _attachCallStatusListener(user, type){
  const db=_callDB(); if(!db || !_currentCallId) return;
  if(_callStatusListener){ try{ db.ref('calls/'+_currentCallId+'/status').off('value', _callStatusListener); }catch(e){} }
  _callStatusListener = function(snap){
    if(snap.val()==='ended'){
      (async function(){
        await refreshMyEarningsFromFirebase();
        _cleanupCall();
      })();
    }
    if(snap.val()==='missed' && !_callAnswered){ _cleanupCall(); }
  };
  db.ref('calls/'+_currentCallId+'/status').on('value', _callStatusListener);
}
async function _startRealCall(user, type){
  if(!user || !user.id){ if(typeof showToast!=='undefined') showToast('Select a person first'); return false; }
  _currentCallType=type; _isMuted=false; _callConnected=false; _callAnswered=false; _callEventRecorded=false; _billingStarted=false; window._lastCallEventKey=null;
  const db=_callDB(); if(!db){ if(typeof showToast!=='undefined') showToast('Firebase not loaded'); return false; }
  _currentCallId=getChatId(myProfile.id, user.id)+'_'+Date.now();
  window._activeCallIdForEvent=_currentCallId;
  _currentCallOther={id:user.id, name:user.name||'', avatar:user.avatar||''};
  _showCallUI(user, type==='video'?'📹 Video Calling...':'📞 Voice Calling...', false);
  try{
    _localStream=await navigator.mediaDevices.getUserMedia(_hdConstraints(type));
    if(type==='video'){ const lv=document.getElementById('localVideo'); if(lv){ lv.srcObject=_localStream; lv.style.display='block'; } const rv=document.getElementById('remoteVideo'); if(rv) rv.style.display='block'; }
  }catch(e){ if(typeof showToast!=='undefined') showToast('Allow Microphone / Camera to call'); _cleanupCall(); return false; }
  _peerConn=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
  _localStream.getTracks().forEach(t=>_peerConn.addTrack(t,_localStream));
  _applyHDBitrate();
  _peerConn.ontrack=e=>{ _stopRingtone(); _callConnected=true; _callAnswered=true; const rv=document.getElementById('remoteVideo'); if(rv){ rv.srcObject=e.streams[0]; rv.style.display='block'; } const st=document.getElementById('callStatusText'); if(st) st.textContent='✅ Connected'; _startCallBilling(); };
  _peerConn.onicecandidate=e=>{ if(e.candidate) db.ref('calls/'+_currentCallId+'/callerCandidates').push(e.candidate.toJSON()); };
  const offer=await _peerConn.createOffer(); await _peerConn.setLocalDescription(offer);
  await db.ref('calls/'+_currentCallId).set({from:myProfile.id, fromDisplayId:myProfile.displayId||myProfile.id, to:user.id, toDisplayId:user.displayId||user.id, fromName:myProfile.name,fromAvatar:myProfile.avatar||'',type,offer:{type:offer.type,sdp:offer.sdp},status:'ringing',createdAt:Date.now()});
  _attachCallStatusListener(user, type);
  var _thisCallId=_currentCallId;
  setTimeout(async function(){
    if(_thisCallId!==window._activeCallIdForEvent) return;
    try{
      var s=await db.ref('calls/'+_thisCallId+'/status').once('value');
      if(s.val()==='ringing' && !_callAnswered && !_callConnected){
        await db.ref('calls/'+_thisCallId+'/status').set('missed');
        window._activeCallIdForEvent=_thisCallId;
        if(typeof recordCallEvent==='function') recordCallEvent(user, type, 'missed', 0, myProfile.id);
        if(typeof showToast!=='undefined') showToast('No answer - Missed call left 📞');
        _cleanupCall();
      }
    }catch(e){}
  }, 60000);
  db.ref('calls/'+_currentCallId+'/answer').on('value', async snap=>{
    const ans=snap.val(); if(!ans||!_peerConn||_peerConn.signalingState!=='have-local-offer') return;
    try{ _stopRingtone(); _callConnected=true; _callAnswered=true; await _peerConn.setRemoteDescription(new RTCSessionDescription(ans)); const st=document.getElementById('callStatusText'); if(st) st.textContent='✅ Connected'; _startCallBilling(); }catch(e){}
  });
  db.ref('calls/'+_currentCallId+'/calleeCandidates').on('child_added', snap=>{ if(_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(snap.val())).catch(()=>{}); });
  return true;
}
function _handleIncomingCall(snap){
  const call=snap.val(); if(!call||call.status!=='ringing') return;
  var _oldCS = document.getElementById('callScreen');
  if(_oldCS && !_currentCallId){ _oldCS.remove(); }
  else if(_oldCS) return;
  var myIds=[myProfile.id, myProfile.displayId].filter(Boolean);
  var fromIds=[call.from, call.fromDisplayId].filter(Boolean);
  if(fromIds.some(function(x){ return myIds.indexOf(x)>=0; })) return;
  var toIds=[call.to, call.toDisplayId].filter(Boolean);
  if(!toIds.some(function(x){ return myIds.indexOf(x)>=0; })) return;
  _currentCallId=snap.key; window._activeCallIdForEvent=snap.key; _currentCallType=call.type; _callConnected=false; _callAnswered=false; _callEventRecorded=false; window._lastCallEventKey=null;
  _currentCallOther={id:call.from, name:call.fromName||'Someone', avatar:call.fromAvatar||''};
  _showCallUI({name:call.fromName||'Someone', avatar:call.fromAvatar||''}, call.type==='video'?'📹 Incoming Video Call...':'📞 Incoming Voice Call...', true);
  _attachCallStatusListener(_currentCallOther, call.type);
}
function _listenForIncomingCalls(){
  try{
  const db=_callDB();
  if(!db || typeof myProfile==='undefined' || !myProfile || !myProfile.id){
    setTimeout(function(){ _callListening=false; _listenForIncomingCalls(); }, 2000);
    return;
  }
  if(_callListening) return;
  _callListening=true;
  try{
    db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(function(s){
      s.forEach(function(c){ _handleIncomingCall(c); });
    }).catch(()=>{});
    db.ref('calls').on('child_added', function(snap){ _handleIncomingCall(snap); });
    if(_incomingPollTimer) clearInterval(_incomingPollTimer);
    _incomingPollTimer = setInterval(function(){
      if(document.getElementById('callScreen')) return;
      if(!myProfile || !myProfile.id) return;
      db.ref('calls').orderByChild('status').equalTo('ringing').once('value').then(function(s){
        s.forEach(function(c){ _handleIncomingCall(c); });
      }).catch(()=>{});
    }, 5000);
  }catch(e){ _callListening=false; }
  }catch(e){ _callListening=false; }
}
// v1021j: Profile popup Chat -> close profile FIRST, then open conversation by ID (never by index)
window.openChatFromProfile = function(id){
  try{
    ['profilePopup','userProfilePopup','viewProfilePopup'].forEach(function(pid){
      var el=document.getElementById(pid); if(el) el.remove();
    });
    document.querySelectorAll('[id*="ProfilePopup"], [id*="profilePopup"]').forEach(function(el){ el.remove(); });
  }catch(e){}
  if(window.ChatManager && ChatManager.openChatById){
    ChatManager.openChatById(id);
  } else if(window.ChatManager && ChatManager.openChat){
    var u=(ChatManager.getChatUsers()||[]).find(function(x){ return String(x.id)===String(id); });
    if(u) ChatManager.openChat(u);
    else if(typeof showToast!=='undefined') showToast('❌ User not found - reload');
  }
};
const ChatManager = {
  getChatUsers(){ return getFemaleChatUsers(); },
  _firebaseChatUsers:[],
  _renderInboxList(list){
    let content=document.getElementById('inboxContent'); if(!content) return;
    this._inboxList=list;
    if(!list.length){
      content.innerHTML='<div style="text-align:center;padding:40px;color:#888">No chats yet<br><span style="font-size:12px">Boys will message you here</span><br><br><button onclick="ChatManager.openInbox()" style="background:#E91E63;color:#fff;border:none;padding:10px 20px;border-radius:20px;font-weight:700;cursor:pointer">↻ Retry</button></div>';
      return;
    }
    list.sort(function(a,b){ var ua=Number(a.unread||0), ub=Number(b.unread||0); if(ub!==ua) return ub-ua; return (b.lastTs||0)-(a.lastTs||0); });
    content.innerHTML=list.map((u,i)=>{
      var unread = Number(u.unread||0);
      var timeStr = u.lastTs ? new Date(u.lastTs).toLocaleDateString([],{month:'numeric',day:'numeric'})+' '+new Date(u.lastTs).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}) : '';
      var isNew = unread>0 && !u.everOpened;
      var badge = unread>0 ? '<span style="display:flex;align-items:center;justify-content:center;min-width:24px;height:24px;padding:0 6px;background:#F44336;color:#fff;border-radius:12px;font-size:13px;font-weight:800;flex-shrink:0">'+(unread>99?'99+':unread)+'</span>' : '';
      var newTag = (isNew) ? '<span style="background:#2196F3;color:#fff;font-size:10px;padding:2px 7px;border-radius:10px;font-weight:800;margin-right:6px;vertical-align:middle">NEW</span>' : '';
      return '<div onclick="ChatManager.openInboxChatById(\''+String(u.id).replace(/\'/g,'')+'\')" style="display:flex;align-items:center;gap:12px;background:#161B22;padding:12px;border-radius:12px;margin-bottom:10px;cursor:pointer">'
        + '<img src="'+getAvatarUrl(u)+'" onerror="this.onerror=null;this.src=\'https://via.placeholder.com/80\'" style="width:55px;height:55px;border-radius:50%;object-fit:cover;border:2px solid '+(unread>0?'#F44336':'#E91E63')+'">'
        + '<div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;color:#fff">'+newTag+getDisplayName(u)+' ♂</b><span style="font-size:11px;color:#8B949E;white-space:nowrap;flex-shrink:0">'+timeStr+'</span></div>'
        + '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-top:2px"><span style="font-size:12px;color:'+(unread>0?'#fff':'#8B949E')+';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:'+(unread>0?'700':'400')+'">'+(u.lastMsg ? String(u.lastMsg).replace(/</g,'&lt;') : '📍 '+(u.city||'Ruiru'))+'</span>'+badge+'</div></div></div>';
    }).join('');
    try{
      var totalUnread = list.reduce(function(s,x){ return s+Number(x.unread||0); }, 0);
      var navBadge = document.getElementById('chatNavBadge');
      if(navBadge){ navBadge.textContent = totalUnread>0 ? (totalUnread>99?'99+':totalUnread) : ''; navBadge.style.display = totalUnread>0 ? 'flex' : 'none'; }
    }catch(e){}
  },
  openInbox(){
    try{ history.pushState({patanisha:'inbox'}, ''); }catch(e){}
    pruneOldChats();
    let old=document.getElementById('chatInboxPopup'); if(old) old.remove();
    let html='<div id="chatInboxPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;overflow-y:auto;color:#fff"><div style="display:flex;align-items:center;gap:10px;padding:15px;background:#E91E63;position:sticky;top:0"><button onclick="ChatManager.closeInbox()" style="background:#fff;color:#000;border:none;padding:10px 15px;border-radius:10px;font-weight:700;cursor:pointer">← Back</button><h3 style="flex:1;margin:0;color:#fff">💬 Chats - Boys</h3><button onclick="ChatManager.openInbox()" style="background:#fff;border:none;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer">↻</button></div><div id="inboxContent" style="padding:15px"></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
    let talked=getTalkedTo();
    let all=this.getChatUsers();
    let instant = talked.map(t=>{
      let u=all.find(x=>x.id===t.id)||{};
      return {id:t.id, name:t.name||u.name||'User', avatar:u.avatar||t.avatar||'https://via.placeholder.com/80', city:u.city||'', lastMsg:'', lastTs:t.lastTs||0};
    }).slice(0,INBOX_MAX);
    this._renderInboxList(instant);
    loadUnreadCounts(instant).then(function(updated){ ChatManager._renderInboxList(updated); });
    let db=getDB(); if(!db || !myProfile || !myProfile.id) return;
    db.ref('userInbox/'+myProfile.id).once('value').then(function(s){
      var fromInbox=[];
      s.forEach(function(c){ var v=c.val()||{}; if(v.id && v.id!==myProfile.id) fromInbox.push({id:v.id,name:v.name||'Boy',avatar:v.avatar||'',lastMsg:v.lastMsg||'',lastTs:v.lastTs||0}); });
      if(!fromInbox.length) return;
      ChatManager._firebaseChatUsers = fromInbox;
      var list=ChatManager._inboxList||[];
      fromInbox.forEach(function(f){
        var u=all.find(function(x){ return x.id===f.id; });
        if(u){ f.avatar=u.avatar||f.avatar; f.city=u.city||''; f.name=u.name||f.name; }
        saveTalkedTo({id:f.id, name:f.name, avatar:f.avatar||''});
        if(!list.find(function(x){ return x.id===f.id; })) list.push(f);
        else { var ex=list.find(function(x){ return x.id===f.id; }); ex.lastMsg=f.lastMsg||ex.lastMsg; ex.lastTs=Math.max(ex.lastTs||0, f.lastTs||0); }
      });
      list.sort(function(a,b){ return (b.lastTs||0)-(a.lastTs||0); });
      loadUnreadCounts(list.slice(0,INBOX_MAX)).then(function(updated){ ChatManager._renderInboxList(updated); });
    }).catch(()=>{});
  },
  openInboxChat(idx){ let u=this._inboxList && this._inboxList[idx]; if(u) this.openChat(u); },
  openInboxChatById(id){ var list=this._inboxList||[]; var u=list.find(function(x){ return String(x.id)===String(id); }) || this.getChatUsers().find(function(x){ return String(x.id)===String(id); }); if(u) this.openChat(u); else if(typeof showToast!=='undefined') showToast('❌ User not found - reload'); },
  openChatById(id){ var u=this.getChatUsers().find(function(x){ return String(x.id)===String(id); }); if(u) this.openChat(u); else if(typeof showToast!=='undefined') showToast('❌ User not found - reload'); },
  closeInbox(){ let el=document.getElementById('chatInboxPopup'); if(el) el.remove(); if(typeof showPage==='function') showPage('home'); },
  openChatByIndex(idx){ let u=this.getChatUsers()[idx]; if(u) this.openChat(u); },
  currentChatUser:null, currentChatId:null, _listener:null, _msgs:[],
  async openChat(user){
    try{ _listenForIncomingCalls(); }catch(e){}
    if(!user || !user.id){
      if(typeof showToast!=='undefined') showToast('❌ Could not open chat - reload page');
      return;
    }
    if(typeof myProfile==='undefined' || !myProfile || !myProfile.id){
      if(typeof showToast!=='undefined') showToast('❌ Please login / reload - profile not loaded');
      return;
    }
    _startEarningsLiveListener();
    refreshMyEarningsFromFirebase();
    try{
      var _cid0 = getChatId(myProfile.id, user.id);
      setLastReadTs(_cid0);
      _clearUnread(_cid0);
    }catch(e){}
    saveTalkedTo(user);
    if(typeof recordProfileVisit==='function'){ try{ recordProfileVisit(user); }catch(e){} }
    this.currentChatUser=user;
    var _ib=document.getElementById('chatInboxPopup'); if(_ib) _ib.style.display='none';
    try{ history.pushState({patanisha:'chat', id:user.id}, ''); }catch(e){}
    let old=document.getElementById('chatPopup'); if(old) old.remove();
    if(this._listener && this.currentChatId){ try{ getDB().ref('chats/'+this.currentChatId+'/messages').off('value', this._listener); }catch(e){} }
    this.currentChatId=getChatId(myProfile.id, user.id);
    const blocked = await isBlocked(user.id);
    const blockedBy = await isBlockedByOther(user.id);
    var emojiBtns = ['😊','😂','❤️','😍','👋','🔥','😘','🥰','😉','👍','🙏','💋','😢','😎','🎉','💖','🌹','😇','🤗','😜'].map(function(e){ return '<button onclick="ChatManager.insertEmoji(\''+e+'\')" style="background:none;border:none;font-size:26px;cursor:pointer;padding:4px">'+e+'</button>'; }).join('');
    let html='<div id="chatPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99999;display:flex;flex-direction:column;color:#fff;height:100dvh">'
        + '<div style="display:flex;align-items:center;gap:6px;padding:8px;background:#E91E63;flex-shrink:0;width:100%;box-sizing:border-box;overflow:hidden">'
        + '<button onclick="ChatManager.closeChat()" style="background:#fff;color:#000;border:none;padding:8px 10px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap;flex:0 0 auto">← Back</button>'
        + '<img src="'+getAvatarUrl(user)+'" onerror="this.onerror=null;this.src=\'https://via.placeholder.com/80\'" style="width:42px;height:42px;min-width:42px;border-radius:50%;object-fit:cover;border:2px solid #fff;flex:0 0 42px;background:#fff">'
        + '<div style="flex:1 1 auto;min-width:0;line-height:1.25">'
        + '<b title="'+getDisplayName(user).replace(/"/g,'&quot;')+'" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;font-size:15px;max-width:100%">'+getDisplayName(user).replace(/</g,'&lt;')+'</b>'
        + '<div style="font-size:11px;color:#FCE4EC;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">● Online • FREE for you • Reply to earn</div>'
        + '<div id="chatHeaderCoins" style="font-size:12px;color:#FFD700;font-weight:800;white-space:nowrap">💰 '+(myProfile?myProfile.earnings||0:0)+'</div>'
        + '</div>'
        + '<button id="chatFollowBtn" onclick="toggleFollowInChat()" style="background:#E91E63;color:#fff;border:1px solid #fff;padding:7px 8px;border-radius:18px;font-weight:800;font-size:11px;cursor:pointer;white-space:nowrap;flex:0 0 auto">+ Follow</button>'
        + '<button id="chatBlockBtn" onclick="toggleBlockUser()" style="background:'+(blocked?'#D32F2F':'#333')+';color:#fff;border:1px solid #fff;padding:7px 8px;border-radius:18px;font-weight:800;font-size:11px;cursor:pointer;white-space:nowrap;flex:0 0 auto">'+(blocked?'Unblock':'Block')+'</button>'
        + '</div>'
        + ((blocked||blockedBy)?'<div style="background:#D32F2F;color:#fff;text-align:center;padding:10px;font-size:13px;font-weight:700">'+(blocked?'🚫 You blocked this user. Unblock to chat again.':'🚫 This user blocked you.')+'</div>':'')
        + '<div id="pendingBanner" style="display:none;background:#FF9800;color:#fff;text-align:center;padding:10px;font-size:13px;font-weight:700"></div>'
        + '<div id="chatMessages" style="flex:1;min-height:0;overflow-y:auto;padding:15px 15px 10px;background:#0D1117"></div>'
        + '<div style="background:#161B22;border-top:1px solid #30363D;padding:8px 10px calc(8px + env(safe-area-inset-bottom));flex-shrink:0">'
        + '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px">'
        + '<button onclick="ChatManager.startVoiceMessage(ChatManager.currentChatUser.name)" style="width:42px;height:42px;flex-shrink:0;border:none;border-radius:50%;background:#21262D;font-size:20px;cursor:pointer;line-height:1" title="Voice message">🎤</button>'
        + '<input id="chatInput" placeholder="'+(blocked||blockedBy?'Blocked':'Type message... FREE - reply to earn')+'" '+(blocked||blockedBy?'disabled':'')+' style="flex:1;min-width:0;padding:13px 16px;border-radius:25px;border:none;background:#21262D;color:#fff;font-size:15px;outline:none">'
        + '<button onclick="ChatManager.toggleEmojiPanel()" style="width:42px;height:42px;flex-shrink:0;border:none;border-radius:50%;background:none;font-size:26px;cursor:pointer;line-height:1" title="Emoji">😊</button>'
        + '<button onclick="ChatManager.sendChatMessage()" style="width:42px;height:42px;flex-shrink:0;border:none;border-radius:50%;background:#E91E63;color:#fff;font-size:18px;cursor:pointer;line-height:1" title="Send">✈️</button>'
        + '</div>'
        + '<div id="emojiPanel" style="display:none;flex-wrap:wrap;gap:8px;padding:8px 4px;border-top:1px solid #30363D"><div style="width:100%;display:flex;justify-content:space-between;align-items:center;padding:0 4px 4px"><b style="font-size:13px;color:#8B949E">Emojis</b><button onclick="ChatManager.closeEmojiPanel()" style="background:#21262D;border:none;padding:6px 14px;border-radius:20px;font-weight:700;cursor:pointer;color:#fff">← Back</button></div>'+emojiBtns+'</div>'
        + '<div style="display:flex;justify-content:space-around;align-items:center;padding:6px 2px 2px">'
        + '<button onclick="sendFriendRequestInChat()" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Friend Request">🤝</button>'
        + '<button onclick="ChatManager.startVoiceCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Voice call">📞</button>'
        + '<button onclick="ChatManager.startVideoCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Video call">📹</button>'
        + '<button onclick="ChatManager.openGiftPanel(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Gift">🎁</button>'
        + '<button onclick="ChatManager.openGallery(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Gallery">🖼️</button>'
        + '<button onclick="ChatManager.openCamera(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Camera">📷</button>'
        + '<button onclick="ChatManager.openVideoPicker(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px;cursor:pointer;padding:6px;line-height:1" title="Video">🎬</button>'
        + '</div>'
        + '</div></div><input type="file" id="photoCameraInput_'+user.name+'" accept="image/*" capture="environment" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\''+user.name+'\')"><input type="file" id="photoGalleryInput_'+user.name+'" accept="image/*" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\''+user.name+'\')"><input type="file" id="videoGalleryInput_'+user.name+'" accept="video/*" style="display:none" onchange="ChatManager.handleVideoSelected(this.files[0],\''+user.name+'\')">';
    document.body.insertAdjacentHTML('beforeend', html);
    this.enableChatProtection();
    this.startListening();
    this.markChatAsRead();
    updateChatFollowUI();
    updateBlockUI();
    showPendingBanner(user);
    let inp=document.getElementById('chatInput'); if(inp) inp.addEventListener('keydown',e=>{if(e.key==='Enter') ChatManager.sendChatMessage();});
  },
  markChatAsRead(){
    try{
      var db=getDB(); if(!db||!this.currentChatId) return;
      db.ref('chats/'+this.currentChatId+'/meta').update({readByFemale:Date.now(), readByFemaleTs:Date.now()}).catch(()=>{});
    }catch(e){}
  },
  _chatProtected:false,
  enableChatProtection(){
    let box=document.getElementById('chatPopup');
    if(box){ box.style.webkitTouchCallout='none'; box.style.userSelect='none'; box.style.webkitUserSelect='none'; }
    if(this._chatProtected) return; this._chatProtected=true;
    document.addEventListener('contextmenu', e=>{ if(document.getElementById('chatPopup')) e.preventDefault(); }, true);
    document.addEventListener('copy', e=>{ if(document.getElementById('chatPopup')) e.preventDefault(); }, true);
    document.addEventListener('cut', e=>{ if(document.getElementById('chatPopup')) e.preventDefault(); }, true);
    document.addEventListener('dragstart', e=>{ if(document.getElementById('chatPopup')) e.preventDefault(); }, true);
    document.addEventListener('selectstart', e=>{ if(document.getElementById('chatPopup')) e.preventDefault(); }, true);
    document.addEventListener('keydown', e=>{
      if(!document.getElementById('chatPopup')) return;
      if(e.key==='PrintScreen' || ((e.ctrlKey||e.metaKey) && ['c','x','s','p','a'].includes(e.key.toLowerCase()))){ e.preventDefault(); showToast('🔒 Copy / Screenshot blocked in chats'); }
    }, true);
  },
  toggleEmojiPanel(){ let p=document.getElementById('emojiPanel'); if(!p) return; p.style.display=(p.style.display==='none'||!p.style.display)?'flex':'none'; },
  closeEmojiPanel(){ let p=document.getElementById('emojiPanel'); if(p) p.style.display='none'; },
  insertEmoji(e){ let inp=document.getElementById('chatInput'); if(inp){ inp.value+=e; inp.focus(); } },
  startListening(){
    let cached = this.currentChatId ? getCachedMsgs(this.currentChatId) : [];
    this._msgs = cached;
    this.renderMessages(cached);
    let db=getDB(); if(!db || !this.currentChatId) return;
    let ref=db.ref('chats/'+this.currentChatId+'/messages').limitToLast(30);
    try{
      this._listener=ref.on('value', snap=>{
        let msgs2=[]; snap.forEach(function(c){ var v=c.val()||{}; v._key=c.key; msgs2.push(v); });
        msgs2.forEach(function(mm){ if(mm && (mm.type==='video' || mm.type==='videoMsg') && mm.status==='sending' && (mm.video || mm.url || mm.media)) mm.status='sent'; });
        var pending = (this._msgs||[]).filter(function(m){ return m && (m.status==='sending' || m.status==='failed') && m._tempId && !msgs2.find(function(s){ return s.ts===m.ts && s.fromId===m.fromId; }); });
        msgs2 = msgs2.concat(pending);
        msgs2.sort((a,b)=>(a.ts||0)-(b.ts||0));
        this._msgs=msgs2; saveCachedMsgs(this.currentChatId, msgs2); this.renderMessages(msgs2);
      }, (err)=>{ console.log('chat load err',err); });
    }catch(e){ console.log(e); }
  },
  renderMessages(msgs){
    let box=document.getElementById('chatMessages'); if(!box) return;
    if(!msgs || msgs.length===0){ box.innerHTML='<div style="text-align:center;color:#8B949E;padding:30px">Say Hi to '+getDisplayName(this.currentChatUser)+' 👋<br><span style="font-size:12px">FREE for you - reply to earn HELD coins</span></div>'; return; }
    var seenCallMsg = new Set();
    msgs = (msgs||[]).filter(function(m){
      if(m && m.type==='call-event' && m.callId){
        var ck = m.callId+'_'+(m.callStatus||m.status||'');
        if(seenCallMsg.has(ck)) return false;
        seenCallMsg.add(ck);
      }
      return true;
    });
    function getBatchFor(boyIndex){
      var start=boyIndex, end=boyIndex;
      while(start>0){
        var prev=msgs[start-1];
        if(prev.fromId===myProfile.id) break;
        if(prev.fromId!==msgs[boyIndex].fromId) break;
        if(prev.type==='call-event') break;
        start--;
      }
      while(end+1<msgs.length){
        var nxt=msgs[end+1];
        if(nxt.fromId===myProfile.id) break;
        if(nxt.fromId!==msgs[boyIndex].fromId) break;
        if(nxt.type==='call-event') break;
        end++;
      }
      var total=0, replied=false, timedOut=false;
      for(var i=start;i<=end;i++){ total += (msgs[i].cost!=null ? Number(msgs[i].cost) : (msgs[i].coins!=null ? Number(msgs[i].coins) : (msgs[i].giftCoins!=null ? Number(msgs[i].giftCoins) : 10))); }
      for(var j=end+1;j<msgs.length;j++){
        if(msgs[j].fromId===myProfile.id && msgs[j].type!=='call-event'){ replied=true; break; }
      }
      if(!replied && Date.now() - (msgs[end].ts||0) > 60*60*1000) timedOut=true;
      return {start:start, end:end, total:total, replied:replied, timedOut:timedOut, isLast:(boyIndex===end)};
    }
    box.innerHTML=msgs.map(function(m, idx){
      if(m.type==='missed' || m.type==='call-event'){
        var st=m.callStatus||m.status||'missed';
        var bg=st==='rejected'?'#D32F2F':st==='insufficient'?'#FF8C00':st==='ended'?'#25D366':st==='held'?'#FF9800':'#333';
        var icon=st==='rejected'?'📵':st==='insufficient'?'⚠️':st==='ended'?'✅':st==='held'?'⏳':'📞';
        var _caller = m.callerId || m.fromId;
        var _isMyCall = (String(_caller)===String(myProfile.id));
        var _otherName = getDisplayName(this.currentChatUser);
        var _typeLabel = (m.callType==='video'||m.type==='video') ? 'Video' : 'Voice';
        var _displayText = String(m.text||'Call event');
        if(st==='missed'){ _displayText = _isMyCall ? 'You called '+_otherName+' • No answer' : 'Missed '+_typeLabel+' call from '+_otherName; }
        else if(st==='rejected'){ _displayText = _isMyCall ? _otherName+' declined your '+_typeLabel+' call' : 'You declined '+_typeLabel+' call from '+_otherName; }
        else if(st==='cancelled'){ _displayText = _isMyCall ? 'You called '+_otherName+' • No answer' : 'Missed '+_typeLabel+' call from '+_otherName; }
        return '<div style="text-align:center;margin:10px 0"><span style="display:inline-block;background:'+bg+';color:#fff;padding:8px 14px;border-radius:20px;font-size:13px">'+icon+' '+_displayText.replace(/</g,'&lt;')+'<div style="font-size:10px;color:#eee;margin-top:2px">'+(m.time||'')+'</div></span></div>';
      }
      let mine=(m.fromId===myProfile.id);
      let mediaHtml = _mediaHtml(m, mine);
      let inner = mediaHtml ? mediaHtml : (m.type==='voice'?'<audio controls controlsList="nodownload noplaybackrate" src="'+m.audio+'" style="max-width:200px"></audio>':String(m.text||'').replace(/</g,'&lt;'));
      if(m.status==='sending' && (m.type==='video' || m.type==='videoMsg') && (m.video || m.url || m.media)) { }
      else if(m.status==='sending') inner += '<div style="font-size:11px;color:#FFD700;margin-top:4px">⏳ Sending video...</div>';
      if(m.status==='failed') inner += '<div style="font-size:11px;color:#F44336;margin-top:4px">❌ Failed to send - try shorter video (&lt;5MB)</div>';
      if(mine && m.lockedForMale && (m.type==='photo' || m.type==='video' || m.type==='videoMsg')){
        inner += '<div style="font-size:11px;color:#FFD700;margin-top:4px">🔒 Male pays '+(m.type==='photo'?PHOTO_VIEW_COST:VIDEO_VIEW_COST)+' to view • You earn it</div>';
      }
      if(!mine && (m.type==='photo' || m.type==='video' || m.type==='videoMsg') && !m.lockedForMale){
        inner += '<div style="font-size:11px;color:#25D366;margin-top:4px">✅ You earned '+(m.type==='photo'?PHOTO_SEND_COST_MALE:VIDEO_SEND_COST_MALE)+' from his photo/video</div>';
      }
      let earnHtml='';
      if(!mine && m.type!=='call-event'){
        var batch = getBatchFor(idx);
        if(batch.isLast){
          if(batch.replied){
            var _real = null;
            try{
              var _amounts2 = JSON.parse(localStorage.getItem('patanisha_credit_amounts')||'{}');
              var _key2 = 'reply_'+msgs[batch.end].fromId+'_'+(msgs[batch.end].ts||'');
              if(_amounts2[_key2]!=null) _real = Number(_amounts2[_key2]);
              else if(ChatManager.currentChatUser && _amounts2['reply_'+ChatManager.currentChatUser.id+'_'+(msgs[batch.end].ts||'')]!=null) _real = Number(_amounts2['reply_'+ChatManager.currentChatUser.id+'_'+(msgs[batch.end].ts||'')]);
            }catch(e){}
            var _showAmt = (_real!=null ? _real : batch.total);
            earnHtml='<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px;border-top:1px solid #eee;padding-top:6px">Replied, got '+_showAmt+' coins 🪙 ></div>';
          }
          else if(batch.timedOut) earnHtml='<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px;border-top:1px solid #eee;padding-top:6px">Timeout not replying,<br>Missed '+batch.total+' coins 🪙</div>';
          else if((batch.end-batch.start+1)>1) earnHtml='<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px;border-top:1px solid #eee;padding-top:6px">Reply once to get '+batch.total+' coins 🪙 > ('+(batch.end-batch.start+1)+' msgs)</div>';
          else earnHtml='<div style="font-size:13px;color:#E6C200;font-weight:700;margin-top:6px;border-top:1px solid #eee;padding-top:6px">Reply to get '+batch.total+' coins 🪙 ></div>';
        } else { earnHtml=''; }
      }
      let tickHtml='';
      if(mine){
        if(m.status==='read') tickHtml='<span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#111;color:#FFD700;font-size:13px;font-weight:900;margin-right:6px;flex-shrink:0">✔</span>';
        else if(m.status==='delivered') tickHtml='<span style="color:#888;font-size:13px;font-weight:900;margin-right:6px">✓✓</span>';
        else tickHtml='<span style="color:#888;font-size:13px;margin-right:6px">✓</span>';
      }
      return '<div style="display:flex;align-items:flex-end;gap:6px;justify-content:'+(mine?'flex-end':'flex-start')+';margin:8px 0">'
                + (mine ? tickHtml : '<img src="'+getAvatarUrl(this.currentChatUser)+'" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">')
                + '<span style="display:inline-block;background:'+(mine?'#E91E63':'#161B22')+';color:#fff;padding:10px 14px;border-radius:15px;max-width:75%;box-shadow:0 1px 3px rgba(0,0,0,0.1);text-align:left;user-select:none">'+inner+earnHtml+'<div style="font-size:10px;color:#aaa;margin-top:3px">'+(m.time||'')+'</div></span>'
                + (mine ? '<img src="'+getAvatarUrl(myProfile)+'" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0">' : '')
                + '</div>';
    }.bind(this)).join('');
    box.scrollTop=box.scrollHeight;
  },
  renderChat(userName){ if(this._msgs) this.renderMessages(this._msgs); },
  closeChat(){ if(this._listener && this.currentChatId){ try{ getDB().ref('chats/'+this.currentChatId+'/messages').off('value', this._listener); }catch(e){} } this._listener=null; let el=document.getElementById('chatPopup'); if(el) el.remove(); var _ib=document.getElementById('chatInboxPopup'); if(_ib){ _ib.style.display=''; return; } if(window.ChatManager) window.ChatManager.openInbox(); },
  async sendChatMessage(){
    let ep=document.getElementById('emojiPanel'); if(ep) ep.style.display='none';
    let inp=document.getElementById('chatInput'); if(!inp||!this.currentChatUser) return;
    let msg=inp.value; if(!msg.trim()) return;
    let ok=await this.sendMessage(this.currentChatUser,msg); if(ok) inp.value='';
  },
  async sendMessage(toUser, message){
    if(!message.trim()) return false;
    let to=(typeof toUser==='string')?{name:toUser,id:toUser}:toUser;
    if(await isBlocked(to.id)){ showToast('You blocked '+to.name); return false; }
    if(await isBlockedByOther(to.id)){ showToast('You are blocked by '+to.name); return false; }
    saveTalkedTo(to);
    let db=getDB(); if(!db){ showToast('Firebase not loaded - reload page'); return false; }
    let chatId=getChatId(myProfile.id, to.id);
    let newMsg={fromId:myProfile.id,from:myProfile.name,toId:to.id,to:to.name,text:message,type:'text',time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent'};
    this._msgs = [...(this._msgs||[]), newMsg]; saveCachedMsgs(chatId, this._msgs); this.renderMessages(this._msgs);
    let inp=document.getElementById('chatInput'); if(inp) inp.value='';
    releaseMyPending(to).then(function(v){ if(ChatManager._msgs) ChatManager.renderMessages(ChatManager._msgs); }).catch(function(e){ console.log('release err', e); });
    _bumpUnread(chatId, to, message);
    db.ref('chats/'+chatId+'/messages').push(newMsg).catch(()=>{});
    return true;
  },
  loadChat(to){ return {messages:this._msgs||[],msgCount:(this._msgs||[]).length}; },
  startVoiceCall(user){ try{ _listenForIncomingCalls(); }catch(e){} return _startRealCall(user,'voice'); },
  startVideoCall(user){ try{ _listenForIncomingCalls(); }catch(e){} return _startRealCall(user,'video'); },
  async acceptCall(){
    _stopRingtone(); _callAnswered=true; _callConnected=false;
    const db=_callDB(); if(!db||!_currentCallId) return;
    const st=document.getElementById('callStatusText'); if(st) st.textContent='Connecting...';
    try{ _localStream=await navigator.mediaDevices.getUserMedia(_hdConstraints(_currentCallType)); }
    catch(e){ if(typeof showToast!=='undefined') showToast('Allow Mic/Camera'); this.endCall(); return; }
    if(_currentCallType==='video'){ const lv=document.getElementById('localVideo'); if(lv){ lv.srcObject=_localStream; lv.style.display='block'; } }
    const snap=await db.ref('calls/'+_currentCallId).once('value');
    const call=snap.val(); if(!call) return;
    if(!_currentCallOther && call) _currentCallOther={id:call.from, name:call.fromName||'', avatar:call.fromAvatar||''};
    try{ await db.ref('calls/'+_currentCallId+'/status').set('connected'); }catch(e){}
    _peerConn=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
    _localStream.getTracks().forEach(t=>_peerConn.addTrack(t,_localStream));
    _applyHDBitrate();
    _peerConn.ontrack=e=>{ _stopRingtone(); _callConnected=true; const rv=document.getElementById('remoteVideo'); if(rv){ rv.srcObject=e.streams[0]; rv.style.display='block'; } const s=document.getElementById('callStatusText'); if(s) s.textContent='✅ Connected'; _startCallBilling(); };
    _peerConn.onicecandidate=e=>{ if(e.candidate) db.ref('calls/'+_currentCallId+'/calleeCandidates').push(e.candidate.toJSON()); };
    await _peerConn.setRemoteDescription(new RTCSessionDescription(call.offer));
    const answer=await _peerConn.createAnswer(); await _peerConn.setLocalDescription(answer);
    await db.ref('calls/'+_currentCallId+'/answer').set({type:answer.type, sdp:answer.sdp});
    const s2=document.getElementById('callStatusText'); if(s2) s2.textContent='✅ Connected';
    _startCallBilling();
    _attachCallStatusListener(_currentCallOther, _currentCallType);
    db.ref('calls/'+_currentCallId+'/callerCandidates').on('child_added', s=>{ if(_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(s.val())).catch(()=>{}); });
  },
  async endCall(){
    try{
      const db=_callDB();
      if(_currentCallId && db){
        var callIdToEnd=_currentCallId;
        var snap=await db.ref('calls/'+callIdToEnd).once('value');
        var call=snap.val()||{};
        var otherUser = _currentCallOther || ChatManager.currentChatUser || {id: call.from===myProfile.id?call.to:call.from, name: call.from===myProfile.id?'':call.fromName, avatar: call.fromAvatar||''};
        window._activeCallIdForEvent=callIdToEnd;
        if(call.status==='ringing' && call.to===myProfile.id && !_callAnswered){
          if(!_callEventRecorded){ _callEventRecorded=true; recordCallEvent({id:call.from,name:call.fromName,avatar:call.fromAvatar}, call.type||_currentCallType||'voice','rejected',0, call.from); }
          try{ await db.ref('calls/'+callIdToEnd+'/rejectReason').set('rejected'); }catch(e){}
        }
        else if((_callConnected || _callAnswered) && _callSeconds>5){
          if(!_callEventRecorded){ _callEventRecorded=true; recordCallEvent(otherUser, call.type||_currentCallType||'voice','ended',_callSeconds, call.from); }
          setTimeout(function(){ refreshMyEarningsFromFirebase(); }, 1200);
        }
        else if(call.status==='ringing' && call.from===myProfile.id && !_callAnswered){
          if(!_callEventRecorded){ _callEventRecorded=true; recordCallEvent(otherUser, call.type||_currentCallType||'voice','missed',0, myProfile.id); }
        }
        await db.ref('calls/'+callIdToEnd+'/status').set('ended');
      }
    }catch(e){}
    _stopRingtone();
    _cleanupCall();
    document.querySelectorAll('#callScreen').forEach(function(el){ el.style.display='none'; el.remove(); });
    if(typeof showToast!=='undefined') showToast('Call ended');
  },
  toggleMute(){
    if(!_localStream) return; _isMuted=!_isMuted;
    _localStream.getAudioTracks().forEach(t=>t.enabled=!_isMuted);
    if(typeof showToast!=='undefined') showToast(_isMuted?'Muted 🔇':'Unmuted 🎤');
  },
  showCallScreen(user,status){ _showCallUI(user,status,false); },
  openGallery(userName){ let i=document.getElementById('photoGalleryInput_'+userName); if(i){i.value='';i.click();} },
  openCamera(userName){ let i=document.getElementById('photoCameraInput_'+userName); if(i){i.value='';i.click();} },
  openVideoPicker(userName){ let i=document.getElementById('videoGalleryInput_'+userName); if(i){i.value='';i.click();} },
  handlePhotoSelected(file,userName){
    if(!file) return;
    if(!file.type.startsWith('image/')){showToast('Please select a photo.');return;}
    let reader=new FileReader();
    reader.onload=(e)=>{
      let img=new Image();
      img.onload=()=>{
        let maxW=1000,maxH=1000,w=img.width,h=img.height;
        if(w>maxW){h=h*(maxW/w);w=maxW;} if(h>maxH){w=w*(maxH/h);h=maxH;}
        let c=document.createElement('canvas'); c.width=w; c.height=h;
        c.getContext('2d').drawImage(img,0,0,w,h);
        this.sendPhoto(this.currentChatUser, c.toDataURL('image/jpeg',0.7));
      };
      img.src=e.target.result;
    };
    reader.readAsDataURL(file);
  },
  async _compressVideo(file){
    return new Promise(function(resolve){
      try{
        var url = URL.createObjectURL(file);
        var v = document.createElement('video');
        v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
        v.onloadedmetadata = function(){
          try{
            var ow = v.videoWidth||640, oh = v.videoHeight||360;
            var scale = Math.min(1, 480/ow);
            var w = Math.max(160, Math.floor(ow*scale));
            var h = Math.max(120, Math.floor(oh*scale));
            var canvas = document.createElement('canvas'); canvas.width=w; canvas.height=h;
            var ctx = canvas.getContext('2d');
            var stream = canvas.captureStream(24);
            var rec = new MediaRecorder(stream, {mimeType:'video/webm;codecs=vp9', videoBitsPerSecond:500000});
            var chunks=[];
            rec.ondataavailable=function(e){ if(e.data.size>0) chunks.push(e.data); };
            rec.onstop=function(){
              URL.revokeObjectURL(url);
              var blob = new Blob(chunks, {type:'video/webm'});
              var reader = new FileReader();
              reader.onload=function(e){ resolve(e.target.result); };
              reader.readAsDataURL(blob);
            };
            var drawTimer = setInterval(function(){ try{ ctx.drawImage(v, 0, 0, w, h); }catch(e){} }, 40);
            v.onended=function(){ clearInterval(drawTimer); try{ rec.stop(); }catch(e){} };
            v.play().then(function(){ rec.start(250); }).catch(function(){ clearInterval(drawTimer); resolve(null); });
            setTimeout(function(){ clearInterval(drawTimer); try{ if(rec.state==='recording') rec.stop(); }catch(e){} }, 31000);
          }catch(e){ URL.revokeObjectURL(url); resolve(null); }
        };
        v.onerror=function(){ URL.revokeObjectURL(url); resolve(null); };
      }catch(e){ resolve(null); }
    });
  },
  handleVideoSelected(file,userName){
    if(!file) return;
    if(!file.type.startsWith('video/')){ showToast('Please select a video.'); return; }
    var _mb = (file.size/1024/1024).toFixed(1);
    var self=this;
    if(file.size <= 5*1024*1024){
      let reader=new FileReader();
      reader.onload=(e)=>{ self.sendVideo(self.currentChatUser, e.target.result); };
      reader.readAsDataURL(file);
      return;
    }
    showToast('⏳ Compressing video ('+_mb+'MB)...');
    self._compressVideo(file).then(function(compressedDataUrl){
      if(!compressedDataUrl){ showToast('❌ Could not compress video - try a shorter video in Gallery (not 4K)'); return; }
      var _approxBytes = compressedDataUrl.length * 0.75;
      if(_approxBytes > 5*1024*1024){ showToast('❌ Video still too big after compress ('+(_approxBytes/1024/1024).toFixed(1)+'MB) - record max 10 sec at 480p'); return; }
      showToast('✅ Compressed to '+(_approxBytes/1024/1024).toFixed(1)+'MB - sending...');
      self.sendVideo(self.currentChatUser, compressedDataUrl);
    }).catch(function(){ showToast('❌ Compress failed - try shorter video'); });
  },
  async sendPhoto(toUser, photoData){
    if(!myProfile) return false;
    saveTalkedTo(toUser);
    let db=getDB(); let chatId=getChatId(myProfile.id, toUser.id);
    releaseMyPending(toUser).catch(()=>{});
    let newMsg={fromId:myProfile.id,from:myProfile.name,toId:toUser.id,to:toUser.name,type:'photo',photo:photoData,text:'📷 Photo - 20 coins to view',time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent',lockedForMale:true,viewCost:PHOTO_VIEW_COST,viewedBy:{}};
    this._msgs=[...(this._msgs||[]), newMsg]; saveCachedMsgs(chatId,this._msgs); this.renderMessages(this._msgs);
    _bumpUnread(chatId, toUser, '📷 Photo - 20 coins to view');
    var ref=db.ref('chats/'+chatId+'/messages').push(newMsg);
    if(ref && ref.key){ newMsg._key=ref.key; }
    return true;
  },
  async sendVideo(toUser, videoData){
    if(!myProfile) return false;
    saveTalkedTo(toUser);
    let db=getDB(); let chatId=getChatId(myProfile.id, toUser.id);
    releaseMyPending(toUser).catch(()=>{});
    let newMsg={fromId:myProfile.id,from:myProfile.name,toId:toUser.id,to:toUser.name,type:'video',video:videoData,text:'🎬 Video - 30 coins to watch',time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent',lockedForMale:true,viewCost:VIDEO_VIEW_COST,viewedBy:{},_tempId:'tmp_'+Date.now()+'_'+Math.random().toString(36).slice(2)};
    this._msgs=[...(this._msgs||[]), newMsg]; this.renderMessages(this._msgs);
    try{
      var ref2=db.ref('chats/'+chatId+'/messages').push(newMsg);
      newMsg.status='sent'; newMsg._key=ref2.key; delete newMsg._tempId;
      saveCachedMsgs(chatId, this._msgs); this.renderMessages(this._msgs);
      _bumpUnread(chatId, toUser, '🎬 Video - 30 coins to watch');
    }catch(e){
      newMsg.status='failed'; this.renderMessages(this._msgs);
      showToast('❌ Video failed to send - try shorter video (<5MB)');
    }
    return true;
  },
  mediaRecorder:null,audioChunks:[],recordingUser:null,_recTimer:null,
  startVoiceMessage(userName){
    if(this.mediaRecorder && this.mediaRecorder.state==='recording'){ this.stopVoiceMessage(); return true; }
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){showToast('Voice recording not supported');return false;}
    navigator.mediaDevices.getUserMedia({audio:true}).then(stream=>{
      this.audioChunks=[];this.recordingUser=userName;
      this.mediaRecorder=new MediaRecorder(stream);
      this.mediaRecorder.ondataavailable=e=>{if(e.data.size>0) this.audioChunks.push(e.data);};
      this.mediaRecorder.onstop=()=>{ let b=new Blob(this.audioChunks,{type:this.mediaRecorder.mimeType||'audio/webm'}); stream.getTracks().forEach(t=>t.stop()); this.finishVoiceMessage(userName,b); };
      this.mediaRecorder.start();
      let old=document.getElementById('voiceRecBar'); if(old) old.remove();
      let bar=document.createElement('div'); bar.id='voiceRecBar';
      bar.style.cssText='position:fixed;bottom:110px;left:12px;right:12px;background:#D32F2F;color:#fff;padding:14px;border-radius:16px;z-index:999999;display:flex;align-items:center;gap:10px;justify-content:space-between';
      bar.innerHTML='<span>🔴 <b>Recording...</b> <span id="voiceRecTime">0:00</span></span><button onclick="ChatManager.stopVoiceMessage()" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:20px;font-weight:800;cursor:pointer">✅ Send</button><button onclick="ChatManager.cancelVoiceMessage()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:700;cursor:pointer">✕ Cancel</button>';
      document.body.appendChild(bar);
      let sec=0; this._recTimer=setInterval(()=>{ sec++; let el=document.getElementById('voiceRecTime'); if(el) el.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'); if(sec>=60) this.stopVoiceMessage(); },1000);
    }).catch(()=>showToast('Microphone permission required'));
    return true;
  },
  stopVoiceMessage(){
    if(this._recTimer) clearInterval(this._recTimer); this._recTimer=null;
    let bar=document.getElementById('voiceRecBar'); if(bar) bar.remove();
    if(this.mediaRecorder && this.mediaRecorder.state==='recording'){ this.mediaRecorder.stop(); }
  },
  cancelVoiceMessage(){
    if(this._recTimer) clearInterval(this._recTimer); this._recTimer=null;
    let bar=document.getElementById('voiceRecBar'); if(bar) bar.remove();
    this.audioChunks=[];
    if(this.mediaRecorder && this.mediaRecorder.state==='recording'){ this.mediaRecorder.onstop=null; try{ this.mediaRecorder.stop(); }catch(e){} try{ this.mediaRecorder.stream.getTracks().forEach(t=>t.stop()); }catch(e){} }
    showToast('Voice cancelled');
  },
  finishVoiceMessage(userName,audioBlob){
    if(!audioBlob||audioBlob.size===0){showToast('No voice recording captured.');return;}
    let reader=new FileReader(); reader.onload=e=>{ this.sendVoiceMessage(this.currentChatUser, e.target.result); }; reader.readAsDataURL(audioBlob);
  },
  sendVoiceMessage(toUser,audioData){
    if(typeof myProfile==='undefined'||!myProfile) return false;
    saveTalkedTo(toUser);
    let db=getDB(); let chatId=getChatId(myProfile.id, toUser.id);
    let newMsg={fromId:myProfile.id,from:myProfile.name,toId:toUser.id,to:toUser.name,type:'voice',audio:audioData,text:'🎤 Voice',time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent'};
    this._msgs=[...(this._msgs||[]), newMsg]; saveCachedMsgs(chatId,this._msgs); this.renderMessages(this._msgs);
    _bumpUnread(chatId, toUser, '🎤 Voice message');
    db.ref('chats/'+chatId+'/messages').push(newMsg).catch(()=>{});
    releaseMyPending(toUser).catch(()=>{});
    return true;
  },
  giftList:[
    {name:'Rose',coins:20,icon:'🌹'},
    {name:'Heart',coins:50,icon:'❤️'},
    {name:'Teddy',coins:80,icon:'🧸'},
    {name:'Flower',coins:100,icon:'🌸'},
    {name:'Chocolate',coins:150,icon:'🍫'},
    {name:'Butterfly',coins:200,icon:'🦋'},
    {name:'Star',coins:300,icon:'⭐'},
    {name:'Crown',coins:500,icon:'👑'},
    {name:'Ring',coins:1000,icon:'💍'},
    {name:'Car',coins:2000,icon:'🚗'},
    {name:'House',coins:5000,icon:'🏠'}
  ],
  openGiftPanel(user){
    let giftId='giftPanelPopup'; if(document.getElementById(giftId)) document.getElementById(giftId).remove();
    var giftBtns = this.giftList.map(function(g,i){ return '<button onclick="ChatManager.selectGift('+i+',\''+giftId+'\')" style="background:#21262D;color:#fff;border:1px solid #30363D;border-radius:18px;min-height:140px;cursor:pointer;padding:8px 5px"><div style="font-size:50px">'+g.icon+'</div><div style="font-size:14px;font-weight:600;color:#F59E0B">'+g.coins+' coins</div><div style="margin-top:5px;font-size:14px">'+g.name+'</div></button>'; }).join('');
    let html='<div id="'+giftId+'" style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:650px;max-height:90vh;background:#161B22;color:#fff;border-radius:25px 25px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:18px 20px 12px;display:flex;align-items:center;justify-content:space-between"><div style="font-size:22px;font-weight:800">Send Gift 🎁 - FREE</div><button onclick="document.getElementById(\''+giftId+'\').remove()" style="background:#21262D;color:#fff;border:none;border-radius:50%;background:#21262D;color:#fff;font-size:25px;cursor:pointer">×</button></div><div style="flex:1;overflow-y:auto;padding:0 12px 20px"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">'+giftBtns+'</div></div><div style="padding:12px 20px;border-top:1px solid #30363D;color:#8B949E;font-size:13px;text-align:center">Sending gift to <strong style="color:#fff">'+getDisplayName(user)+'</strong> • FREE for you</div></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
  },
  selectGift(index,giftPanelId){ let g=this.giftList[index]; if(!g) return; this.sendGift(g,this.currentChatUser,giftPanelId); },
  async sendGift(gift,toUser,giftPanelId){
    if(typeof myProfile==='undefined'||!myProfile) return false;
    saveTalkedTo(toUser);
    let db=getDB(); let chatId=getChatId(myProfile.id, toUser.id);
    let newMsg={fromId:myProfile.id,from:myProfile.name,toId:toUser.id,to:toUser.name,text:gift.icon+' Sent '+gift.name+' gift',type:'text',time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent'};
    this._msgs=[...(this._msgs||[]), newMsg]; saveCachedMsgs(chatId,this._msgs); this.renderMessages(this._msgs);
    _bumpUnread(chatId, toUser, gift.icon+' Gift');
    db.ref('chats/'+chatId+'/messages').push(newMsg).catch(()=>{});
    if(document.getElementById(giftPanelId)) document.getElementById(giftPanelId).remove();
    releaseMyPending(toUser).catch(()=>{});
    showToast('🎁 Gift sent - FREE for you');
  }
};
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
window.releaseMyPending = releaseMyPending;
window.showPendingBanner = showPendingBanner;
window.refreshMyEarningsFromFirebase = refreshMyEarningsFromFirebase;
window.openChatFromProfile = openChatFromProfile;
setTimeout(function(){ _callListening=false; try{ _listenForIncomingCalls(); }catch(e){} }, 1500);
setTimeout(function(){ if(!_callListening){ try{ _listenForIncomingCalls(); }catch(e){} } }, 5000);
try{ setTimeout(function(){ if(typeof checkMissedCalls==='function') checkMissedCalls(); }, 2000); }catch(e){}
try{ setTimeout(function(){ if(typeof pruneOldIncome==='function') pruneOldIncome(); }, 3000); }catch(e){}
try{ setTimeout(function(){ if(typeof _listenGlobalNotifs==='function') _listenGlobalNotifs(); }, 1500); }catch(e){}
try{ setInterval(function(){ if(typeof checkMyExpiredPending==='function') checkMyExpiredPending(); }, 60000); }catch(e){}
// v1021m: Real Back stack - Top popup > Chat > Inbox > Home. Never force Home from Chat.
(function(){
  var _handlingBack = false;
  function closeTopPopups(){
    var closed = false;
    ['giftPanelPopup','missedPopup','incomePopup','usagePopup','voiceRecBar','globalTopPopup'].forEach(function(id){
      var el = document.getElementById(id);
      if(el){ el.remove(); closed = true; }
    });
    var ep=document.getElementById('emojiPanel'); if(ep && ep.style.display!=='none'){ ep.style.display='none'; closed=true; }
    return closed;
  }
  try{ history.pushState({patanisha:'home'}, ''); }catch(e){}
  window.addEventListener('popstate', function(){
    if(_handlingBack) return;
    _handlingBack = true;
    setTimeout(function(){ _handlingBack = false; }, 100);
    if(closeTopPopups()){
      try{ history.pushState({patanisha:'stay'}, ''); }catch(e){}
      return;
    }
    var call = document.getElementById('callScreen');
    if(call){
      try{ if(window.ChatManager) window.ChatManager.endCall(); }catch(e){ call.remove(); }
      try{ history.pushState({patanisha:'stay'}, ''); }catch(e){}
      return;
    }
    var chat = document.getElementById('chatPopup');
    if(chat){
      try{ if(window.ChatManager) window.ChatManager.closeChat(); }catch(e){ chat.remove(); }
      return;
    }
    var inbox = document.getElementById('chatInboxPopup');
    if(inbox){
      inbox.remove();
      if(typeof showPage === 'function') showPage('home');
      try{ history.pushState({patanisha:'home'}, ''); }catch(e){}
      return;
    }
    if(typeof showPage === 'function') showPage('home');
    try{ history.pushState({patanisha:'home'}, ''); }catch(e){}
  });
})();
