async function sendOtpEmail(email, otp) {
  const apiKey = process.env.BREVO_API_KEY;

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender: {
        name: 'PropertyHub Admin',
        email: process.env.BREVO_SMTP_USER, // Gmail yang kamu verifikasi di Brevo
      },
      to: [{ email: email }],
      subject: 'Kode OTP Lupa Password - PropertyHub',
      htmlContent: `
        <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px; background-color: #f4f4f5; border-radius: 10px;">
          <h2 style="color: #0F172A;">Reset Password</h2>
          <p style="color: #52525b;">Halo, kamu baru saja meminta untuk mereset password. Gunakan kode OTP di bawah ini:</p>
          <h1 style="color: #4F46E5; letter-spacing: 8px; font-size: 36px; background: #fff; display: inline-block; padding: 10px 20px; border-radius: 8px;">${otp}</h1>
          <p style="color: #52525b;">Kode ini hanya berlaku selama 15 menit. Jika kamu tidak merasa meminta reset password, abaikan email ini.</p>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Brevo API Error: ${JSON.stringify(errorData)}`);
  }
}

module.exports = { sendOtpEmail };