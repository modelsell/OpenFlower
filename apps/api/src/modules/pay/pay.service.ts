import type { Request } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpException, HttpStatus, Injectable, OnModuleInit } from '@nestjs/common';
import * as crypto from 'crypto';
import Stripe = require('stripe');
import axios from 'axios';
import fs from 'fs';
import { OrderEntity } from '../order/order.entity';
import { CramiPackageEntity } from '../crami/cramiPackage.entity';
import { UserBalanceService } from '../userBalance/userBalance.service';
import { GlobalConfigService } from '../globalConfig/globalConfig.service';
import { createRandomNonceStr, importDynamic } from '@/common/utils';
import { UserService } from '../user/user.service';

interface VerifiedPayment {
  platform: string;
  orderId: string;
  transactionId: string;
  merchant: string;
  cents: number;
  currency: string;
  checkoutSessionId?: string;
}

function decimalCents(value: unknown): number {
  const text = String(value ?? '');
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(text)) return NaN;
  const [units, fractional = ''] = text.split('.');
  return Number(units) * 100 + Number(fractional.padEnd(2, '0'));
}

@Injectable()
export class PayService {
  constructor(
    @InjectRepository(CramiPackageEntity)
    private readonly cramiPackageEntity: Repository<CramiPackageEntity>,
    @InjectRepository(OrderEntity)
    private readonly orderEntity: Repository<OrderEntity>,
    private readonly userBalanceService: UserBalanceService,
    private readonly globalConfigService: GlobalConfigService,
    private readonly userService: UserService,
  ) { }

  private WxPay;

  async onModuleInit() {
    const wpay = await importDynamic('wechatpay-node-v3');
    this.WxPay = wpay?.default ? wpay.default : wpay;
  }

  /* 支付通知 */
  async notify(params: Record<string, any>, req?: Request & { rawBody?: Buffer }) {
    if (!params || typeof params !== 'object' || Array.isArray(params)) return 'failed';
    if (params.resource && typeof params.resource === 'object') return this.notifyWeChat(params, req);
    if (params.attach === 'hupi') return this.notifyHupi(params);
    const id = params.out_trade_no;
    if (typeof id !== 'string' || !id || id.length > 64) return 'failed';
    const order = await this.orderEntity.findOne({ where: { orderId: id }, select: { payPlatform: true } });
    if (order?.payPlatform === 'epay') return this.notifyEpay(params);
    if (order?.payPlatform === 'mpay') return this.notifyMpay(params);
    return 'failed';
  }

  private validSignature(params: Record<string, unknown>, signature: unknown, secret: unknown): boolean {
    if (typeof secret !== 'string' || !secret.trim() || typeof signature !== 'string' || !/^[a-f0-9]{32}$/i.test(signature)) return false;
    if (!Object.values(params).every(value => ['string', 'number'].includes(typeof value))) return false;
    const expected = Buffer.from(this.sign(params, secret), 'hex');
    return crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'));
  }

  private async settle(receipt: VerifiedPayment): Promise<boolean> {
    if (typeof receipt.orderId !== 'string' || !receipt.orderId || receipt.orderId.length > 64 ||
        typeof receipt.transactionId !== 'string' || !receipt.transactionId.trim() || receipt.transactionId.length > 150 ||
        !Number.isSafeInteger(receipt.cents) || receipt.cents <= 0) return false;
    return this.orderEntity.manager.transaction(async manager => {
      const order = await manager.findOne(OrderEntity, { where: { orderId: receipt.orderId }, lock: { mode: 'pessimistic_write' } });
      const currency = receipt.platform === 'stripe' ? 'USD' : 'CNY';
      if (!order || order.payPlatform !== receipt.platform || decimalCents(order.total) !== receipt.cents || receipt.currency !== currency ||
          (order.entitlement?.merchant && order.entitlement.merchant !== receipt.merchant) ||
          (receipt.platform === 'stripe' && (order.checkoutSessionId || order.entitlement) && order.checkoutSessionId !== receipt.checkoutSessionId)) return false;
      const tradeId = receipt.platform + ':' + receipt.transactionId;
      if (order.status === 1) return !order.tradeId || order.tradeId === tradeId || order.tradeId === receipt.transactionId;
      if (order.status !== 0) return false;
      // The unique transaction ID and row lock cover duplicate delivery and cross-order reuse.
      await manager.update(OrderEntity, order.id, { tradeId, status: 1, paydAt: new Date() });
      await this.userBalanceService.addBalanceToOrder(order, manager);
      return true;
    });
  }

