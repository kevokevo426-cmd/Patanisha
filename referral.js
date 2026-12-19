// ===== referral.js v1016 - FULL CLEAN WORKING FILE =====
// +100 ONLY ONCE, ONLY AFTER APPROVED FIRST RECHARGE, ONLY TO ONE INVITER
// v1016 fixes ChatGPT remaining:
// 1) Never delete lock after balance moved - no duplicate on retry
// 2) Balance via TRANSACTION, never read-then-update - no overwrite
// 3) ONE record keyed by BUYER - referralByBuyer/<buyerId> - first inviter wins
// 4) Approved check = userId == buyer + status == approved + Admin is trusted event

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

// ---- REGISTER: ONE record keyed by BUYER, first wins ----
// referralByBuyer/<buyerId> is the ONLY truth for who invited this buyer.
async function recordReferralOnSignup(newUser){
  try{
    if(!newUser || !newUser.id) return false;
    var refCode = String(newUser.referredBy || newUser.referrerCode || newUser.ref || '').trim();
    if(!refCode) return false;
    if(refCode===String(newUser.displayId||newUser.id)) return false;
    var db = getDBSafe(); if(!db) return false;
    var inviterId = null;
    var snap = await db.ref('users').orderByChild('displayId').equalTo(refCode).once('value');
    if(snap.exists()){ snap.forEach(function(c){ if(!inviterId) inviterId = c.key; }); }
    if(!inviterId){
      var s2 = await db.ref('users/'+refCode).once('value');
      if(s2.exists()) inviterId = s2.key;
    }
    if(!inviterId) return false;
    if(String(inviterId)===String(newUser.id)) return false;
    // FIX 3: Single key = buyer. Transaction = first wins, second aborts.
    var created = false;
    await db.ref('referralByBuyer/'+newUser.id).transaction(function(cur){
      if(cur) return;
      created = true;
      return {referrerId:String(inviterId), referredId:String(newUser.id), name:newUser.name||'User', paid:false, rewardPaid:false, status:'pending_purchase', ts:Date.now(), createdAt:Date.now()};
    });
    if(!created) return false;
    // Mirror for Admin list only - after buyer-key wins. If this fails, buyer-key is still truth.
    try{ await db.ref('referrals/'+inviterId+'/'+newUser.id).set({referrerId:String(inviterId), referredId:String(newUser.id), name:newUser.name||'User', paid:false, rewardPaid:false, status:'pending_purchase', ts:Date.now()}); }catch(e){}
    try{
      var meSnap = await db.ref('users/'+newUser.id+'/referredBy').once('value');
      if(!meSnap.val()) await db.ref('users/'+newUser.id).update({referredBy:String(inviterId), referrerId:String(inviterId)});
    }catch(e){}
    return true;
  }catch(e){ console.log('recordReferral',e); return false; }
}

// ---- CHECK: buyer has APPROVED deposit with userId == buyer ----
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

