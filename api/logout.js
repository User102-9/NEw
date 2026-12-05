import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  try {
    const cookies = req.headers.cookie || '';
    const match = cookies.match(/session=([^;]+)/);
    if (match) {
      await kv.del(`session:${match[1]}`);
    }
  } catch (e) {
    console.error("Database error:", e);
  }

  res.setHeader('Set-Cookie', [
    'session=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict',
    'session=; Path=/api; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict'
  ]);

  res.setHeader('Clear-Site-Data', '"cache", "cookies", "storage"');
  res.redirect(302, '/');
}
