import { IsNotEmpty, MinLength, MaxLength, IsEmail, IsOptional, IsNumber, type isNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddMenuCateDto {
  @ApiProperty({ example: 1, description: '菜单名称', required: true })
  @IsNotEmpty({ message: '菜单名称不能为空' })
  name: string;

  @ApiProperty({ example: 1, description: '排序', required: true })
  @IsNotEmpty({ message: '排序不能为空' })
  sort: number;
}

export class UpdateMenuCateDto extends AddMenuCateDto {
  @ApiProperty({ example: 1, description: 'id', required: true })
  @IsNotEmpty({ message: 'id不能为空' })
  id: number;
}

export class listMenuCateDto {
  @ApiProperty({ example: 1, description: '第几页', required: true })
  page: number;

  @ApiProperty({ example: 10, description: '每页多少条', required: true })
  pageSize: number;
}
