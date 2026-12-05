import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  try {
    const cookies = req.headers.cookie || '';
    const match = cookies.match(/session=([^;]+)/);
    
    if (match) {
      await kv.del(`session:${match[1]}`);
    }
  } catch (e) {
    console.error("KV Error on logout:", e);
  }

  // Always clear the cookie and redirect, even if KV fails
  res.setHeader('Set-Cookie', 'session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict');
  res.redirect('/');
}
