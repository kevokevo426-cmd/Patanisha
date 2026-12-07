// chat-manager/female.js - FEMALE - FULL WORKING - Gift + Reply + HELD fixed
(function(){
"use strict";
// ---------- HELPERS ----------
function getDB(){ return window.PatanishaDB || null; }
function getChatId(a,b){ return [String(a),String(b)].sort().join('_'); }
function getDisplayName(u){ if(!u) return 'User'; return u.name||u.displayName||'User'; }
function saveTalkedTo(u){
  if(!u||!u.id) return;
  try{
    var k='patanisha_talked_'+(typeof myProfile!=='undefined'&&myProfile?myProfile.id:'');
    var arr=JSON.parse(localStorage.getItem(k)||'[]');
    if(!arr.find(function(x){return String(x.id)===String(u.id);})){ arr.unshift({id:u.id,name:u.name||'',avatar:u.avatar||'',city:u.city||'',ts:Date.now()}); localStorage.setItem(k,JSON.stringify(arr.slice(0,50))); }
  }catch(e){}
}
function getCachedMsgs(chatId){ try{ return JSON.parse(localStorage.getItem('patanisha_chat_'+chatId)||'[]'); }catch(e){ return []; } }
function saveCachedMsgs(chatId,msgs){ try{ localStorage.setItem('patanisha_chat_'+chatId, JSON.stringify((msgs||[]).slice(-200))); }catch(e){} }
function formatCallTime(s){ s=Math.floor(s||0); if(s<60) return s+' sec'; return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }

// ---------- PENDING / HELD COINS ----------
function pendingKey(toUser){ return 'patanisha_pending_'+(typeof myProfile!=='undefined'&&myProfile?myProfile.id:'')+'_'+(toUser&&toUser.id||''); }
function getMyPending(toUser){ try{ return JSON.parse(localStorage.getItem(pendingKey(toUser))||'[]'); }catch(e){ return []; } }
function addMyPending(toUser, amount, reason){
  var arr=getMyPending(toUser); arr.push({amount:Number(amount||10),reason:reason||'Chat reply',ts:Date.now()});
  try{ localStorage.setItem(pendingKey(toUser), JSON.stringify(arr)); }catch(e){}
  return arr;
}
function showPendingBanner(user){
  if(!user) return;
  var arr=getMyPending(user); if(!arr.length) return;
  var total=arr.reduce(function(a,c){return a+Number(c.amount||0);},0);
  var old=document.getElementById('pendingBannerFemale'); if(old) old.remove();
  var div=document.createElement('div'); div.id='pendingBannerFemale';
  div.style.cssText='background:#FF9800;color:#fff;padding:10px;border-radius:12px;text-align:center;margin:8px;font-weight:700;font-size:13px';
  div.textContent='⏳ HELD: '+total+' coins - reply to '+getDisplayName(user)+' to release them';
  var box=document.getElementById('chatMessages'); if(box&&box.parentNode) box.parentNode.insertBefore(div,box);
}
function checkMyExpiredPending(){
  // HELD expires after 60 min - then it is lost (old behaviour kept, but now reply releases instantly)
  try{
    for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf('patanisha_pending_')===0){ var arr=JSON.parse(localStorage.getItem(k)||'[]'); var kept=arr.filter(function(x){return Date.now()-(x.ts||0)<60*60*1000;}); if(kept.length!==arr.length) localStorage.setItem(k,JSON.stringify(kept)); } }
  }catch(e){}
}
// ✅ Release HELD + credit instantly + write to Earnings via index.html
function releaseMyPending(toUser){
  if(typeof myProfile==='undefined'||!myProfile||!toUser) return Promise.resolve(0);
  var arr=getMyPending(toUser); if(!arr.length) return Promise.resolve(0);
  var total=arr.reduce(function(a,c){return a+Number(c.amount||0);},0);
  try{ localStorage.removeItem(pendingKey(toUser)); }catch(e){}
  if(window.creditLadyCoins) window.creditLadyCoins(total,'Chat reply - HELD released','held_'+getChatId(myProfile.id,toUser.id)+'_'+arr[0].ts);
  else { myProfile.coins=Number(myProfile.coins||0)+total; }
  var b=document.getElementById('pendingBannerFemale'); if(b) b.remove();
  return Promise.resolve(total);
}
window.releaseMyPending=releaseMyPending;
window.showPendingBanner=showPendingBanner;

