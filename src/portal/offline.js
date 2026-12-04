// Tiny IndexedDB key-value store: lets the inbox open and read recent mail with no connection,
// and holds replies written offline until the device is back online.
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open("instracta-mail", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("kv");
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
export async function idbGet(k) {
  try { const db = await open(); return await new Promise((ok) => { const q = db.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(undefined); }); } catch { return undefined; }
}
export async function idbSet(k, v) {
  try { const db = await open(); await new Promise((ok) => { const t = db.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = ok; t.onerror = ok; }); } catch {}
}
export async function idbClear() {
  try { const db = await open(); await new Promise((ok) => { const t = db.transaction("kv", "readwrite"); t.objectStore("kv").clear(); t.oncomplete = ok; t.onerror = ok; }); } catch {}
}
