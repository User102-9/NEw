import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).send('Method Not Allowed');

  // Verify user is logged in
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  if (!match) return res.status(401).json({ error: 'Not logged in' });

  const user = await kv.get(`session:${match[1]}`);
  if (!user) return res.status(401).json({ error: 'Session expired' });

  // Get the last 50 messages from the database
  let messages = await kv.lrange('chat:messages', 0, 49);
  
  // KV stores newest first, so we reverse it to show oldest first
  messages = messages.map(m => typeof m === 'string' ? JSON.parse(m) : m).reverse();

  res.status(200).json(messages);
}
