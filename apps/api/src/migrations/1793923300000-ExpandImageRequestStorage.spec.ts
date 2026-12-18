import { ExpandImageRequestStorage1793923300000 } from './1793923300000-ExpandImageRequestStorage';

const originalSchema = [
  'CREATE TABLE `midjourney` (',
  '  `id` int NOT NULL AUTO_INCREMENT,',
  "  `prompt` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT '绘画描述词',",
  "  `fullPrompt` text NOT NULL COMMENT '完整 prompt',",
  "  `chinese_prompt` text DEFAULT NULL COMMENT '中文prompt',",
  "  `image` text COMMENT '参考图, image',",
  "  `extend` text COLLATE utf8mb4_bin COMMENT '扩展参数',",
  '  PRIMARY KEY (`id`)',
  ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
].join('\n');

function runner(schema = originalSchema) {
  return { query: jest.fn().mockResolvedValue([{ 'Create Table': schema }]) };
}

describe('image request storage migration', () => {
  it('only widens types and preserves actual column attributes using MODIFY', async () => {
    const queryRunner = runner();
    await new ExpandImageRequestStorage1793923300000().up(queryRunner as any);
    expect(queryRunner.query.mock.calls[0]).toEqual(['SHOW CREATE TABLE `midjourney`']);
    expect(queryRunner.query.mock.calls[1]).toEqual([
      'ALTER TABLE `midjourney` '
      + "MODIFY COLUMN `prompt` mediumtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT '绘画描述词', "
      + "MODIFY COLUMN `fullPrompt` mediumtext NOT NULL COMMENT '完整 prompt', "
      + "MODIFY COLUMN `chinese_prompt` mediumtext DEFAULT NULL COMMENT '中文prompt', "
      + "MODIFY COLUMN `image` longtext COMMENT '参考图, image', "
      + "MODIFY COLUMN `extend` longtext COLLATE utf8mb4_bin COMMENT '扩展参数'",
    ]);
    expect(queryRunner.query.mock.calls[1][0]).not.toMatch(/DROP|ADD COLUMN/);
  });

  it('does not shrink columns that already have greater capacity and is repeatable', async () => {
    const queryRunner = runner(originalSchema.replace(/` text\b/g, '` longtext'));
    await new ExpandImageRequestStorage1793923300000().up(queryRunner as any);
    expect(queryRunner.query).toHaveBeenCalledTimes(1);
  });

  it('only expands remaining narrow columns', async () => {
    const queryRunner = runner(originalSchema
      .replace('`prompt` text', '`prompt` longtext')
      .replace('`fullPrompt` text', '`fullPrompt` mediumtext')
      .replace('`chinese_prompt` text', '`chinese_prompt` mediumtext')
      .replace('`image` text', '`image` longtext'));
    await new ExpandImageRequestStorage1793923300000().up(queryRunner as any);
    expect(queryRunner.query.mock.calls[1]).toEqual([
      "ALTER TABLE `midjourney` MODIFY COLUMN `extend` longtext COLLATE utf8mb4_bin COMMENT '扩展参数'",
    ]);
  });

  it('fails before altering anything when required column metadata cannot be inspected', async () => {
    const queryRunner = runner(originalSchema.replace('`image` text', '`image` json'));
    await expect(new ExpandImageRequestStorage1793923300000().up(queryRunner as any)).rejects.toThrow('midjourney.image');
    expect(queryRunner.query).toHaveBeenCalledTimes(1);
  });

  it('never narrows saved data on rollback', async () => {
    const queryRunner = runner();
    await new ExpandImageRequestStorage1793923300000().down(queryRunner as any);
    expect(queryRunner.query).not.toHaveBeenCalled();
  });
});
