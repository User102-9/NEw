import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  try {
    const cookies = req.headers.cookie || '';
    const match = cookies.match(/session=([^;]+)/);
    if (!match) return res.status(401).json({ error: 'Not logged in' });

    const user = await kv.get(`session:${match[1]}`);
    if (!user) return res.status(401).json({ error: 'Session expired' });

    let messages = await kv.lrange('chat:messages', 0, 49);
    messages = messages.map(m => typeof m === 'string' ? JSON.parse(m) : m).reverse();

    res.status(200).json(messages);
  } catch (error) {
    console.error("Chat Messages Error:", error);
    res.status(500).json({ error: "Database error" });
  }
}
