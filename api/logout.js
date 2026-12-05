import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  if (match) await kv.del(`session:${match[1]}`);
  res.setHeader('Set-Cookie', 'session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
  res.redirect('/');
}
