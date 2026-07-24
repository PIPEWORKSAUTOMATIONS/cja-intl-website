# CJA International — Netlify deployment

This package uses the same form-delivery architecture as Pipeworks:

- The website posts to `/api/lead`.
- Netlify routes that request to `netlify/functions/submit-lead.mjs`.
- Nodemailer sends through Gmail using a Google App Password stored securely in Netlify.

## What the email workflow does

- Signup: sends a notification to CJA and a welcome email to the visitor.
- Contact form: sends the full inquiry to CJA and a confirmation to the visitor.
- Customer passwords are never sent to the function or included in email.

## 1. Create the Google App Password

While signed into the Google account that sends mail:

1. Enable **2-Step Verification**.
2. Open **Google Account → Security → App passwords**.
3. Create an app password named `CJA Website`.
4. Copy the generated 16-character password.

Do not place this password in `index.html`, GitHub, or any committed file.

## 2. Deploy through Netlify

1. Put this folder in a GitHub repository.
2. In Netlify, choose **Add new site → Import an existing project**.
3. Select the GitHub repository.
4. Netlify will read `netlify.toml`; no build command is needed.
5. Deploy the site.

## 3. Add secure environment variables

In Netlify, open **Site configuration → Environment variables** and add:

- `GMAIL_USER` = the Gmail or Google Workspace sender address
- `GMAIL_APP_PASSWORD` = the 16-character Google App Password
- `LEAD_RECIPIENT` = `sales@cja-intl.com`

After saving the variables, trigger a fresh deployment.

## 4. Test

Submit the contact form using an email address you can access. Confirm:

1. `sales@cja-intl.com` receives the inquiry.
2. The visitor receives the confirmation.
3. Netlify **Functions** logs show a successful `submit-lead` invocation.

GitHub Pages alone cannot execute the serverless function. The repository must be deployed through Netlify.
