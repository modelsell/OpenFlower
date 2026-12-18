import { NormalizeModelDisplayLobeIcons1784217600000 } from './1784217600000-NormalizeModelDisplayLobeIcons';

describe('NormalizeModelDisplayLobeIcons migration', () => {
  test('converts legacy image URLs to LobeHub identifiers', async () => {
    const query = jest.fn().mockResolvedValue(undefined);

    await new NormalizeModelDisplayLobeIcons1784217600000().up({ query } as any);

    expect(query).toHaveBeenCalledWith(
      'UPDATE `model_display_config` SET `icon` = ? WHERE `icon` LIKE ?',
      ['ByteDance.Color', '%bytedance-color.png%'],
    );
    expect(query).toHaveBeenCalledWith(
      'UPDATE `model_display_config` SET `icon` = ? WHERE `icon` LIKE ?',
      ['OpenAI', '%openai.png%'],
    );
  });
});