// ---- THE ONLY PLACE +100 IS GIVEN ----
async function payReferralOnFirstPurchase(buyer){
  var balanceDone = false;
  try{
    if(!buyer) buyer = getMyProfileSafe();
    if(!buyer || !buyer.id) return {ok:false, reason:'no-buyer'};
    var db = getDBSafe(); if(!db) return {ok:false, reason:'no-db'};

    // 1) MUST have approved first recharge
    var hasPaid = await hasApprovedFirstRecharge(buyer.id);
    if(!hasPaid && buyer.displayId) hasPaid = await hasApprovedFirstRecharge(buyer.displayId);
    if(!hasPaid) return {ok:false, reason:'no-approved-recharge'};

    // 2) Authoritative inviter = referralByBuyer/<buyerId> - ONE record only
    var buyerRecSnap = await db.ref('referralByBuyer/'+buyer.id).once('value');
    var buyerRec = buyerRecSnap ? buyerRecSnap.val()||null : null;
    var refCode = buyer.referredBy || buyer.referrerCode || buyer.ref || '';
    var inviterId = buyerRec ? String(buyerRec.referrerId||'') : '';
    var inviterVal = null;

    // If buyer record missing (old users), build it ONCE via transaction - first wins
    if(!inviterId){
      if(!refCode) return {ok:false, reason:'no-inviter'};
      if(String(refCode)===String(buyer.displayId||buyer.id)) return {ok:false, reason:'self'};
      var snap = await db.ref('users').orderByChild('displayId').equalTo(String(refCode)).once('value');
      if(snap.exists()){ snap.forEach(function(c){ if(!inviterId){ inviterId=c.key; inviterVal=c.val()||{}; } }); }
      if(!inviterId){
        var s2 = await db.ref('users/'+refCode).once('value');
        if(s2.exists()){ inviterId=s2.key; inviterVal=s2.val()||{}; }
      }
      if(!inviterId) return {ok:false, reason:'no-inviter'};
      if(String(inviterId)===String(buyer.id)) return {ok:false, reason:'self'};
      var made = false;
      await db.ref('referralByBuyer/'+buyer.id).transaction(function(cur){
        if(cur) return;
        made = true;
        return {referrerId:String(inviterId), referredId:String(buyer.id), name:buyer.name||'User', paid:false, rewardPaid:false, status:'pending_purchase', ts:Date.now()};
      });
      if(!made){
        var again = await db.ref('referralByBuyer/'+buyer.id).once('value');
        if(again && again.val()) inviterId = String(again.val().referrerId||'');
      }
    }
    if(!inviterId) return {ok:false, reason:'no-inviter'};
    if(String(inviterId)===String(buyer.id)) return {ok:false, reason:'self'};

    // Already paid? Check buyer record + lock - truth only in Firebase, no local flag
    if(buyerRec && (buyerRec.paid===true || buyerRec.rewardPaid===true)) return {ok:false, reason:'already-paid'};
    var pSnap = await db.ref('referralPaid/'+buyer.id).once('value');
    if(pSnap.exists()) return {ok:false, reason:'already-paid'};

    // Load inviter fresh for gender only - balance comes from TRANSACTION, not this read
    if(!inviterVal){
      try{ var iv = await db.ref('users/'+inviterId).once('value'); inviterVal = iv ? iv.val()||{} : {}; }catch(e){ inviterVal = {}; }
    }
    var isFemale = inviterVal && String(inviterVal.gender||'').toLowerCase().indexOf('female')===0;

    // Payment lock - transaction
    var lock = await db.ref('referralPaid/'+buyer.id).transaction(function(cur){
      if(cur) return;
      return {inviterId:inviterId, ts:Date.now()};
    });
    if(!lock || !lock.committed) return {ok:false, reason:'already-paid'};

    try{
      // FIX 2: Balance via TRANSACTION on the user node - Firebase adds +100 to CURRENT value.
      // No read-then-update, so chat earnings in same second are NOT overwritten.
      if(isFemale){
        // Female: earnings IS balance. Keep earnings == coins, both = old earnings + 100, atomically.
        await db.ref('users/'+inviterId).transaction(function(cur){
          if(!cur) return;
          var base = Number(cur.earnings!=null ? cur.earnings : (cur.coins||0));
          var next = base + 100;
          cur.earnings = next;
          cur.coins = next;
          return cur;
        });
      } else {
        await db.ref('users/'+inviterId+'/coins').transaction(function(cur){
          return (Number(cur)||0) + 100;
        });
      }
      // FIX 1: Balance moved - mark done. From here, NEVER delete the lock.
      balanceDone = true;

      await db.ref('users/'+inviterId+'/referralEarned').transaction(function(c){ return (Number(c)||0)+100; });
      await db.ref('users/'+inviterId+'/referralCount').transaction(function(c){ return (Number(c)||0)+1; });
      var entry = {referrerId:String(inviterId), referredId:String(buyer.id), name:buyer.name||'User', paid:true, rewardPaid:true, status:'paid', amount:100, ts:Date.now(), paidAt:Date.now()};
      await db.ref('referralByBuyer/'+buyer.id).update({paid:true, rewardPaid:true, status:'paid', paidAt:Date.now()});
      await db.ref('referrals/'+inviterId+'/'+buyer.id).set(entry);
      await db.ref('referralBonuses/'+inviterId+'/'+buyer.id).set(entry);
      await db.ref('users/'+buyer.id+'/referralPaid').set(true);
      await db.ref('users/'+buyer.id+'/referredBy').set(String(buyerRec ? (buyerRec.referrerId||inviterId) : refCode));
      buyer.referralPaid = true;
      saveMyProfileSafe(buyer);
      if(typeof showToast==='function') showToast('🎁 +100 referral bonus paid');
      return {ok:true, inviterId:inviterId};
    }catch(e){
      // FIX 1: Only release lock if balance did NOT move yet.
      // If balance moved, keep lock - Admin can see referralByBuyer paid? No, mark it paid instead.
      if(!balanceDone){
        try{ await db.ref('referralPaid/'+buyer.id).remove(); }catch(_){}
      } else {
        // Balance moved but later step failed - do NOT delete lock, mark buyer record paid so it never re-pays.
        try{ await db.ref('referralByBuyer/'+buyer.id).update({paid:true, rewardPaid:true, status:'paid', paidAt:Date.now(), note:'balance-paid-stats-retry'}); }catch(_){}
      }
      console.log('referral pay failed', e);
      return {ok:false, reason:'reward-failed'};
    }
  }catch(e){
    // Outer catch: if balance already moved, do NOT release lock (balanceDone guards it)
    if(!balanceDone){
      try{
        var db2 = getDBSafe();
        if(db2 && buyer && buyer.id) await db2.ref('referralPaid/'+buyer.id).remove();
      }catch(_){}
    }
    console.log('referral pay',e); return {ok:false, reason:'error'};
  }
}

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
