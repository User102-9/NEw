import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  try {
    const cookies = req.headers.cookie || '';
    const match = cookies.match(/session=([^;]+)/);
    if (match) await kv.del(`session:${match[1]}`);
  } catch (e) { console.error(e); }

  res.setHeader('Set-Cookie', 'session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict');
  res.redirect('/');
}
