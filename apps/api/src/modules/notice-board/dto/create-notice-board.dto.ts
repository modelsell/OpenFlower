import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateNoticeBoardDto {
  @ApiProperty({ example: 'Title of the notice board', description: 'The title of the notice board', required: true })
  @IsString()
  title: string;

  @ApiProperty({ example: 'tag1, tag2, tag3', description: 'Tags related to the notice board', required: false })
  @IsString()
  @IsOptional()
  tags?: string;

  @ApiProperty({ example: 'Content of the notice board', description: 'The content of the notice board', required: true })
  @IsString()
  content: string;

  @ApiProperty({ example: 0, description: 'Order of the notice board', required: false })
  @IsOptional()
  order?: number;
}
