// Admin page: verify bKash TrxIDs and unlock Pro. Admins can NOT read anyone's expenses
// (the server only lets each user read their own expenses).
import { initStore, isDemo } from './store.js';
import { PRO_PRICE, BKASH_NUMBER } from './config.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const root = () => $('#root');
let store, pays = [], filter = 'pending', unsub = null, tab = 'pay', fbs = [], fbFilter = 'all', unsubFb = null;

function toast(m) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = m; $('#toast-layer').appendChild(el); setTimeout(() => el.remove(), 2400); }
const when = ms => new Date(ms).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

async function boot() {
  store = await initStore();
  store.onAuth(u => {
    unsub?.(); unsub = null; unsubFb?.(); unsubFb = null;
    if (!u) return showLogin();
    if (!store.isAdmin()) return root().innerHTML = `<div class="content" style="padding-top:40px"><div class="card"><b>⛔ এই অ্যাকাউন্টটি অ্যাডমিন না</b><p class="small muted">${esc(u.email)}</p><p class="small muted">Supabase SQL Editor-এ চালাও: <code>insert into public.admins(email) values ('${esc(u.email)}');</code> তারপর আবার লগইন করো।</p><button class="btn soft" id="out">লগআউট</button></div></div>`, $('#out').onclick = () => store.signOut();
    showPanel(u);
  });
}

function showLogin(msg = '') {
  root().innerHTML = `<div class="content" style="padding-top:40px"><h2>অ্যাডমিন</h2><p class="muted">পেমেন্ট যাচাই, Pro চালু আর মতামত</p>
    <form class="card form" id="f"><label>ইমেইল<input name="e" type="email" required></label><label>পাসওয়ার্ড<input name="p" type="password" required></label>
    <p class="err">${esc(msg)}</p><button class="btn primary big">লগইন</button></form>
    ${isDemo ? '<p class="demo-note">ডেমো মোড: অ্যাপে যে ডেমো অ্যাকাউন্ট খুলেছ সেটা দিয়েই ঢোকো।</p>' : ''}<a class="link" href="./">← অ্যাপে ফেরো</a></div>`;
  $('#f').onsubmit = async e => { e.preventDefault(); try { await store.signIn(e.target.e.value, e.target.p.value); } catch (er) { showLogin('লগইন হয়নি: ' + (er.code || er.message)); } };
}

function showPanel(u) {
  unsub = store.listenAllPayments(ps => { pays = ps; render(u); });
  unsubFb = store.listenFeedback(fs => { fbs = fs; render(u); });
  render(u);
}
const tabs = () => { const nf = fbs.filter(f => !f.seen).length, np = pays.filter(p => p.status === 'pending').length;
  return `<div class="filters tabs">${[['pay', '💳 পেমেন্ট', np], ['fb', '💬 মতামত', nf]].map(([k, l, n]) => `<button class="chip ${tab === k ? 'on' : ''}" data-tab="${k}">${l}${n ? `<span class="count">${n}</span>` : ''}</button>`).join('')}</div>`; };
