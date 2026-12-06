import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  if (!match) return res.status(401).json({ error: 'Not logged in' });

  const user = await kv.get(`session:${match[1]}`);
  if (!user) return res.status(401).json({ error: 'Session expired' });

  const { webhookUrl } = req.body;
  if (!webhookUrl || !webhookUrl.startsWith('https://discord.com/api/webhooks/')) {
    return res.status(400).json({ error: 'Invalid Discord Webhook URL' });
  }

  await kv.set(`webhook:${user.id}`, webhookUrl);
  await kv.sadd('webhooks:all', webhookUrl); // Add to a master list for broadcasting

  res.status(200).json({ success: true });
}
