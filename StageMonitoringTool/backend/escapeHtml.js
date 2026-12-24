// B3.5 Output encoding: show text from users as plain text, never as code.
// Example: <script> becomes &lt;script&gt;
const HTML_CODES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export default function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, (char) => HTML_CODES[char]);
}