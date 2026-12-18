import { CanvasShowcaseEntity as CanvasModuleShowcaseEntity } from './canvas_showcase.entity';
import { CanvasShowcaseEntity as ShowcaseModuleEntity } from '../canvas-showcase/canvas-showcase.entity';

describe('CanvasShowcaseEntity compatibility export', () => {
  it('uses one entity class for both existing import paths', () => {
    expect(CanvasModuleShowcaseEntity).toBe(ShowcaseModuleEntity);
  });
});
