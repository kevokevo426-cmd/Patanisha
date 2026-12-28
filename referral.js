// ===== referral.js v1017 - FULL CLEAN =====
// RULE: Female/Male invites MALE -> Male buys (approved deposit) -> +100 to INVITER, ONCE
// Female buyer never triggers. Female inviter gets earnings+coins via MAX(). Male inviter gets coins.
// ONE lock only: referralPaid/<buyerKey>. Admin + App use SAME lock. Never delete after balance moves.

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
    var meNow = getMyProfileSafe();
    // FIX: never overwrite MY profile with someone else's buyer object
    if(meNow && String(meNow.id)!==String(p.id) && String(meNow.displayId||'')!==String(p.displayId||'')) return;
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
// FIX #6: Canonical ID = Firebase key. PT code == displayId == referralCode == key in live data.
// Resolve ANY code form -> Firebase key.
async function resolveUserKeyByCode(db, code){
  if(!code) return null; code=String(code).trim(); if(!code) return null;
  var snap = await db.ref('users').once('value'); var found=null;
  if(snap) snap.forEach(function(c){
    var v=c.val()||{};
    var ids=[String(c.key),String(v.id||''),String(v.displayId||''),String(v.userId||''),String(v.referralCode||''),String(v.myReferralCode||''),String(v.code||'')];
    if(ids.indexOf(code)!==-1 && !found) found=c.key;
  });
  return found;
}
function allIdsOf(userObj, fbKey){
  if(!userObj) return [];
  return [String(fbKey||''),String(userObj.id||''),String(userObj.displayId||''),String(userObj.userId||''),String(userObj.referralCode||''),String(userObj.myReferralCode||'')].filter(Boolean);
}
function copyTextSafe(text){
  try{
    if(navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(function(){ return copyTextFallback(text); });
  }catch(e){ return copyTextFallback(text); }
}
function copyTextFallback(text){
  try{
    var ta=document.createElement('textarea'); ta.value=text; ta.style.position='fixed'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); return Promise.resolve();
  }catch(e){ return Promise.reject(e); }
}
function renderReferralBox(){
  var me = getMyProfileSafe(); if(!me) return;
  var code = me.referralCode || me.displayId || me.id || 'PT000000';
  var el1=document.getElementById('myReferralCode'); if(el1) el1.textContent=code;
  var el2=document.getElementById('myReferralLink'); if(el2) el2.textContent=location.origin + '/register/index.html?ref=' + code;
  var el3=document.getElementById('myReferralEarned'); if(el3) el3.textContent=(me.referralEarned||0)+' coins earned';
  var el4=document.getElementById('myReferralCount'); if(el4) el4.textContent=(me.referralCount||0)+' joined';
}
function copyReferralCode(){
  var me=getMyProfileSafe(); if(!me) return;
  copyTextSafe(me.referralCode||me.displayId||me.id).then(function(){ if(typeof showToast==='function') showToast('✅ Code copied'); }).catch(function(){ if(typeof showToast==='function') showToast('Copy failed — long-press to copy'); });
}
function copyReferralLink(){
  var me=getMyProfileSafe(); if(!me) return;
  var link=location.origin+'/register/index.html?ref='+(me.referralCode||me.displayId||me.id);
  copyTextSafe(link).then(function(){ if(typeof showToast==='function') showToast('✅ Link copied'); }).catch(function(){ if(typeof showToast==='function') showToast('Copy failed — long-press to copy'); });
}
function shareReferralLink(){
  var me=getMyProfileSafe(); if(!me) return;
  var link=location.origin+'/register/index.html?ref='+(me.referralCode||me.displayId||me.id);
  if(navigator.share){ navigator.share({title:'Patanisha',text:'Join Patanisha with my code',url:link}).catch(function(){ copyReferralLink(); }); }
  else copyReferralLink();
}

// FIX: record returns {ok, reason} — never fails silently
async function recordReferralOnSignup(newUser){
  try{
    if(!newUser || !newUser.id) return {ok:false, reason:'no-user'};
    var refCode=String(newUser.referredBy||newUser.referrerCode||newUser.ref||'').trim();
    if(!refCode) return {ok:false, reason:'no-ref-code'};
    var buyerKey=String(newUser._fbKey||newUser.id);
    if(refCode===String(newUser.displayId||newUser.id)) return {ok:false, reason:'self'};
    var db=getDBSafe(); if(!db) return {ok:false, reason:'no-db'};
    // FIX: lookup by referralCode + displayId + id + key — not displayId only
    var inviterKey=await resolveUserKeyByCode(db, refCode);
    if(!inviterKey) { console.log('recordReferral: inviter not found for code', refCode); return {ok:false, reason:'inviter-not-found', refCode:refCode}; }
    if(String(inviterKey)===String(buyerKey)) return {ok:false, reason:'self'};
    var created=false;
    await db.ref('referralByBuyer/'+buyerKey).transaction(function(cur){
      if(cur) return; created=true;
      return {referrerId:String(inviterKey), referredId:String(buyerKey), name:newUser.name||'User', paid:false, rewardPaid:false, status:'pending_purchase', ts:Date.now(), createdAt:Date.now()};
    });
    if(!created) return {ok:false, reason:'already-exists'};
    try{ await db.ref('referrals/'+inviterKey+'/'+buyerKey).set({referrerId:String(inviterKey), referredId:String(buyerKey), name:newUser.name||'User', paid:false, rewardPaid:false, status:'pending_purchase', ts:Date.now()}); }catch(e){}
    try{ await db.ref('users/'+buyerKey).update({referredBy:String(inviterKey), referrerId:String(inviterKey), referrerCode:String(inviterKey)}); }catch(e){}
    return {ok:true, inviterId:inviterKey};
  }catch(e){ console.log('recordReferral',e); return {ok:false, reason:'error', error:String(e&&e.message||e)}; }
}