// ---------- INCOME ----------
function pruneOldIncome(){
  if(typeof myProfile==='undefined'||!myProfile) return;
  try{
    var db=getDB(); if(!db) return;
    var cutoff=Date.now()-7*24*60*60*1000;
    ['earnings/'+myProfile.id,'coinHistory/'+myProfile.id].forEach(function(p){
      db.ref(p).once('value').then(function(snap){ snap.forEach(function(c){ var v=c.val()||{}; if((v.ts||0)<cutoff) db.ref(p+'/'+c.key).remove(); }); }).catch(function(){});
    });
  }catch(e){}
}
var _incomeTouch={x:0,key:null};
function incomeTouchStart(e,key){ try{ _incomeTouch.x=(e.touches?e.touches[0].clientX:e.clientX); _incomeTouch.key=key; }catch(err){} }
function incomeTouchMove(e,key){
  if(!_incomeTouch.key) return; try{ var x=(e.touches?e.touches[0].clientX:e.clientX); var dx=x-_incomeTouch.x; if(dx<-60){ var el=document.getElementById('incomeRow_'+key); if(el) el.style.transform='translateX('+dx+'px)'; } }catch(err){}
}
function incomeTouchEnd(e,key){
  try{ var el=document.getElementById('incomeRow_'+key); if(!el) return; var dx=(e.changedTouches?e.changedTouches[0].clientX:e.clientX)-_incomeTouch.x; if(dx<-80){ if(confirm('Delete this history row? Balance will NOT change.')){ el.remove(); } else el.style.transform=''; } else el.style.transform=''; }catch(err){} _incomeTouch={x:0,key:null};
}
window.incomeTouchStart=incomeTouchStart; window.incomeTouchMove=incomeTouchMove; window.incomeTouchEnd=incomeTouchEnd;
function showIncomeHistory(){
  if(typeof myProfile==='undefined'||!myProfile) return;
  var db=getDB(); if(!db) return;
  db.ref('earnings/'+myProfile.id).once('value').then(function(snap){
    var list=[]; snap.forEach(function(c){ var v=c.val()||{}; v._key=c.key; list.push(v); });
    list=list.filter(function(x){return Date.now()-(x.ts||0)<7*24*60*60*1000;});
    list.sort(function(a,b){return (b.ts||0)-(a.ts||0);});
    var total=list.reduce(function(a,c){return a+Number(c.amount||0);},0);
    var pendingTotal=0; try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf('patanisha_pending_')===0){ JSON.parse(localStorage.getItem(k)||'[]').forEach(function(x){pendingTotal+=Number(x.amount||0);}); } } }catch(e){}
    var rowsHtml='';
    if(list.length){
      rowsHtml=list.map(function(x){
        var label=x.reason||x.type||'Chat'; var icon='💬'; if(String(label).indexOf('Gift')>=0) icon='🎁'; if(String(label).indexOf('Call')>=0) icon='📞'; if(String(label).indexOf('Referral')>=0) icon='🎁';
        var when=new Date(x.ts||Date.now()).toLocaleDateString([], {day:'numeric',month:'short'})+' '+new Date(x.ts||Date.now()).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
        return '<div id="incomeRow_'+x._key+'"><div style="display:flex;gap:10px;align-items:center;background:#fff;padding:12px;border-radius:14px;margin-bottom:8px;transition:transform .15s"'
          + ' onmousedown="incomeTouchStart(event,\''+x._key+'\')" onmousemove="incomeTouchMove(event,\''+x._key+'\')" onmouseup="incomeTouchEnd(event,\''+x._key+'\')">'
          + '<div style="font-size:26px">'+icon+'</div>'
          + '<div style="flex:1;min-width:0"><b style="display:block;font-size:14px">'+String(label).replace(/</g,'&lt;')+'</b><span style="font-size:12px;color:#888">'+when+' • From '+String(x.fromName||'').replace(/</g,'&lt;')+'</span></div>'
          + '<b style="color:#25D366;font-size:16px;white-space:nowrap">+'+(Number(x.amount)||0)+'</b>'
          + '<span style="font-size:12px;color:#999">← swipe</span>'
          + '</div></div>';
      }).join('');
    } else {
      rowsHtml='<div style="text-align:center;padding:30px;color:#888">No income in last 7 days<br><span style="font-size:12px">Older income is auto-deleted after 7 days</span></div>';
    }
    var div=document.createElement('div'); div.id='incomePopup';
    div.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
    div.innerHTML='<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:19px">💰 Income - Last 7 Days</b><button onclick="document.getElementById(\'incomePopup\').remove()" style="border:none;background:none;font-size:28px;cursor:pointer">×</button></div>'
      + '<div style="background:#25D366;color:#fff;padding:12px;border-radius:12px;text-align:center;margin-bottom:8px"><b style="font-size:20px">Total Earned: +'+total+' coins</b><div style="font-size:12px;opacity:.9">'+list.length+' entries • Older than 7 days auto-deleted • Swipe left to delete row only</div></div>'
      + (pendingTotal>0?'<div style="background:#FF9800;color:#fff;padding:10px;border-radius:12px;text-align:center;margin-bottom:12px">⏳ HELD: '+pendingTotal+' coins - reply to boys to release them (60 min)</div>':'')
      + rowsHtml
      + '<button onclick="document.getElementById(\'incomePopup\').remove()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;cursor:pointer;margin-top:4px">Close</button>'
      + '</div>';
    document.body.appendChild(div);
  });
}
window.showIncomeHistory=showIncomeHistory;

