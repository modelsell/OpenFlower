import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { CreateShowcaseCategoryDto } from '@/common/dto/contentManagement.dto';
import { CategoryController } from '../category/category.controller';
import { ModelCategoryController } from '../model_category/category.controller';
import { GalleryCategoryController } from '../gallery_category/category.controller';
import { ShowcasecateController } from '../showcasecate/showcasecate.controller';
import { ShowcaseController } from '../showcase/showcase.controller';
import { ThesaurusController } from '../thesaurus/thesaurus.controller';

describe('content management permissions', () => {
  it.each([CategoryController, ModelCategoryController, GalleryCategoryController, ShowcasecateController, ShowcaseController, ThesaurusController])('protects all management actions on %p', controller => {
    for (const name of ['create', 'update', 'delete', 'adminFindAll']) {
      expect(Reflect.getMetadata(GUARDS_METADATA, controller.prototype[name])).toContain(AdminAuthGuard);
    }
  });
  it('accepts editable fields and does not persist record identity from the form', () => {
    const form = plainToInstance(CreateShowcaseCategoryDto, { code: 'case', name: '案例', id: 100 });
    expect(validateSync(form, { whitelist: true })).toHaveLength(0);
    expect(form).toEqual({ name: '案例', code: 'case' });
  });
});
