import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// Signed, expiring download of the Instracta Moodle theme. Links are emailed after the form is
// submitted; the zip itself is never served as a public file.
const FILE = 'instracta-theme-1.5.0.zip';
const secret = () => crypto.createHash('sha256').update(`theme-dl:${process.env.SUPABASE_SERVICE_ROLE_KEY || ''}`).digest();
export const signTheme = (exp) => crypto.createHmac('sha256', secret()).update(String(exp)).digest('hex').slice(0, 32);
export const themeLink = (site, days = 7) => {
  const exp = Math.floor(Date.now() / 1000) + days * 86400;
  return `${site}/api/theme-dl?e=${exp}&s=${signTheme(exp)}`;
};

export default function handler(req, res) {
  const exp = Number(req.query?.e || 0), sig = String(req.query?.s || '');
  const ok = exp && exp > Date.now() / 1000 && sig.length === 32 && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(signTheme(exp)));
  if (!ok) {
    res.statusCode = 410; res.setHeader('Content-Type', 'text/plain');
    return res.end('This download link has expired. Request a new one at https://instracta.com/theme');
  }
  const file = path.join(process.cwd(), 'api', '_files', FILE);
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${FILE}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  fs.createReadStream(file).pipe(res);
}
