import { detectImageOutputFormat } from './imageOutputFormat';

describe('image output encoding', () => {
  test.each([
    [Buffer.from('FFD8FFE000', 'hex'), 'jpeg', '.jpg', 'image/jpeg'],
    [Buffer.from('RIFF0000WEBP'), 'webp', '.webp', 'image/webp'],
    [Buffer.from('GIF89a0000'), 'gif', '.gif', 'image/gif'],
    [Buffer.from('GIF87a0000'), 'gif', '.gif', 'image/gif'],
    [Buffer.from('\uFEFF<?xml version="1.0"?>\n<!-- icon -->\n<svg xmlns="http://www.w3.org/2000/svg"></svg>'), 'svg', '.svg', 'image/svg+xml'],
    [Buffer.from('<?xml version="1.0"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd"><svg xmlns="http://www.w3.org/2000/svg"/>'), 'svg', '.svg', 'image/svg+xml'],
    [Buffer.from('89504e470d0a1a0a', 'hex'), 'png', '.png', 'image/png'],
  ])('detects encoded %s output', (buffer, fileType, extension, contentType) => {
    expect(detectImageOutputFormat(buffer as Buffer)).toEqual({ fileType, extension, contentType });
  });
});
