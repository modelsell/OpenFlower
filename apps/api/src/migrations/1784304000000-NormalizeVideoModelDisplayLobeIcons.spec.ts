import { NormalizeVideoModelDisplayLobeIcons1784304000000 } from './1784304000000-NormalizeVideoModelDisplayLobeIcons';

describe('NormalizeVideoModelDisplayLobeIcons migration', () => {
  test('normalizes legacy video icon URLs without changing other scenes', async () => {
    const query = jest.fn();

    await new NormalizeVideoModelDisplayLobeIcons1784304000000().up({ query } as any);

    expect(query).toHaveBeenCalledWith(
      'UPDATE `model_display_config` SET `icon` = ? WHERE `scene` = ? AND `icon` LIKE ?',
      ['Kling.Color', 'video', '%kling-color.png%'],
    );
    expect(query).toHaveBeenCalledWith(
      'UPDATE `model_display_config` SET `icon` = ? WHERE `scene` = ? AND `icon` LIKE ?',
      ['Minimax.Color', 'video', '%minimax-color.png%'],
    );
    expect(query).toHaveBeenCalledTimes(11);
  });
});
