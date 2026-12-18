import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';
import { VerificationUseStatusEnum } from './../../common/constants/status.constant';
import { UserService } from './../user/user.service';
import { VerifyCodeDto } from './dto/verifyCode.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, MoreThan, Repository } from 'typeorm';
import { VerifycationEntity } from './verifycation.entity';
import { UserEntity } from './../user/user.entity';
import { VerificationEnum } from './../../common/constants/verification.constant';
import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { createRandomCode } from '@/common/utils';
import { UserStatusEnum } from '@/common/constants/user.constant';
import { RedisCacheService } from '../redisCache/redisCache.service';
import * as crypto from 'crypto';
import * as Core from '@alicloud/pop-core';
import axios from 'axios';
import * as querystring from 'querystring';
import { generateYidunNonce, genYidunSignature, parseYidunResponse } from './yidunSms.util';

@Injectable()
export class VerificationService {
  constructor(
    @InjectRepository(VerifycationEntity)
    private readonly verifycationEntity: Repository<VerifycationEntity>,
    private readonly globalConfigService: GlobalConfigService,
    private readonly redisCacheService: RedisCacheService,
  ) {}

  // TODO Transaction failed and cannot be rolled back
  async createVerification(user: UserEntity, type: VerificationEnum, expir = 30 * 60): Promise<VerifycationEntity> {
    const historyVerify = await this.verifycationEntity.findOne({ where: { userId: user.id, type }, order: { createdAt: 'DESC' } });
    // 限制一分钟内不得重新发送
    if (historyVerify && historyVerify.createdAt.getTime() + 1 * 60 * 1000 > Date.now()) {
      const diffS = Math.ceil((historyVerify.createdAt.getTime() + 1 * 60 * 1000 - Date.now()) / 1000);
      throw new HttpException(`${diffS}S内不得重新发送`, HttpStatus.BAD_REQUEST);
    }
    const code = crypto.randomInt(10000000, 100000000);
    const expiresAt = new Date(Date.now() + expir * 1000);
    const { id, email } = user;
    const verifycation = { userId: id, type, code, expiresAt, email };
    return await this.verifycationEntity.save(verifycation);
  }

