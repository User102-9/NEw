import { kv } from '@vercel/kv';
import crypto from 'crypto';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  if (!match) return res.status(401).json({ error: 'Not logged in' });
  const user = await kv.get(`session:${match[1]}`);
  if (!user) return res.status(401).json({ error: 'Session expired' });

  const token = crypto.randomBytes(12).toString('hex');
  await kv.set(`recovery:${token}`, user);
  await kv.set(`user_token:${user.id}`, token);

  res.status(200).json({ token });
}
