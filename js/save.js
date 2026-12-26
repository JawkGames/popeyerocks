export function read(k, f) {
  try {
    return localStorage.getItem('pr.' + k) ?? f;
  } catch {
    return f;
  }
}
export function save(k, v) {
  try {
    localStorage.setItem('pr.' + k, v);
  } catch {}
}
