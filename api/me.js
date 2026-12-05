import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  // Read the secure cookie
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  
  if (!match) return res.status(401).json({ error: 'Not logged in' });

  const sessionId = match[1];
  
  // Get user from database
  const user = await kv.get(`session:${sessionId}`);
  if (!user) return res.status(401).json({ error: 'Session expired' });

  // Return user to frontend
  res.status(200).json(user);
}
