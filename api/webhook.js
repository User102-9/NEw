import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  const action = req.query.action;
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  if (!match) return res.status(401).json({ error: 'Not logged in' });
  const user = await kv.get(`session:${match[1]}`);
  if (!user) return res.status(401).json({ error: 'Session expired' });

  if (action === 'status') {
    const webhookUrl = await kv.get(`webhook:${user.id}`);
    return res.status(200).json({ hasWebhook: !!webhookUrl, url: webhookUrl || '' });
  }

  if (action === 'save') {
    const { webhookUrl } = req.body;
    if (!webhookUrl || !webhookUrl.startsWith('https://discord.com/api/webhooks/')) return res.status(400).json({ error: 'Invalid URL' });
    await kv.set(`webhook:${user.id}`, webhookUrl);
    await kv.sadd('webhooks:all', webhookUrl);
    return res.status(200).json({ success: true });
  }

  if (action === 'broadcast') {
    if (user.id !== '1547664191228346439') return res.status(403).json({ error: 'Unauthorized' });
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });
    const webhooks = await kv.smembers('webhooks:all');
    if (!webhooks || webhooks.length === 0) return res.status(400).json({ error: 'No webhooks connected' });
    let successCount = 0;
    for (const url of webhooks) {
      try {
        await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: message }) });
        successCount++;
      } catch (e) {}
    }
    return res.status(200).json({ success: true, sent: successCount });
  }

  res.status(400).json({ error: 'Invalid action' });
}