function renderFb(u) {
  const K = { bug: '🐞 সমস্যা', idea: '💡 ফিচার', note: '💬 মতামত' };
  const list = fbs.filter(f => fbFilter === 'all' || (fbFilter === 'new' ? !f.seen : f.kind === fbFilter));
  root().innerHTML = `<header class="top"><h2 class="grow">অ্যাডমিন</h2><a class="ib" href="./">✕</a></header><div class="content">${tabs()}
    <div class="filters">${[['all', 'সব'], ['new', '🔵 নতুন'], ['bug', K.bug], ['idea', K.idea], ['note', K.note]].map(([k, l]) => `<button class="chip sm ${fbFilter === k ? 'on' : ''}" data-ff="${k}">${l}</button>`).join('')}</div>
    ${list.length ? list.map(f => `<div class="card fb ${f.seen ? 'seen' : ''}"><div class="ptop"><b>${K[f.kind] || f.kind}</b><span class="small muted">${when(f.createdAt)}</span></div>
      <p class="fb-text">${esc(f.message)}</p>
      <div class="small muted">${f.email ? `<a href="mailto:${esc(f.email)}">${esc(f.email)}</a>` : f.contact ? (/@/.test(f.contact) ? `<a href="mailto:${esc(f.contact)}">${esc(f.contact)}</a>` : `<a href="tel:${esc(f.contact)}">${esc(f.contact)}</a>`) : 'যোগাযোগ দেয়নি'} · v${esc(f.ver || '?')} · ${esc(f.device || '')} · ${esc(f.lang || '')}</div>
      <div class="row gap"><button class="btn soft grow" data-seen="${esc(f.id)}" data-s="${f.seen ? '0' : '1'}">${f.seen ? '↩ নতুন করো' : '✓ দেখেছি'}</button><button class="btn soft grow danger-t" data-del="${esc(f.id)}">🗑 মুছে ফেলো</button></div></div>`).join('') : '<div class="empty">কোনো মতামত নেই</div>'}
    <button class="btn soft wide" id="out">লগআউট (${esc(u.email)})</button></div>`;
  wireTabs(u);
  root().querySelectorAll('[data-ff]').forEach(b => b.onclick = () => { fbFilter = b.dataset.ff; render(u); });
  root().querySelectorAll('[data-seen]').forEach(b => b.onclick = async () => { try { await store.setFeedbackSeen(b.dataset.seen, b.dataset.s === '1'); } catch (e) { toast('হয়নি: ' + (e.code || e.message)); } });
  root().querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!confirm('মতামতটা মুছে ফেলবে?')) return; try { await store.deleteFeedback(b.dataset.del); toast('মুছে ফেলা হয়েছে'); } catch (e) { toast('হয়নি: ' + (e.code || e.message)); } });
  $('#out').onclick = () => store.signOut();
}
function wireTabs(u) { root().querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(u); }); }
function render(u) {
  if (tab === 'fb') return renderFb(u);
  const counts = { pending: 0, approved: 0, rejected: 0 };
  pays.forEach(p => counts[p.status] = (counts[p.status] || 0) + 1);
  const list = pays.filter(p => filter === 'all' || p.status === filter);
  root().innerHTML = `<header class="top"><h2 class="grow">অ্যাডমিন</h2><a class="ib" href="./">✕</a></header><div class="content">${tabs()}<p class="small muted">bKash: ${esc(BKASH_NUMBER)} · দাম ৳${PRO_PRICE}</p>
    <div class="card small">🔒 এখানে শুধু পেমেন্টের তথ্য দেখা যায়।</div>
    <div class="card small">✅ approve করার আগে bKash অ্যাপের Statement-এ TrxID আর ৳${PRO_PRICE} মিলিয়ে নাও।</div>
    <div class="filters">${['pending', 'approved', 'rejected', 'all'].map(f => `<button class="chip ${filter === f ? 'on' : ''}" data-f="${f}">${{ pending: '⏳ অপেক্ষায়', approved: '✅ অনুমোদিত', rejected: '❌ বাতিল', all: 'সব' }[f]}${counts[f] ? `<span class="count">${counts[f]}</span>` : ''}</button>`).join('')}</div>
    ${list.length ? list.map(p => `<div class="card pay"><div class="ptop"><code>${esc(p.trxId)}</code><span class="st ${p.status}">${p.status}</span></div>
      <div class="small muted">${esc(p.email)} · ৳${p.amount}${p.sender ? ` · শেষ ৪: ${esc(p.sender)}` : ''}</div><div class="small muted">${when(p.createdAt)}</div>
      ${p.status === 'pending' ? `<div class="row gap"><button class="btn primary grow" data-ok="${esc(p.trxId)}">✅ Approve</button><button class="btn soft grow" data-no="${esc(p.trxId)}">❌ Reject</button></div>` : ''}
      <button class="chip sm" data-cp="${esc(p.trxId)}" style="justify-self:start">📋 TrxID কপি</button></div>`).join('') : '<div class="empty">কিছু নেই 🎉</div>'}
    <div class="sec-h"><h3>ম্যানুয়ালি Pro দাও</h3></div>
    <form class="card row gap" id="g"><input id="ge" type="email" placeholder="user@email.com" required class="grow"><button class="btn primary">দাও</button></form>
    <button class="btn soft wide" id="out">লগআউট (${esc(u.email)})</button></div>`;
  wireTabs(u);
  root().querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; render(u); });
  root().querySelectorAll('[data-ok]').forEach(b => b.onclick = async () => { b.disabled = true; try { await store.approve(pays.find(p => p.trxId === b.dataset.ok)); toast('Pro চালু হয়েছে ✓'); } catch (e) { toast('হয়নি: ' + (e.code || e.message)); b.disabled = false; } });
  root().querySelectorAll('[data-no]').forEach(b => b.onclick = async () => { try { await store.reject(pays.find(p => p.trxId === b.dataset.no)); } catch (e) { toast('হয়নি: ' + (e.code || e.message)); } });
  root().querySelectorAll('[data-cp]').forEach(b => b.onclick = () => navigator.clipboard?.writeText(b.dataset.cp).then(() => toast('কপি হয়েছে')));
  $('#g').onsubmit = async e => { e.preventDefault(); try { await store.grantProByEmail($('#ge').value); toast('Pro চালু হয়েছে ✓'); $('#ge').value = ''; } catch (er) { toast(er.code === 'admin/no-user' ? 'এই ইমেইলে কেউ নেই' : 'হয়নি'); } };
  $('#out').onclick = () => store.signOut();
}

boot();
