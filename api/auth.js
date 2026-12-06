import { kv } from '@vercel/kv';
import crypto from 'crypto';

export default async function handler(req, res) {
  const action = req.query.action;
  const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
  const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET;
  const protocol = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const redirectUri = `${protocol}://${host}/api/auth?action=callback`;

  // 1. LOGIN REDIRECT
  if (action === 'login') {
    const url = `https://discord.com/api/oauth2/authorize?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=identify`;
    return res.redirect(url);
  }

  // 2. CALLBACK
  if (action === 'callback') {
    const { code } = req.query;
    if (!code) return res.redirect('/');
    try {
      const response = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, grant_type: 'authorization_code', code, redirect_uri: redirectUri })
      });
      const data = await response.json();
      if (!data.access_token) return res.redirect('/?error=auth_failed');
      
      const userRes = await fetch('https://discord.com/api/users/@me', { headers: { Authorization: `Bearer ${data.access_token}` } });
      const userData = await userRes.json();
      
      const sessionId = crypto.randomUUID();
      await kv.set(`session:${sessionId}`, userData, { ex: 60 * 60 * 24 * 30 });
      
      res.setHeader('Set-Cookie', `session=${sessionId}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000`);
      res.redirect('/');
    } catch (e) { res.redirect('/?error=server'); }
    return;
  }

  // GET USER FROM COOKIE
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  let user = null;
  if (match) {
    user = await kv.get(`session:${match[1]}`);
  }

  // 3. LOGOUT
  if (action === 'logout') {
    if (match) await kv.del(`session:${match[1]}`);
    res.setHeader('Set-Cookie', 'session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict');
    return res.redirect('/');
  }

  // REQUIRE LOGIN FOR REMAINING ACTIONS
  if (!user) return res.status(401).json({ error: 'Not logged in' });
  const isOwner = user.id === '1547664191228346439';

  // 4. GET ME
  if (action === 'me') return res.status(200).json(user);

  // 5. GET ROLE
  if (action === 'role' && req.method === 'GET') {
    const { userId } = req.query;
    const role = await kv.get(`role:${userId}`) || 'user';
    return res.status(200).json({ role });
  }

  // 6. SET ROLE (OWNER ONLY)
  if (action === 'role' && req.method === 'POST') {
    if (!isOwner) return res.status(403).json({ error: 'Unauthorized' });
    const { targetId, role } = req.body;
    await kv.set(`role:${targetId}`, role);
    return res.status(200).json({ success: true });
  }

  // 7. BAN USER (OWNER ONLY)
  if (action === 'ban' && req.method === 'POST') {
    if (!isOwner) return res.status(403).json({ error: 'Unauthorized' });
    const { targetId } = req.body;
    await kv.set(`ban:${targetId}`, true);
    return res.status(200).json({ success: true });
  }

  res.status(400).json({ error: 'Invalid action' });
}
