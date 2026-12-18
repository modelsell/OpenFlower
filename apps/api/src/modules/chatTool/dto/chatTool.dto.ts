import { IsEmpty, IsEnum, IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class chatToolAddDto {
  @ApiProperty({ description: '分类ID' })
  @IsNumber()
  @IsNotEmpty({
    message: '分类不能为空',
  })
  categoryId: number;

  @ApiProperty({ description: '调教文案' })
  @IsNotEmpty({
    message: '调教文案不能为空',
  })
  comment: string;

  @ApiProperty({ description: '配置' })
  @IsNotEmpty({
    message: '配置不能为空',
  })
  form: ChatTool.FormType[];

  @ApiProperty({ description: '封面' })
  @IsNotEmpty({
    message: '封面不能为空',
  })
  cover: string;

  @ApiProperty({ description: '标题' })
  @IsNotEmpty({
    message: '标题不能为空',
  })
  title: string;

  @ApiProperty({ description: '排序' })
  @IsNotEmpty({
    message: '排序不能为空',
  })
  sort: number;

  @ApiProperty({ description: '描述' })
  @IsNotEmpty({
    message: '描述不能为空',
  })
  tips: string;
}

export class chatToolUpdateDto extends chatToolAddDto {
  @ApiProperty({ description: 'ID' })
  @IsNotEmpty({
    message: 'ID不能为空',
  })
  id: number;
}

export class chatToolFindDto {
  @ApiProperty({ description: '分类ID' })
  categoryId?: number;

  @ApiProperty({ description: '标题' })
  title?: string;

  @ApiProperty({ description: '页码' })
  page?: number;

  @ApiProperty({ description: '每页数量' })
  pageSize?: number;

  @ApiProperty({ description: '状态' })
  status: 0 | 1;
}

export class chatToolAnswerDTO {
  @ApiProperty({
    description: 'chatToolId',
  })
  @IsNumber()
  @IsNotEmpty()
  chatToolId: number;

  @ApiProperty({
    description: '模型',
  })
  @IsString()
  @IsNotEmpty()
  model: string;

  @ApiProperty({
    description: '问题',
  })
  @IsNotEmpty()
  question: {
    [key: string]: string;
  };
}
