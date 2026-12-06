// ── ISIAN TAMBAHAN ──
// Pengajuan sesi tambahan oleh guru pada satu tanggal (semua sesi boleh dipilih,
// di jenis hari apa pun: libur, cuti, keterangan, tidak terjadwal).
// Baru dihitung setelah admin menyetujui; saat disetujui, app.js menulis
// field `_tambahan` ke dokumen kehadiran (att_<uid>/<dateKey>).
//
// Firestore: collection 'tambahan', doc id = "<uid>_YYYY-MM-DD"
//   { uid, userName, dateKey, sessions:[..], catatan, status:'pending'|'approved'|'rejected',
//     requestedAt, processedAt }

import {
  fs, doc, setDoc, deleteDoc, collection, getDocs, query, where, documentId
} from "./firebase.js";

// cache[uid][dateKey] = entry
let cache = {};

const tmbDocId = (uid, dateKey) => `${uid}_${dateKey}`;

export async function loadTambahanMonth(uid, y, m){
  const mk = `${y}-${String(m + 1).padStart(2, '0')}`;
  const snap = await getDocs(query(
    collection(fs, 'tambahan'),
    where(documentId(), '>=', `${uid}_${mk}-01`),
    where(documentId(), '<=', `${uid}_${mk}-32`)
  ));
  cache[uid] = cache[uid] || {};
  Object.keys(cache[uid]).forEach(k => { if (k.startsWith(mk + '-')) delete cache[uid][k]; });
  snap.forEach(d => { const e = d.data(); cache[uid][e.dateKey] = e; });
}

export function getTambahan(uid, dateKey){
  return (cache[uid] && cache[uid][dateKey]) || null;
}

export async function saveTambahan(entry){
  await setDoc(doc(fs, 'tambahan', tmbDocId(entry.uid, entry.dateKey)), entry);
  (cache[entry.uid] = cache[entry.uid] || {})[entry.dateKey] = entry;
}

export async function deleteTambahan(uid, dateKey){
  await deleteDoc(doc(fs, 'tambahan', tmbDocId(uid, dateKey)));
  if (cache[uid]) delete cache[uid][dateKey];
}

export async function loadPendingTambahan(){
  const snap = await getDocs(query(collection(fs, 'tambahan'), where('status', '==', 'pending')));
  return snap.docs.map(d => d.data()).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

export function resetTambahanCache(){ cache = {}; }
