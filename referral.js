// ===== referral.js - FIXED - Referral Code + Link + 100 Coins Reward =====
// RULE: Male joins with your code + makes FIRST purchase -> YOU get +100 coins ONCE

function _rdb(){ return window.PatanishaDB || null; }
function _rme(){ return (typeof myProfile!=='undefined' && myProfile) ? myProfile : null; }

// FIX: Save ONLY to correct gender key, NEVER to all 3
function _saveMeFixed(me){
  if(!me) return;
  try{
    var g = String(me.gender||'').toLowerCase();
    if(g.indexOf('female')===0){
      localStorage.setItem('patanisha_myProfile_female', JSON.stringify(me));
    } else {
      localStorage.setItem('patanisha_myProfile_male', JSON.stringify(me));
    }
    localStorage.setItem('patanisha_myProfile', JSON.stringify(me));
  }catch(e){}
}

function getMyReferralCode(){
  let me=_rme(); if(!me) return '';
  if(me.referralCode) return me.referralCode;
  let base = String(me.displayId || me.id || '').replace(/[^A-Za-z0-9]/g,'').toUpperCase();
  if(!base) base = 'PT' + Math.floor(100000 + Math.random()*900000);
  if(!base.startsWith('PT')) base = 'PT' + base;
  me.referralCode = base;
  _saveMeFixed(me);
  let db=_rdb(); if(db) db.ref('referralCodes/'+base).set({userId: me.id, name: me.name||'', ts: Date.now()}).catch(()=>{});
  return base;
}

function getMyReferralLink(){
  let code = getMyReferralCode();
  let origin = window.location.origin;
  let base = origin + window.location.pathname.split('/male/')[0].split('/chat-manager/')[0];
  if(!base.endsWith('/')) base += '/';
  if(window.location.pathname.includes('/Patanisha/') && !base.includes('/Patanisha')) base = origin + '/Patanisha/';
  return base + 'register/index.html?ref=' + code;
}

function renderReferralBox(){
  let box = document.getElementById('referralBox'); if(!box) return;
  let code = getMyReferralCode();
  let link = getMyReferralLink();
  document.getElementById('myReferralCode').textContent = code;
  document.getElementById('myReferralLink').textContent = link;
  let db=_rdb(); let me=_rme(); if(!db||!me) return;
  db.ref('referrals/'+me.id).once('value').then(s=>{
    let total=0, paid=0;
    s.forEach(c=>{ total++; if(c.val() && c.val().rewardPaid) paid++; });
    let el=document.getElementById('myReferralCount'); if(el) el.textContent = total + ' joined';
    let el2=document.getElementById('myReferralEarned'); if(el2) el2.textContent = (paid*100) + ' coins earned';
  }).catch(()=>{});
}

function copyReferralLink(){
  let link = getMyReferralLink();
  if(navigator.clipboard) navigator.clipboard.writeText(link).then(()=>{ if(typeof showToast!=='undefined') showToast('✅ Link copied!'); });
  else { let t=document.createElement('textarea'); t.value=link; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); if(typeof showToast!=='undefined') showToast('✅ Link copied!'); }
}
function copyReferralCode(){
  let code = getMyReferralCode();
  if(navigator.clipboard) navigator.clipboard.writeText(code).then(()=>{ if(typeof showToast!=='undefined') showToast('✅ Code '+code+' copied!'); });
}
async function shareReferralLink(){
  let link = getMyReferralLink();
  let text = 'Join Patanisha with my code '+getMyReferralCode()+' and chat with me! 💬❤️ '+link;
  if(navigator.share){ try{ await navigator.share({title:'Join Patanisha', text:text, url:link}); }catch(e){ copyReferralLink(); } }
  else { copyReferralLink(); }
}

function captureReferralFromURL(){
  try{
    let params = new URLSearchParams(window.location.search);
    let ref = params.get('ref');
    if(ref){
      ref = ref.toUpperCase().trim();
      localStorage.setItem('patanisha_pendingRef', ref);
      let el=document.getElementById('referralCodeInput'); if(el) el.value = ref;
      let hint=document.getElementById('referralHint'); if(hint) hint.textContent = '🎉 Referred by '+ref+' - enter this code to join';
      return ref;
    }
    return localStorage.getItem('patanisha_pendingRef') || '';
  }catch(e){ return ''; }
}

