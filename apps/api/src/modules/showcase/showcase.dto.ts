import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';

export class ShowcaseListDto {
  @ApiProperty({ description: '类型', required: false })
  @IsNotEmpty({ message: '类型不能为空' })
  type: 'mj' | 'sd';

  @ApiProperty({ description: 'category', required: false })
  category: string;
}