  /* 分平台支付请求 */
  async pay(userId: number, orderId: string, payType = 'wxpay') {
    // query order
    const order = await this.orderEntity.findOne({ where: { userId, orderId } });
    if (!order) throw new HttpException('订单不存在!', HttpStatus.BAD_REQUEST);
    // query goods
    const goods = await this.cramiPackageEntity.findOne({ where: { id: order.goodsId } });
    if (!goods) throw new HttpException('套餐不存在!', HttpStatus.BAD_REQUEST);
    try {
      if (order.payPlatform == 'wechat') {
        return this.payWeChat(userId, orderId, payType);
      }
      if (order.payPlatform == 'epay') {
        return this.payEpay(userId, orderId, payType);
      }
      if (order.payPlatform == 'mpay') {
        return this.payMpay(userId, orderId, payType);
      }
      if (order.payPlatform == 'hupi') {
        return this.payHupi(userId, orderId, payType);
      }
      if (order.payPlatform == 'stripe') {
        return this.payStripe(userId, orderId);
      }
    } catch (error) {
      throw new HttpException('支付请求失败!', HttpStatus.BAD_REQUEST);
    }
  }

  /* 支付订单状态查询 */
  async query(orderId: string) {
    const order = await this.orderEntity.findOne({ where: { orderId } });
    if (!order) throw new HttpException('订单不存在!', HttpStatus.BAD_REQUEST);
    return order;
  }

  /* 虎皮椒支付通知 */
  async notifyHupi(params: Record<string, any>) {
    const { payHupiAppId, payHupiSecret } = await this.globalConfigService.getConfigs(['payHupiAppId', 'payHupiSecret']);
    const { hash, ...signed } = params;
    if (!payHupiAppId || String(signed.appid) !== String(payHupiAppId) || signed.status !== 'OD' || !this.validSignature(signed, hash, payHupiSecret)) return 'failed';
    return await this.settle({ platform: 'hupi', merchant: String(signed.appid), orderId: signed.trade_order_id, transactionId: signed.transaction_id,
      cents: decimalCents(signed.total_fee), currency: 'CNY' }) ? 'success' : 'failed';
  }

  /* 虎皮椒支付 */
  async payHupi(userId: number, orderId: string, payType = 'wxpay') {
    const order = await this.orderEntity.findOne({ where: { userId, orderId } });
    if (!order) throw new HttpException('订单不存在!', HttpStatus.BAD_REQUEST);
    const goods = await this.cramiPackageEntity.findOne({ where: { id: order.goodsId } });
    if (!goods) throw new HttpException('套餐不存在!', HttpStatus.BAD_REQUEST);
    const { payHupiAppId, payHupiSecret, payHupiNotifyUrl, payHupiReturnUrl, payHupiGatewayUrl } = await this.globalConfigService.getConfigs([
      'payHupiAppId',
      'payHupiSecret',
      'payHupiNotifyUrl',
      'payHupiReturnUrl',
      'payHupiGatewayUrl',
    ]);
    const params = {};
    params['version'] = '1.1';
    params['appid'] = payHupiAppId;
    params['time'] = (Date.now() / 1000).toFixed(0);
    params['nonce_str'] = createRandomNonceStr(32);
    params['trade_order_id'] = orderId;
    params['title'] = goods.name;
    params['total_fee'] = order.total;
    params['notify_url'] = payHupiNotifyUrl;
    params['return_url'] = payHupiReturnUrl;
    params['attach'] = 'hupi';
    params['hash'] = this.sign(params, payHupiSecret);
    const {
      data: { errcode, errmsg, url_qrcode, url },
    } = await axios.post(payHupiGatewayUrl || 'https://api.xunhupay.com/payment/do.html', params);
    if (errcode != 0) throw new HttpException(errmsg, HttpStatus.BAD_REQUEST);
    return { url_qrcode, url };
  }

