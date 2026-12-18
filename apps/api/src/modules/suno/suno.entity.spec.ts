import { getMetadataArgsStorage } from 'typeorm';
import { SunoEntity } from './suno.entity';

describe('SunoEntity', () => {
  it('does not declare an invalid database default for updatedAt', () => {
    const column = getMetadataArgsStorage().columns.find(
      (metadata) => metadata.target === SunoEntity && metadata.propertyName === 'updatedAt',
    );

    expect(column?.options.default).toBeUndefined();
  });
});
