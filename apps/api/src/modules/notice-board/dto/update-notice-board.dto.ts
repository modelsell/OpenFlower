import { IsOptional } from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { CreateNoticeBoardDto } from './create-notice-board.dto';

export class UpdateNoticeBoardDto extends PartialType(CreateNoticeBoardDto) {
  @ApiProperty({ example: 'New title of the notice board', description: 'The new title of the notice board', required: false })
  @IsOptional()
  title?: string;

  @ApiProperty({ example: 'Updated content of the notice board', description: 'The updated content of the notice board', required: false })
  @IsOptional()
  content?: string;

  @ApiProperty({ example: 1, description: 'New order of the notice board', required: false })
  @IsOptional()
  order?: number;

  @ApiProperty({ example: 'New tag1, New tag2', description: 'Updated tags related to the notice board', required: false })
  @IsOptional()
  tags?: string;
}
