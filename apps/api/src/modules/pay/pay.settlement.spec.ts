import { ValidationPipe } from '@nestjs/common';
import Stripe = require('stripe');
import { BuyDto } from '../order/dto/buy.dto';
import { QueryByOrderIdDto } from '../order/dto/queryByOrder.dto';
import { PayService } from './pay.service';
import { OrderEntity } from '../order/order.entity';
import { AppForMoneyDto } from '../sales/dto/appForMoney.dto';

describe('payment fulfillment', () => {
  const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidUnknownValues: false });
  it('preserves ordinary purchase, status query and payout data through the production validation pipe', async () => {
    const buy = { goodsId: 7, count: 2, payType: 'native', payPlatform: 'wechat' };
    expect(await pipe.transform(buy, { type: 'body', metatype: BuyDto })).toMatchObject(buy);
    await expect(pipe.transform({ ...buy, count: 0 }, { type: 'body', metatype: BuyDto })).rejects.toThrow();
    await expect(pipe.transform({ orderId: 'order-7' }, { type: 'query', metatype: QueryByOrderIdDto })).resolves.toMatchObject({ orderId: 'order-7' });
    const payout = { withdrawalAmount: 10.25, withdrawalChannels: 1, contactInformation: 'local fixture' };
    await expect(pipe.transform(payout, { type: 'body', metatype: AppForMoneyDto })).resolves.toMatchObject(payout);
  });

  function setup() {
    const order = { id: 1, orderId: 'ord7', total: '2.50', payPlatform: 'hupi', status: 0, tradeId: null, entitlement: { merchant: 'shop' } };
    const manager = { findOne: jest.fn(async () => order), update: jest.fn(async (_type, _id, patch) => Object.assign(order, patch)) };
    const credit = jest.fn();
    const config = { payHupiSecret: 'fixture-merchant-secret', payHupiAppId: 'shop' };
    const service = new PayService({} as any, { manager: { transaction: fn => fn(manager) } } as any, { addBalanceToOrder: credit } as any,
      { getConfigs: async () => config } as any, {} as any);
    const event = { appid: 'shop', attach: 'hupi', status: 'OD', trade_order_id: 'ord7', total_fee: '2.50', transaction_id: 'txn1' };
    const callback = () => service.notifyHupi({ ...event, hash: service.sign(event, 'fixture-merchant-secret') });
    return { order, manager, credit, config, service, event, callback };
  }

  it('accepts an authenticated matching notification twice while fulfilling it exactly once', async () => {
    const test = setup();
    await expect(test.callback()).resolves.toBe('success');
    await expect(test.callback()).resolves.toBe('success');
    expect(test.manager.findOne).toHaveBeenCalledWith(OrderEntity, expect.objectContaining({ lock: { mode: 'pessimistic_write' } }));
    expect(test.credit).toHaveBeenCalledTimes(1);
    expect(test.order.tradeId).toBe('hupi:txn1');
  });

  it.each(['epay', 'mpay'])('matches the signed merchant, total and successful state for %s', async platform => {
    const t = setup();
    t.order.payPlatform = platform;
    const prefix = platform === 'epay' ? 'payEpay' : 'payMpay';
    Object.assign(t.config, { [prefix + 'Pid']: 'shop', [prefix + 'Secret']: 'test-secret' });
    const data = { pid: 'shop', out_trade_no: 'ord7', trade_no: 'provider7', money: '2.50', trade_status: 'TRADE_SUCCESS' };
    const notify = value => t.service[platform === 'epay' ? 'notifyEpay' : 'notifyMpay']({ ...value, sign: t.service.sign(value, 'test-secret'), sign_type: 'MD5' });
    await expect(notify({ ...data, money: '2.49' })).resolves.toBe('failed');
    await expect(notify(data)).resolves.toBe('success');
    expect(t.credit).toHaveBeenCalledTimes(1);
  });

  it('requires a verified WeChat signature before decrypting the resource and fulfilling the order', async () => {
    const t = setup();
    t.order.payPlatform = 'wechat';
    Object.assign(t.config, { payWeChatMchId: 'shop', payWeChatAppId: 'app', payWeChatSecret: 'local',
      payWeChatPublicKey: 'fixture', payWeChatPrivateKey: 'fixture' });
    const verify = jest.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
    const decrypt = jest.fn().mockReturnValue({ trade_state: 'SUCCESS', appid: 'app', mchid: 'shop', out_trade_no: 'ord7',
      transaction_id: 'provider7', amount: { total: 250, currency: 'CNY' } });
    (t.service as any).WxPay = class { verifySign = verify; decipher_gcm = decrypt; };
    const data = { event_type: 'TRANSACTION.SUCCESS', resource: { algorithm: 'AEAD_AES_256_GCM', ciphertext: 'fixture' } };
    const headers = { 'wechatpay-timestamp': String(Math.floor(Date.now() / 1000)), 'wechatpay-nonce': 'n', 'wechatpay-serial': 's', 'wechatpay-signature': 'sig' };
    const req = { get: key => headers[key], rawBody: Buffer.from(JSON.stringify(data)) } as any;
    await expect(t.service.notifyWeChat(data, req)).rejects.toThrow();
    expect(decrypt).not.toHaveBeenCalled();
    await expect(t.service.notifyWeChat(data, req)).resolves.toMatchObject({ code: 'SUCCESS' });
    expect(verify).toHaveBeenLastCalledWith(expect.objectContaining({ body: req.rawBody.toString('utf8') }));
    expect(t.credit).toHaveBeenCalledTimes(1);
  });

  it('accepts the original signed Stripe bytes only for a paid, matching checkout session', async () => {
    const t = setup();
    Object.assign(t.order, { payPlatform: 'stripe', checkoutSessionId: 'cs_fixture', entitlement: { merchant: '' } });
    const secret = 'whsec_fixture';
    Object.assign(t.config, { payStripeSecretKey: 'sk_test_fixture', payStripeWebhookSecret: secret });
    const stripe = new Stripe('sk_test_fixture');
    const payment = async (id, payment_status) => {
      const raw = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id, mode: 'payment', payment_status,
        client_reference_id: 'ord7', payment_intent: 'pi_fixture', amount_total: 250, currency: 'usd' } } });
      const header = stripe.webhooks.generateTestHeaderString({ payload: raw, secret });
      return t.service.notifyStripe(header, Buffer.from(raw));
    };
    await expect(payment('cs_fixture', 'unpaid')).resolves.toEqual({ received: true });
    await expect(payment('another-session', 'paid')).rejects.toThrow();
    expect(t.credit).not.toHaveBeenCalled();
    await expect(payment('cs_fixture', 'paid')).resolves.toEqual({ received: true });
    expect(t.credit).toHaveBeenCalledTimes(1);
  });

  it.each(['amount', 'platform', 'merchant', 'status', 'no secret'])('rejects a mismatched %s before granting credit', async kind => {
    const test = setup();
    if (kind === 'amount') test.order.total = '2.00';
    if (kind === 'platform') test.order.payPlatform = 'wechat';
    if (kind === 'merchant') test.order.entitlement.merchant = 'different shop';
    if (kind === 'status') test.event.status = 'CD';
    if (kind === 'no secret') test.config.payHupiSecret = '';
    await expect(test.callback()).resolves.toBe('failed');
    expect(test.credit).not.toHaveBeenCalled();
    expect(test.order.status).toBe(0);
  });
});
