// chat-manager/male.js - MALE - FULL COMPILED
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
function getTalkedTo(){ try{ return JSON.parse(localStorage.getItem('patanisha_talked_'+(typeof myProfile!=='undefined'&&myProfile?myProfile.id:''))||'[]'); }catch(e){ return []; } }
function getCachedMsgs(chatId){ try{ return JSON.parse(localStorage.getItem('patanisha_chat_'+chatId)||'[]'); }catch(e){ return []; } }
function saveCachedMsgs(chatId,msgs){ try{ localStorage.setItem('patanisha_chat_'+chatId, JSON.stringify((msgs||[]).slice(-200))); }catch(e){} }
function formatCallTime(s){ s=Math.floor(s||0); if(s<60) return s+' sec'; return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
var CHAT_COST = (typeof window!=='undefined'&&window.CHAT_COST)||10;
var VOICE_COST_PER_MIN = (typeof window!=='undefined'&&window.VOICE_COST_PER_MIN)||30;
var VIDEO_COST_PER_MIN = (typeof window!=='undefined'&&window.VIDEO_COST_PER_MIN)||50;

// ---------- COINS / HELD ----------
function deductCoins(amount, reason, toUser){
  if(typeof window.deductCoins==='function' && window.deductCoins!==deductCoins){ /* real one in index.html - avoid recursion */ }
  // Use global deductCoins from index.html if it exists, else fallback
  if(window._realDeductCoins) return window._realDeductCoins(amount, reason, toUser);
  if((myProfile.coins||0) < amount) return false;
  myProfile.coins = Number(myProfile.coins||0) - Number(amount);
  if(typeof saveProfile==='function') saveProfile();
  if(typeof updateCoinsUI==='function') updateCoinsUI();
  return true;
}
// ✅ SINGLE source for HELD - Firebase pendingEarnings/{ladyId}
async function createPendingEarning(toUser, amount, reason){
  if(!toUser||!toUser.id||!amount) return null;
  var db=getDB(); if(!db) return null;
  try{
    var ref=db.ref('pendingEarnings/'+toUser.id).push();
    await ref.set({ fromId:myProfile.id, fromName:myProfile.name||'', toId:toUser.id, amount:Number(amount), reason:reason||'Chat', ts:Date.now(), chatId:getChatId(myProfile.id,toUser.id) });
    return ref.key;
  }catch(e){ return null; }
}
window.createPendingEarning=createPendingEarning;
function hasSentBefore(toId){
  try{ var k='patanisha_sent_'+(typeof myProfile!=='undefined'&&myProfile?myProfile.id:''); var arr=JSON.parse(localStorage.getItem(k)||'[]'); return arr.indexOf(String(toId))>=0; }catch(e){ return false; }
}
function markSent(toId){
  try{ var k='patanisha_sent_'+(typeof myProfile!=='undefined'&&myProfile?myProfile.id:''); var arr=JSON.parse(localStorage.getItem(k)||'[]'); if(arr.indexOf(String(toId))<0){ arr.push(String(toId)); localStorage.setItem(k,JSON.stringify(arr)); } }catch(e){}
}

// ---------- MISSED CALLS ----------
function recordCallEvent(toUser,type,status,seconds){
  if(!myProfile||!toUser||!toUser.id) return;
  var callId=window._activeCallIdForEvent||_currentCallId||'unknown';
  var key=callId+'_'+status+'_'+toUser.id; if(_recordedCallEvents.has(key)) return; _recordedCallEvents.add(key);
  if(_recordedCallEvents.size>50){ var f=_recordedCallEvents.values().next().value; _recordedCallEvents.delete(f); }
  var isVideo=(type==='video');
  var labels={missed:'Missed '+(isVideo?'Video':'Voice')+' call from '+(myProfile.name||''),rejected:(isVideo?'Video':'Voice')+' call declined by '+(toUser.name||''),insufficient:'Call ended - No coins (<50)',ended:(isVideo?'Video':'Voice')+' Call Ended • '+formatCallTime(seconds||0),cancelled:'Missed '+(isVideo?'Video':'Voice')+' call from '+(myProfile.name||'')};
  var text=labels[status]||labels.missed;
  var entry={fromId:myProfile.id,fromName:myProfile.name,fromAvatar:myProfile.avatar||'',toId:toUser.id,toName:toUser.name||'',type:type||'voice',status:status||'missed',seconds:seconds||0,text:text,ts:Date.now(),callId:callId};
  try{
    var db=getDB(); if(db){ db.ref('missedCalls/'+toUser.id).push(entry);
      var chatId=getChatId(myProfile.id,toUser.id); var msgKey=(callId+'_'+status).replace(/[.$#\[\]\/]/g,'_');
      db.ref('chats/'+chatId+'/messages/'+msgKey).set({fromId:'system',from:'System',toId:toUser.id,text:text,type:'call-event',callType:type,callStatus:status,seconds:seconds||0,ts:Date.now(),time:new Date().toLocaleTimeString(),callId:callId});
      db.ref('chats/'+chatId+'/meta').update({lastMsg:text,lastTs:Date.now()}).catch(function(){});
    }
  }catch(e){}
  try{ var k='patanisha_missed_'+toUser.id; var arr=JSON.parse(localStorage.getItem(k)||'[]'); if(!arr.find(function(x){return x.callId===callId&&x.status===status;})){ arr.unshift(entry); localStorage.setItem(k,JSON.stringify(arr.slice(0,30))); } }catch(e){}
  // Also show in sender's own chat
  try{
    var cm=ChatManager; if(cm&&cm.currentChatId){ var sysMsg={fromId:'system',from:'System',toId:toUser.id,text:text,type:'call-event',callType:type,callStatus:status,seconds:seconds||0,ts:Date.now(),time:new Date().toLocaleTimeString(),callId:callId}; cm._msgs=[].concat(cm._msgs||[],[sysMsg]); if(cm.currentChatId) saveCachedMsgs(cm.currentChatId, cm._msgs); cm.renderMessages(cm._msgs); }
  }catch(e){}
}
function recordMissedCall(toUser,type){ return recordCallEvent(toUser,type,'missed',0); }
function getMissedCalls(){ if(!myProfile) return []; try{ return JSON.parse(localStorage.getItem('patanisha_missed_'+myProfile.id)||'[]'); }catch(e){ return []; } }
function clearMissedCalls(){ if(!myProfile) return; try{ localStorage.removeItem('patanisha_missed_'+myProfile.id); }catch(e){} try{ if(window.PatanishaDB) window.PatanishaDB.ref('missedCalls/'+myProfile.id).remove(); }catch(e){} }
function callEventIcon(e){ if(e.status==='rejected'||e.callStatus==='rejected') return '📵'; if(e.status==='insufficient'||e.callStatus==='insufficient') return '⚠️'; if(e.status==='ended'||e.callStatus==='ended') return '✅'; return (e.type==='video'||e.callType==='video')?'📹':'📞'; }
function callEventTitle(e){ if(e.status==='rejected'||e.callStatus==='rejected') return 'Rejected'; if(e.status==='insufficient'||e.callStatus==='insufficient') return 'Insufficient Coins'; if(e.status==='ended'||e.callStatus==='ended') return 'Call Ended'; return 'Missed '+(e.type==='video'||e.callType==='video'?'Video':'Voice')+' Call'; }
function showMissedCallsPopup(list){
  if(!list||!list.length) return; if(document.getElementById('missedPopup')) return;
  var seen=new Set(); var cleaned=[];
  list.forEach(function(m){ if(!m) return; var dk=(m.callId||'')+'_'+(m.status||m.callStatus||''); if(m.callId&&seen.has(dk)) return; if(m.callId) seen.add(dk); cleaned.push(m); });
  cleaned.sort(function(a,b){return (b.ts||0)-(a.ts||0);});
  var show=cleaned.slice(0,5); if(!show.length) return;
  var html=show.map(function(m,i){
    var when=new Date(m.ts||Date.now()).toLocaleString();
    return '<div style="display:flex;gap:10px;align-items:center;background:#fff;padding:12px;border-radius:12px;margin-bottom:8px">'
      + '<div style="font-size:28px">'+callEventIcon(m)+'</div>'
      + '<div style="flex:1;min-width:0"><b style="display:block">'+callEventIcon(m)+' '+callEventTitle(m)+' - '+(m.type==='video'?'Video':'Voice')+'</b><span style="font-size:13px;color:#333">'+String(m.text||'').replace(/</g,'&lt;')+'</span><br><span style="font-size:12px;color:#888">'+when+'</span></div>'
      + '<button onclick="callBackMissed('+i+')" style="background:#25D366;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:800;cursor:pointer;white-space:nowrap">Call Back</button>'
      + '</div>';
  }).join('');
  var div=document.createElement('div'); div.id='missedPopup';
  div.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:999999;display:flex;align-items:flex-end;justify-content:center';
  div.innerHTML='<div style="width:100%;max-width:650px;background:#f5f5f5;border-radius:25px 25px 0 0;padding:16px;max-height:85vh;overflow-y:auto">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><b style="font-size:19px">📞 Call Log ('+show.length+')</b><button onclick="closeMissedPopup()" style="border:none;background:none;font-size:28px;cursor:pointer">×</button></div>'
    + html
    + '<button onclick="closeMissedPopup()" style="width:100%;padding:14px;border:none;border-radius:14px;background:#eee;font-weight:800;cursor:pointer;margin-top:4px">Dismiss</button>'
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
    var u=all.find(function(x){return x.id===otherId;})||{id:otherId,name:otherName,avatar:m.fromAvatar||''};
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
function getMaleChatUsers(){
  var list=[];
  try{ list=JSON.parse(localStorage.getItem('patanisha_allAccounts')||'[]'); }catch(e){ list=[]; }
  if(list.length===0){ try{ list=JSON.parse(localStorage.getItem('patanishaUsers')||'[]'); }catch(e){} }
  try{ var pageUsers=(typeof users!=='undefined'?users:[]); pageUsers.forEach(function(pu){ if(pu&&!list.find(function(x){return x.id===pu.id;})) list.push(pu); }); }catch(e){}
  try{ getTalkedTo().forEach(function(t){ if(!list.find(function(x){return x.id===t.id;})) list.push(t); }); }catch(e){}
  try{ (window.ChatManager&&window.ChatManager._firebaseChatUsers||[]).forEach(function(t){ if(!list.find(function(x){return x.id===t.id;})) list.push(t); }); }catch(e){}
  return list.filter(function(u){
    if(!u||!u.id) return false;
    if(getTalkedTo().find(function(x){return x.id===u.id;})) return true;
    try{ if((window.ChatManager&&window.ChatManager._firebaseChatUsers||[]).find(function(x){return x.id===u.id;})) return true; }catch(e){}
    if(u.gender&&u.gender.toLowerCase().trim()!=='female') return false;
    if(typeof myProfile!=='undefined'&&myProfile){
      if(u.email&&myProfile.email&&u.email.toLowerCase()===myProfile.email.toLowerCase()) return false;
      if(u.id&&myProfile.id&&u.id===myProfile.id) return false;
    }
    return true;
  });
}
async function updateChatFollowUI(){
  var btn=document.getElementById('chatFollowBtn'); var u=(window.ChatManager&&ChatManager.currentChatUser);
  if(!btn||!u||!myProfile) return;
  var db=getDB(); if(!db) return;
  try{ var s=await db.ref('follows/'+myProfile.id+'/'+u.id).once('value'); var isF=!!s.val(); btn.textContent=isF?'✓ Following':'+ Follow'; btn.style.background=isF?'#666':'#2196F3'; }catch(e){}
}
async function toggleFollowInChat(){
  var u=(window.ChatManager&&ChatManager.currentChatUser); if(!u) return;
  if(typeof toggleFollow==='function'){ await toggleFollow(u); updateChatFollowUI(); return; }
  if(typeof showToast!=='undefined') showToast('Reload page - social.js missing');
}
async function sendFriendRequestInChat(){
  var u=(window.ChatManager&&ChatManager.currentChatUser); if(!u) return;
  if(typeof sendFriendRequest==='function'){ sendFriendRequest(u); return; }
}
function toggleBlockUser(){ if(typeof showToast!=='undefined') showToast('Block - use profile menu'); }

// ---------- CALLS ----------
var _peerConn=null,_localStream=null,_currentCallId=null,_currentCallType='voice',_isMuted=false,_callListening=false,_callTimer=null,_callSeconds=0;
var _ringtoneTimer=null,_ringCtx=null;
var _callConnected=false,_callAnswered=false,_callEventRecorded=false;
var _billingStarted=false;
var _recordedCallEvents=new Set();
function _callDB(){ return getDB(); }
function _hdConstraints(type){ return type==='video'?{audio:true,video:{width:{ideal:1280},height:{ideal:720}}}:{audio:true,video:false}; }
function _applyHDBitrate(){ try{ if(!_peerConn) return; var senders=_peerConn.getSenders(); senders.forEach(function(s){ if(s.track&&s.track.kind==='video'&&s.setParameters){ s.setParameters({encodings:[{maxBitrate:1200000}]}).catch(function(){}); } }); }catch(e){} }
function _playRingtone(){
  try{
    if(_ringCtx) return;
    _ringCtx=new (window.AudioContext||window.webkitAudioContext)();
    var i=0;
    _ringtoneTimer=setInterval(function(){
      if(i%2===0){ try{ var o=_ringCtx.createOscillator(),g=_ringCtx.createGain(); o.connect(g); g.connect(_ringCtx.destination); o.frequency.value=880; g.gain.value=0.15; o.start(); o.stop(_ringCtx.currentTime+0.4); }catch(e){} }
      i++;
    },1000);
  }catch(e){}
}
function _stopRingtone(){ try{ if(_ringtoneTimer) clearInterval(_ringtoneTimer); _ringtoneTimer=null; if(_ringCtx){ _ringCtx.close().catch(function(){}); _ringCtx=null; } document.querySelectorAll('audio').forEach(function(a){a.pause();}); }catch(e){} }
function _cleanupCall(){
  window._activeCallIdForEvent=_currentCallId;
  _currentCallId=null; _callConnected=false; _callAnswered=false; _billingStarted=false;
  if(_callTimer) clearInterval(_callTimer); _callTimer=null;
  _stopRingtone();
  try{ if(_localStream) _localStream.getTracks().forEach(function(t){t.stop();}); }catch(e){} _localStream=null;
  try{ if(_peerConn) _peerConn.close(); }catch(e){} _peerConn=null;
  document.querySelectorAll('#callScreen').forEach(function(el){ el.style.display='none'; el.remove(); });
}
function _startCallBilling(){
  if(_billingStarted) return; _billingStarted=true;
  _callSeconds=0;
  if(_callTimer) clearInterval(_callTimer);
  _callTimer=setInterval(function(){
    _callSeconds++;
    var ct=document.getElementById('callCoinText'); if(ct) ct.textContent='Coins: '+(myProfile?myProfile.coins||0:0)+' 🪙 • '+formatCallTime(_callSeconds);
    if(_callSeconds%60===0){
      var cost=_currentCallType==='video'?VIDEO_COST_PER_MIN:VOICE_COST_PER_MIN;
      if(!deductCoins(cost,(_currentCallType==='video'?'Video Call':'Voice Call'),ChatManager.currentChatUser)){
        if(typeof showToast!=='undefined') showToast('⚠️ Low coins - call ended');
        if(!_callEventRecorded){ _callEventRecorded=true; window._activeCallIdForEvent=_currentCallId; recordCallEvent(ChatManager.currentChatUser||{id:'',name:''},_currentCallType,'insufficient',_callSeconds); }
        ChatManager.endCall();
      }
    }
  },1000);
}
async function _startRealCall(user,type){
  if(!user||!user.id){ if(typeof showToast!=='undefined') showToast('Select a person first'); return false; }
  if((myProfile.coins||0)<50){ if(typeof showToast!=='undefined') showToast('⚠️ You need at least 50 coins to call'); return false; }
  _currentCallType=type; _isMuted=false; _callConnected=false; _callAnswered=false; _callEventRecorded=false; _billingStarted=false; window._lastCallEventKey=null;
  var db=_callDB(); if(!db){ if(typeof showToast!=='undefined') showToast('Firebase not loaded'); return false; }
  _currentCallId=getChatId(myProfile.id,user.id)+'_'+Date.now();
  window._activeCallIdForEvent=_currentCallId;
  _showCallUI(user,type==='video'?'📹 Video Calling...':'📞 Voice Calling...',false);
  try{
    _localStream=await navigator.mediaDevices.getUserMedia(_hdConstraints(type));
    if(type==='video'){ var lv=document.getElementById('localVideo'); if(lv){ lv.srcObject=_localStream; lv.style.display='block'; } var rv=document.getElementById('remoteVideo'); if(rv) rv.style.display='block'; }
  }catch(e){ if(typeof showToast!=='undefined') showToast('Allow Microphone / Camera to call'); _cleanupCall(); return false; }
  _peerConn=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
  _localStream.getTracks().forEach(function(t){ _peerConn.addTrack(t,_localStream); });
  _applyHDBitrate();
  _peerConn.ontrack=function(e){ _stopRingtone(); _callConnected=true; _callAnswered=true; var rv2=document.getElementById('remoteVideo'); if(rv2){ rv2.srcObject=e.streams[0]; rv2.style.display='block'; } var st=document.getElementById('callStatusText'); if(st) st.textContent='✅ Connected'; _startCallBilling(); };
  _peerConn.onicecandidate=function(e){ if(e.candidate) db.ref('calls/'+_currentCallId+'/callerCandidates').push(e.candidate.toJSON()); };
  var offer=await _peerConn.createOffer(); await _peerConn.setLocalDescription(offer);
  await db.ref('calls/'+_currentCallId).set({from:myProfile.id,to:user.id,fromName:myProfile.name,fromAvatar:myProfile.avatar||'',type:type,offer:{type:offer.type,sdp:offer.sdp},status:'ringing',createdAt:Date.now()});
  var _thisCallId=_currentCallId;
  setTimeout(async function(){
    if(_thisCallId!==window._activeCallIdForEvent) return;
    try{
      var s=await db.ref('calls/'+_thisCallId+'/status').once('value');
      if(s.val()==='ringing'&&!_callAnswered){
        await db.ref('calls/'+_thisCallId+'/status').set('missed');
        window._activeCallIdForEvent=_thisCallId;
        if(typeof recordCallEvent==='function') recordCallEvent(user,type,'missed',0);
        if(typeof showToast!=='undefined') showToast('No answer - Missed call left 📞');
        _cleanupCall();
      }
    }catch(e){}
  },35000);
  db.ref('calls/'+_currentCallId+'/answer').on('value',async function(snap){
    var ans=snap.val(); if(!ans||!_peerConn||_peerConn.signalingState!=='have-local-offer') return;
    try{ _stopRingtone(); _callConnected=true; _callAnswered=true; await _peerConn.setRemoteDescription(new RTCSessionDescription(ans)); var st2=document.getElementById('callStatusText'); if(st2) st2.textContent='✅ Connected'; _startCallBilling(); }catch(e){}
  });
  db.ref('calls/'+_currentCallId+'/calleeCandidates').on('child_added',function(snap){ if(_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(snap.val())).catch(function(){}); });
  db.ref('calls/'+_currentCallId+'/status').on('value',function(snap){
    if(snap.val()==='ended'){
      db.ref('calls/'+_currentCallId+'/rejectReason').once('value').then(function(rs){
        if(rs.val()==='insufficient_coins'){
          if(typeof showToast!=='undefined') showToast('⚠️ Insufficient coins - call ended');
          if(!_callEventRecorded){ _callEventRecorded=true; window._activeCallIdForEvent=_currentCallId; recordCallEvent(user,type,'insufficient',_callSeconds); }
        } else if(rs.val()==='rejected'){
          if(!_callEventRecorded){ _callEventRecorded=true; window._activeCallIdForEvent=_currentCallId; recordCallEvent(user,type,'rejected',0); }
        }
      }).catch(function(){});
      _cleanupCall();
    }
    if(snap.val()==='missed'&&!_callAnswered){ _cleanupCall(); }
  });
  return true;
}
function _showCallUI(user,status,isVideo){
  var old=document.getElementById('callScreen'); if(old) old.remove();
  var div=document.createElement('div'); div.id='callScreen';
  div.style.cssText='position:fixed;inset:0;background:#0D1117;color:#fff;z-index:999999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px';
  div.innerHTML='<img src="'+(user.avatar||'logo-192.png')+'" style="width:110px;height:110px;border-radius:50%;object-fit:cover"><b style="font-size:20px">'+String(getDisplayName(user)).replace(/</g,'')+'</b><div id="callStatusText">'+status+'</div><div id="callCoinText">Coins: '+(myProfile?myProfile.coins||0:0)+' 🪙</div><video id="localVideo" autoplay muted playsinline style="width:140px;border-radius:12px;display:none"></video><video id="remoteVideo" autoplay playsinline style="width:100%;max-width:420px;border-radius:12px;display:none"></video><div style="display:flex;gap:12px"><button onclick="ChatManager.toggleMute()" style="width:56px;height:56px;border-radius:50%;border:none;font-size:24px">🎤</button><button onclick="ChatManager.endCall()" style="width:56px;height:56px;border-radius:50%;border:none;background:#D32F2F;font-size:24px">📞</button></div>';
  document.body.appendChild(div);
  if(!isVideo){ _playRingtone(); }
}
function _listenForIncomingCalls(){
  if(_callListening) return; _callListening=true;
  var db=_callDB(); if(!db||!myProfile) return;
  try{
    db.ref('calls').orderByChild('to').equalTo(myProfile.id).on('child_added',function(snap){
      var call=snap.val()||{}; if(call.status!=='ringing') return;
      if(_currentCallId) return;
      _currentCallId=snap.key; window._activeCallIdForEvent=_currentCallId; _currentCallType=call.type||'voice';
      _showCallUI({id:call.from,name:call.fromName,avatar:call.fromAvatar},'📞 Incoming '+(call.type==='video'?'Video':'Voice')+' Call...',false);
      var screen=document.getElementById('callScreen'); if(screen){ var btns=document.createElement('div'); btns.style.cssText='display:flex;gap:12px'; btns.innerHTML='<button onclick="ChatManager.acceptCall()" style="padding:14px 22px;border:none;border-radius:20px;background:#25D366;color:#fff;font-weight:800">✅ Answer</button><button onclick="ChatManager.endCall()" style="padding:14px 22px;border:none;border-radius:20px;background:#D32F2F;color:#fff;font-weight:800">❌ Decline</button>'; screen.appendChild(btns); }
      _playRingtone();
    });
  }catch(e){}
}

// ---------- CHAT MANAGER ----------
var ChatManager={
  currentChatUser:null, currentChatId:null, _msgs:[], _listener:null, _firebaseChatUsers:[],
  giftList:[{name:'Rose',coins:20,icon:'🌹'},{name:'Heart',coins:50,icon:'❤️'},{name:'Teddy',coins:80,icon:'🧸'},{name:'Flower',coins:100,icon:'🌸'},{name:'Chocolate',coins:150,icon:'🍫'},{name:'Butterfly',coins:200,icon:'🦋'},{name:'Star',coins:300,icon:'⭐'},{name:'Crown',coins:500,icon:'👑'},{name:'Ring',coins:1000,icon:'💍'},{name:'Car',coins:2000,icon:'🚗'},{name:'House',coins:5000,icon:'🏠'}],
  getChatUsers:function(){ return getMaleChatUsers(); },
  openInbox:function(){
    var old=document.getElementById('chatInboxPopup'); if(old) old.remove();
    var list=getMaleChatUsers();
    var html='<div id="chatInboxPopup" style="position:fixed;inset:0;background:#f5f5f5;z-index:99990;display:flex;flex-direction:column"><div style="padding:14px;background:#2196F3;color:#fff;display:flex;justify-content:space-between"><b>💬 Chats</b><button onclick="document.getElementById(\'chatInboxPopup\').remove()" style="border:none;background:none;color:#fff;font-size:28px">×</button></div><div style="flex:1;overflow-y:auto;padding:10px">'+(list.length?list.map(function(u,i){ return '<div onclick="ChatManager.openChatByIndex('+i+')" style="background:#fff;padding:12px;border-radius:14px;margin-bottom:8px;display:flex;gap:10px;align-items:center;cursor:pointer"><img src="'+(u.avatar||'logo-192.png')+'" style="width:48px;height:48px;border-radius:50%;object-fit:cover"><div style="flex:1"><b>'+String(u.name||'User').replace(/</g,'')+'</b><div style="font-size:12px;color:#888">Tap to chat • 1st FREE, then '+CHAT_COST+' coins</div></div><span>💬</span></div>'; }).join(''):'<p style="text-align:center;color:#888;padding:30px">No ladies yet.</p>')+'</div></div>';
    document.body.insertAdjacentHTML('beforeend',html);
  },
  openChatByIndex:function(idx){ var list=getMaleChatUsers(); var u=list[idx]; if(!u) return; this.openChat(u); },
  openChat:function(user){
    this.currentChatUser=user; this.currentChatId=getChatId(myProfile.id,user.id);
    var old=document.getElementById('chatPopup'); if(old) old.remove();
    var inbox=document.getElementById('chatInboxPopup'); if(inbox) inbox.remove();
    var emojiBtns=['😀','😂','😍','😘','🥰','😊','😉','😎','🤗','😢','😡','❤️','💋','🌹','🌸','🔥','👋','👍','🙏'].map(function(e){ return '<button onclick="ChatManager.insertEmoji(\''+e+'\')" style="font-size:26px;background:#21262D;border:none;border-radius:12px;padding:8px;cursor:pointer">'+e+'</button>'; }).join('');
    var html='<div id="chatPopup" style="position:fixed;inset:0;background:#0D1117;z-index:99995;display:flex;flex-direction:column;color:#fff">'
      + '<div style="padding:12px;display:flex;gap:10px;align-items:center;background:#161B22"><button onclick="ChatManager.closeChat()" style="background:none;border:none;color:#fff;font-size:24px">←</button><img src="'+(user.avatar||'logo-192.png')+'" style="width:40px;height:40px;border-radius:50%;object-fit:cover"><div style="flex:1;min-width:0"><b>'+String(getDisplayName(user)).replace(/</g,'')+'</b><div style="font-size:12px;color:#8B949E">1st FREE • Then '+CHAT_COST+' coins • Gift = HELD till she replies</div></div><button id="chatFollowBtn" onclick="toggleFollowInChat()" style="background:#2196F3;color:#fff;border:none;padding:8px 12px;border-radius:20px;font-weight:700">+ Follow</button><button onclick="ChatManager.openGiftPanel(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px">🎁</button></div>'
      + '<div id="chatMessages" style="flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px"></div>'
      + '<div style="padding:10px;background:#161B22"><div style="display:flex;gap:8px;align-items:center"><input id="chatInput" placeholder="Type message... '+CHAT_COST+' coins" style="flex:1;min-width:0;padding:13px 16px;border-radius:25px;border:none;background:#21262D;color:#fff;font-size:15px;outline:none">'
      + '<button onclick="ChatManager.toggleEmojiPanel()" style="width:42px;height:42px;border:none;border-radius:50%;background:none;font-size:26px">😊</button>'
      + '<button onclick="ChatManager.sendChatMessage()" style="width:42px;height:42px;border:none;border-radius:50%;background:#2196F3;color:#fff;font-size:18px">✈️</button></div>'
      + '<div id="emojiPanel" style="display:none;flex-wrap:wrap;gap:8px;padding:8px 4px;border-top:1px solid #30363D">'+emojiBtns+'</div>'
      + '<div style="display:flex;justify-content:space-around;padding:6px 2px 2px"><button onclick="sendFriendRequestInChat()" style="background:none;border:none;font-size:24px">🤝</button><button onclick="ChatManager.startVoiceCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px">📞</button><button onclick="ChatManager.startVideoCall(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px">📹</button><button onclick="ChatManager.openGiftPanel(ChatManager.currentChatUser)" style="background:none;border:none;font-size:24px">🎁</button><button onclick="ChatManager.openGallery(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px">🖼️</button><button onclick="ChatManager.openCamera(ChatManager.currentChatUser.name)" style="background:none;border:none;font-size:24px">📷</button></div>'
      + '</div></div><input type="file" id="photoCameraInput_'+user.name+'" accept="image/*" capture="environment" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\''+user.name+'\')"><input type="file" id="photoGalleryInput_'+user.name+'" accept="image/*" style="display:none" onchange="ChatManager.handlePhotoSelected(this.files[0],\''+user.name+'\')">';
    document.body.insertAdjacentHTML('beforeend',html);
    this.startListening(); this.markChatAsRead(); updateChatFollowUI();
    var inp=document.getElementById('chatInput'); if(inp) inp.addEventListener('keydown',function(e){ if(e.key==='Enter') ChatManager.sendChatMessage(); });
  },
  closeChat:function(){ var el=document.getElementById('chatPopup'); if(el) el.remove(); this.currentChatUser=null; this.currentChatId=null; },
  markChatAsRead:function(){ try{ var db=getDB(); if(!db||!this.currentChatId) return; var self=this; db.ref('chats/'+this.currentChatId+'/messages').once('value').then(function(snap){ snap.forEach(function(c){ var m=c.val()||{}; if(m.fromId!==myProfile.id&&m.status!=='read') db.ref('chats/'+self.currentChatId+'/messages/'+c.key).update({status:'read'}).catch(function(){}); }); }); }catch(e){} },
  toggleEmojiPanel:function(){ var p=document.getElementById('emojiPanel'); if(!p) return; p.style.display=(p.style.display==='none'||!p.style.display)?'flex':'none'; },
  closeEmojiPanel:function(){ var p=document.getElementById('emojiPanel'); if(p) p.style.display='none'; },
  insertEmoji:function(e){ var inp=document.getElementById('chatInput'); if(inp){ inp.value+=e; inp.focus(); } },
  startListening:function(){
    var cached=this.currentChatId?getCachedMsgs(this.currentChatId):[]; this._msgs=cached; this.renderMessages(cached);
    var db=getDB(); if(!db||!this.currentChatId) return; var self=this; var ref=db.ref('chats/'+this.currentChatId+'/messages');
    try{ this._listener=ref.on('value',function(snap){ var msgs=[]; snap.forEach(function(c){ var v=c.val(); if(v){ v._key=c.key; msgs.push(v); } }); msgs.sort(function(a,b){return (a.ts||0)-(b.ts||0);}); self._msgs=msgs; saveCachedMsgs(self.currentChatId,msgs); self.renderMessages(msgs); }); }catch(e){ console.log(e); }
  },
  renderMessages:function(msgs){
    var box=document.getElementById('chatMessages'); if(!box) return;
    if(!msgs||!msgs.length){ box.innerHTML='<div style="text-align:center;color:#8B949E;padding:30px">Say Hi to '+getDisplayName(this.currentChatUser)+' 👋<br><span style="font-size:12px">1st message FREE</span></div>'; return; }
    var seenCall=new Set();
    var filtered=(msgs||[]).filter(function(m){ if(m&&m.type==='call-event'&&m.callId){ var ck=m.callId+'_'+(m.callStatus||m.status||''); if(seenCall.has(ck)) return false; seenCall.add(ck); } return true; });
    box.innerHTML=filtered.map(function(m){
      var mine=String(m.fromId)===String(myProfile.id);
      var isGift=m.type==='gift';
      var body='';
      if(isGift){
        var gName=m.giftName||m.gift||'Gift'; var gCoins=Number(m.giftCoins||m.giftValue||m.coins||m.cost||0); var gIcon=m.giftIcon||m.icon||'🎁';
        body='<div style="text-align:center"><div style="font-size:48px">'+gIcon+'</div><b>'+String(gName).replace(/</g,'')+' Gift</b><div style="color:#F59E0B;font-weight:800">'+gCoins+' coins</div><div style="font-size:12px;color:#8B949E">'+(mine?'You paid '+gCoins+' • HELD till she replies':'She sent you a gift')+'</div></div>';
      } else if(m.type==='photo'&&m.photo){ body='<img src="'+m.photo+'" style="max-width:220px;border-radius:12px">'; }
      else if(m.type==='voice'&&m.audio){ body='<audio controls src="'+m.audio+'" style="max-width:220px"></audio>'; }
      else if(m.type==='call-event'){ body='<div style="font-size:13px">📞 '+String(m.text||'Call').replace(/</g,'')+'</div>'; }
      else body='<div style="font-size:15px;white-space:pre-wrap;word-break:break-word">'+String(m.text||'').replace(/</g,'&lt;')+'</div>';
      return '<div style="align-self:'+(mine?'flex-end':'flex-start')+';max-width:82%;background:'+(mine?'#2196F3':(isGift?'#3A2A00':'#21262D'))+';color:#fff;padding:10px 12px;border-radius:16px">'+body+'<div style="font-size:10px;color:#C9D1D9;text-align:right;margin-top:4px">'+(m.time||new Date(m.ts||Date.now()).toLocaleTimeString())+'</div></div>';
    }).join('');
    box.scrollTop=box.scrollHeight;
  },
  // ✅ Male chat: 1st FREE, then CHAT_COST, deduct + HELD
  sendChatMessage:async function(){
    var inp=document.getElementById('chatInput'); if(!inp) return false;
    var message=inp.value.trim(); if(!message) return false;
    var to=this.currentChatUser; if(!to) return false;
    var db=getDB(); if(!db){ showToast('Firebase not loaded - reload page'); return false; }
    var isFirst=!hasSentBefore(to.id);
    var cost=isFirst?0:CHAT_COST;
    if(cost>0){
      var ok=deductCoins(cost,'Chat message',to);
      if(!ok){ showToast('Not enough coins! Recharge: KES 100 = 1000 Coins'); if(typeof openRecharge==='function') openRecharge(); return false; }
      await createPendingEarning(to,cost,'Chat from '+myProfile.name);
    }
    markSent(to.id);
    saveTalkedTo(to);
    var chatId=getChatId(myProfile.id,to.id);
    var newMsg={fromId:myProfile.id,from:myProfile.name,toId:to.id,to:to.name,text:message,type:'text',time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent',cost:cost};
    this._msgs=[].concat(this._msgs||[],[newMsg]); saveCachedMsgs(chatId,this._msgs); this.renderMessages(this._msgs);
    inp.value='';
    db.ref('chats/'+chatId+'/meta').set({aId:myProfile.id,bId:to.id,aName:myProfile.name,bName:to.name,lastMsg:message,lastTs:Date.now()}).catch(function(){});
    db.ref('chats/'+chatId+'/messages').push(newMsg).catch(function(){});
    if(cost===0&&typeof showToast!=='undefined') showToast('✅ 1st message FREE - next messages '+CHAT_COST+' coins');
    return true;
  },
  loadChat:function(to){ return {messages:this._msgs||[],msgCount:(this._msgs||[]).length}; },
  startVoiceCall:function(user){ _listenForIncomingCalls(); return _startRealCall(user,'voice'); },
  startVideoCall:function(user){ _listenForIncomingCalls(); return _startRealCall(user,'video'); },
  acceptCall:async function(){
    if((myProfile.coins||0)<50){
      if(typeof showToast!=='undefined') showToast('⚠️ Insufficient coins! Need at least 50 coins to answer. Recharge: KES 100 = 1000 Coins');
      var db0=_callDB();
      if(_currentCallId&&db0){
        try{
          await db0.ref('calls/'+_currentCallId+'/status').set('ended');
          await db0.ref('calls/'+_currentCallId+'/rejectReason').set('insufficient_coins');
          var _c=await db0.ref('calls/'+_currentCallId).once('value'); var _cv=_c.val()||{};
          window._activeCallIdForEvent=_currentCallId;
          if(typeof recordCallEvent==='function') recordCallEvent({id:_cv.from,name:_cv.fromName,avatar:_cv.fromAvatar},_cv.type||_currentCallType||'voice','insufficient',0);
        }catch(e){}
      }
      _cleanupCall();
      if(typeof openRecharge==='function') openRecharge();
      return;
    }
    _stopRingtone(); _callAnswered=true; _callConnected=false;
    var db=_callDB(); if(!db||!_currentCallId) return;
    var st=document.getElementById('callStatusText'); if(st) st.textContent='Connecting...';
    try{ _localStream=await navigator.mediaDevices.getUserMedia(_hdConstraints(_currentCallType)); }
    catch(e){ if(typeof showToast!=='undefined') showToast('Allow Mic/Camera'); this.endCall(); return; }
    if(_currentCallType==='video'){ var lv=document.getElementById('localVideo'); if(lv){ lv.srcObject=_localStream; lv.style.display='block'; } }
    var snap=await db.ref('calls/'+_currentCallId).once('value');
    var call=snap.val(); if(!call) return;
    try{ await db.ref('calls/'+_currentCallId+'/status').set('connected'); }catch(e){}
    _peerConn=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
    _localStream.getTracks().forEach(function(t){ _peerConn.addTrack(t,_localStream); });
    _applyHDBitrate();
    _peerConn.ontrack=function(e){ _stopRingtone(); _callConnected=true; var rv=document.getElementById('remoteVideo'); if(rv){ rv.srcObject=e.streams[0]; rv.style.display='block'; } var s=document.getElementById('callStatusText'); if(s) s.textContent='✅ Connected'; _startCallBilling(); };
    _peerConn.onicecandidate=function(e){ if(e.candidate) db.ref('calls/'+_currentCallId+'/calleeCandidates').push(e.candidate.toJSON()); };
    await _peerConn.setRemoteDescription(new RTCSessionDescription(call.offer));
    var answer=await _peerConn.createAnswer(); await _peerConn.setLocalDescription(answer);
    await db.ref('calls/'+_currentCallId+'/answer').set({type:answer.type,sdp:answer.sdp});
    var s2=document.getElementById('callStatusText'); if(s2) s2.textContent='✅ Connected';
    db.ref('calls/'+_currentCallId+'/callerCandidates').on('child_added',function(s){ if(_peerConn) _peerConn.addIceCandidate(new RTCIceCandidate(s.val())).catch(function(){}); });
  },
  endCall:async function(){
    try{
      var db=_callDB();
      if(_currentCallId&&db){
        var snap=await db.ref('calls/'+_currentCallId).once('value');
        var call=snap.val()||{};
        var otherUser=ChatManager.currentChatUser||{id:call.from===myProfile.id?call.to:call.from,name:call.from===myProfile.id?'':call.fromName,avatar:call.fromAvatar||''};
        window._activeCallIdForEvent=_currentCallId;
        if(call.status==='ringing'&&call.to===myProfile.id&&!_callAnswered){
          if(!_callEventRecorded){ _callEventRecorded=true; recordCallEvent({id:call.from,name:call.fromName,avatar:call.fromAvatar},call.type||_currentCallType||'voice','rejected',0); }
          try{ await db.ref('calls/'+_currentCallId+'/rejectReason').set('rejected'); }catch(e){}
        }
        else if((_callConnected||_callAnswered)&&_callSeconds>5){
          if(!_callEventRecorded){ _callEventRecorded=true; recordCallEvent(otherUser,call.type||_currentCallType||'voice','ended',_callSeconds); }
        }
        else if(call.status==='ringing'&&call.from===myProfile.id&&!_callAnswered){
          if(!_callEventRecorded){ _callEventRecorded=true; recordCallEvent(otherUser,call.type||_currentCallType||'voice','missed',0); }
        }
        await db.ref('calls/'+_currentCallId+'/status').set('ended');
      }
    }catch(e){}
    _stopRingtone(); _cleanupCall();
    document.querySelectorAll('#callScreen').forEach(function(el){ el.style.display='none'; el.remove(); });
    if(typeof showToast!=='undefined') showToast('Call ended');
  },
  toggleMute:function(){ if(!_localStream) return; _isMuted=!_isMuted; _localStream.getAudioTracks().forEach(function(t){t.enabled=!_isMuted;}); if(typeof showToast!=='undefined') showToast(_isMuted?'Muted 🔇':'Unmuted 🎤'); },
  showCallScreen:function(user,status){ _showCallUI(user,status,false); },
  openGallery:function(userName){ var i=document.getElementById('photoGalleryInput_'+userName); if(i){i.value='';i.click();} },
  openCamera:function(userName){ var i=document.getElementById('photoCameraInput_'+userName); if(i){i.value='';i.click();} },
  handlePhotoSelected:function(file,userName){
    if(!file) return; if(!file.type.startsWith('image/')){showToast('Please select a photo.');return;}
    var self=this; var reader=new FileReader();
    reader.onload=function(e){ var img=new Image(); img.onload=function(){ var maxW=1000,maxH=1000,w=img.width,h=img.height; if(w>maxW){h=h*(maxW/w);w=maxW;} if(h>maxH){w=w*(maxH/h);h=maxH;} var c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(img,0,0,w,h); self.sendPhoto(self.currentChatUser,c.toDataURL('image/jpeg',0.7)); }; img.src=e.target.result; };
    reader.readAsDataURL(file);
  },
  sendPhoto:async function(toUser,photoData){
    if(typeof myProfile==='undefined'||!myProfile) return false;
    saveTalkedTo(toUser); var db=getDB(); var chatId=getChatId(myProfile.id,toUser.id);
    var isFirst=!hasSentBefore(toUser.id); var cost=isFirst?0:CHAT_COST;
    if(cost>0){ if(!deductCoins(cost,'Photo to '+toUser.name,toUser)){ showToast('⚠️ Not enough coins'); return false; } await createPendingEarning(toUser,cost,'Photo'); }
    markSent(toUser.id);
    var newMsg={fromId:myProfile.id,from:myProfile.name,toId:toUser.id,to:toUser.name,type:'photo',photo:photoData,text:'📷 Photo',time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent',cost:cost};
    this._msgs=[].concat(this._msgs||[],[newMsg]); saveCachedMsgs(chatId,this._msgs); this.renderMessages(this._msgs);
    if(db){ db.ref('chats/'+chatId+'/meta').set({aId:myProfile.id,bId:toUser.id,aName:myProfile.name,bName:toUser.name,lastMsg:'📷 Photo',lastTs:Date.now()}).catch(function(){}); db.ref('chats/'+chatId+'/messages').push(newMsg).catch(function(){}); }
    return true;
  },
  mediaRecorder:null,audioChunks:[],recordingUser:null,_recTimer:null,
  startVoiceMessage:function(userName){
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
  stopVoiceMessage:function(){ if(this._recTimer) clearInterval(this._recTimer); this._recTimer=null; var bar=document.getElementById('voiceRecBar'); if(bar) bar.remove(); if(this.mediaRecorder&&this.mediaRecorder.state==='recording') this.mediaRecorder.stop(); },
  cancelVoiceMessage:function(){ if(this._recTimer) clearInterval(this._recTimer); this._recTimer=null; var bar=document.getElementById('voiceRecBar'); if(bar) bar.remove(); this.audioChunks=[]; if(this.mediaRecorder&&this.mediaRecorder.state==='recording'){ this.mediaRecorder.onstop=null; try{ this.mediaRecorder.stop(); }catch(e){} try{ this.mediaRecorder.stream.getTracks().forEach(function(t){t.stop();}); }catch(e){} } showToast('Voice cancelled'); },
  finishVoiceMessage:function(userName,audioBlob){ if(!audioBlob||audioBlob.size===0){showToast('No voice recording captured.');return;} var self=this; var reader=new FileReader(); reader.onload=function(e){ self.sendVoiceMessage(self.currentChatUser,e.target.result); }; reader.readAsDataURL(audioBlob); },
  sendVoiceMessage:async function(toUser,audioData){
    if(typeof myProfile==='undefined'||!myProfile) return false;
    saveTalkedTo(toUser); var db=getDB(); var chatId=getChatId(myProfile.id,toUser.id);
    var isFirst=!hasSentBefore(toUser.id); var cost=isFirst?0:CHAT_COST;
    if(cost>0){
      if((myProfile.coins||0)<cost){ showToast('⚠️ Not enough coins - Top up ('+CHAT_COST+' coins)'); return false; }
      deductCoins(cost,'Voice to '+toUser.name,toUser);
      await createPendingEarning(toUser,cost,'Voice reply');
    }
    markSent(toUser.id);
    var newMsg={fromId:myProfile.id,from:myProfile.name,toId:toUser.id,to:toUser.name,type:'voice',audio:audioData,text:'🎤 Voice',time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent',cost:cost};
    this._msgs=[].concat(this._msgs||[],[newMsg]); saveCachedMsgs(chatId,this._msgs); this.renderMessages(this._msgs);
    if(db){ db.ref('chats/'+chatId+'/meta').set({aId:myProfile.id,bId:toUser.id,aName:myProfile.name,bName:toUser.name,lastMsg:'🎤 Voice message',lastTs:Date.now()}).catch(function(){}); db.ref('chats/'+chatId+'/messages').push(newMsg).catch(function(){}); }
    return true;
  },
  openGiftPanel:function(user){
    var giftId='giftPanelPopup'; if(document.getElementById(giftId)) document.getElementById(giftId).remove();
    var giftBtns=this.giftList.map(function(g,i){ return '<button onclick="ChatManager.selectGift('+i+',\''+giftId+'\')" style="background:#21262D;color:#fff;border:1px solid #30363D;border-radius:18px;min-height:140px;cursor:pointer;padding:8px 5px"><div style="font-size:50px">'+g.icon+'</div><div style="font-size:14px;font-weight:600;color:#F59E0B">'+g.coins+' coins</div><div style="margin-top:5px;font-size:14px">'+g.name+'</div></button>'; }).join('');
    var html='<div id="'+giftId+'" style="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center"><div style="width:100%;max-width:650px;max-height:90vh;background:#161B22;color:#fff;border-radius:25px 25px 0 0;overflow:hidden;display:flex;flex-direction:column"><div style="padding:18px 20px 12px;display:flex;align-items:center;justify-content:space-between"><div style="font-size:22px;font-weight:800">Send Gift 🎁 - You pay</div><button onclick="document.getElementById(\''+giftId+'\').remove()" style="width:40px;height:40px;border:none;border-radius:50%;background:#21262D;color:#fff;font-size:25px;cursor:pointer">×</button></div><div style="flex:1;overflow-y:auto;padding:0 12px 20px"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">'+giftBtns+'</div></div><div style="padding:12px 20px;border-top:1px solid #30363D;color:#8B949E;font-size:13px;text-align:center">Sending gift to <strong style="color:#fff">'+getDisplayName(user)+'</strong> • She gets coins if she replies</div></div></div>';
    document.body.insertAdjacentHTML('beforeend',html);
  },
  selectGift:function(index,giftPanelId){ var g=this.giftList[index]; if(!g) return; this.sendGift(g,this.currentChatUser,giftPanelId); },
  // ✅ Gift: deduct + HELD + type:'gift'
  sendGift:async function(gift,toUser,giftPanelId){
    if(typeof myProfile==='undefined'||!myProfile) return false;
    if((myProfile.coins||0)<gift.coins){ showToast('⚠️ Not enough coins for '+gift.name+' ('+gift.coins+' coins)'); return false; }
    saveTalkedTo(toUser);
    var db=getDB(); var chatId=getChatId(myProfile.id,toUser.id);
    deductCoins(gift.coins,'Gift '+gift.name+' to '+toUser.name,toUser);
    await createPendingEarning(toUser,gift.coins,'Gift '+gift.name);
    var newMsg={fromId:myProfile.id,from:myProfile.name,toId:toUser.id,to:toUser.name,
      text:gift.icon+' Sent '+gift.name+' gift ('+gift.coins+' coins)',
      type:'gift', gift:gift.name, giftName:gift.name, giftIcon:gift.icon, giftCoins:gift.coins,
      time:new Date().toLocaleTimeString(),ts:Date.now(),status:'sent',cost:gift.coins};
    this._msgs=[].concat(this._msgs||[],[newMsg]); saveCachedMsgs(chatId,this._msgs); this.renderMessages(this._msgs);
    if(db){ db.ref('chats/'+chatId+'/meta').set({aId:myProfile.id,bId:toUser.id,aName:myProfile.name,bName:toUser.name,lastMsg:gift.icon+' Gift',lastTs:Date.now()}).catch(function(){}); db.ref('chats/'+chatId+'/messages').push(newMsg).catch(function(){}); }
    if(document.getElementById(giftPanelId)) document.getElementById(giftPanelId).remove();
    showToast('🎁 Gift sent - '+gift.coins+' coins HELD, she earns on reply');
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
window.createPendingEarning=createPendingEarning;
try{ _listenForIncomingCalls(); }catch(e){}
try{ setTimeout(function(){ if(typeof checkMissedCalls==='function') checkMissedCalls(); },2000); }catch(e){}
(function(){
  function closeTopPopups(){
    var closed=false;
    ['giftPanelPopup','missedPopup','voiceRecBar'].forEach(function(id){ var el=document.getElementById(id); if(el){ el.remove(); closed=true; } });
    var ep=document.getElementById('emojiPanel'); if(ep&&ep.style.display!=='none'){ ep.style.display='none'; closed=true; }
    return closed;
  }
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
