import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { inline } from '@css-inline/css-inline';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { compile } from 'handlebars';
import { createTransport } from 'nodemailer';
import mailer from '../../config/mailer';

@Injectable()
export class MailerService {
  private readonly transport = createTransport(mailer);
  private readonly registerTemplate = compile(
    readFileSync(resolve('templates/mail/register.hbs'), 'utf8'), { strict: true },
  );

  async sendRegistrationProof(message: { to: string; subject: string; context: Record<string, unknown> }): Promise<void> {
    try {
      const html = inline(this.registerTemplate(message.context), { loadRemoteStylesheets: false });
      await this.transport.sendMail({ from: process.env.MAILER_FROM || mailer.auth.user, to: message.to, subject: message.subject, html });
    } catch {
      throw new HttpException('邮件发送失败！', HttpStatus.BAD_REQUEST);
    }
  }
}
