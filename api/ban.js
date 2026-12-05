import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  // 1. Read the cookie to verify who is making the request
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  
  if (!match) return res.status(401).json({ error: 'Not logged in' });

  const sessionId = match[1];
  const user = await kv.get(`session:${sessionId}`);

  // 2. Check if the user is the Owner
  if (user.id !== '1547664191228346439') {
    return res.status(403).json({ error: "Unauthorized. You are not the Owner." });
  }

  // 3. Process the ban
  const { targetId } = req.body;
  
  // Save to Vercel KV so they stay banned
  await kv.set(`ban:${targetId}`, true);
  
  // Delete their session so they are instantly logged out
  // (Note: For a real app, you'd loop through active sessions to find their sessionId and delete it)
  
  res.status(200).json({ success: true, message: `User ${targetId} has been banned.` });
}
