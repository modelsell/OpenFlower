import { IsEmpty, IsEnum, IsNotEmpty, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class categoryAddDto {
  @ApiProperty({ description: '分类名称' })
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: '排序',
  })
  @IsNotEmpty()
  sort: number;

  type: CateGory.type;
}

export class categoryUpdateDto extends categoryAddDto {
  @ApiProperty({
    description: '分类ID',
  })
  @IsNotEmpty()
  id: number;
}
