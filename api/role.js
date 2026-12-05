import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  if (!match) return res.status(401).json({ error: 'Not logged in' });

  const currentUser = await kv.get(`session:${match[1]}`);
  if (!currentUser) return res.status(401).json({ error: 'Session expired' });

  // GET: Fetch a user's role
  if (req.method === 'GET') {
    const { userId } = req.query;
    const role = await kv.get(`role:${userId}`) || 'user';
    return res.status(200).json({ role });
  }

  // POST: Owner updates a user's role
  if (req.method === 'POST') {
    // Backend verification: Only the Owner ID can do this
    if (currentUser.id !== '1547664191228346439') {
      return res.status(403).json({ error: 'Only the Owner can change roles.' });
    }
    
    const { targetId, role } = req.body;
    if (!['admin', 'vip', 'user'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    await kv.set(`role:${targetId}`, role);
    return res.status(200).json({ success: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
