import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  if (!match) return res.status(401).json({ error: 'Not logged in' });

  const user = await kv.get(`session:${match[1]}`);
  
  // SECURITY: Only the Owner can broadcast
  if (user.id !== '1547664191228346439') {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message required' });

  // Get all unique webhooks
  const webhooks = await kv.smembers('webhooks:all');
  if (!webhooks || webhooks.length === 0) return res.status(400).json({ error: 'No webhooks connected yet.' });

  let successCount = 0;
  for (const url of webhooks) {
    try {
      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: message })
      });
      successCount++;
    } catch (e) {
      console.error(`Failed to send to ${url}`);
    }
  }

  res.status(200).json({ success: true, sent: successCount });
}
