// ===== referral.js - FULL CLEAN WORKING FILE =====
// +100 ONLY ONCE, ONLY AFTER APPROVED FIRST RECHARGE, ONLY TO ONE INVITER
// Fixes all 7: 1) approved recharge check 2) await all 3) one inviter
// 4) no local paid flag 5) no overwrite 6) Firebase UID key 7) female +100 once

function getMyProfileSafe(){
  try{
    return JSON.parse(localStorage.getItem('patanisha_myProfile_male')||'null')
      || JSON.parse(localStorage.getItem('patanisha_myProfile_female')||'null')
      || JSON.parse(localStorage.getItem('patanisha_myProfile')||'null');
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
function getDBSafe(){
  try{
    if(window.PatanishaDB) return window.PatanishaDB;
    if(typeof firebase!=='undefined' && firebase.database()){ window.PatanishaDB=firebase.database(); return window.PatanishaDB; }
  }catch(e){}
  return null;
}
// Firebase key = real DB key users/<key>. Display ID (PT...) is only for showing.
function getMyFbKey(){
  var me = getMyProfileSafe(); if(!me) return null;
  return me._fbKey || me.fbKey || me.firebaseKey || me.uid || me.id || null;
}
function getMyDisplayId(){
  var me = getMyProfileSafe(); if(!me) return null;
  return me.displayId || me.id || null;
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

// ---- REGISTER: first valid referral wins, never overwrite ----
async function recordReferralOnSignup(newUser){
  try{
    if(!newUser || !newUser.id) return false;
    var refCode = String(newUser.referredBy || newUser.referrerCode || newUser.ref || '').trim();
    if(!refCode) return false;
    if(refCode===String(newUser.displayId||newUser.id)) return false;
    var db = getDBSafe(); if(!db) return false;
    // Find ONE inviter, stop at first match
    var inviterId = null;
    var snap = await db.ref('users').orderByChild('displayId').equalTo(refCode).once('value');
    if(snap.exists()){ snap.forEach(function(c){ if(!inviterId) inviterId = c.key; }); }
    if(!inviterId){
      var s2 = await db.ref('users/'+refCode).once('value');
      if(s2.exists()) inviterId = s2.key;
    }
    if(!inviterId) return false;
    if(String(inviterId)===String(newUser.id)) return false;
    // Transaction: if referral already exists, keep first, do NOT overwrite
    var created = false;
    await db.ref('referrals/'+inviterId+'/'+newUser.id).transaction(function(cur){
      if(cur) return;
      created = true;
      return {referrerId:String(inviterId), referredId:String(newUser.id), name:newUser.name||'User', paid:false, rewardPaid:false, status:'pending_purchase', ts:Date.now(), createdAt:Date.now()};
    });
    if(!created) return false;
    // Save referredBy once, only if empty
    try{
      var meSnap = await db.ref('users/'+newUser.id+'/referredBy').once('value');
      if(!meSnap.val()) await db.ref('users/'+newUser.id).update({referredBy:String(inviterId), referrerId:String(inviterId)});
    }catch(e){}
    return true;
  }catch(e){ console.log('recordReferral',e); return false; }
}

// ---- CHECK: has buyer completed APPROVED first recharge? ----
async function hasApprovedFirstRecharge(buyerId){
  var db = getDBSafe(); if(!db) return false;
  try{
    var snap = await db.ref('deposits').once('value');
    var found = false;
    if(snap) snap.forEach(function(c){
      var v = c.val()||{};
      var uid = String(v.userId||v.uid||v.id||'');
      if(uid===String(buyerId) && String(v.status||'').toLowerCase()==='approved') found = true;
    });
    return found;
  }catch(e){ return false; }
}

// ---- THE ONLY PLACE +100 IS GIVEN - AND ONLY ONCE ----
// Call this ONLY after Admin approves first recharge, NOT in submitRecharge()
async function payReferralOnFirstPurchase(buyer){
  try{
    if(!buyer) buyer = getMyProfileSafe();
    if(!buyer || !buyer.id) return {ok:false, reason:'no-buyer'};
    var db = getDBSafe(); if(!db) return {ok:false, reason:'no-db'};

    // 1) MUST have approved first recharge before any lock / payment
    var hasPaid = await hasApprovedFirstRecharge(buyer.id);
    if(!hasPaid){
      // Fallback: old deposits saved with displayId
      if(buyer.displayId) hasPaid = await hasApprovedFirstRecharge(buyer.displayId);
    }
    if(!hasPaid) return {ok:false, reason:'no-approved-recharge'};

    var refCode = buyer.referredBy || buyer.referrerCode || buyer.ref || '';
    if(!refCode) return {ok:false, reason:'no-inviter'};
    if(String(refCode)===String(buyer.displayId||buyer.id)) return {ok:false, reason:'self'};

    // 4) Truth is ONLY in Firebase. No localStorage paid flag.
    var pSnap = await db.ref('referralPaid/'+buyer.id).once('value');
    if(pSnap.exists()) return {ok:false, reason:'already-paid'};

    // 3) Find ONE inviter only
    var inviterId = null, inviterVal = null;
    var snap = await db.ref('users').orderByChild('displayId').equalTo(String(refCode)).once('value');
    if(snap.exists()){ snap.forEach(function(c){ if(!inviterId){ inviterId=c.key; inviterVal=c.val()||{}; } }); }
    if(!inviterId){
      var s2 = await db.ref('users/'+refCode).once('value');
      if(s2.exists()){ inviterId=s2.key; inviterVal=s2.val()||{}; }
    }
    if(!inviterId) return {ok:false, reason:'no-inviter'};
    if(String(inviterId)===String(buyer.id)) return {ok:false, reason:'self'};

    // 2) Payment lock = transaction. If not committed, already paid.
    var lock = await db.ref('referralPaid/'+buyer.id).transaction(function(cur){
      if(cur) return;
      return {inviterId:inviterId, ts:Date.now()};
    });
    if(!lock || !lock.committed) return {ok:false, reason:'already-paid'};

    try{
      var isFemale = inviterVal && String(inviterVal.gender||'').toLowerCase().indexOf('female')===0;
      // 7) Female: earnings IS the balance. +100 once, mirror same value to coins, NOT +200.
      if(isFemale){
        var curE = Number(inviterVal.earnings||inviterVal.coins||0);
        var newE = curE + 100;
        await db.ref('users/'+inviterId).update({earnings:newE, coins:newE});
      } else {
        var curC = Number(inviterVal.coins||0);
        await db.ref('users/'+inviterId).update({coins:curC+100});
      }
      await db.ref('users/'+inviterId+'/referralEarned').transaction(function(c){ return (Number(c)||0)+100; });
      await db.ref('users/'+inviterId+'/referralCount').transaction(function(c){ return (Number(c)||0)+1; });
      var entry = {referrerId:String(inviterId), referredId:String(buyer.id), name:buyer.name||'User', paid:true, rewardPaid:true, status:'paid', amount:100, ts:Date.now()};
      await db.ref('referrals/'+inviterId+'/'+buyer.id).set(entry);
      await db.ref('referralBonuses/'+inviterId+'/'+buyer.id).set(entry);
      await db.ref('users/'+buyer.id+'/referralPaid').set(true);
      await db.ref('users/'+buyer.id+'/referredBy').set(String(refCode));
      buyer.referralPaid = true;
      saveMyProfileSafe(buyer);
      // No local +100. Firebase listener updates inviter coins. Do NOT add locally.
      if(typeof showToast==='function') showToast('🎁 +100 referral bonus paid');
      return {ok:true, inviterId:inviterId};
    }catch(e){
      // Reward failed after lock -> release lock so Admin / retry can pay again
      try{ await db.ref('referralPaid/'+buyer.id).remove(); }catch(_){}
      console.log('referral pay failed, lock released', e);
      return {ok:false, reason:'reward-failed'};
    }
  }catch(e){ console.log('referral pay',e); return {ok:false, reason:'error'}; }
}

// Call after deposit approved, or on app load after login - no-ops if no purchase / already paid
async function checkAndPayReferral(){
  var me = getMyProfileSafe(); if(!me) return;
  return await payReferralOnFirstPurchase(me);
}

window.payReferralOnFirstPurchase = payReferralOnFirstPurchase;
window.recordReferralOnSignup = recordReferralOnSignup;
window.renderReferralBox = renderReferralBox;
window.copyReferralCode = copyReferralCode;
window.copyReferralLink = copyReferralLink;
window.shareReferralLink = shareReferralLink;
window.checkAndPayReferral = checkAndPayReferral;
window.hasApprovedFirstRecharge = hasApprovedFirstRecharge;
window.PatanishaReferral = { payReferralOnFirstPurchase: payReferralOnFirstPurchase, recordReferralOnSignup: recordReferralOnSignup, renderReferralBox: renderReferralBox, checkAndPayReferral: checkAndPayReferral };
document.addEventListener('DOMContentLoaded', function(){ try{ renderReferralBox(); }catch(e){} });
