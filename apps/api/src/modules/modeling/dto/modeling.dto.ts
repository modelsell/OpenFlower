import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';

export class addModelingDto {
  // mode
  @ApiProperty({ description: '模式 mode' })
  mode: Modeling.Mode;

  // type
  @ApiProperty({ description: '类型 type' })
  type: Modeling.Tripo3dType;

  // 使用的模型
  @ApiProperty({ description: '使用的模型 model' })
  model_version: string;

  // 提示词
  @ApiProperty({ description: '正面提示词' })
  prompt: string;

  // fileList
  @ApiProperty({ description: '文件 用来从第三方upload取file_token' })
  fileList: string[];

  // 负面提示词
  @ApiProperty({ description: '负面提示词' })
  negative_prompt: string;

  // 文字种子
  @ApiProperty({ description: '文字种子' })
  text_seed: string;

  // 模型种子
  @ApiProperty({ description: '模型种子' })
  model_seed: string;

  // 最大面数
  @ApiProperty({ description: '最大面数' })
  faces_limit: number;

  // 纹理
  @ApiProperty({ description: '纹理' })
  texture: boolean;

  // 纹理种子
  @ApiProperty({ description: '纹理种子' })
  texture_seed: number;

  // pbr
  @ApiProperty({ description: 'pbr' })
  pbr: boolean;

  // 原模型的task_id
  @ApiProperty({ description: '原模型的task_id' })
  draft_model_task_id: string;

  // 正交投影和透视投影
  @ApiProperty({ description: '正交投影和透视投影' })
  orthographic_projection: boolean;

  // 模型的名称
  @ApiProperty({ description: '视图模型的方向' })
  viewMode: string;
}

export class modelingFindDto {
  @ApiProperty({ description: 'page' })
  page: number;

  @ApiProperty({ description: 'pageSize' })
  pageSize: number;
}

export class modelingDelDto {
  // id
  @ApiProperty({ description: 'id' })
  @IsNotEmpty({ message: 'id不能为空' })
  id: number;
}