// ---------- CALLS (kept) ----------
var _localStream=null,_isMuted=false,_currentCallId=null;
var _recordedCallEvents=new Set();
function recordCallEvent(toUser,type,status,seconds){
  if(typeof myProfile==='undefined'||!myProfile||!toUser||!toUser.id) return;
  var callId=window._activeCallIdForEvent||_currentCallId||'unknown';
  var key=callId+'_'+status+'_'+toUser.id; if(_recordedCallEvents.has(key)) return; _recordedCallEvents.add(key);
  if(_recordedCallEvents.size>50){ var f=_recordedCallEvents.values().next().value; _recordedCallEvents.delete(f); }
  var isVideo=(type==='video'); var typeLabel=isVideo?'Video':'Voice';
  var labels={missed:'Missed '+typeLabel+' call from '+(myProfile.name||''),rejected:typeLabel+' call declined by '+(toUser.name||''),insufficient:'Call ended - No coins (<50)',ended:typeLabel+' Call Ended • '+formatCallTime(seconds||0),cancelled:'Missed '+typeLabel+' call from '+(myProfile.name||'')};
  var text=labels[status]||labels.missed;
  var entry={fromId:myProfile.id,fromName:myProfile.name,fromAvatar:myProfile.avatar||'',toId:toUser.id,toName:toUser.name||'',type:type||'voice',status:status||'missed',seconds:seconds||0,text:text,ts:Date.now(),callId:callId};
  try{ var db=getDB(); if(db){ db.ref('missedCalls/'+toUser.id).push(entry); var chatId=getChatId(myProfile.id,toUser.id); var msgKey=(callId+'_'+status).replace(/[.$#\[\]\/]/g,'_'); db.ref('chats/'+chatId+'/messages/'+msgKey).set({fromId:'system',from:'System',toId:toUser.id,text:text,type:'call-event',callType:type,callStatus:status,seconds:seconds||0,ts:Date.now(),time:new Date().toLocaleTimeString(),callId:callId}); db.ref('chats/'+chatId+'/meta').update({lastMsg:text,lastTs:Date.now()}).catch(function(){}); } }catch(e){}
  try{ var k='patanisha_missed_'+toUser.id; var arr=JSON.parse(localStorage.getItem(k)||'[]'); if(!arr.find(function(x){return x.callId===callId&&x.status===status;})){ arr.unshift(entry); localStorage.setItem(k,JSON.stringify(arr.slice(0,30))); } }catch(e){}
}
function recordMissedCall(toUser,type){ return recordCallEvent(toUser,type,'missed',0); }
function getMissedCalls(){ if(typeof myProfile==='undefined'||!myProfile) return []; try{ return JSON.parse(localStorage.getItem('patanisha_missed_'+myProfile.id)||'[]'); }catch(e){ return []; } }
function clearMissedCalls(){ if(typeof myProfile==='undefined'||!myProfile) return; try{ localStorage.removeItem('patanisha_missed_'+myProfile.id); }catch(e){} try{ var db=getDB(); if(db) db.ref('missedCalls/'+myProfile.id).remove(); }catch(e){} }
function callEventIcon(e){ if(e.status==='rejected'||e.callStatus==='rejected') return '📵'; if(e.status==='insufficient'||e.callStatus==='insufficient') return '↩️'; if(e.status==='ended'||e.callStatus==='ended') return '✅'; return (e.type==='video'||e.callType==='video')?'📹':'📞'; }
function callEventTitle(e){ if(e.status==='rejected'||e.callStatus==='rejected') return 'Rejected'; if(e.status==='insufficient'||e.callStatus==='insufficient') return 'Refund'; if(e.status==='ended'||e.callStatus==='ended') return 'Call Ended'; return 'Missed '+(e.type==='video'||e.callType==='video'?'Video':'Voice')+' Call'; }
function showMissedCallsPopup(list){
  if(!list||!list.length) return; if(document.getElementById('missedPopup')) return;
  var seen=new Set(); var cleaned=[]; list.forEach(function(m){ if(!m) return; if(m.callId&&seen.has(m.callId)) return; if(m.callId) seen.add(m.callId); cleaned.push(m); });
  cleaned.sort(function(a,b){return (b.ts||0)-(a.ts||0);}); var show=cleaned.slice(0,5); if(!show.length) return;
  var html=show.map(function(m){
    var when=new Date(m.ts||Date.now()).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+' • '+new Date(m.ts||Date.now()).toLocaleDateString([], {day:'numeric',month:'short'});
    var isVideo=(m.type==='video'||m.callType==='video'); var icon=m.status==='rejected'?'📵':m.status==='insufficient'?'⚠️':m.status==='ended'?'✅':isVideo?'📹':'📞';
    var title=m.status==='rejected'?'Call Declined':m.status==='insufficient'?'No Coins':m.status==='ended'?'Call Ended':'Missed '+(isVideo?'Video':'Voice')+' Call';
    var otherName=(m.fromId===myProfile.id)?(m.toName||'User'):(m.fromName||'User');
    return '<div style="display:flex;gap:12px;align-items:center;background:#fff;padding:12px;border-radius:14px;margin-bottom:10px"><div style="width:48px;height:48px;border-radius:50%;background:#F1F1F1;display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0">'+icon+'</div><div style="flex:1;min-width:0"><b>'+title+'</b><div style="font-size:12px;color:#888">'+otherName+' • '+when+'</div></div></div>';
  }).join('');
  var div=document.createElement('div'); div.id='missedPopup'; div.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
  div.innerHTML='<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto"><div style="display:flex;justify-content:space-between"><b>📞 Missed Calls</b><button onclick="closeMissedPopup()" style="border:none;background:none;font-size:28px">×</button></div>'+html+'<button onclick="closeMissedPopup()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;margin-top:8px">Close</button></div>';
  document.body.appendChild(div);
}
function closeMissedPopup(){ var el=document.getElementById('missedPopup'); if(el) el.remove(); }
function callBackMissed(){ closeMissedPopup(); }
function checkMissedCalls(){ var list=getMissedCalls(); if(list.length) showMissedCallsPopup(list); }
function _stopRingtone(){ try{ document.querySelectorAll('audio').forEach(function(a){a.pause();}); }catch(e){} }
function _cleanupCall(){ _currentCallId=null; try{ if(_localStream) _localStream.getTracks().forEach(function(t){t.stop();}); }catch(e){} _localStream=null; }
function _listenForIncomingCalls(){ /* kept - real WebRTC handled in index.html if present */ }
function _showCallUI(user,status,isVideo){ showToast((status||'Calling')+' '+getDisplayName(user)); }

// ---------- SOCIAL STUBS (real ones in social.js) ----------
function toggleBlockUser(){ if(typeof showToast!=='undefined') showToast('Block - use profile menu'); }
function toggleFollowInChat(){ if(typeof showToast!=='undefined') showToast('Follow updated'); }
function sendFriendRequestInChat(){ if(typeof sendFriendRequest==='function'&&window.ChatManager&&window.ChatManager.currentChatUser) sendFriendRequest(window.ChatManager.currentChatUser); else if(typeof showToast!=='undefined') showToast('Friend request sent'); }
function updateChatFollowUI(){}
function updateBlockUI(){}

// ---------- CHAT MANAGER ----------
var ChatManager={
  currentChatUser:null, currentChatId:null, _msgs:[], _listener:null, _chatProtected:false,
  giftList:[{name:'Rose',coins:20,icon:'🌹'},{name:'Heart',coins:50,icon:'❤️'},{name:'Teddy',coins:80,icon:'🧸'},{name:'Flower',coins:100,icon:'🌸'},{name:'Chocolate',coins:150,icon:'🍫'},{name:'Butterfly',coins:200,icon:'🦋'},{name:'Star',coins:300,icon:'⭐'},{name:'Crown',coins:500,icon:'👑'},{name:'Ring',coins:1000,icon:'💍'},{name:'Car',coins:2000,icon:'🚗'},{name:'House',coins:5000,icon:'🏠'}],
  openInbox(){
    var old=document.getElementById('chatInboxPopup'); if(old) old.remove();
    var talked=[]; try{ talked=JSON.parse(localStorage.getItem('patanisha_talked_'+myProfile.id)||'[]'); }catch(e){}
    var html='<div id="chatInboxPopup" style="position:fixed;inset:0;background:#f5f5f5;z-index:99990;display:flex;flex-direction:column"><div style="padding:14px;background:#FFA4C7;display:flex;justify-content:space-between;align-items:center"><b>💬 Chats</b><button onclick="document.getElementById(\'chatInboxPopup\').remove()" style="border:none;background:none;font-size:28px">×</button></div><div style="flex:1;overflow-y:auto;padding:10px">'+(talked.length?talked.map(function(u,i){ return '<div onclick="ChatManager.openChatByIndex('+i+')" style="background:#fff;padding:12px;border-radius:14px;margin-bottom:8px;display:flex;gap:10px;align-items:center;cursor:pointer"><img src="'+(u.avatar||'logo-192.png')+'" style="width:48px;height:48px;border-radius:50%;object-fit:cover"><div style="flex:1"><b>'+String(u.name||'User').replace(/</g,'')+'</b><div style="font-size:12px;color:#888">Tap to chat • Reply = +10 • Gift = full value</div></div><span>💬</span></div>'; }).join(''):'<p style="text-align:center;color:#888;padding:30px">No chats yet. Tap a boy on Home to chat.</p>')+'</div></div>';
    document.body.insertAdjacentHTML('beforeend',html);
  },
  openChatByIndex(idx){
    var u=null; try{ if(typeof users!=='undefined'&&users[idx]) u=users[idx]; }catch(e){}
    if(!u){ try{ var talked=JSON.parse(localStorage.getItem('patanisha_talked_'+myProfile.id)||'[]'); u=talked[idx]; }catch(e){} }
    if(!u) return; this.openChat(u);
  },
  openChat(user){
    this.currentChatUser=user; this.currentChatId=getChatId(myProfile.id,user.id);
    var old=document.getElementById('chatPopup'); if(old) old.remove();
    var inbox=document.getElementById('chatInboxPopup'); if(inbox) inbox.remove();
    var emojiBtns=['😀','😂','😍','😘','🥰','😊','😉','😎','🤗','😢','😡','❤️','💋','🌹','🌸','🔥','👋','👍','🙏'].map(function(e){ return '<button onclick="ChatManager.insertEmoji(\''+e+'\')" style="font-size:26px;background:#21262D;border:none;border-radius:12px;padding:8px;cursor:pointer">'+e+'</button>'; }).join('');
    var html='<div id="chatPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99995;display:flex;flex-direction:column;color:#fff">'
      + '<div style="padding:12px;display:flex;gap:10px;align-items:center;background:#161B22"><button onclick="ChatManager.closeChat()" style="background:none;border:none;color:#fff;font-size:24px">←</button><img src="'+(user.avatar||'logo-192.png')+'" style="width:40px;height:40px;border-radius:50%;object-fit:cover"><div style="flex:1;min-width:0"><b>'+String(getDisplayName(user)).replace(/</g,'')+'</b><div style="font-size:12px;color:#8B949E">Reply = +10 • Gift = full value instantly</div></div><button onclick="ChatManager.openGiftPanel(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px">🎁</button></div>'
      + '<div id="chatMessages" style="flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px"></div>'
      + '<div style="padding:10px;background:#161B22"><div style="display:flex;gap:8px;align-items:center"><input id="chatInput" placeholder="Type message... FREE - reply to earn +10" style="flex:1;min-width:0;padding:13px 16px;border-radius:25px;border:none;background:#21262D;color:#fff;font-size:15px;outline:none">'
      + '<button onclick="ChatManager.toggleEmojiPanel()" style="width:42px;height:42px;flex-shrink:0;border:none;border-radius:50%;background:none;font-size:26px;cursor:pointer">😊</button>'
      + '<button onclick="ChatManager.sendChatMessage()" style="width:42px;height:42px;flex-shrink:0;border:none;border-radius:50%;background:#E91E63;color:#fff;font-size:18px;cursor:pointer">✈️</button></div>'
      + '<div id="emojiPanel" style="display:none;flex-wrap:wrap;gap:8px;padding:8px 4px;border-top:1px solid #30363D">'+emojiBtns+'</div>'
      + '<div style="display:flex;justify-content:space-around;padding:6px 2px 2px"><button onclick="sendFriendRequestInChat()" style="background:none;border:none;font-size:24px">🤝</button><button onclick="ChatManager.startVoiceCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px">📞</button><button onclick="ChatManager.startVideoCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px">📹</button><button onclick="ChatManager.openGiftPanel(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px">🎁</button><button onclick="ChatManager.openGallery(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px">🖼️</button><button onclick="ChatManager.openCamera(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px">📷</button></div>'
      + '</div></div><input type="file" id="photoCameraInput_'+user.name+'" accept="image/*" capture="environment" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\''+user.name+'\')"><input type="file" id="photoGalleryInput_'+user.name+'" accept="image/*" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\''+user.name+'\')">';
    document.body.insertAdjacentHTML('beforeend',html);
    this.enableChatProtection(); this.startListening(); this.markChatAsRead(); updateChatFollowUI(); updateBlockUI(); showPendingBanner(user); checkMyExpiredPending();
    var inp=document.getElementById('chatInput'); if(inp) inp.addEventListener('keydown',function(e){ if(e.key==='Enter') ChatManager.sendChatMessage(); });
  },
  closeChat(){ var el=document.getElementById('chatPopup'); if(el) el.remove(); this.currentChatUser=null; this.currentChatId=null; try{ if(this._listener&&getDB()) getDB().ref('chats/'+this.currentChatId+'/messages').off('value',this._listener); }catch(e){} },
  markChatAsRead(){
    try{ var db=getDB(); if(!db||!this.currentChatId) return; var self=this; db.ref('chats/'+this.currentChatId+'/meta').update({readByFemale:Date.now()}).catch(function(){}); db.ref('chats/'+this.currentChatId+'/messages').once('value').then(function(snap){ snap.forEach(function(c){ var m=c.val()||{}; if(m.fromId!==myProfile.id&&m.status!=='read') db.ref('chats/'+self.currentChatId+'/messages/'+c.key).update({status:'read'}).catch(function(){}); }); }); }catch(e){}
  },
  enableChatProtection(){
    var box=document.getElementById('chatPopup'); if(box){ box.style.webkitTouchCallout='none'; box.style.userSelect='none'; }
    if(this._chatProtected) return; this._chatProtected=true;
    document.addEventListener('contextmenu',function(e){ if(document.getElementById('chatPopup')) e.preventDefault(); },true);
  },
  toggleEmojiPanel(){ var p=document.getElementById('emojiPanel'); if(!p) return; p.style.display=(p.style.display==='none'||!p.style.display)?'flex':'none'; },
  closeEmojiPanel(){ var p=document.getElementById('emojiPanel'); if(p) p.style.display='none'; },
  insertEmoji(e){ var inp=document.getElementById('chatInput'); if(inp){ inp.value+=e; inp.focus(); } },
  startListening(){
    var cached=this.currentChatId?getCachedMsgs(this.currentChatId):[]; this._msgs=cached; this.renderMessages(cached);
    var db=getDB(); if(!db||!this.currentChatId) return; var self=this; var ref=db.ref('chats/'+this.currentChatId+'/messages');
    try{ this._listener=ref.on('value',function(snap){ var msgs=[]; snap.forEach(function(c){ var v=c.val(); if(v){ v._key=c.key; msgs.push(v); } }); msgs.sort(function(a,b){return (a.ts||0)-(b.ts||0);}); self._msgs=msgs; saveCachedMsgs(self.currentChatId,msgs); self.renderMessages(msgs); }); }catch(e){ console.log(e); }
  },
  // ✅ Gift credit happens HERE - on render, once per message
  _creditGiftIfNeeded(m){
    if(!m||m.type!=='gift') return;
    if(String(m.fromId)===String(myProfile.id)) return; // my own gift - no credit
    var giftVal=Number(m.giftCoins||m.giftValue||m.coins||0);
    var giftName=m.giftName||m.gift||'Gift';
    if(!giftVal){
      var found=this.giftList.find(function(g){return g.name===giftName;}); if(found) giftVal=found.coins;
    }
    if(!giftVal) return;
    var key='gift_'+(m._key||m.id||m.ts||'');
    if(window.creditLadyCoins){
      var credited=window.creditLadyCoins(giftVal,'Gift - '+giftName,key);
      if(credited&&typeof showToast!=='undefined') showToast('🎁 '+giftName+' +'+giftVal+' coins added!');
    } else if(window.onGiftReceived) window.onGiftReceived(m);
  },
  renderMessages(msgs){
    var box=document.getElementById('chatMessages'); if(!box) return;
    if(!msgs||!msgs.length){ box.innerHTML='<div style="text-align:center;color:#8B949E;padding:30px">Say Hi to '+getDisplayName(this.currentChatUser)+' 👋<br><span style="font-size:12px">FREE for you - reply to earn +10 • Gift = full value</span></div>'; return; }
    var self=this; var seenCall=new Set();
    var filtered=(msgs||[]).filter(function(m){ if(m&&m.type==='call-event'&&m.callId){ var ck=m.callId+'_'+(m.callStatus||m.status||''); if(seenCall.has(ck)) return false; seenCall.add(ck); } return true; });
    // Credit gifts BEFORE rendering so Balance updates instantly
    filtered.forEach(function(m){ self._creditGiftIfNeeded(m); });
    box.innerHTML=filtered.map(function(m){
      var mine=String(m.fromId)===String(myProfile.id);
      var isGift=m.type==='gift';
      var body='';
      if(isGift){
        var gName=m.giftName||m.gift||'Gift'; var gCoins=Number(m.giftCoins||m.giftValue||m.coins||0);
        var gIcon=m.giftIcon||m.icon||'🎁';
        body='<div style="text-align:center"><div style="font-size:48px">'+gIcon+'</div><b>'+String(gName).replace(/</g,'')+' Gift</b><div style="color:#F59E0B;font-weight:800">'+gCoins+' coins</div><div style="font-size:12px;color:#8B949E">'+(mine?'You sent this gift (FREE sticker)':('You got +'+gCoins+' coins! Reply to get +10 more'))+'</div></div>';
      } else if(m.type==='photo'&&m.photo){ body='<img src="'+m.photo+'" style="max-width:220px;border-radius:12px">'; }
      else if(m.type==='voice'&&m.audio){ body='<audio controls src="'+m.audio+'" style="max-width:220px"></audio>'; }
      else if(m.type==='call-event'){ body='<div style="font-size:13px">📞 '+String(m.text||'Call').replace(/</g,'')+'</div>'; }
      else body='<div style="font-size:15px;white-space:pre-wrap;word-break:break-word">'+String(m.text||'').replace(/</g,'&lt;')+'</div>';
      return '<div style="align-self:'+(mine?'flex-end':'flex-start')+';max-width:82%;background:'+(mine?'#E91E63':(isGift?'#3A2A00':'#21262D'))+';color:#fff;padding:10px 12px;border-radius:16px">'+body+'<div style="font-size:10px;color:#C9D1D9;text-align:right;margin-top:4px">'+(m.time||new Date(m.ts||Date.now()).toLocaleTimeString())+'</div></div>';
    }).join('');
    box.scrollTop=box.scrollHeight;
  },
  // ✅ REPLY = +10 + release HELD
  sendChatMessage(){
    var inp=document.getElementById('chatInput'); if(!inp) return false;
    var text=inp.value.trim(); if(!text) return false;
    var toUser=this.currentChatUser; if(!toUser) return false;
    saveTalkedTo(toUser);
    var db=getDB(); var chatId=getChatId(myProfile.id,toUser.id);
    var newMsg={fromId:myProfile.id,from:myProfile.name,toId:toUser.id,to:toUser.name,type:'text',text:text,time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent'};
    this._msgs=[].concat(this._msgs||[],[newMsg]); saveCachedMsgs(chatId,this._msgs); this.renderMessages(this._msgs); inp.value='';
    if(db){ db.ref('chats/'+chatId+'/meta').set({aId:myProfile.id,bId:toUser.id,aName:myProfile.name,bName:toUser.name,lastMsg:text,lastTs:Date.now()}).catch(function(){}); db.ref('chats/'+chatId+'/messages').push(newMsg).catch(function(){}); }
    // 1) Release any HELD first, 2) Credit THIS reply +10
    var self=this;
    releaseMyPending(toUser).then(function(){
      if(window.creditLadyCoins) window.creditLadyCoins(10,'Chat reply','reply_'+chatId+'_'+newMsg.ts);
      else { myProfile.coins=Number(myProfile.coins||0)+10; }
      if(typeof showToast!=='undefined') showToast('✅ Replied, got +10 coins');
    });
    return true;
  },
  startVoiceCall(u){ showToast('📞 Calling '+getDisplayName(u)+'...'); },
  startVideoCall(u){ showToast('📹 Video calling '+getDisplayName(u)+'...'); },
  endCall(){ _stopRingtone(); _cleanupCall(); document.querySelectorAll('#callScreen').forEach(function(el){ el.style.display='none'; el.remove(); }); if(typeof showToast!=='undefined') showToast('Call ended'); },
  toggleMute(){ if(!_localStream) return; _isMuted=!_isMuted; _localStream.getAudioTracks().forEach(function(t){t.enabled=!_isMuted;}); if(typeof showToast!=='undefined') showToast(_isMuted?'Muted 🔇':'Unmuted 🎤'); },
  showCallScreen(u,s){ _showCallUI(u,s,false); },
  openGallery(userName){ var i=document.getElementById('photoGalleryInput_'+userName); if(i){i.value='';i.click();} },
  openCamera(userName){ var i=document.getElementById('photoCameraInput_'+userName); if(i){i.value='';i.click();} },
  handlePhotoSelected(file,userName){
    if(!file) return; if(!file.type.startsWith('image/')){showToast('Please select a photo.');return;}
    var self=this; var reader=new FileReader();
    reader.onload=function(e){ var img=new Image(); img.onload=function(){ var maxW=1000,maxH=1000,w=img.width,h=img.height; if(w>maxW){h=h*(maxW/w);w=maxW;} if(h>maxH){w=w*(maxH/h);h=maxH;} var c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(img,0,0,w,h); self.sendPhoto(self.currentChatUser,c.toDataURL('image/jpeg',0.7)); }; img.src=e.target.result; };
    reader.readAsDataURL(file);
  },
  sendPhoto(toUser,photoData){
    if(typeof myProfile==='undefined'||!myProfile) return false;
    saveTalkedTo(toUser); var db=getDB(); var chatId=getChatId(myProfile.id,toUser.id);
    var newMsg={fromId:myProfile.id,from:myProfile.name,toId:toUser.id,to:toUser.name,type:'photo',photo:photoData,text:'📷 Photo',time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent'};
    this._msgs=[].concat(this._msgs||[],[newMsg]); saveCachedMsgs(chatId,this._msgs); this.renderMessages(this._msgs);
    if(db){ db.ref('chats/'+chatId+'/meta').set({aId:myProfile.id,bId:toUser.id,aName:myProfile.name,bName:toUser.name,lastMsg:'📷 Photo',lastTs:Date.now()}).catch(function(){}); db.ref('chats/'+chatId+'/messages').push(newMsg).catch(function(){}); }
    releaseMyPending(toUser); return true;
  },
  mediaRecorder:null,audioChunks:[],recordingUser:null,_recTimer:null,
  startVoiceMessage(userName){
    if(this.mediaRecorder&&this.mediaRecorder.state==='recording'){ this.stopVoiceMessage(); return true; }
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){showToast('Voice recording not supported');return false;}
    var self=this;
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
      self.audioChunks=[]; self.recordingUser=userName; self.mediaRecorder=new MediaRecorder(stream);
      self.mediaRecorder.ondataavailable=function(e){ if(e.data.size>0) self.audioChunks.push(e.data); };
      self.mediaRecorder.onstop=function(){ var b=new Blob(self.audioChunks,{type:self.mediaRecorder.mimeType||'audio/webm'}); stream.getTracks().forEach(function(t){t.stop();}); self.finishVoiceMessage(userName,b); };
      self.mediaRecorder.start();
      var old=document.getElementById('voiceRecBar'); if(old) old.remove();
      var bar=document.createElement('div'); bar.id='voiceRecBar'; bar.style.cssText='position:fixed;bottom:110px;left:12px;right:12px;background:#D32F2F;color:#fff;padding:14px;border-radius:16px;z-index:999999;display:flex;align-items:center;gap:10px;justify-content:space-between';
      bar.innerHTML='<span>🔴 <b>Recording...</b> <span id="voiceRecTime">0:00</span></span><button onclick="ChatManager.stopVoiceMessage()" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:20px;font-weight:800;cursor:pointer">✅ Send</button><button onclick="ChatManager.cancelVoiceMessage()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:700;cursor:pointer">✕ Cancel</button>';
      document.body.appendChild(bar);
      var sec=0; self._recTimer=setInterval(function(){ sec++; var el=document.getElementById('voiceRecTime'); if(el) el.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'); if(sec>=60) self.stopVoiceMessage(); },1000);
    }).catch(function(){showToast('Microphone permission required');});
    return true;
  },
  stopVoiceMessage(){ if(this._recTimer) clearInterval(this._recTimer); this._recTimer=null; var bar=document.getElementById('voiceRecBar'); if(bar) bar.remove(); if(this.mediaRecorder&&this.mediaRecorder.state==='recording') this.mediaRecorder.stop(); },
  cancelVoiceMessage(){ if(this._recTimer) clearInterval(this._recTimer); this._recTimer=null; var bar=document.getElementById('voiceRecBar'); if(bar) bar.remove(); this.audioChunks=[]; if(this.mediaRecorder&&this.mediaRecorder.state==='recording'){ this.mediaRecorder.onstop=null; try{ this.mediaRecorder.stop(); }catch(e){} try{ this.mediaRecorder.stream.getTracks().forEach(function(t){t.stop();}); }catch(e){} } showToast('Voice cancelled'); },
  finishVoiceMessage(userName,audioBlob){ if(!audioBlob||audioBlob.size===0){showToast('No voice recording captured.');return;} var self=this; var reader=new FileReader(); reader.onload=function(e){ self.sendVoiceMessage(self.currentChatUser,e.target.result); }; reader.readAsDataURL(audioBlob); },
  sendVoiceMessage(toUser,audioData){
    if(typeof myProfile==='undefined'||!myProfile) return false;
    saveTalkedTo(toUser); var db=getDB(); var chatId=getChatId(myProfile.id,toUser.id);
    var newMsg={fromId:myProfile.id,from:myProfile.name,toId:toUser.id,to:toUser.name,type:'voice',audio:audioData,text:'🎤 Voice',time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent'};
    this._msgs=[].concat(this._msgs||[],[newMsg]); saveCachedMsgs(chatId,this._msgs); this.renderMessages(this._msgs);
    if(db){ db.ref('chats/'+chatId+'/meta').set({aId:myProfile.id,bId:toUser.id,aName:myProfile.name,bName:toUser.name,lastMsg:'🎤 Voice message',lastTs:Date.now()}).catch(function(){}); db.ref('chats/'+chatId+'/messages').push(newMsg).catch(function(){}); }
    releaseMyPending(toUser); return true;
  },
  openGiftPanel(user){
    var giftId='giftPanelPopup'; var old=document.getElementById(giftId); if(old) old.remove();
    var self=this;
    var giftBtns=this.giftList.map(function(g,i){ return '<button onclick="ChatManager.selectGift('+i+',\''+giftId+'\')" style="background:#21262D;color:#fff;border:1px solid #30363D;border-radius:18px;min-height:140px;cursor:pointer;padding:8px 5px"><div style="font-size:50px">'+g.icon+'</div><div style="font-size:14px;font-weight:600;color:#F59E0B">'+g.coins+' coins</div><div style="margin-top:5px;font-size:14px">'+g.name+'</div></button>'; }).join('');
    var html='<div id="'+giftId+'" style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:650px;max-height:90vh;background:#161B22;color:#fff;border-radius:25px 25px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:18px 20px 12px;display:flex;align-items:center;justify-content:space-between"><div style="font-size:22px;font-weight:800">Send Gift 🎁 - FREE sticker</div><button onclick="document.getElementById(\''+giftId+'\').remove()" style="width:40px;height:40px;border:none;border-radius:50%;background:#21262D;color:#fff;font-size:25px;cursor:pointer">×</button></div><div style="flex:1;overflow-y:auto;padding:0 12px 20px"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">'+giftBtns+'</div></div><div style="padding:12px 20px;border-top:1px solid #30363D;color:#8B949E;font-size:13px;text-align:center">Sending gift sticker to <strong style="color:#fff">'+getDisplayName(user)+'</strong> • FREE for you • No coins moved</div></div></div>';
    document.body.insertAdjacentHTML('beforeend',html);
  },
  selectGift(index,giftPanelId){ var g=this.giftList[index]; if(!g) return; this.sendGift(g,this.currentChatUser,giftPanelId); },
  sendGift(gift,toUser,giftPanelId){
    if(typeof myProfile==='undefined'||!myProfile) return false;
    saveTalkedTo(toUser); var db=getDB(); var chatId=getChatId(myProfile.id,toUser.id);
    // Female sending = FREE sticker only - giftCoins 0 so she does NOT credit herself, boy does NOT lose coins
    var newMsg={fromId:myProfile.id,from:myProfile.name,toId:toUser.id,to:toUser.name,text:gift.icon+' Sent '+gift.name+' gift',type:'gift',gift:gift.name,giftName:gift.name,giftIcon:gift.icon,giftCoins:0,fromFemaleFree:true,time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent'};
    this._msgs=[].concat(this._msgs||[],[newMsg]); saveCachedMsgs(chatId,this._msgs); this.renderMessages(this._msgs);
    if(db){ db.ref('chats/'+chatId+'/meta').set({aId:myProfile.id,bId:toUser.id,aName:myProfile.name,bName:toUser.name,lastMsg:gift.icon+' Gift',lastTs:Date.now()}).catch(function(){}); db.ref('chats/'+chatId+'/messages').push(newMsg).catch(function(){}); }
    if(document.getElementById(giftPanelId)) document.getElementById(giftPanelId).remove();
    releaseMyPending(toUser);
    showToast('🎁 Gift sticker sent - FREE for you');
    return true;
  }
};
window.ChatManager=ChatManager;
window.chatsLoading=false;
window.checkMissedCalls=checkMissedCalls;
window.recordCallEvent=recordCallEvent;
window.recordMissedCall=recordMissedCall;
window.showMissedCallsPopup=showMissedCallsPopup;
window.closeMissedPopup=closeMissedPopup;
window.callBackMissed=callBackMissed;
window.toggleBlockUser=toggleBlockUser;
window.toggleFollowInChat=toggleFollowInChat;
window.sendFriendRequestInChat=sendFriendRequestInChat;
try{ _listenForIncomingCalls(); }catch(e){}
try{ setTimeout(function(){ if(typeof checkMissedCalls==='function') checkMissedCalls(); },2000); }catch(e){}
try{ setTimeout(function(){ if(typeof pruneOldIncome==='function') pruneOldIncome(); },3000); }catch(e){}
(function(){
  function closeTopPopups(){ var closed=false; ['giftPanelPopup','missedPopup','incomePopup','voiceRecBar','emojiPanel'].forEach(function(id){ var el=document.getElementById(id); if(el){ if(id==='emojiPanel'){ el.style.display='none'; } else { el.remove(); } closed=true; } }); return closed; }
  try{ history.pushState({patanishaChatBack:1},''); }catch(e){}
  window.addEventListener('popstate',function(){
    if(closeTopPopups()){ try{ history.pushState({patanishaChatBack:1},''); }catch(e){} return; }
    var chat=document.getElementById('chatPopup'); if(chat){ try{ if(window.ChatManager) window.ChatManager.closeChat(); }catch(e){ chat.remove(); } try{ history.pushState({patanishaChatBack:1},''); }catch(e){} return; }
    var inbox=document.getElementById('chatInboxPopup'); if(inbox){ inbox.remove(); if(typeof showPage==='function') showPage('home'); try{ history.pushState({patanishaChatBack:1},''); }catch(e){} return; }
    var call=document.getElementById('callScreen'); if(call){ try{ if(window.ChatManager) window.ChatManager.endCall(); }catch(e){ call.remove(); } try{ history.pushState({patanishaChatBack:1},''); }catch(e){} return; }
    if(typeof showPage==='function') showPage('home'); try{ history.pushState({patanishaChatBack:1},''); }catch(e){}
  });
})();
})();
