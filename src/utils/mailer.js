const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: 'smtp-relay.brevo.com',
  port: 587,
  secure: false, // true untuk port 465, false untuk port lain
  auth: {
    user: process.env.BREVO_SMTP_USER,
    pass: process.env.BREVO_SMTP_PASS,
  },
});

async function sendOtpEmail(email, otp) {
  const mailOptions = {
    from: '"PropertyHub Admin" <' + process.env.BREVO_SMTP_USER + '>',
    to: email,
    subject: 'Kode OTP Lupa Password - PropertyHub',
    html: `
      <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px; background-color: #f4f4f5; border-radius: 10px;">
        <h2 style="color: #0F172A;">Reset Password</h2>
        <p style="color: #52525b;">Halo, kamu baru saja meminta untuk mereset password. Gunakan kode OTP di bawah ini:</p>
        <h1 style="color: #4F46E5; letter-spacing: 8px; font-size: 36px; background: #fff; display: inline-block; padding: 10px 20px; border-radius: 8px;">${otp}</h1>
        <p style="color: #52525b;">Kode ini hanya berlaku selama 15 menit. Jika kamu tidak merasa meminta reset password, abaikan email ini.</p>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
}

module.exports = { sendOtpEmail };