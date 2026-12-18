import { IsIn } from 'class-validator';
import type { ModelsellExecutionMode } from '../modelsell-credential.service';

export class SetModelsellExecutionModeDto {
  @IsIn(['modelsell_key', 'platform_subscription'])
  mode: ModelsellExecutionMode;
}
