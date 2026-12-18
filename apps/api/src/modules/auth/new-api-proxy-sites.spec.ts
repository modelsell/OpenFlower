import { parseNewApiProxySites, proxySiteOriginsMatch } from './new-api-proxy-sites';

describe('new-api proxy sites configuration', () => {
  it('normalizes exact origins and preserves plaintext authorization codes', () => {
    expect(parseNewApiProxySites('[{"name":"Proxy","origin":"https://proxy.example/","authorizationCode":"copy-me"}]')).toEqual([
      { name: 'Proxy', origin: 'https://proxy.example', authorizationCode: 'copy-me' },
    ]);
  });

  it('rejects paths, duplicate origins and missing authorization codes', () => {
    expect(() => parseNewApiProxySites('[{"origin":"https://proxy.example/path","authorizationCode":"x"}]')).toThrow();
    expect(() => parseNewApiProxySites('[{"origin":"https://proxy.example","authorizationCode":""}]')).toThrow();
    expect(() => parseNewApiProxySites('[{"origin":"https://proxy.example","authorizationCode":"a"},{"origin":"https://proxy.example/","authorizationCode":"b"}]')).toThrow();
  });

  it('treats the root domain and its www hostname as the same authorized site', () => {
    expect(proxySiteOriginsMatch('https://modelsell.com', 'https://www.modelsell.com')).toBe(true);
    expect(proxySiteOriginsMatch('https://www.modelsell.com', 'https://modelsell.com')).toBe(true);
    expect(proxySiteOriginsMatch('https://modelsell.com', 'http://www.modelsell.com')).toBe(false);
    expect(proxySiteOriginsMatch('https://modelsell.com:8443', 'https://www.modelsell.com')).toBe(false);
    expect(proxySiteOriginsMatch('https://api.modelsell.com', 'https://modelsell.com')).toBe(false);
    expect(proxySiteOriginsMatch('http://127.0.0.1:3000', 'http://www.127.0.0.1:3000')).toBe(false);
  });
});
