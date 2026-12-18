import { isSeedance20FastModel, isSeedance20Model, isSeedance25Model, isSeedance2Model, resolveSeedanceUpstreamModel } from './seedanceModel';

describe('Seedance model helpers', () => {
  it.each([
    'starvideo2.0',
    'starvideo2.0-fast',
    'doubao-seedance-2-0-260128',
    'doubao-seedance-2-0-fast-260128',
    'doubao-seedance-2-0-mini-260615',
  ])('recognizes %s as Seedance 2.0', (model) => {
    expect(isSeedance20Model(model)).toBe(true);
  });

  it('maps legacy aliases while preserving configured exact model names', () => {
    expect(resolveSeedanceUpstreamModel('starvideo2.0')).toBe('doubao-seedance-2-0-260128');
    expect(resolveSeedanceUpstreamModel('starvideo2.0-fast')).toBe('doubao-seedance-2-0-fast-260128');
    expect(resolveSeedanceUpstreamModel('doubao-seedance-2-0-mini-260615')).toBe('doubao-seedance-2-0-mini-260615');
    expect(isSeedance20FastModel('doubao-seedance-2-0-fast-260128')).toBe(true);
    expect(isSeedance20FastModel('doubao-seedance-2-0-mini-260615')).toBe(false);
  });

  it.each(['seedance-2.5', 'doubao-seedance-2-5-260628', 'dreamina-seedance-2-5-260628-max'])(
    'keeps %s on 2.x billing and preserves the upstream identifier', (model) => {
      expect(isSeedance25Model(model)).toBe(true);
      expect(isSeedance2Model(model)).toBe(true);
      expect(isSeedance20Model(model)).toBe(false);
      expect(resolveSeedanceUpstreamModel(model)).toBe(model);
    },
  );

  it('keeps 1.x outside 2.x token settlement', () => {
    expect(isSeedance2Model('doubao-seedance-1-0-pro-250528')).toBe(false);
  });
});
