import { IsDefined, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class SunoDto {
  @ApiProperty({
    example:
      'close-up polaroid photo, of a little joyful cute panda, in the forest, sun rays coming, photographic, sharp focus, depth of field, soft lighting, heigh quality, 24mm, Nikon Z FX',
    description: '绘画提示词！',
    required: true,
  })
  @IsOptional()
  prompt: string;

  @ApiProperty({ example: '--ar 16:9 --c 0', description: '除了prompt的额外参数' })
  @IsOptional()
  title?: string;

  @ApiProperty({ example: 'https://xsdasdasd.com', description: '垫图图片地址' })
  @IsOptional()
  category?: string;

  @ApiProperty({ example: 'c_1720000000_xxxxxx', description: '画布ID', required: false })
  @IsOptional()
  canvasId?: string;

  @ApiProperty({ example: 'node_1720000000_xxxxxx', description: '画布节点ID', required: false })
  @IsOptional()
  canvasNodeId?: string;
}
