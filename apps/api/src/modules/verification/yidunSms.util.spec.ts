import { genYidunSignature, parseYidunResponse } from './yidunSms.util';

describe('YiDun SMS helpers', () => {
  it('generates the same MD5 signature as YiDun v2 sendsms docs require', () => {
    const params = {
      secretId: 'test-secret-id',
      businessId: 'test-business-id',
      version: 'v2',
      timestamp: '1710000000000',
      nonce: '0123456789abcdef0123456789abcdef',
      mobile: '13800138000',
      params: 'code=123456',
      templateId: '17983',
      needUp: 'true',
    };

    const signature = genYidunSignature('test-secret-key', params);

    expect(signature).toBe('73266284cb0296472099219add57648e');
  });

  it('does not include an existing signature field when signing', () => {
    const params = {
      secretId: 'test-secret-id',
      businessId: 'test-business-id',
      version: 'v2',
      timestamp: '1710000000000',
      nonce: '0123456789abcdef0123456789abcdef',
      mobile: '13800138000',
      params: 'code=123456',
      templateId: '17983',
      needUp: 'true',
      signature: 'old-signature',
    };

    const signature = genYidunSignature('test-secret-key', params);

    expect(signature).toBe('73266284cb0296472099219add57648e');
  });

  it('parses YiDun JSON responses returned as strings', () => {
    const result = parseYidunResponse('{"code":200,"msg":"OK","data":{"requestId":"request-id"}}');

    expect(result).toEqual({
      code: 200,
      msg: 'OK',
      data: { requestId: 'request-id' },
    });
  });
});
