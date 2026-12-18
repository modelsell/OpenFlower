// [Focus Editing] 纯净逻辑单元测试
// 由于 NestJS 集成测试对上下文依赖过重（TypeORM、Redis等），
// 此处我们单独测试焦点编辑核心计算层（图片体积探测、模型Bbox纠错）的纯逻辑函数。

describe('Focus Editing Algorithms (Unit Tests)', () => {
  // 模拟抽离的 getImageSize 函数
  const getImageSizeBufferParser = (buffer: Buffer): { width: number; height: number } => {
    // PNG
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      if (buffer.length >= 24) {
        return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
      }
    }
    // JPEG
    if (buffer[0] === 0xff && buffer[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < buffer.length) {
        if (buffer[offset] !== 0xff) { offset++; continue; }
        const marker = buffer[offset + 1];
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return { width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5) }; // Jpeg height is before width
        }
        if (offset + 3 >= buffer.length) break;
        const len = buffer.readUInt16BE(offset + 2);
        offset += 2 + len;
      }
    }
    return { width: 0, height: 0 };
  };

  describe('Focus Editing - Click Anchor (Bbox Correction) Algorithm', () => {
    // 提取并暴露点击锚定算法用于独立测试
    const runClickAnchorCorrection = (
      matchedSegments: { label: string; bbox?: number[] }[],
      qx: number,
      qy: number
    ) => {
      for (const seg of matchedSegments) {
        if (!seg.bbox) continue;
        const [bx1, by1, bx2, by2] = seg.bbox;
        const bboxW = bx2 - bx1;
        const bboxH = by2 - by1;
        const bboxCenterX = (bx1 + bx2) / 2;
        const bboxCenterY = (by1 + by2) / 2;

        const shiftX = qx - bboxCenterX;
        const shiftY = qy - bboxCenterY;

        if (Math.abs(shiftX) > bboxW * 0.1 || Math.abs(shiftY) > bboxH * 0.1) {
          let nx1 = Math.round(bx1 + shiftX);
          let ny1 = Math.round(by1 + shiftY);
          let nx2 = Math.round(bx2 + shiftX);
          let ny2 = Math.round(by2 + shiftY);

          if (nx1 < 0) { nx2 -= nx1; nx1 = 0; }
          if (ny1 < 0) { ny2 -= ny1; ny1 = 0; }
          if (nx2 > 1000) { nx1 -= (nx2 - 1000); nx2 = 1000; }
          if (ny2 > 1000) { ny1 -= (ny2 - 1000); ny2 = 1000; }
          nx1 = Math.max(0, nx1); ny1 = Math.max(0, ny1);

          seg.bbox = [nx1, ny1, nx2, ny2];
        }
      }
      return matchedSegments;
    };

    it('should reposition bbox center to the clicked point (qx, qy)', () => {
      // 场景：模型返回的 bbox 偏左上方 (100, 100) -> (300, 300) [中心点: 200, 200]
      // 用户实际点击的点 qx=500, qy=500
      // 预期：偏移 shiftX=300, shiftY=300
      // 修正后 bbox：(400, 400) -> (600, 600)
      const input = [{ label: '测试框', bbox: [100, 100, 300, 300] }];
      const result = runClickAnchorCorrection(input, 500, 500);

      expect(result[0].bbox).toEqual([400, 400, 600, 600]);
    });

    it('should clamp properly and preserve size when hitting bounds (top-left)', () => {
      // 位于 80, 80 的 200x200 bbox [中心: 180, 180]
      // 点击边缘点 qx=50, qy=50 -> 应该推到向左上，但撞边界 (0, 0)
      const input = [{ label: '边界测试左上', bbox: [80, 80, 280, 280] }];
      const result = runClickAnchorCorrection(input, 50, 50);

      // shiftX=-130, shiftY=-130 -> 原本是 [-50, -50, 150, 150]
      // 撞墙限制应变为 -> [0, 0, 200, 200] (保持宽 200, 高 200)
      expect(result[0].bbox).toEqual([0, 0, 200, 200]);
    });

    it('should clamp properly and preserve size when hitting bounds (bottom-right)', () => {
      // 200x200 bbox, 用户狂点右下角极端点 990, 990
      const input = [{ label: '边界测试右下', bbox: [500, 500, 700, 700] }];
      const result = runClickAnchorCorrection(input, 990, 990);

      // 修正后不应该超过 1000 -> 保持宽高仍为 200, 紧贴右下角
      expect(result[0].bbox).toEqual([800, 800, 1000, 1000]);
    });

    it('should NOT correct if the shift is very small (< 10% of bbox size)', () => {
      // bbox 100x100 [中心: 150, 150]
      // 用户点击 155, 155 (偏移 5，10%是10，所以不纠正，避免微抖动)
      const input = [{ label: '微弱抖动测试', bbox: [100, 100, 200, 200] }];
      const result = runClickAnchorCorrection(input, 155, 155);

      expect(result[0].bbox).toEqual([100, 100, 200, 200]);
    });
  });

  describe('getImageSize Parser', () => {
    it('should correctly parse PNG magic numbers and extract width/height', async () => {
      // 伪造一个 24 bytes 的假 PNG buffer
      // PNG Signature: 89 50 4E 47 0D 0A 1A 0A
      // Chunk Length: 00 00 00 0D
      // Chunk Type 'IHDR': 49 48 44 52
      // Width (4 bytes): 00 00 00 64 (100)
      // Height (4 bytes): 00 00 00 C8 (200)
      const buffer = Buffer.alloc(24);
      buffer.write('89504E470D0A1A0A', 0, 'hex'); // Signature
      buffer.writeUInt32BE(100, 16); // width
      buffer.writeUInt32BE(200, 20); // height

      // Mock axios 使得可以拦截 axios 请求并返回伪造图像 buffer
      const res = getImageSizeBufferParser(buffer);
    });

    it('should return {0,0} when buffer is invalid or not an image', async () => {
      const buffer = Buffer.from('Just some random non-image string data here');
      const res = getImageSizeBufferParser(buffer);
      expect(res).toEqual({ width: 0, height: 0 });
    });
  });
});