  async bindEmailBrowser(req: import('express').Request, id: number, ttl: number, passwordHash: string, version: number, registering: boolean) {
    const handle = crypto.randomBytes(32).toString('hex');
    await this.redisCacheService.getClient().set(`email-proof:${handle}`, JSON.stringify({ id, passwordHash, version, registering }), { EX: ttl });
    req.res.cookie(`openflower_email_${id}`, handle, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth/activateAccount', maxAge: ttl * 1000,
    });
  }

  async completeLocalEmail(params: VerifyCodeDto, req: import('express').Request) {
    const id = Number(params.id);
    const cookieName = `openflower_email_${id}`;
    const handle = String(req.headers.cookie || '').split(';').map(c => c.trim()).find(c => c.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    if (!/^[a-f0-9]{64}$/.test(handle || '')) throw new HttpException('请在发起验证的浏览器打开链接', HttpStatus.BAD_REQUEST);
    const key = `email-proof:${handle}`;
    const saved = await this.redisCacheService.getClient().get(key);
    const proof = typeof saved === 'string' ? JSON.parse(saved) : null;
    if (proof?.id !== id) throw new HttpException('验证链接已失效', HttpStatus.BAD_REQUEST);
    const account = await this.verifycationEntity.manager.transaction(async manager => {
      const v = await this.verifyCode(params, VerificationEnum.Registration, manager);
      const repo = manager.getRepository(UserEntity);
      const registering = proof.registering === true;
      if (typeof proof.passwordHash !== 'string' || typeof proof.registering !== 'boolean') throw new HttpException('请重新申请验证', HttpStatus.BAD_REQUEST);
      const result = await repo.update({
        id: v.userId, email: v.email, sessionVersion: proof.version, status: registering ? UserStatusEnum.PENDING : UserStatusEnum.ACTIVE,
      }, { emailVerifiedAt: new Date(), password: proof.passwordHash, status: UserStatusEnum.ACTIVE, resetDigest: null, resetExpiresAt: null, sessionVersion: () => 'sessionVersion + 1' });
      if (result.affected !== 1) throw new HttpException('账号状态已改变，请重新验证', HttpStatus.CONFLICT);
      return { account: await repo.findOneByOrFail({ id: v.userId }), registering };
    });
    await this.redisCacheService.getClient().del(key);
    req.res.clearCookie(cookieName, { path: '/api/auth/activateAccount' });
    return account;
  }

  async verifyCode({ code, id }: VerifyCodeDto, type: VerificationEnum, manager?: EntityManager): Promise<VerifycationEntity> {
    const repo = manager ? manager.getRepository(VerifycationEntity) : this.verifycationEntity;
    const v: VerifycationEntity = await repo.findOne({ where: { id, type }, order: { createdAt: 'DESC' } });
    if (!v) {
      throw new HttpException('验证码不存在', HttpStatus.BAD_REQUEST);
    }
    if (v.used === VerificationUseStatusEnum.USED) {
      throw new HttpException('当前验证码已被使用！', HttpStatus.BAD_REQUEST);
    }
    if (Number(v.code) !== Number(code)) {
      throw new HttpException('验证码错误', HttpStatus.BAD_REQUEST);
    }
    if (v.expiresAt < new Date()) {
      throw new HttpException('验证码已过期', HttpStatus.BAD_REQUEST);
    }
    const result = await repo.update({ id: v.id, type, code: v.code, used: VerificationUseStatusEnum.UNUSED, expiresAt: MoreThan(new Date()) }, { used: VerificationUseStatusEnum.USED });
    if (result.affected !== 1) throw new HttpException('验证链接已失效', HttpStatus.BAD_REQUEST);
    return v;
  }

  /* 图形验证码校验 */
  async verifyCaptcha(body) {
    const { captchaId, captchaCode } = body;
    const nameSpace = await this.globalConfigService.getNamespace();
    const key = `${nameSpace}:CAPTCHA:${captchaId}`;
    const code = await this.redisCacheService.get({ key });
    await this.redisCacheService.del({ key });
    if (!code) {
      throw new HttpException('图形验证码已过期、请重新输入!', HttpStatus.BAD_REQUEST);
    }
    if (!code || code !== captchaCode) {
      throw new HttpException('图形验证码错误、请检查填写!', HttpStatus.BAD_REQUEST);
    }
  }

  async sendPhoneCode(messageInfo) {
    const { accessKeyId, accessKeySecret, SignName, TemplateCode } = await this.globalConfigService.getPhoneVerifyConfig();
    const { phone, code } = messageInfo;
    if (!phone || !code) {
      throw new HttpException('确实必要参数错误！', HttpStatus.BAD_REQUEST);
    }
    const client = new Core({ accessKeyId, accessKeySecret, endpoint: 'https://dysmsapi.aliyuncs.com', apiVersion: '2017-05-25' });
    const params = { PhoneNumbers: phone, SignName, TemplateCode, TemplateParam: JSON.stringify({ code }) };
    const requestOption = { method: 'POST', formatParams: false };
    try {
      const response: any = await client.request('SendSms', params, requestOption);
      Logger.log(
        `阿里云短信响应 phone:${this.maskPhone(phone)} Code:${response?.Code || ''} Message:${response?.Message || ''} BizId:${
          response?.BizId || ''
        } RequestId:${response?.RequestId || ''}`,
        'VerificationService',
      );
      if (response.Code === 'OK') {
        return true;
      } else {
        throw new HttpException(response.Message || '验证码发送失败！', HttpStatus.BAD_REQUEST);
      }
    } catch (error) {
      const aliError = error?.data || error;
      Logger.error(
        `阿里云短信发送失败 phone:${this.maskPhone(phone)} Code:${aliError?.Code || ''} Message:${aliError?.Message || aliError?.message || ''} RequestId:${
          aliError?.RequestId || ''
        }`,
        'VerificationService',
      );
      throw new HttpException(error?.data?.Message || '验证码发送失败！', HttpStatus.BAD_REQUEST);
    }
  }

  private maskPhone(phone: string) {
    if (!phone || phone.length < 7) return phone || '';
    return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
  }

  async sendYidunPhoneCode(messageInfo) {
    const { secretId, secretKey, businessId, templateId, apiUrl } = await this.globalConfigService.getYidunSmsConfig();
    const { phone, code } = messageInfo;
    if (!phone || !code) {
      throw new HttpException('确实必要参数错误！', HttpStatus.BAD_REQUEST);
    }

    const params: Record<string, string> = {
      secretId,
      businessId,
      version: 'v2',
      timestamp: String(Date.now()),
      nonce: generateYidunNonce(),
      mobile: phone,
      params: `code=${code}`,
      templateId,
      needUp: 'true',
    };
    params.signature = genYidunSignature(secretKey, params);

    try {
      const response = await axios.post(apiUrl, querystring.stringify(params), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      const result = parseYidunResponse(response.data);
      Logger.log(
        `网易易盾短信响应 phone:${this.maskPhone(phone)} code:${result?.code || ''} msg:${result?.msg || result?.message || ''} requestId:${
          result?.data?.requestId || result?.requestId || ''
        }`,
        'VerificationService',
      );
      if (Number(result?.code) === 200) {
        return true;
      }
      throw new HttpException(result?.msg || result?.message || '验证码发送失败！', HttpStatus.BAD_REQUEST);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      const result = parseYidunResponse(error?.response?.data);
      Logger.error(
        `网易易盾短信发送失败 phone:${this.maskPhone(phone)} code:${result?.code || ''} msg:${result?.msg || result?.message || error?.message || ''} requestId:${
          result?.data?.requestId || result?.requestId || ''
        }`,
        'VerificationService',
      );
      throw new HttpException(result?.msg || result?.message || '验证码发送失败！', HttpStatus.BAD_REQUEST);
    }
  }

  async sendSMS(messageInfo) {
    try {
      const { smsBaoPassword: password, smsBaoUser: user } = await this.globalConfigService.getConfigs(['smsBaoUser', 'smsBaoPassword']);
      const { phone, code } = messageInfo;
      const md5 = crypto.createHash('md5');
      const pass = md5.update(password).digest('hex');
      const content = `您的验证码为 ${code} ，该验证码5分钟内有效，请勿泄露于他人。`;
      const contentQuery = querystring.stringify({ u: user, p: pass, m: phone, c: content });
      const url = `https://api.smsbao.com/sms?${contentQuery}`;
      const response = await axios.get(url);
      const result = response.data;
      if (result == 0) {
        return true;
      } else {
        const statuses = {
          '0': '短信发送成功',
          '-1': '参数不全',
          '-2': '服务器空间不支持',
          '30': '密码错误',
          '40': '账户不存在',
          '41': '余额不足',
          '42': '账户已过期',
          '43': 'IP地址限制',
          '50': '内容含有敏感字',
        };
        throw new HttpException(statuses[result] || '验证码发送失败！', HttpStatus.BAD_REQUEST);
      }
    } catch (error) {
      console.log(error);
      throw new HttpException(error?.data || '验证码发送失败！', HttpStatus.BAD_REQUEST);
    }
  }
}
