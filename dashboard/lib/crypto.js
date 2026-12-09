// Secret storage: AES-256-GCM. Key comes from DASH_SECRET env var or a 0600 key file in data/.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const DATA = process.env.DASH_DATA || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA, { recursive: true });

function key() {
  if (process.env.DASH_SECRET) return crypto.createHash('sha256').update(process.env.DASH_SECRET).digest();
  const f = path.join(DATA, 'secret.key');
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  return Buffer.from(fs.readFileSync(f, 'utf8').trim(), 'hex');
}
const KEY = key();

function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const enc = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return 'v1:' + [iv, c.getAuthTag(), enc].map(b => b.toString('base64')).join(':');
}
function decrypt(blob) {
  if (!blob || !blob.startsWith('v1:')) return '';
  const [iv, tag, enc] = blob.slice(3).split(':').map(s => Buffer.from(s, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', KEY, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
}
function hashPassword(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(pw, salt, 64).toString('hex') };
}
function verifyPassword(pw, salt, hash) {
  const h = crypto.scryptSync(pw, salt, 64);
  const b = Buffer.from(hash, 'hex');
  return h.length === b.length && crypto.timingSafeEqual(h, b);
}
module.exports = { encrypt, decrypt, hashPassword, verifyPassword, DATA };
