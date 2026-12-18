const ESCAPE_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
const ESCAPE_RE = /[&<>"']/g;

export function escapeHtml(str) {
  if (typeof str !== "string") return str;
  return str.replace(ESCAPE_RE, (ch) => ESCAPE_MAP[ch]);
}
