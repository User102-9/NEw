import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  if (!match) return res.status(401).json({ error: 'Not logged in' });

  const user = await kv.get(`session:${match[1]}`);
  if (!user) return res.status(401).json({ error: 'Session expired' });

  const webhookUrl = await kv.get(`webhook:${user.id}`);
  res.status(200).json({ hasWebhook: !!webhookUrl, url: webhookUrl || '' });
}
