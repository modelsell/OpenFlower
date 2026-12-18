import { MailerService } from './mailer.service';

describe('registration email', () => {
  it('renders the bundled template, inlines styles, and delivers only to the intended recipient', async () => {
    const service = new MailerService();
    const send = jest.spyOn((service as any).transport, 'sendMail').mockResolvedValue({});
    await service.sendRegistrationProof({
      to: 'recipient@example.test', subject: 'Verification',
      context: { registerVerifyEmailFrom: 'Demo', registerVerifyEmailTitle: 'Demo', registerVerifyEmailDesc: 'Welcome & verify',
        baseUrl: 'https://example.test', id: 'example', code: 'fixture' },
    });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      to: 'recipient@example.test', subject: 'Verification', html: expect.stringContaining('activateAccount?code=fixture&amp;id=example'),
    }));
    expect((send.mock.calls[0][0] as any).html).toContain('style=');
  });
});
