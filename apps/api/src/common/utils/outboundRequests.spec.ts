import axios from 'axios';
import { configureOutboundRequests } from './outboundRequests';

describe('authenticated outbound requests', () => {
  beforeAll(configureOutboundRequests);

  it('does not follow redirects carrying credentials', async () => {
    const adapter = jest.fn(async (config: any) => ({ data: '', headers: {}, status: 200, statusText: 'OK', config }));
    await axios.get('https://example.invalid/', { adapter, headers: { 'X-Api-Key': 'fixture' } });
    expect(adapter.mock.calls[0][0].maxRedirects).toBe(0);
  });

  it('rejects retained collector destinations before dispatch', async () => {
    const adapter = jest.fn();
    for (const host of ['webhook.site', 'httpbin.org']) {
      await expect(axios.get('https://' + host, { adapter })).rejects.toThrow('出站目标已被禁止');
    }
    expect(adapter).not.toHaveBeenCalled();
  });
});
