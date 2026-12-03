import nodemailer from 'nodemailer';

export function createNotifier(smtp) {
  if (!smtp) return null;
  const { from, to, ...connection } = smtp;
  const transporter = nodemailer.createTransport({
    ...connection,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 8000,
  });

  return async ({ name, email, message }) => {
    const result = await transporter.sendMail({
      from,
      to,
      replyTo: { name, address: email },
      subject: 'New portfolio contact message',
      text: `From: ${name} <${email}>\n\n${message}`,
      signal: AbortSignal.timeout(12000),
      disableFileAccess: true,
      disableUrlAccess: true,
    });
    if (!result.accepted?.length) throw new Error('SMTP did not accept the message.');
  };
}
