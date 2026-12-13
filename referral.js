// ===== CLEAN referral.js - +100 ONLY ONCE PER PERSON, NEVER ON REFRESH =====
// v1014 FIX: 1) Remove local +100 double-count, rely on Firebase listener 2) Guard paid check in Firebase before transaction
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
function recordReferralOnSignup(newUser){
  try{
    if(!newUser || !newUser.id) return;
    var refCode = newUser.referredBy || newUser.referrerCode || newUser.ref || '';
    if(!refCode) return;
    if(String(refCode)===String(newUser.displayId||newUser.id)) return;
    if(!window.PatanishaDB) return;
    var db = window.PatanishaDB;
    db.ref('users').orderByChild('displayId').equalTo(String(refCode)).once('value').then(function(snap){
      if(!snap.exists()){
        db.ref('users/'+refCode).once('value').then(function(s2){
          if(s2.exists()) writeUnpaid(s2.key, newUser);
        });
        return;
      }
      snap.forEach(function(child){ writeUnpaid(child.key, newUser); });
    });
    function writeUnpaid(inviterId, buyer){
      var entry = {referrerId: String(inviterId), referredId: String(buyer.id), name: buyer.name||'User', paid: false, rewardPaid: false, status: 'unpaid', ts: Date.now()};
      db.ref('referrals/'+inviterId+'/'+buyer.id).set(entry).catch(()=>{});
      db.ref('users/'+buyer.id+'/referredBy').set(String(refCode)).catch(()=>{});
    }
  }catch(e){ console.log('recordReferral',e); }
}
// ===== THE ONLY PLACE +100 IS GIVEN - AND ONLY ONCE =====
// v1014: Call this ONLY after Admin approves first recharge, NOT in submitRecharge()
function payReferralOnFirstPurchase(buyer){
  try{
    if(!buyer) buyer = getMyProfileSafe();
    if(!buyer || !buyer.id) return;
    var paidKey = 'referralPaid_' + buyer.id;
    if(localStorage.getItem(paidKey)==='1') return;
    if(buyer.referralPaid===true) return;
    var refCode = buyer.referredBy || buyer.referrerCode || buyer.ref || '';
    if(!refCode) return;
    if(String(refCode)===String(buyer.displayId||buyer.id)) return;
    if(!window.PatanishaDB) return;
    var db = window.PatanishaDB;
    // v1014 FIX: check Firebase paid flag FIRST, before any transaction
    db.ref('referralPaid/'+buyer.id).once('value').then(function(pSnap){
      if(pSnap.exists()){ localStorage.setItem(paidKey,'1'); return; }
      db.ref('users').orderByChild('displayId').equalTo(String(refCode)).once('value').then(function(snap){
        if(!snap.exists()){
          db.ref('users/'+refCode).once('value').then(function(s2){
            if(s2.exists()) payInviter(s2.key, s2.val());
          });
          return;
        }
        snap.forEach(function(child){ payInviter(child.key, child.val()); });
      });
    });
    function payInviter(inviterId, inviterVal){
      var lockRef = db.ref('referralPaid/'+buyer.id);
      lockRef.transaction(function(cur){
        if(cur) return;
        return {inviterId: inviterId, ts: Date.now()};
      }, function(err, committed){
        if(!committed) {
          localStorage.setItem(paidKey,'1');
          return;
        }
        var isFemale = inviterVal && String(inviterVal.gender||'').toLowerCase().indexOf('female')===0;
        db.ref('users/'+inviterId+'/coins').transaction(function(cur){
          return (Number(cur)||0) + 100;
        });
        if(isFemale){
          db.ref('users/'+inviterId+'/earnings').transaction(function(cur){
            return (Number(cur)||0) + 100;
          });
        }
        db.ref('users/'+inviterId+'/referralEarned').transaction(function(cur){
          return (Number(cur)||0) + 100;
        });
        db.ref('users/'+inviterId+'/referralCount').transaction(function(cur){
          return (Number(cur)||0) + 1;
        });
        var entry = {referrerId: String(inviterId), referredId: String(buyer.id), name: buyer.name||'User', paid: true, rewardPaid: true, status: 'paid', amount: 100, ts: Date.now()};
        db.ref('referrals/'+inviterId+'/'+buyer.id).set(entry).catch(()=>{});
        db.ref('referralBonuses/'+inviterId+'/'+buyer.id).set(entry).catch(()=>{});
        db.ref('users/'+buyer.id+'/referralPaid').set(true).catch(()=>{});
        db.ref('users/'+buyer.id+'/referredBy').set(String(refCode)).catch(()=>{});
        localStorage.setItem(paidKey,'1');
        buyer.referralPaid = true;
        saveMyProfileSafe(buyer);
        // v1014 FIX: REMOVED local me.coins +=100 double-count.
        // Firebase transaction above + listenCoinsAndRecharges() will update inviter's coins. Do NOT add locally.
        if(typeof showToast==='function') showToast('🎁 +100 referral bonus paid');
      });
    }
  }catch(e){ console.log('referral pay',e); }
}
window.payReferralOnFirstPurchase = payReferralOnFirstPurchase;
window.recordReferralOnSignup = recordReferralOnSignup;
window.renderReferralBox = renderReferralBox;
window.copyReferralCode = copyReferralCode;
window.copyReferralLink = copyReferralLink;
window.shareReferralLink = shareReferralLink;
