import { kv } from '@vercel/kv';
import crypto from 'crypto';

export default async function handler(req, res) {
  const { code } = req.query;
  if (!code) return res.redirect('/');

  const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
  const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET;
  
  try {
    const response = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: "https://fallout-beaming.vercel.app/api/callback"
      })
    });

    const data = await response.json();
    if (!data.access_token) return res.redirect('/?error=auth_failed');

    // Get user info from Discord
    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${data.access_token}` }
    });
    const userData = await userRes.json();

    // Generate a secure session ID
    const sessionId = crypto.randomUUID();
    
    // Save session to Vercel KV database (expires in 30 days)
    await kv.set(`session:${sessionId}`, userData, { ex: 60 * 60 * 24 * 30 });

    // Set HttpOnly Cookie (Hackers cannot read this via JS)
    res.setHeader('Set-Cookie', `session=${sessionId}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000`);
    res.redirect('/');
  } catch (error) {
    res.redirect('/?error=server');
  }
}
