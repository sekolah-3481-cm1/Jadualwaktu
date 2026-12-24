// Simpanan dalam pelayar. Tiada data dihantar ke mana-mana pelayan.
import { bersihkan, keadaanKosong } from './logik.js';

const KUNCI = 'loceng.v1';
const KUNCI_SANDARAN = 'loceng.sandaran';

export function muat() {
  let mentah = null;
  try { mentah = localStorage.getItem(KUNCI); } catch { /* storan disekat */ }
  if (!mentah) return { k: keadaanKosong(), rosak: false };
  try {
    return { k: bersihkan(JSON.parse(mentah)), rosak: false };
  } catch {
    // Jangan buang data yang gagal dibaca; simpan salinannya sebelum mula semula.
    try { localStorage.setItem(KUNCI + '.rosak', mentah); } catch { /* storan penuh */ }
    return { k: keadaanKosong(), rosak: true };
  }
}

export function tulis(k) {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(k));
    return true;
  } catch {
    return false;
  }
}

export function apabilaTabLainBerubah(fn) {
  addEventListener('storage', e => { if (e.key === KUNCI) fn(); });
}

export function tarikhSandaran(baharu) {
  try {
    if (baharu) localStorage.setItem(KUNCI_SANDARAN, baharu);
    return localStorage.getItem(KUNCI_SANDARAN);
  } catch {
    return null;
  }
}
