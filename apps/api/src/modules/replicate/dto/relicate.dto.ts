import { IsEmpty, IsEnum, IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

// 虚拟试衣添加DTO
export class EcommerceddDto {
  @ApiProperty({
    description: '脸部图片',
  })
  @IsString()
  @IsNotEmpty({
    message: '脸部图片不能为空',
  })
  face_image: string;

  @ApiProperty({
    description: '全身图',
  })
  @IsString()
  @IsNotEmpty({
    message: '全身图不能为空',
  })
  commerce_image: string;
}

/**
 * @description:扩图添加DTO
 */
export class ReplicateDto {
  @IsString()
  @IsNotEmpty({
    message: '描述不能为空',
  })
  prompt: string;
  @IsString()
  @IsNotEmpty({
    message: '图片不能为空',
  })
  image: string;
}

/**
 * @description:获取列表DTO
 */
export class GetListDto {
  @ApiProperty({
    description: '页码',
    required: false,
  })
  @IsNumber()
  @IsEmpty()
  page: number;

  @ApiProperty({
    description: '每页条数',
    required: false,
  })
  @IsNumber()
  @IsEmpty()
  pageSize: number;
}
