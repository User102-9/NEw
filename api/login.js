export default function handler(_req, res) {
  return res.redirect(302, '/api/auth?action=login');
}