// FIX #5 + #2: FIRST approved deposit only, ANY id form, earliest createdAt wins
async function hasApprovedFirstRecharge(buyerObj, buyerKey){
  var db=getDBSafe(); if(!db) return {ok:false, reason:'no-db'};
  try{
    var snap=await db.ref('deposits').once('value'); var list=[];
    var ids=allIdsOf(buyerObj, buyerKey);
    if(snap) snap.forEach(function(c){
      var v=c.val()||{}; var uid=String(v.userId||v.uid||v.id||v.buyerId||v.buyer||'');
      if(ids.indexOf(uid)!==-1 && String(v.status||'').toLowerCase()==='approved') list.push({key:c.key, ts:Number(v.createdAt||v.ts||v.approvedAt||0), v:v});
    });
    if(!list.length) return {ok:false, reason:'no-approved-recharge'};
    list.sort(function(a,b){ return a.ts-b.ts; });
    return {ok:true, firstDeposit:list[0]};
  }catch(e){ return {ok:false, reason:'error'}; }
}

async function payReferralOnFirstPurchase(buyer){
  var balanceDone=false; var buyerKey=null;
  try{
    if(!buyer) buyer=getMyProfileSafe();
    if(!buyer || !buyer.id) return {ok:false, reason:'no-buyer'};
    var db=getDBSafe(); if(!db) return {ok:false, reason:'no-db'};
    // FIX: buyer MUST be Male. Female never deposits.
    if(String(buyer.gender||'').toLowerCase().indexOf('female')===0) return {ok:false, reason:'buyer-is-female-no-deposit'};
    buyerKey=String(buyer._fbKey||buyer.id);
    // FIX #1: Admin approval is the trusted event. App auto-pay is ONLY a helper.
    // Admin file shows Pay button after approval. This function is called by Admin Pay OR by buyer app after approval.
    // It NEVER trusts localStorage alone — it re-checks Firebase deposit + referralByBuyer + referralPaid lock.
    var first=await hasApprovedFirstRecharge(buyer, buyerKey);
    if(!first.ok) return {ok:false, reason:first.reason};
    var buyerRecSnap=await db.ref('referralByBuyer/'+buyerKey).once('value');
    var buyerRec=buyerRecSnap?buyerRecSnap.val()||null:null;
    var refCode=buyer.referredBy||buyer.referrerCode||buyer.ref||'';
    var inviterKey=buyerRec?String(buyerRec.referrerId||''):''; var inviterVal=null;
    if(!inviterKey){
      if(!refCode) return {ok:false, reason:'no-inviter'};
      if(String(refCode)===String(buyer.displayId||buyer.id)) return {ok:false, reason:'self'};
      inviterKey=await resolveUserKeyByCode(db, refCode);
      if(!inviterKey) return {ok:false, reason:'no-inviter'};
      if(String(inviterKey)===String(buyerKey)) return {ok:false, reason:'self'};
      var made=false;
      await db.ref('referralByBuyer/'+buyerKey).transaction(function(cur){ if(cur) return; made=true; return {referrerId:String(inviterKey), referredId:String(buyerKey), name:buyer.name||'User', paid:false, rewardPaid:false, status:'pending_purchase', ts:Date.now()}; });
      if(!made){ var again=await db.ref('referralByBuyer/'+buyerKey).once('value'); if(again&&again.val()) inviterKey=String(again.val().referrerId||''); }
    }
    if(!inviterKey) return {ok:false, reason:'no-inviter'};
    if(String(inviterKey)===String(buyerKey)) return {ok:false, reason:'self'};
    if(buyerRec && (buyerRec.paid===true||buyerRec.rewardPaid===true)) return {ok:false, reason:'already-paid'};
    // FIX #4: ONE lock only — referralPaid/<buyerKey>, same as Admin. No referralPaidLock.
    var pSnap=await db.ref('referralPaid/'+buyerKey).once('value');
    if(pSnap.exists()) return {ok:false, reason:'already-paid'};
    try{ var iv=await db.ref('users/'+inviterKey).once('value'); inviterVal=iv?iv.val()||{}:{}; }catch(e){ inviterVal={}; }
    var isFemaleInviter=String(inviterVal.gender||'').toLowerCase().indexOf('female')===0;
    var lockRes=await db.ref('referralPaid/'+buyerKey).transaction(function(cur){ if(cur) return; return {inviterId:inviterKey, ts:Date.now()}; });
    if(!lockRes||!lockRes.committed) return {ok:false, reason:'already-paid'};
    try{
      // FIX #3: Check committed BEFORE balanceDone=true — for BOTH male + female
      var balRes=null;
      if(isFemaleInviter){
        balRes=await db.ref('users/'+inviterKey).transaction(function(cur){
          if(!cur) return;
          var base=Math.max(Number(cur.earnings||0),Number(cur.coins||0));
          var next=base+100; cur.earnings=next; cur.coins=next; return cur;
        });
      } else {
        balRes=await db.ref('users/'+inviterKey+'/coins').transaction(function(cur){ return (Number(cur)||0)+100; });
      }
      if(!balRes||!balRes.committed) throw new Error('balance-not-committed');
      balanceDone=true;
      // FIX: stats failure must NOT lose the payment. Mark paid first in buyer record, stats retry via Admin if needed.
      try{ await db.ref('users/'+inviterKey+'/referralEarned').transaction(function(c){ return (Number(c)||0)+100; }); }catch(e){ console.log('referralEarned retry needed', e); }
      try{ await db.ref('users/'+inviterKey+'/referralCount').transaction(function(c){ return (Number(c)||0)+1; }); }catch(e){ console.log('referralCount retry needed', e); }
      try{ await db.ref('users/'+inviterKey+'/referralRewardPaid').set(true); await db.ref('users/'+inviterKey+'/referralRewardPaidAt').set(Date.now()); }catch(e){}
      var entry={referrerId:String(inviterKey), referredId:String(buyerKey), name:buyer.name||'User', paid:true, rewardPaid:true, status:'paid', amount:100, ts:Date.now(), paidAt:Date.now()};
      await db.ref('referralByBuyer/'+buyerKey).update({referrerId:String(inviterKey), paid:true, rewardPaid:true, status:'paid', paidAt:Date.now()});
      await db.ref('referrals/'+inviterKey+'/'+buyerKey).set(entry);
      await db.ref('referralBonuses/'+inviterKey+'/'+buyerKey).set(entry);
      await db.ref('users/'+buyerKey+'/referralPaid').set(true);
      await db.ref('users/'+buyerKey+'/referredBy').set(String(inviterKey));
      // FIX: only save MY profile if buyer IS me
      var meNow=getMyProfileSafe(); if(meNow && String(meNow.id)===String(buyerKey)){ buyer.referralPaid=true; saveMyProfileSafe(buyer); }
      if(typeof showToast==='function') showToast('🎁 +100 referral bonus paid');
      return {ok:true, inviterId:inviterKey};
    }catch(e){
      if(!balanceDone){ try{ await db.ref('referralPaid/'+buyerKey).remove(); }catch(_){} }
      else { try{ await db.ref('referralByBuyer/'+buyerKey).update({paid:true, rewardPaid:true, status:'paid', paidAt:Date.now(), note:'balance-paid-stats-retry'}); }catch(_){} }
      console.log('referral pay failed', e); return {ok:false, reason:'reward-failed'};
    }
  }catch(e){
    if(!balanceDone){ try{ var db2=getDBSafe(); if(db2&&buyerKey) await db2.ref('referralPaid/'+buyerKey).remove(); }catch(_){} }
    console.log('referral pay',e); return {ok:false, reason:'error'};
  }
}
async function checkAndPayReferral(){ var me=getMyProfileSafe(); if(!me) return {ok:false, reason:'no-me'}; return await payReferralOnFirstPurchase(me); }
window.payReferralOnFirstPurchase=payReferralOnFirstPurchase;
window.recordReferralOnSignup=recordReferralOnSignup;
window.renderReferralBox=renderReferralBox;
window.copyReferralCode=copyReferralCode;
window.copyReferralLink=copyReferralLink;
window.shareReferralLink=shareReferralLink;
window.checkAndPayReferral=checkAndPayReferral;
window.hasApprovedFirstRecharge=hasApprovedFirstRecharge;
window.PatanishaReferral={payReferralOnFirstPurchase:payReferralOnFirstPurchase, recordReferralOnSignup:recordReferralOnSignup, renderReferralBox:renderReferralBox, checkAndPayReferral:checkAndPayReferral};
document.addEventListener('DOMContentLoaded', function(){ try{ renderReferralBox(); }catch(e){} });
