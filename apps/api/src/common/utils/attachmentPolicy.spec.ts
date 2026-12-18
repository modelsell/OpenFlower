import { attachmentType, rasterImageType, setAttachmentHeaders, validateMultipartAttachment } from './attachmentPolicy';

describe('attachment handling', () => {
  it('uses an inert MIME mapping and checks raster signatures', () => {
    const file = { originalname: 'photo.PNG', mimetype: 'application/octet-stream', buffer: Buffer.from('89504e470d0a1a0a', 'hex') };
    validateMultipartAttachment(file as Express.Multer.File);
    expect(file.mimetype).toBe('image/png');
    expect(rasterImageType(file.buffer)).toBe('image/png');
    expect(() => validateMultipartAttachment({ ...file, originalname: 'photo.jpeg' } as Express.Multer.File)).toThrow();
    expect(() => attachmentType('legacy.html')).toThrow();
  });

  it('makes non-media and pre-existing unknown formats download-only', () => {
    for (const filename of ['guide.txt', 'legacy.html', 'image.svg']) {
      const response = { setHeader: jest.fn() };
      setAttachmentHeaders(response as any, filename);
      expect(response.setHeader).toHaveBeenCalledWith('Content-Disposition', 'attachment');
      expect(response.setHeader).toHaveBeenCalledWith('Content-Type', 'application/octet-stream');
      expect(response.setHeader).toHaveBeenCalledWith('X-Content-Type-Options', 'nosniff');
      expect(response.setHeader).toHaveBeenCalledWith('Content-Security-Policy', expect.stringContaining('sandbox'));
    }
    const image = { setHeader: jest.fn() };
    setAttachmentHeaders(image as any, 'photo.jpg');
    expect(image.setHeader).not.toHaveBeenCalledWith('Content-Disposition', expect.anything());
  });
});