async function saveReferralForNewUser(newUser){
  let db=_rdb(); if(!db||!newUser) return;
  let code = (document.getElementById('referralCodeInput')?.value || localStorage.getItem('patanisha_pendingRef') || '').toUpperCase().trim();
  if(!code) return;
  if(code === newUser.referralCode) return;
  try{
    let snap = await db.ref('referralCodes/'+code).once('value');
    let referrer = snap.val(); if(!referrer || !referrer.userId) return;
    if(referrer.userId === newUser.id) return;
    await db.ref('referredBy/'+newUser.id).set({referrerId: referrer.userId, referrerName: referrer.name||'', code: code, ts: Date.now(), rewardPaid: false});
    await db.ref('referrals/'+referrer.userId+'/'+newUser.id).set({name: newUser.name||'', gender: newUser.gender||'', ts: Date.now(), rewardPaid: false});
    localStorage.removeItem('patanisha_pendingRef');
  }catch(e){}
}

// Alias - male/index.html calls payReferralOnFirstPurchase, referral.js had payReferralRewardIfFirstPurchase
async function payReferralOnFirstPurchase(buyer){ return payReferralRewardIfFirstPurchase(buyer); }

async function payReferralRewardIfFirstPurchase(buyer){
  let db=_rdb(); if(!db||!buyer) return false;
  if(buyer.gender && String(buyer.gender).toLowerCase() !== 'male') return false;
  try{
    let snap = await db.ref('referredBy/'+buyer.id).once('value');
    let info = snap.val(); if(!info || !info.referrerId) return false;
    if(info.rewardPaid) return false;
    let alreadyPaid = localStorage.getItem('patanisha_referralPaid_'+buyer.id) === '1';
    if(alreadyPaid) return false;
    localStorage.setItem('patanisha_referralPaid_'+buyer.id, '1');
    let referrerId = info.referrerId;
    await db.ref('referredBy/'+buyer.id+'/rewardPaid').set(true);
    await db.ref('referrals/'+referrerId+'/'+buyer.id+'/rewardPaid').set(true);
    await db.ref('earnings/'+referrerId).push({amount: 100, reason: 'Referral: '+buyer.name+' made first purchase', ts: Date.now()});
    await db.ref('referralRewards/'+referrerId).push({amount: 100, from: buyer.id, fromName: buyer.name||'', ts: Date.now()});
    return true;
  }catch(e){ return false; }
}

// ===== FIXED AUTO-CLAIM: claim ONCE, remembered in Firebase, not just localStorage =====
let _claimingEarnings = false;
async function loadReferralEarnings(){
  let me=_rme(), db=_rdb(); if(!me||!db||!me.id) return;
  if(_claimingEarnings) return;
  _claimingEarnings = true;
  try{
    let snap = await db.ref('earnings/'+me.id).once('value');
    let total=0; snap.forEach(c=>{ total += (c.val().amount||0); });
    if(total <= 0) return;
    // Check claimed in Firebase FIRST (survives logout / new phone / cleared storage)
    let claimedSnap = await db.ref('earningsClaimed/'+me.id).once('value');
    let claimedFB = Number(claimedSnap.val()||0);
    let claimedLocal = parseInt(localStorage.getItem('patanisha_earnings_claimed_'+me.id)||'0');
    let claimed = Math.max(claimedFB, claimedLocal);
    if(total > claimed){
      let add = total - claimed;
      me.coins = (me.coins||0) + add;
      // Lock claimed in BOTH places so it never re-adds
      localStorage.setItem('patanisha_earnings_claimed_'+me.id, String(total));
      await db.ref('earningsClaimed/'+me.id).set(total);
      // Save new coins to Firebase + correct gender key only
      await db.ref('users/'+me.id).update({coins: Number(me.coins||0)}).catch(()=>{});
      _saveMeFixed(me);
      if(typeof syncTopCoins==='function') syncTopCoins();
      let el=document.getElementById('meCoins'); if(el) el.textContent = me.coins;
      if(add>0 && typeof showToast!=='undefined') showToast('🎉 +'+add+' coins! Referral / Earnings');
    } else {
      // Already claimed, just sync local marker so it never re-adds
      localStorage.setItem('patanisha_earnings_claimed_'+me.id, String(total));
    }
  }catch(e){} finally { _claimingEarnings = false; }
}
try{ loadReferralEarnings(); }catch(e){}
// Check every 30s, not 10s, to avoid race double-add
setInterval(()=>{ try{ loadReferralEarnings(); }catch(e){} }, 30000);

window.getMyReferralCode=getMyReferralCode;
window.getMyReferralLink=getMyReferralLink;
window.renderReferralBox=renderReferralBox;
window.copyReferralLink=copyReferralLink;
window.copyReferralCode=copyReferralCode;
window.shareReferralLink=shareReferralLink;
window.captureReferralFromURL=captureReferralFromURL;
window.saveReferralForNewUser=saveReferralForNewUser;
window.payReferralRewardIfFirstPurchase=payReferralRewardIfFirstPurchase;
window.payReferralOnFirstPurchase=payReferralOnFirstPurchase;
window.loadReferralEarnings=loadReferralEarnings;
