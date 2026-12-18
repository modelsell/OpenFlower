import { PicWishService } from './pic-wish.service';

describe('latest image model inpaint billing', () => {
  test.each([
    ['gpt-image-2.6-sunburst', 'imgGptImage2Price'],
    ['gpt-image-2.6-flare', 'imgGptImage2Price'],
    ['gemini-nano-banana-2.1', 'imgNanoBanana21Price'],
    ['dola-seedream-5-0-flash-260915', 'imgSeedream50FlashPrice'],
    ['dola-seedream-5-0-pro-260628', 'imgSeedream50ProPrice'],
  ])('uses the dedicated price key for %s', (model, priceKey) => {
    const service = Object.create(PicWishService.prototype) as any;
    expect(service.getInpaintPriceKey(model)).toBe(priceKey);
  });
});