  /* 虎皮椒商户查询 */
  async queryHupi(orderId: string) {
    const { payHupiAppId, payHupiSecret } = await this.globalConfigService.getConfigs(['payHupiAppId', 'payHupiSecret']);
    const params = {};
    params['version'] = '1.1';
    params['appid'] = payHupiAppId;
    params['time'] = (Date.now() / 1000).toFixed(0);
    params['nonce_str'] = createRandomNonceStr(32);
    params['out_trade_order'] = orderId;
    params['hash'] = this.sign(params, payHupiSecret);
    const {
      data: { errcode, errmsg, data: result },
    } = await axios.post('https://api.xunhupay.com/payment/query.html', params);
    if (errcode != 0) throw new HttpException(errmsg, HttpStatus.BAD_REQUEST);
    return result;
  }

  /* 易支付支付结果通知 */
  async notifyEpay(params: Record<string, any>) {
    return this.notifyMd5Gateway('epay', params);
  }

  private async notifyMd5Gateway(platform: 'epay' | 'mpay', params: Record<string, any>) {
    const prefix = platform === 'epay' ? 'payEpay' : 'payMpay';
    const keys = [prefix + 'Pid', prefix + 'Secret'];
    const config = await this.globalConfigService.getConfigs(keys);
    const { sign, sign_type, ...signed } = params;
    if (!config[keys[0]] || String(signed.pid) !== String(config[keys[0]]) || signed.trade_status !== 'TRADE_SUCCESS' ||
        (sign_type && String(sign_type).toUpperCase() !== 'MD5') || !this.validSignature(signed, sign, config[keys[1]])) return 'failed';
    return await this.settle({ platform, orderId: signed.out_trade_no, transactionId: signed.trade_no, merchant: String(signed.pid),
      cents: decimalCents(signed.money), currency: 'CNY' }) ? 'success' : 'failed';
  }

  /* 易支付支付 */
  async payEpay(userId: number, orderId: string, payType = 'alipay') {
    // query order
    const order = await this.orderEntity.findOne({ where: { userId, orderId } });
    if (!order) throw new HttpException('订单不存在!', HttpStatus.BAD_REQUEST);
    // query goods
    const goods = await this.cramiPackageEntity.findOne({ where: { id: order.goodsId } });
    if (!goods) throw new HttpException('套餐不存在!', HttpStatus.BAD_REQUEST);
    // assemble params
    const { payEpayPid, payEpaySecret, payEpayNotifyUrl, payEpayReturnUrl, payEpayApiPayUrl } = await this.globalConfigService.getConfigs([
      'payEpayPid',
      'payEpaySecret',
      'payEpayNotifyUrl',
      'payEpayReturnUrl',
      'payEpayApiPayUrl',
    ]);

    const params = {};
    params['pid'] = String(payEpayPid);
    params['type'] = payType;
    params['out_trade_no'] = orderId;
    params['name'] = goods.name;
    params['money'] = order.total;
    params['clientip'] = '192.168.1.100';
    params['device'] = 'pc';
    params['notify_url'] = payEpayNotifyUrl;
    params['return_url'] = payEpayReturnUrl;
    params['param'] = 'epay';
    params['sign'] = this.sign(params, payEpaySecret);
    params['sign_type'] = 'MD5';
    const queryParams = new URLSearchParams(params).toString();
    const apiUrl = `${payEpayApiPayUrl}?${queryParams}`;
    if (payEpayApiPayUrl.includes('submit.php')) {
      return { url_qrcode: null, redirectUrl: apiUrl, channel: payType, isRedirect: true };
    } else {
      const res = await axios.get(payEpayApiPayUrl, { params });
      const {
        data: { code, msg, qrcode: url_qrcode },
      } = res;
      if (code != 1) throw new HttpException(msg, HttpStatus.BAD_REQUEST);
      return { url_qrcode, redirectUrl: null, channel: payType, isRedirect: false };
    }
  }

