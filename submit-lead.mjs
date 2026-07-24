import nodemailer from 'nodemailer';

const SALES_EMAIL = 'sales@cja-intl.com';
const COMPANY_NAME = 'CJA International s.a.r.l.';

const json = (statusCode, body) => ({
  statusCode,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  },
  body: JSON.stringify(body),
});

const clean = (value, maxLength = 2000) =>
  String(value || '').replace(/\0/g, '').trim().slice(0, maxLength);

const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const escapeHtml = (value) =>
  String(value || '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  })[character]);

const paragraph = (label, value) =>
  `<p><strong>${escapeHtml(label)}:</strong><br>${escapeHtml(value || 'Not provided').replace(/\n/g, '<br>')}</p>`;

const mailLayout = (heading, content) => `
  <div style="font-family:Arial,sans-serif;max-width:680px;color:#17202a;line-height:1.55">
    <h2 style="color:#0f2540;margin-bottom:20px">${escapeHtml(heading)}</h2>
    ${content}
  </div>
`;

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return json(405, {success: false, error: 'Method not allowed'});
  }

  const gmailUser = clean(process.env.GMAIL_USER, 320);
  const gmailAppPassword = clean(process.env.GMAIL_APP_PASSWORD, 100).replace(/\s/g, '');
  const recipient = clean(process.env.LEAD_RECIPIENT || SALES_EMAIL, 320);

  if (!gmailUser || !gmailAppPassword || !recipient) {
    console.error('Gmail environment variables are not configured');
    return json(500, {success: false, error: 'Website email is not configured'});
  }

  let input;
  try {
    input = JSON.parse(event.body || '{}');
  } catch {
    return json(400, {success: false, error: 'Invalid request'});
  }

  const type = clean(input.type, 20);
  const name = clean(input.name, 120);
  const company = clean(input.company, 160);
  const email = clean(input.email, 320).toLowerCase();

  if (!name || !validEmail(email)) {
    return json(400, {success: false, error: 'Please enter a valid name and email'});
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });

  try {
    if (type === 'signup') {
      const firstName = name.split(/\s+/)[0];
      const notificationHtml = mailLayout(
        'New CJA website account request',
        paragraph('Name', name) +
        paragraph('Company', company) +
        paragraph('Email', email)
      );

      const welcomeHtml = mailLayout(
        'Welcome to CJA International',
        `<p>Hi ${escapeHtml(firstName)},</p>
         <p>Thank you for creating an account with ${COMPANY_NAME}.</p>
         <p>For quotes on valves, LED lighting, and MEP or oil-gas materials, reply to this email or contact us on WhatsApp at +961 71 183 244.</p>
         <p>Welcome aboard,<br><strong>${COMPANY_NAME}</strong></p>`
      );

      await transporter.sendMail({
        from: `"CJA Website" <${gmailUser}>`,
        to: recipient,
        replyTo: email,
        subject: `New website signup: ${name}`,
        text: `New CJA website account request\n\nName: ${name}\nCompany: ${company || 'Not provided'}\nEmail: ${email}`,
        html: notificationHtml,
      });

      await transporter.sendMail({
        from: `"${COMPANY_NAME}" <${gmailUser}>`,
        to: email,
        replyTo: recipient,
        subject: 'Welcome to CJA International',
        text: `Hi ${firstName},\n\nThank you for creating an account with ${COMPANY_NAME}.\n\nFor quotes, reply to this email or contact us on WhatsApp at +961 71 183 244.\n\nWelcome aboard,\n${COMPANY_NAME}`,
        html: welcomeHtml,
      });
    } else if (type === 'contact') {
      const phone = clean(input.phone, 80);
      const interest = clean(input.interest, 160);
      const message = clean(input.message, 5000);

      if (!message) {
        return json(400, {success: false, error: 'Please enter a message'});
      }

      const inquiryHtml = mailLayout(
        'New CJA website inquiry',
        paragraph('Name', name) +
        paragraph('Company', company) +
        paragraph('Email', email) +
        paragraph('Phone', phone) +
        paragraph('Interested in', interest) +
        paragraph('Message', message)
      );

      const confirmationHtml = mailLayout(
        'We received your message',
        `<p>Hi ${escapeHtml(name.split(/\s+/)[0])},</p>
         <p>Thank you for contacting ${COMPANY_NAME}. We received your inquiry and will reply shortly with pricing and lead times.</p>
         ${paragraph('Your message', message)}
         <p>Regards,<br><strong>${COMPANY_NAME}</strong><br>sales@cja-intl.com<br>+961 71 183 244</p>`
      );

      await transporter.sendMail({
        from: `"CJA Website" <${gmailUser}>`,
        to: recipient,
        replyTo: email,
        subject: `Website inquiry: ${interest || 'General inquiry'} — ${name}`,
        text: `New CJA website inquiry\n\nName: ${name}\nCompany: ${company || 'Not provided'}\nEmail: ${email}\nPhone: ${phone || 'Not provided'}\nInterested in: ${interest || 'General inquiry'}\n\nMessage:\n${message}`,
        html: inquiryHtml,
      });

      await transporter.sendMail({
        from: `"${COMPANY_NAME}" <${gmailUser}>`,
        to: email,
        replyTo: recipient,
        subject: 'We received your message — CJA International',
        text: `Hi ${name.split(/\s+/)[0]},\n\nThank you for contacting ${COMPANY_NAME}. We received your inquiry and will reply shortly.\n\nYour message:\n${message}\n\nRegards,\n${COMPANY_NAME}\nsales@cja-intl.com\n+961 71 183 244`,
        html: confirmationHtml,
      });
    } else {
      return json(400, {success: false, error: 'Invalid request type'});
    }

    return json(200, {success: true});
  } catch (error) {
    console.error('Gmail delivery failed', error);
    return json(502, {success: false, error: 'Unable to send email right now'});
  }
};
