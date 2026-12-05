import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  try {
    const cookies = req.headers.cookie || '';
    const match = cookies.match(/session=([^;]+)/);
    if (match) {
      await kv.del(`session:${match[1]}`);
    }
  } catch (e) {
    console.error("KV Error:", e);
  }

  // This is the ultimate cookie killer. 
  // It sets the expiration to 1970 and max-age to 0.
  res.setHeader('Set-Cookie', 'session=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict');
  
  // Force a redirect back to the landing page
  res.redirect('/');
}