  /* 易支付商户信息查询 */
  async queryEpay(orderId: string) {
    const { payEpayPid, payEpaySecret, payEpayApiQueryUrl } = await this.globalConfigService.getConfigs([
      'payEpayPid',
      'payEpaySecret',
      'payEpayApiQueryUrl',
    ]);
    const params = {};
    params['act'] = 'order';
    params['out_trade_no'] = orderId;
    params['pid'] = payEpayPid;
    params['key'] = payEpaySecret;
    const {
      data: { code, msg, data: result },
    } = await axios.get(payEpayApiQueryUrl, { params });
    if (code != 1) throw new HttpException(msg, HttpStatus.BAD_REQUEST);
    return result;
  }

  /* 码支付支付结果通知 */
  async notifyMpay(params: Record<string, any>) {
    return this.notifyMd5Gateway('mpay', params);
  }

  /* 码支付支付 */
  async payMpay(userId: number, orderId: string, payType = 'wxpay') {
    // query order
    const order = await this.orderEntity.findOne({ where: { userId, orderId } });
    if (!order) throw new HttpException('订单不存在!', HttpStatus.BAD_REQUEST);
    // query goods
    const goods = await this.cramiPackageEntity.findOne({ where: { id: order.goodsId } });
    if (!goods) throw new HttpException('套餐不存在!', HttpStatus.BAD_REQUEST);
    // assemble params
    const { payMpayPid, payMpaySecret, payMpayNotifyUrl, payMpayReturnUrl, payMpayApiPayUrl } = await this.globalConfigService.getConfigs([
      'payMpayPid',
      'payMpaySecret',
      'payMpayNotifyUrl',
      'payMpayReturnUrl',
      'payMpayApiPayUrl',
    ]);
    const params = {};
    params['pid'] = String(payMpayPid);
    params['type'] = payType;
    params['out_trade_no'] = orderId;
    params['name'] = goods.name;
    params['money'] = order.total;
    params['notify_url'] = payMpayNotifyUrl;
    params['return_url'] = payMpayReturnUrl;
    // params['param'] = 'Mpay';
    params['sign'] = this.sign(params, payMpaySecret);
    params['sign_type'] = 'MD5';
    const queryParams = new URLSearchParams(params).toString();
    const apiUrl = `${payMpayApiPayUrl}?${queryParams}`;
    return { url_qrcode: null, redirectUrl: apiUrl, channel: payType, isRedirect: true };
    const res = await axios.get(payMpayApiPayUrl, { params });
  }

  /* 码支付商户信息查询 */
  async queryMpay(orderId: string) {
    const { payMpayApiQueryUrl } = await this.globalConfigService.getConfigs(['payMpayPid', 'payMpaySecret', 'payMpayApiQueryUrl']);
    const params = {};
    params['type'] = 2;
    params['order_no'] = orderId;
    const {
      data: { code, msg, data: result },
    } = await axios.get(payMpayApiQueryUrl, { params });
    if (code != 1) throw new HttpException(msg, HttpStatus.BAD_REQUEST);
    return result;
  }

