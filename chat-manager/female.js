/* ADDON on top of v1056zd - DO NOT edit zd lines above, paste this at very end */
/* ze: voice 60s + video retry | zf: global ring | zg+zl: home badge all icons | zi: chats reach global | zk: one-room fbKey + all photo fields */
(function(){
if(window._ZD_ADDON) return; window._ZD_ADDON = true;
/* 1. ONE ROOM - fbKey canonical, so female + male are in same room */
_canonicalChatId = function(toUser){ return getChatId(_myFb()||_myId(), _otherFb(toUser)||_otherId(toUser)); };
/* 2. PHOTO / VIDEO - accept every field male might use */
_mediaHtml = function(m, mine){
  var isPhoto = (m.type==='photo'||m.type==='image'||m.type==='photoMsg');
  var isVideo = (m.type==='video'||m.type==='videoMsg');
  if(!isPhoto && !isVideo) return null;
  var src = m.photo||m.image||m.photoUrl||m.imageUrl||m.url||m.media||m.data||m.base64||m.fileUrl||'';
  if(!src) return '<div style="color:#FFD700;font-size:12px">Photo could not load</div>';
  if(isPhoto) return '<img src="'+src+'" style="max-width:200px;border-radius:10px">';
  return '<video controls controlsList="nodownload" src="'+src+'" style="max-width:220px;border-radius:10px"></video>';
};
/* 3. TEXT fallback + dedupe across chatIds */
var _origRenderZM = ChatManager.renderMessages;
ChatManager.renderMessages = function(msgs, force){
  try{
    (msgs||[]).forEach(function(m){
      if(m && !m.text && (m.message||m.msg||m.content)) m.text = m.message||m.msg||m.content;
      if(m && !m.type && (m.photo||m.image||m.photoUrl)) m.type='photo';
      if(m && !m.type && (m.video||m.videoUrl)) m.type='video';
    });
    var seen={}, ded=[];
    (msgs||[]).forEach(function(m){
      var sig = String(m.fromId||'')+'|'+Math.floor((m.ts||0)/1000)+'|'+String(m.text||'').slice(0,40)+'|'+String(m.type||'');
      if(seen[sig]) return; seen[sig]=1; ded.push(m);
    });
    msgs = ded;
  }catch(e){}
  return _origRenderZM.call(this, msgs, force);
};
/* 4. OPEN CHAT - use his real fbKey from talkedTo / users */
var _origOpenZM = ChatManager.openChat;
ChatManager.openChat = async function(user){
  try{
    var t0 = getTalkedTo().find(function(t){ return String(_otherId(t))===String(_otherId(user)); });
    if(t0 && (t0._fbKey||t0.fbKey)) user = Object.assign({}, user, {_fbKey: t0._fbKey||t0.fbKey, fbKey: t0._fbKey||t0.fbKey});
  }catch(e){}
  return _origOpenZM.call(this, user);
};
/* 5. LISTEN - ALL chatIds, not just canonical */
var _origListenZM = ChatManager.startListening;
ChatManager.startListening = function(){
  var r = _origListenZM.call(this);
  var self = this;
  setTimeout(function(){
    try{
      var db = getDB(); if(!db || !self.currentChatUser) return;
      _allChatIds(self.currentChatUser).forEach(function(cid){
        db.ref('chats/'+cid+'/messages').limitToLast(20).once('value').then(function(snap){
          var added=false;
          snap.forEach(function(ch){
            var v=ch.val()||{}; v._key=ch.key;
            if(!v.text && (v.message||v.msg)) v.text=v.message||v.msg;
            if(!(self._msgs||[]).some(function(m){ return m._key===v._key; })){ self._msgs.push(v); added=true; }
          });
          if(added){ self._msgs.sort(function(a,b){ return (a.ts||0)-(b.ts||0); }); self._msgs=self._msgs.slice(-25); saveCachedMsgs(self.currentChatId,self._msgs); self._lastRenderKey=''; self.renderMessages(self._msgs,true); }
        }).catch(function(){});
      });
    }catch(e){}
  }, 500);
  return r;
};
/* 6. VOICE 60s */
ChatManager.startVoiceMessage = function(){
  if(this.mediaRecorder && this.mediaRecorder.state==='recording'){ this.stopVoiceMessage(); return true; }
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ if(typeof showToast!=='undefined') showToast('Voice recording not supported'); return false; }
  var self=this;
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    self.audioChunks=[];
    var opts={}; try{ opts={mimeType:'audio/webm;codecs=opus', audioBitsPerSecond:32000}; }catch(e){ opts={audioBitsPerSecond:32000}; }
    try{ self.mediaRecorder=new MediaRecorder(stream, opts); }catch(e){ self.mediaRecorder=new MediaRecorder(stream); }
    self.mediaRecorder.ondataavailable=function(e){ if(e.data.size>0) self.audioChunks.push(e.data); };
    self.mediaRecorder.onstop=function(){ var b=new Blob(self.audioChunks,{type:'audio/webm'}); stream.getTracks().forEach(function(t){ t.stop(); }); self.finishVoiceMessage(b); };
    self.mediaRecorder.start(500);
    var old=document.getElementById('voiceRecBar'); if(old) old.remove();
    var bar=document.createElement('div'); bar.id='voiceRecBar';
    bar.style.cssText='position:fixed;bottom:110px;left:12px;right:12px;background:#D32F2F;color:#fff;padding:14px;border-radius:16px;z-index:999999;display:flex;align-items:center;gap:10px;justify-content:space-between';
    bar.innerHTML='<span>Recording <span id="voiceRecTime">0:00 / 1:00</span></span><button onclick="ChatManager.stopVoiceMessage()" style="background:#fff;color:#000;border:none;padding:10px 16px;border-radius:20px;font-weight:800;cursor:pointer">Send</button><button onclick="ChatManager.cancelVoiceMessage()" style="background:#333;color:#fff;border:none;padding:10px 14px;border-radius:20px;font-weight:700;cursor:pointer">Cancel</button>';
    document.body.appendChild(bar);
    var sec=0; if(self._recTimer) clearInterval(self._recTimer);
    self._recTimer=setInterval(function(){ sec++; var el=document.getElementById('voiceRecTime'); if(el) el.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+' / 1:00'; if(sec>=60){ if(typeof showToast!=='undefined') showToast('60 sec max - sending...'); self.stopVoiceMessage(); } },1000);
  }).catch(function(){ if(typeof showToast!=='undefined') showToast('Microphone permission required'); });
  return true;
};
ChatManager.finishVoiceMessage = function(b){
  if(!b || b.size===0){ if(typeof showToast!=='undefined') showToast('No voice recording captured.'); return; }
  if(b.size>2*1024*1024){ if(typeof showToast!=='undefined') showToast('Voice too long - keep it under 60 sec'); return; }
  if(typeof showToast!=='undefined') showToast('Sending voice...');
  var self=this; var r=new FileReader(); r.onload=function(e){ self.sendVoiceMessage(self.currentChatUser, e.target.result); }; r.readAsDataURL(b);
};
/* 7. VIDEO retry smaller */
ChatManager._autoTrimVideo = function(file, maxSec, cb){
  var done=false; function once(v){ if(done) return; done=true; cb(v); }
  function attempt(maxW, bitrate, secs, showRetry){
    try{
      var url=URL.createObjectURL(file); var video=document.createElement('video'); video.muted=true; video.playsInline=true; video.src=url;
      video.onloadedmetadata=function(){
        var w=video.videoWidth||480, h=video.videoHeight||480, scale=Math.min(1, maxW/Math.max(w,h)), cw=Math.round(w*scale/2)*2, ch=Math.round(h*scale/2)*2;
        var canvas=document.createElement('canvas'); canvas.width=cw; canvas.height=ch; var ctx=canvas.getContext('2d');
        var stream=canvas.captureStream(20); var rec=null;
        try{ rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8', videoBitsPerSecond:bitrate}); }catch(e){ try{ rec=new MediaRecorder(stream,{videoBitsPerSecond:bitrate}); }catch(e2){ URL.revokeObjectURL(url); if(showRetry) attempt(240,120000,20,false); else once(null); return; } }
        var chunks=[]; rec.ondataavailable=function(e){ if(e.data.size) chunks.push(e.data); };
        rec.onstop=function(){ URL.revokeObjectURL(url); var blob=new Blob(chunks,{type:'video/webm'}); var fr=new FileReader(); fr.onload=function(e){ once(e.target.result); }; fr.readAsDataURL(blob); };
        video.play().catch(function(){}); rec.start(500);
        var dt=setInterval(function(){ try{ ctx.drawImage(video,0,0,cw,ch); }catch(e){} if(video.currentTime>=secs || video.ended){ clearInterval(dt); try{ rec.stop(); }catch(e){} try{ video.pause(); }catch(e){} } },50);
        setTimeout(function(){ if(rec.state==='recording'){ clearInterval(dt); try{ rec.stop(); }catch(e){} } }, (secs+3)*1000);
      };
      video.onerror=function(){ URL.revokeObjectURL(url); if(showRetry){ if(typeof showToast!=='undefined') showToast('Video big - retrying smaller...'); attempt(240,120000,20,false); } else once(null); };
    }catch(e){ if(showRetry) attempt(240,120000,20,false); else once(null); }
  }
  attempt(320,200000, maxSec||30, true);
};
/* 8. GLOBAL RING */
var _ringCtx=null, _ringTimer=null;
function _startRing(){ try{ if(_ringTimer) return; if(navigator.vibrate) navigator.vibrate([400,300,400,300,400]); var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return; _ringCtx=new AC(); _ringTimer=setInterval(function(){ try{ if(!_ringCtx) return; var o=_ringCtx.createOscillator(), g=_ringCtx.createGain(); o.type='sine'; o.frequency.value=880; g.gain.value=0.12; o.connect(g); g.connect(_ringCtx.destination); o.start(); o.stop(_ringCtx.currentTime+0.6); }catch(e){} },1800); }catch(e){} }
function _stopRing(){ try{ if(_ringTimer){ clearInterval(_ringTimer); _ringTimer=null; } if(_ringCtx){ try{ _ringCtx.close(); }catch(e){} _ringCtx=null; } if(navigator.vibrate) navigator.vibrate(0); }catch(e){} }
window._startRing=_startRing; window._stopRing=_stopRing;
function _showGlobalIncoming(call, callId){
  if(document.getElementById('globalCallRing')) return;
  var isVideo=call.type==='video'; var name=call.fromName||'Someone'; var av=call.fromAvatar||'https://via.placeholder.com/80';
  var div=document.createElement('div'); div.id='globalCallRing';
  div.style.cssText='position:fixed;inset:0;background:linear-gradient(180deg,#000,#1a001a);z-index:9999999;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;padding:20px;text-align:center';
  div.innerHTML='<div style="font-size:14px;color:#FFD700;font-weight:800">INCOMING '+(isVideo?'VIDEO':'VOICE')+' CALL</div><img src="'+av+'" style="width:110px;height:110px;border-radius:50%;border:4px solid #25D366;object-fit:cover;margin:22px 0 12px"><div style="font-size:26px;font-weight:800">'+name.replace(/</g,'&lt;')+'</div><div style="font-size:14px;color:#aaa;margin-top:6px">'+(isVideo?'Video Call':'Voice Call')+' - Ringing...</div><div id="globalCallTimer" style="font-size:13px;color:#FFD700;margin-top:8px">Ringing 0s</div><div style="display:flex;gap:30px;margin-top:36px"><button id="globalRejectBtn" style="width:78px;height:78px;border-radius:50%;border:none;background:#D32F2F;font-size:34px;cursor:pointer">Decline</button><button id="globalAcceptBtn" style="width:78px;height:78px;border-radius:50%;border:none;background:#25D366;font-size:34px;cursor:pointer">Answer</button></div>';
  document.body.appendChild(div);
  var sec=0; var t=setInterval(function(){ sec++; var el=document.getElementById('globalCallTimer'); if(el) el.textContent='Ringing '+sec+'s'; if(sec>=35 || !document.getElementById('globalCallRing')) clearInterval(t); },1000);
  document.getElementById('globalAcceptBtn').onclick=function(){ _stopRing(); var el=document.getElementById('globalCallRing'); if(el) el.remove(); try{ var db=getDB(); if(!db || !callId) return; db.ref('calls/'+callId).once('value').then(function(snap){ var c=snap.val(); if(!c) return; _currentCallId=callId; window._activeCallIdForEvent=callId; _currentCallType=c.type||'voice'; _callConnected=false; _callAnswered=false; _selfRejected=false; _selfEndedCall=false; _callWasIncoming=true; _currentCallOther={id:c.fromDisplayId||c.from, _fbKey:c.from||c.fromRawId, name:c.fromName||'', avatar:c.fromAvatar||''}; _showCallUI({name:c.fromName||'Someone', avatar:c.fromAvatar||''}, c.type==='video'?'Incoming Video Call...':'Incoming Voice Call...', true); _attachCallStatusListener(); ChatManager.acceptCall(); }); }catch(e){} };
  document.getElementById('globalRejectBtn').onclick=function(){ _stopRing(); var el=document.getElementById('globalCallRing'); if(el) el.remove(); try{ _selfRejected=true; ChatManager.rejectCall(); }catch(e){} try{ var db2=getDB(); if(db2 && callId) db2.ref('calls/'+callId+'/status').set('rejected').catch(function(){}); }catch(e){} };
}
window._showGlobalIncoming=_showGlobalIncoming;
var _origAcceptZM = ChatManager.acceptCall;
ChatManager.acceptCall = async function(){ _stopRing(); var g=document.getElementById('globalCallRing'); if(g) g.remove(); return _origAcceptZM.call(this); };
var _origEndZM = ChatManager.endCall;
ChatManager.endCall = async function(){ _stopRing(); var gg=document.getElementById('globalCallRing'); if(gg) gg.remove(); return _origEndZM.call(this); };
_handleIncomingCall = function(snap){
  var call=snap.val(); if(!call || call.status!=='ringing') return;
  var myIds=[_myId(), _myFb(), myProfile.displayId].filter(Boolean);
  var fromIds=[call.from, call.fromDisplayId, call.fromRawId].concat(call.fromIds||[]).filter(Boolean);
  if(fromIds.some(function(x){ return myIds.indexOf(x)>=0; })) return;
  var toIds=[call.to, call.toDisplayId, call.toRawId].concat(call.toIds||[]).filter(Boolean);
  if(!toIds.some(function(x){ return myIds.indexOf(x)>=0; })) return;
  if(document.getElementById('callScreen') && _currentCallId) return;
  if(document.getElementById('globalCallRing')) return;
  var cName=call.fromName||'Boy';
  _notifyEverywhere(call.type==='video'?'video_call':'voice_call', cName, 'Incoming '+(call.type==='video'?'Video':'Voice')+' Call - Tap to answer', {id:call.fromDisplayId||call.from, name:cName, avatar:call.fromAvatar||''});
  _currentCallId=snap.key; window._activeCallIdForEvent=snap.key; _currentCallType=call.type; _callConnected=false; _callAnswered=false; _callEventRecorded=false; _selfRejected=false; _selfEndedCall=false; _callWasIncoming=true;
  _currentCallOther={id:call.fromDisplayId||call.from, _fbKey:call.from||call.fromRawId, name:call.fromName||'Someone', avatar:call.fromAvatar||''};
  _startRing(); _showGlobalIncoming(call, snap.key); _attachCallStatusListener();
  setTimeout(function(){ _stopRing(); var el=document.getElementById('globalCallRing'); if(el) el.remove(); },35000);
};
/* 9. HOME BADGE - top bubble + bottom Chats + per-boy card */
var _badgeCounts={}, _missedCount=0, _seenMsgKeys={};
function _findAllChatIcons(){
  var out=[], seen=new Set(); function add(el){ if(!el || seen.has(el)) return; seen.add(el); out.push(el); }
  document.querySelectorAll('button, a, div, span, li').forEach(function(el){
    var txt=(el.textContent||'').trim();
    if(txt==='Chats'||txt==='Chat'||txt==='Chats'||txt==='Chat'){
      var btn=el.closest('button, a, [onclick]')||el;
      if(btn.closest && btn.closest('#chatPopup')) return;
      if(btn.closest && btn.closest('#chatInboxPopup')) return;
      add(btn);
    }
  });
  document.querySelectorAll('button, a, div, span').forEach(function(el){
    var oc=el.getAttribute && el.getAttribute('onclick')||'';
    if(/openInbox|openChats|showChats|openChat/.test(oc)){ if(el.closest && el.closest('#chatPopup')) return; add(el.closest('button, a')||el); }
  });
  document.querySelectorAll('button, a').forEach(function(el){
    var txt=(el.textContent||'').trim();
    if((txt==='' || txt.length===0) && el.getBoundingClientRect().top<150) return;
    if((txt==='Chat' || txt==='Chats') && el.getBoundingClientRect().top<150) add(el);
  });
  var fb=document.getElementById('chatIcon')||document.querySelector('[data-tab="chat"]')||document.querySelector('[data-tab="chats"]');
  if(fb) add(fb);
  return out;
}
function _totalBadge(){ var t=0; Object.keys(_badgeCounts).forEach(function(k){ t+=Number(_badgeCounts[k]||0); }); return t+_missedCount; }
function _renderBadge(){
  var total=_totalBadge(); var icons=_findAllChatIcons();
  document.querySelectorAll('[id^="chatBadge"]').forEach(function(b){ if(icons.indexOf(b.parentElement)<0) b.remove(); });
  if(!icons.length) return;
  icons.forEach(function(icon, idx){
    try{ var cs=window.getComputedStyle(icon); if(cs.position==='static') icon.style.position='relative'; }catch(e){ icon.style.position='relative'; }
    var bid='chatBadge'+(idx===0?'':'_'+idx); var b=document.getElementById(bid);
    if(!b){ b=document.createElement('span'); b.id=bid; b.style.cssText='position:absolute;top:-6px;right:-6px;min-width:22px;height:22px;padding:0 5px;background:#F44336;color:#fff;border-radius:11px;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;z-index:9999;border:2px solid #fff;pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,.3)'; icon.appendChild(b); }
    if(total<=0){ b.style.display='none'; return; }
    b.style.display='flex'; b.textContent=total>99?'99+':String(total);
  });
  try{ document.title='('+total+') Patanisha'; }catch(e){}
}
window._renderBadge=_renderBadge;
function _saveBadge(){ try{ localStorage.setItem('patanisha_chatBadge_'+_myId(), JSON.stringify({counts:_badgeCounts, missed:_missedCount})); }catch(e){} }
function _loadBadge(){ try{ var d=JSON.parse(localStorage.getItem('patanisha_chatBadge_'+_myId())||'null'); if(d){ _badgeCounts=d.counts||{}; _missedCount=d.missed||0; } }catch(e){} }
_loadBadge();
function _listenChatBadge(){
  var db=getDB(); if(!db || !myProfile || !_myId()){ setTimeout(_listenChatBadge,2000); return; }
  if(window._badgeListenerOn) return; window._badgeListenerOn=true;
  try{
    db.ref('chats').on('value', function(snap){
      var me1=_myId(), me2=_myFb(); var newCounts={};
      snap.forEach(function(ch){ var meta=(ch.val()||{}).meta||{}; if(!meta) return; var isMine=String(meta.aId)===me1||String(meta.bId)===me1||String(meta.aId)===me2||String(meta.bId)===me2||meta['unread_'+me1]!=null||meta['unread_'+me2]!=null; if(!isMine) return; var u=Number(meta['unread_'+me1]||0)||Number(meta['unread_'+me2]||0)||0; if(u>0) newCounts[ch.key]=u; });
      _badgeCounts=newCounts; _saveBadge(); _renderBadge();
    });
    db.ref('missedCalls/'+_safeFbId(_myId())).on('value', function(snap){ var c=0; snap.forEach(function(ch){ var v=ch.val()||{}; if(!v._topShown && !v._seen) c++; }); _missedCount=c; _saveBadge(); _renderBadge(); });
  }catch(e){}
}
/* 10. GLOBAL MESSAGES on Home */
function _listenGlobalMessages(){
  var db=getDB(); if(!db || !myProfile || !_myId()){ setTimeout(_listenGlobalMessages,2000); return; }
  if(window._globalMsgOn) return; window._globalMsgOn=true;
  try{
    db.ref('chats').on('child_added', function(chatSnap){
      var cid=chatSnap.key;
      db.ref('chats/'+cid+'/messages').limitToLast(1).on('child_added', function(msgSnap){
        var m=msgSnap.val()||{}; if(!m) return;
        var key=cid+'_'+msgSnap.key; if(_seenMsgKeys[key]) return; _seenMsgKeys[key]=1;
        var meIds=[_myId(), _myFb()]; var toIds=[m.toId, m.toFbKey, m.to]; var fromIds=[m.fromId, m.fromFbKey, m.fromDisplayId];
        var isForMe=toIds.some(function(x){ return x && meIds.indexOf(String(x))>=0; });
        var isMine=fromIds.some(function(x){ return x && meIds.indexOf(String(x))>=0; });
        if(!isForMe || isMine) return;
        var openCid=ChatManager.currentChatId; var isOpenChat=openCid && (cid===openCid || _allChatIds(ChatManager.currentChatUser||{}).indexOf(cid)>=0);
        if(isOpenChat && document.getElementById('chatPopup')){ try{ db.ref('chats/'+cid+'/meta/unread_'+_myId()).set(0).catch(function(){}); }catch(e){} return; }
        var fromName=m.from||m.fromName||'Someone';
        var preview=m.type==='photo'?'Photo':m.type==='video'?'Video':m.type==='voice'?'Voice':(m.giftCoins?'Gift':String(m.text||m.message||'Message').slice(0,60));
        _notifyEverywhere(m.type||'text', fromName, preview, {id:m.fromId||m.fromDisplayId, name:fromName, avatar:m.fromAvatar||''});
        try{ var cached=getCachedMsgs(cid); cached.push(Object.assign({}, m, {_key:msgSnap.key})); saveCachedMsgs(cid, cached.slice(-100)); }catch(e){}
        _renderBadge();
      });
    });
  }catch(e){}
}
/* 11. Clear badge for opened chat on send */
var _origSendZM = ChatManager.sendMessage;
ChatManager.sendMessage = async function(toUser, message){
  var r = await _origSendZM.call(this, toUser, message);
  try{ if(this.currentChatId) delete _badgeCounts[this.currentChatId]; _saveBadge(); _renderBadge(); }catch(e){}
  return r;
};
/* start listeners */
try{ _listenChatBadge(); }catch(e){}
try{ _listenGlobalMessages(); }catch(e){}
try{ setInterval(function(){ _renderBadge(); },1500); }catch(e){}
try{ setInterval(function(){ try{ if(!ChatManager._inboxList || !ChatManager._inboxList.length) return; document.querySelectorAll('button').forEach(function(btn){ var t=(btn.textContent||'').trim(); if(t!=='Chat' && t!=='Chats') return; var card=btn.closest('div'); if(!card) return; var nameEl=card.parentElement?card.parentElement.querySelector('b'):null; var name=nameEl?(nameEl.textContent||'').trim():''; var u=ChatManager._inboxList.find(function(x){ return x.name && name.indexOf(x.name.split(' ')[0])>=0; }); var unread=u?Number(u.unread||0):0; var old=btn.querySelector('.perChatBadge'); if(unread<=0){ if(old) old.remove(); return; } if(!old){ old=document.createElement('span'); old.className='perChatBadge'; old.style.cssText='position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;padding:0 4px;background:#F44336;color:#fff;border-radius:10px;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #fff'; btn.style.position='relative'; btn.appendChild(old); } old.textContent=unread>99?'99+':String(unread); }); }catch(e){} },3000); }catch(e){}
})();
