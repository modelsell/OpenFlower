export default {
  host: process.env.MAILER_HOST || 'smtpdm.aliyun.com',
  port: Number(process.env.MAILER_PORT || '80'),
  auth: { user: process.env.MAILER_USER, pass: process.env.MAILER_PASS },
  disableFileAccess: true,
  disableUrlAccess: true,
};