  /* 微信支付结果通知 */
  async notifyWeChat(params: Record<string, any>, req?: Request & { rawBody?: Buffer }) {
    const reject = () => new HttpException('微信支付通知校验失败', HttpStatus.BAD_REQUEST);
    const timestamp = req?.get('wechatpay-timestamp');
    const nonce = req?.get('wechatpay-nonce');
    const serial = req?.get('wechatpay-serial');
    const signature = req?.get('wechatpay-signature');
    if (!req?.rawBody?.length || !timestamp || !/^\d{10}$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300 ||
        !nonce || !serial || !signature || nonce.length > 128 || serial.length > 128 || signature.length > 1024) throw reject();
    const keys = ['payWeChatAppId', 'payWeChatMchId', 'payWeChatSecret', 'payWeChatPublicKey', 'payWeChatPrivateKey'];
    const config = await this.globalConfigService.getConfigs(keys);
    if (keys.some(key => typeof config[key] !== 'string' || !config[key].trim())) throw reject();
    const pay = new this.WxPay({ appid: config.payWeChatAppId, mchid: config.payWeChatMchId,
      publicKey: config.payWeChatPublicKey, privateKey: config.payWeChatPrivateKey });
    let resource;
    try {
      const ok = await pay.verifySign({ timestamp, nonce, serial, signature, body: req.rawBody.toString('utf8'), apiSecret: config.payWeChatSecret });
      if (!ok) throw reject();
      if (params.event_type !== 'TRANSACTION.SUCCESS') return { code: 'SUCCESS', message: '已接收' };
      const encrypted = params.resource;
      if (encrypted.algorithm !== 'AEAD_AES_256_GCM') throw reject();
      resource = pay.decipher_gcm(encrypted.ciphertext, encrypted.associated_data, encrypted.nonce, config.payWeChatSecret);
    } catch { throw reject(); }
    if (resource.trade_state !== 'SUCCESS' || resource.appid !== config.payWeChatAppId || resource.mchid !== String(config.payWeChatMchId)) throw reject();
    const ok = await this.settle({ platform: 'wechat', merchant: resource.mchid, orderId: resource.out_trade_no, transactionId: resource.transaction_id,
      cents: resource.amount?.total, currency: resource.amount?.currency });
    if (!ok) throw reject();
    return { code: 'SUCCESS', message: '已接收' };
  }

  /* 微信支付支付 */
  async payWeChat(userId: number, orderId: string, payType = 'native') {
    const order = await this.orderEntity.findOne({ where: { userId, orderId } });
    if (!order) throw new HttpException('订单不存在!', HttpStatus.BAD_REQUEST);
    const goods = await this.cramiPackageEntity.findOne({ where: { id: order.goodsId } });
    if (!goods) throw new HttpException('套餐不存在!', HttpStatus.BAD_REQUEST);
    const { payWeChatAppId, payWeChatMchId, payWeChatPublicKey, payWeChatPrivateKey, payWeChatNotifyUrl, payWeChatH5Name, payWeChatH5Url } =
      await this.globalConfigService.getConfigs([
        'payWeChatAppId',
        'payWeChatMchId',
        'payWeChatPublicKey',
        'payWeChatPrivateKey',
        'payWeChatNotifyUrl',
        'payWeChatH5Name',
        'payWeChatH5Url',
      ]);
    const pay = new this.WxPay({
      appid: payWeChatAppId,
      mchid: payWeChatMchId,
      publicKey: payWeChatPublicKey,
      privateKey: payWeChatPrivateKey,
    });
    const params: any = {
      appid: payWeChatAppId,
      mchid: payWeChatMchId,
      description: goods.name,
      out_trade_no: orderId,
      notify_url: payWeChatNotifyUrl,
      amount: {
        total: decimalCents(order.total),
      },
      // payer: null,
      scene_info: {
        payer_client_ip: '192.168.1.100',
        // h5_info: {
        //   type: 'Wap',
        //   app_name: payWeChatH5Name,
        //   app_url: payWeChatH5Url,
        // },
      },
    };

    if (payType == 'h5') {
      params.scene_info.h5_info = {
        type: 'Wap',
        app_name: payWeChatH5Name,
        app_url: payWeChatH5Url,
      };
      const res = await pay.transactions_h5(params);
      if (res.status === 403) {
        const errmsg = res?.errRaw?.response?.text?.message;
        throw new HttpException(res?.message || '微信H5支付失败！', HttpStatus.BAD_REQUEST);
      }
      const { h5_url } = res;
      return { url: h5_url };
    }
    if (payType == 'jsapi') {
      // query openid
      const openid = await this.userService.getOpenIdByUserId(userId);
      params['payer'] = {
        openid: openid,
      };
      const result = await pay.transactions_jsapi(params);
      return result;
    }
    if (payType == 'native') {
      const res = await pay.transactions_native(params);
      const { code_url: url_qrcode } = res;
      if (!url_qrcode) {
      }

      return { url_qrcode, isRedirect: false };
    }
    throw new HttpException('unsupported pay type', HttpStatus.BAD_REQUEST);
  }

