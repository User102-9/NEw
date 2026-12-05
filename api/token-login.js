import { kv } from '@vercel/kv';
import crypto from 'crypto';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: 'Token required' });

  const user = await kv.get(`recovery:${token}`);
  if (!user) return res.status(401).json({ error: 'Invalid token' });

  const sessionId = crypto.randomUUID();
  await kv.set(`session:${sessionId}`, user, { ex: 60 * 60 * 24 * 30 });
  res.setHeader('Set-Cookie', `session=${sessionId}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000`);
  res.status(200).json({ success: true });
}
