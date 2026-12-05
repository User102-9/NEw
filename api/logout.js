import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  
  if (match) {
    const sessionId = match[1];
    try {
      // Delete from the database
      await kv.del(`session:${sessionId}`);
    } catch(e) {
      console.error("KV Delete Error:", e);
    }
  }

  // Forcefully expire the cookie
  res.setHeader('Set-Cookie', 'session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict');
  
  // Redirect back to the landing page
  res.redirect('/');
}
