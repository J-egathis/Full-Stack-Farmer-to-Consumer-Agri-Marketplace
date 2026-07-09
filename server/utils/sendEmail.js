const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;

  // Fallback to logging in console if credentials are empty or default placeholder
  if (!emailUser || emailUser.includes('your_email') || !emailPass) {
    console.log('--------------------------------------------------');
    console.log(`[EMAIL SEND SIMULATION] To: ${options.email}`);
    console.log(`Subject: ${options.subject}`);
    console.log(`Message:\n${options.message}`);
    console.log('--------------------------------------------------');
    return { success: true, simulated: true };
  }

  const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: emailUser,
      pass: emailPass,
    },
  });

  const mailOptions = {
    from: process.env.EMAIL_FROM || 'FarmDirect <noreply@farmdirect.com>',
    to: options.email,
    subject: options.subject,
    text: options.message,
    html: options.html || undefined,
  };

  const info = await transporter.sendMail(mailOptions);
  console.log(`Email sent: ${info.messageId}`);
  return info;
};

module.exports = sendEmail;
