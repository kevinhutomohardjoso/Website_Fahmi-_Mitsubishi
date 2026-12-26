import { supabase } from './supabase';

const SESSION_KEY = 'katalog_session_id';
const SOURCE_KEY = 'katalog_source';

function getSessionId() {
  try {
    let sid = sessionStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now()).slice(0, 64);
      sessionStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return null;
  }
}

export function captureSourceFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const src = params.get('src');
    if (src) {
      const clean = src.trim().slice(0, 30);
      sessionStorage.setItem(SOURCE_KEY, clean);
      return clean;
    }
    return sessionStorage.getItem(SOURCE_KEY) || null;
  } catch {
    return null;
  }
}

/**
 * Catat aktivitas pengunjung ke tabel events (Tahap 1).
 * @param {'page_view'|'car_view'|'wa_click'|'form_open'|'form_submit'} type
 * @param {string|null} carId
 */
export async function trackEvent(type, carId = null) {
  if (!supabase) return;
  try {
    const session_id = getSessionId();
    const source = captureSourceFromUrl();
    await supabase.from('events').insert({
      type,
      car_id: carId || null,
      session_id,
      source,
    });
  } catch {
    // Abaikan error analitik agar tidak mengganggu alur pengguna
  }
}
