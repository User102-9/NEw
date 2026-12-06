import { kv } from '@vercel/kv';
import crypto from 'crypto';

export default async function handler(req, res) {
  const action = req.query.action;

  if (action === 'generate') {
    const cookies = req.headers.cookie || '';
    const match = cookies.match(/session=([^;]+)/);
    if (!match) return res.status(401).json({ error: 'Not logged in' });
    const user = await kv.get(`session:${match[1]}`);
    if (!user) return res.status(401).json({ error: 'Session expired' });
    
    // Generate a secure random 24-character token
    const token = crypto.randomBytes(12).toString('hex');
    await kv.set(`recovery:${token}`, user);
    await kv.set(`user_token:${user.id}`, token);
    return res.status(200).json({ token });
  }

  if (action === 'login') {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token required' });
    const user = await kv.get(`recovery:${token}`);
    if (!user) return res.status(401).json({ error: 'Invalid token' });
    
    const sessionId = crypto.randomUUID();
    await kv.set(`session:${sessionId}`, user, { ex: 60 * 60 * 24 * 30 });
    res.setHeader('Set-Cookie', `session=${sessionId}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000`);
    return res.status(200).json({ success: true });
  }

  if (action === 'me') {
    const cookies = req.headers.cookie || '';
    const match = cookies.match(/session=([^;]+)/);
    if (!match) return res.status(401).json({ error: 'Not logged in' });
    const user = await kv.get(`session:${match[1]}`);
    if (!user) return res.status(401).json({ error: 'Session expired' });
    const token = await kv.get(`user_token:${user.id}`);
    return res.status(200).json({ token: token || null });
  }

  res.status(400).json({ error: 'Invalid action' });
}
