export default async function handler(req, res) {
  const { code } = req.query;
  const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
  const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET; // Kept safe on the server!

  if (!code) return res.redirect('/');

  try {
    const response = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: "https://fallout-beaming.vercel.app/api/callback" // MUST MATCH DISCORD PORTAL
      })
    });

    const data = await response.json();
    
    // If successful, redirect back to your frontend with the access token
    if (data.access_token) {
      res.redirect(`/?token=${data.access_token}`);
    } else {
      res.redirect('/?error=auth_failed');
    }
  } catch (error) {
    res.redirect('/?error=server_error');
  }
}
