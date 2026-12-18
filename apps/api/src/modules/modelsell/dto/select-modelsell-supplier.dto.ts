import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { MODELSELL_ROUTING_STRATEGIES } from '../modelsell.constants';

export class SelectModelsellSupplierDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  group: string;

  @IsOptional()
  @IsIn(MODELSELL_ROUTING_STRATEGIES)
  routingStrategy?: string;
}
