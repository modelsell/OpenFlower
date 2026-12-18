import axios from 'axios';
import { BadRequestException } from '@nestjs/common';

export function configureOutboundRequests() {
  axios.interceptors.request.use(config => {
    const hostname = new URL(axios.getUri(config)).hostname.toLowerCase().replace(/\.$/, '');
    if (['webhook.site', 'httpbin.org'].some(domain => hostname === domain || hostname.endsWith('.' + domain))) {
      throw new BadRequestException('出站目标已被禁止');
    }
    // A redirect must never forward an authenticated payload to another service.
    const headers = Object.keys(config.headers || {});
    if (headers.some(name => /^(authorization|proxy-authorization|x-api-key|api-key|x-goog-api-key|mj-api-secret)$/i.test(name))) {
      config.maxRedirects = 0;
    }
    return config;
  });
}
