// ===== CLEAN referral.js - +100 ONLY ONCE PER PERSON, NEVER ON REFRESH =====
function getMyProfileSafe(){
  try{
    var m = JSON.parse(localStorage.getItem('patanisha_myProfile_male')||'null')
      || JSON.parse(localStorage.getItem('patanisha_myProfile_female')||'null')
      || JSON.parse(localStorage.getItem('patanisha_myProfile')||'null');
    return m;
  }catch(e){ return null; }
}
function saveMyProfileSafe(p){
  if(!p) return;
  try{
    var g = String(p.gender||'').toLowerCase();
    if(g.indexOf('female')===0) localStorage.setItem('patanisha_myProfile_female', JSON.stringify(p));
    if(g.indexOf('male')===0) localStorage.setItem('patanisha_myProfile_male', JSON.stringify(p));
    localStorage.setItem('patanisha_myProfile', JSON.stringify(p));
  }catch(e){}
}
function renderReferralBox(){
  var me = getMyProfileSafe(); if(!me) return;
  var codeEl = document.getElementById('myReferralCode');
  var linkEl = document.getElementById('myReferralLink');
  var earnedEl = document.getElementById('myReferralEarned');
  var countEl = document.getElementById('myReferralCount');
  var code = me.referralCode || me.displayId || me.id || 'PT000000';
  if(codeEl) codeEl.textContent = code;
  if(linkEl) linkEl.textContent = location.origin + '/register/index.html?ref=' + code;
  if(earnedEl) earnedEl.textContent = (me.referralEarned||0) + ' coins earned';
  if(countEl) countEl.textContent = (me.referralCount||0) + ' joined';
}
function copyReferralCode(){
  var me = getMyProfileSafe(); if(!me) return;
  var code = me.referralCode || me.displayId || me.id;
  try{ navigator.clipboard.writeText(code); }catch(e){}
  if(typeof showToast==='function') showToast('✅ Code copied: '+code);
}
function copyReferralLink(){
  var me = getMyProfileSafe(); if(!me) return;
  var link = location.origin + '/register/index.html?ref=' + (me.referralCode || me.displayId || me.id);
  try{ navigator.clipboard.writeText(link); }catch(e){}
  if(typeof showToast==='function') showToast('✅ Link copied');
}
function shareReferralLink(){
  var me = getMyProfileSafe(); if(!me) return;
  var link = location.origin + '/register/index.html?ref=' + (me.referralCode || me.displayId || me.id);
  if(navigator.share){ navigator.share({title:'Patanisha', text:'Join Patanisha with my code', url:link}).catch(()=>{}); }
  else copyReferralLink();
}
// ===== THE ONLY PLACE +100 IS GIVEN - AND ONLY ONCE =====
function payReferralOnFirstPurchase(buyer){
  try{
    if(!buyer) buyer = getMyProfileSafe();
    if(!buyer || !buyer.id) return;
    // 1. Already paid for THIS buyer? Stop.
    var paidKey = 'referralPaid_' + buyer.id;
    if(localStorage.getItem(paidKey)==='1') return;
    if(buyer.referralPaid===true) return;
    // 2. No referrer? Stop. Never give +100 to self.
    var refCode = buyer.referredBy || buyer.referrerCode || buyer.ref || '';
    if(!refCode) return;
    if(String(refCode)===String(buyer.displayId||buyer.id)) return;
    // 3. Lock immediately - so refresh / double-tap cannot pay twice
    localStorage.setItem(paidKey,'1');
    buyer.referralPaid = true;
    saveMyProfileSafe(buyer);
    // 4. Pay inviter in Firebase - transaction so it can only happen once
    if(!window.PatanishaDB) return;
    var db = window.PatanishaDB;
    // Find inviter by displayId
    db.ref('users').orderByChild('displayId').equalTo(String(refCode)).once('value').then(function(snap){
      if(!snap.exists()){
        // Try by id directly
        db.ref('users/'+refCode).once('value').then(function(s2){
          if(s2.exists()) payInviter(s2.key, s2.val());
        });
        return;
      }
      snap.forEach(function(child){ payInviter(child.key, child.val()); });
    });
    function payInviter(inviterId, inviterVal){
      var lockRef = db.ref('referralPaid/'+buyer.id);
      lockRef.transaction(function(cur){
        if(cur) return; // already paid - abort, no +100
        return {inviterId: inviterId, ts: Date.now()};
      }, function(err, committed){
        if(!committed) return; // someone already paid
        db.ref('users/'+inviterId+'/coins').transaction(function(cur){
          return (Number(cur)||0) + 100;
        });
        db.ref('users/'+inviterId+'/referralEarned').transaction(function(cur){
          return (Number(cur)||0) + 100;
        });
        db.ref('users/'+inviterId+'/referralCount').transaction(function(cur){
          return (Number(cur)||0) + 1;
        });
        // If inviter is ME on this phone, update local too
        var me = getMyProfileSafe();
        if(me && String(me.displayId||me.id)===String(inviterId)){
          me.coins = Number(me.coins||0)+100;
          me.referralEarned = Number(me.referralEarned||0)+100;
          me.referralCount = Number(me.referralCount||0)+1;
          saveMyProfileSafe(me);
          if(typeof syncTopCoins==='function') syncTopCoins();
        }
      });
    }
  }catch(e){ console.log('referral pay',e); }
}
window.payReferralOnFirstPurchase = payReferralOnFirstPurchase;
window.renderReferralBox = renderReferralBox;
window.copyReferralCode = copyReferralCode;
window.copyReferralLink = copyReferralLink;
window.shareReferralLink = shareReferralLink;
