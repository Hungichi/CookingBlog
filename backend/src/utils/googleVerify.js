const { OAuth2Client } = require('google-auth-library');

const client = new OAuth2Client();

// Xác minh ID token do Google cấp; ném lỗi nếu sai chữ ký, hết hạn hoặc sai Client ID
async function verifyGoogleCredential(credential) {
  const ticket = await client.verifyIdToken({
    idToken: credential,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  const p = ticket.getPayload();
  return {
    googleId: p.sub,
    email: p.email,
    emailVerified: p.email_verified === true,
    firstName: p.given_name || '',
    lastName: p.family_name || '',
    picture: p.picture || '',
  };
}

module.exports = { verifyGoogleCredential };