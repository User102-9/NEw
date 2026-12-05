import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  // 1. Get the session ID from the cookie
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);

  if (match) {
    const sessionId = match[1];
    // 2. Delete the session from the Vercel Database
    await kv.del(`session:${sessionId}`);
  }

  // 3. Tell the browser to destroy the cookie (Max-Age=0 deletes it)
  res.setHeader('Set-Cookie', 'session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0');
  
  // 4. Redirect back to the landing page
  res.redirect('/');
}