  /* 微信支付商户信息查询 */
  async queryWeChat(orderId: string) {
    // assemble params
    const { payWeChatAppId, payWeChatMchId, payWeChatPublicKey, payWeChatPrivateKey, payWeChatNotifyUrl, payWeChatH5Name, payWeChatH5Url } =
      await this.globalConfigService.getConfigs(['payWeChatAppId', 'payWeChatMchId', 'payWeChatPublicKey', 'payWeChatPrivateKey']);
    const pay = new this.WxPay({
      appid: payWeChatAppId,
      mchid: payWeChatMchId,
      publicKey: payWeChatPublicKey,
      privateKey: payWeChatPrivateKey,
    });
    const result = await pay.query({ out_trade_no: orderId });
    return result;
  }

  /* Stripe Payment */
  async payStripe(userId: number, orderId: string) {
    const order = await this.orderEntity.findOne({ where: { userId, orderId } });
    if (!order) throw new HttpException('订单不存在!', HttpStatus.BAD_REQUEST);
    const goods = await this.cramiPackageEntity.findOne({ where: { id: order.goodsId } });
    if (!goods) throw new HttpException('套餐不存在!', HttpStatus.BAD_REQUEST);

    const { payStripeSecretKey, siteName = 'Ai Service' } = await this.globalConfigService.getConfigs(['payStripeSecretKey', 'siteName']);
    if (!payStripeSecretKey) throw new HttpException('Stripe 配置未完成', HttpStatus.INTERNAL_SERVER_ERROR);

    const stripe = new Stripe(payStripeSecretKey);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd', // Modify this if you need other currencies
            product_data: {
              name: goods.name,
            },
            unit_amount: Math.round(order.total * 100), // Stripe handles amounts in cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.Mj_Proxy_Url}/#/user?tab=wallet&status=success&orderId=${orderId}`, // Assumed frontend URL structure from wallet.vue
      cancel_url: `${process.env.Mj_Proxy_Url}/#/user?tab=wallet&status=cancel`,
      client_reference_id: orderId,
    });

    await this.orderEntity.update({ id: order.id, status: 0 }, { checkoutSessionId: session.id });
    return { url_qrcode: null, redirectUrl: session.url, channel: 'stripe', isRedirect: true };
  }

  /* Stripe Webhook Notification */
  async notifyStripe(signature: string, payload?: Buffer) {
    const { payStripeSecretKey, payStripeWebhookSecret } = await this.globalConfigService.getConfigs(['payStripeSecretKey', 'payStripeWebhookSecret']);
    if (!signature || !Buffer.isBuffer(payload) || !payStripeSecretKey || !payStripeWebhookSecret) throw new HttpException('支付通知配置或签名无效', HttpStatus.BAD_REQUEST);
    const stripe = new Stripe(payStripeSecretKey);
    let event;
    try {
      event = stripe.webhooks.constructEvent(payload, signature, payStripeWebhookSecret);
    } catch { throw new HttpException('支付通知签名无效', HttpStatus.BAD_REQUEST); }
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      const session = event.data.object;
      if (session.mode !== 'payment' || session.payment_status !== 'paid') return { received: true };
      const ok = await this.settle({ platform: 'stripe', orderId: session.client_reference_id, merchant: '', transactionId: session.payment_intent,
        cents: session.amount_total, currency: String(session.currency).toUpperCase(), checkoutSessionId: session.id });
      if (!ok) throw new HttpException('支付通知与订单不一致', HttpStatus.BAD_REQUEST);
    }
    return { received: true };
  }

  /* 加密签名 */
  sign(params: object, secret: string) {
    if (typeof secret !== 'string' || !secret.trim()) throw new HttpException('支付密钥未配置', HttpStatus.BAD_REQUEST);
    const str =
      Object.keys(params)
        .sort()
        .map((key) => `${key}=${params[key]}`)
        .join('&') + secret;
    return crypto.createHash('md5').update(str).digest('hex');
  }
}
