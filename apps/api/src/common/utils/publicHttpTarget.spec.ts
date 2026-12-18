import * as dns from 'dns';
import axios from 'axios';
import { createPublicOnlyAgents, downloadPublicImage, isPrivateAddress, normalizePublicHttpTarget, validatePublicHttpUrl } from './publicHttpTarget';

jest.mock('dns', () => ({
  lookup: jest.fn(),
  promises: {
    lookup: jest.fn(),
  },
}));

describe('public HTTP lookup', () => {
  afterEach(() => jest.restoreAllMocks());

  it('returns the all-address shape required by Node agents', async () => {
    jest.spyOn(dns, 'lookup').mockImplementation(((hostname: string, options: any, callback: any) => {
      callback(null, [{ address: '8.8.8.8', family: 4 }]);
    }) as any);

    const agents = createPublicOnlyAgents();
    const httpsAgent: any = agents.httpsAgent;
    const address = await new Promise<any>((resolve, reject) => {
      httpsAgent.options.lookup('example.com', { all: true }, (error: Error | null, value: any) => {
        if (error) reject(error);
        else resolve(value);
      });
    });

    expect(address).toEqual([{ address: '8.8.8.8', family: 4 }]);
    agents.httpAgent.destroy();
    agents.httpsAgent.destroy();
  });

  it.each(['127.0.0.1', '10.0.0.1', '172.31.0.1', '192.168.1.1', '169.254.169.254', '100.100.100.200', '0.1.2.3', '224.0.0.1', '240.0.0.1', '::', '::1', '::ffff:7f00:1', '::ffff:a00:1', 'fc00::1', 'fe80::1', 'ff02::1', '64:ff9b::7f00:1', '2002:7f00:1::', '2001:db8::1', 'invalid'])('blocks non-public address %s', (address) => {
    expect(isPrivateAddress(address)).toBe(true);
  });

  it.each(['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111'])('allows public address %s', (address) => {
    expect(isPrivateAddress(address)).toBe(false);
  });

  it.each(['http://2130706433/', 'http://0x7f000001/', 'http://[::ffff:7f00:1]/', 'http://localhost./', 'file:///etc/passwd', 'https://user:password@example.com/'])('rejects URL bypass %s', async (url) => {
    await expect(validatePublicHttpUrl(url)).rejects.toThrow();
  });

  it('preserves signed media query strings while normalizing API base URLs', async () => {
    jest.spyOn(dns.promises, 'lookup').mockResolvedValue([{ address: '8.8.8.8', family: 4 }] as any);
    expect(await validatePublicHttpUrl('https://example.com/image?signature=abc')).toBe('https://example.com/image?signature=abc');
    expect(await normalizePublicHttpTarget('https://example.com/v1/?secret=abc')).toBe('https://example.com/v1');
  });

  it('blocks mixed DNS records and DNS rebinding at connection time', async () => {
    jest.spyOn(dns.promises, 'lookup').mockResolvedValue([{ address: '8.8.8.8', family: 4 }, { address: '127.0.0.1', family: 4 }] as any);
    await expect(validatePublicHttpUrl('https://example.com')).rejects.toThrow();
    jest.spyOn(dns, 'lookup').mockImplementation(((hostname, options, callback) => callback(null, [{ address: '127.0.0.1', family: 4 }])) as any);
    const agents = createPublicOnlyAgents();
    const error = await new Promise<any>((resolve) => (agents.httpsAgent as any).options.lookup('example.com', { all: true }, resolve));
    expect(error.code).toBe('EHOSTUNREACH');
    expect(agents.proxy).toBe(false);
    agents.httpAgent.destroy();
    agents.httpsAgent.destroy();
  });

  it('does not request blocked media and bounds public downloads', async () => {
    const get = jest.spyOn(axios, 'get').mockResolvedValue({ data: Buffer.from('image') });
    await expect(downloadPublicImage('http://169.254.169.254/latest/meta-data')).rejects.toThrow();
    expect(get).not.toHaveBeenCalled();
    expect(await downloadPublicImage('https://8.8.8.8/image?signature=abc')).toEqual(Buffer.from('image'));
    expect(get).toHaveBeenCalledWith('https://8.8.8.8/image?signature=abc', expect.objectContaining({ proxy: false, maxRedirects: 0, timeout: 30000, maxContentLength: 25 * 1024 * 1024 }));
  });
});
