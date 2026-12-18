import { ApiProperty } from '@nestjs/swagger';

export class SetTemplateDto {
  @ApiProperty({ example: 1, description: '模板 id,新增时不传', required: false })
  id?: number;

  @ApiProperty({ example: '文生图工作流', description: '模板名称', required: true })
  title: string;

  @ApiProperty({ example: '一句话生成多张图', description: '模板简介', required: false })
  description?: string;

  @ApiProperty({ example: 'https://xx/cover.png', description: '封面图 URL', required: false })
  coverUrl?: string;

  @ApiProperty({ description: '画布序列化内容(Y.Doc JSON)', required: false })
  content?: string;

  @ApiProperty({ description: '画布快照 URL', required: false })
  snapshotUrl?: string;

  @ApiProperty({ description: '分类(text/image/video/music/workflow,单选)', required: false })
  category?: string;

  @ApiProperty({ description: '标签', required: false })
  tags?: string[];

  @ApiProperty({ example: 100, description: '排序权重' })
  order?: number;

  @ApiProperty({ example: 1, description: '上下架: 0 下架 1 上架' })
  status?: number;

  @ApiProperty({ description: '内容来源画布 id', required: false })
  sourceCanvasId?: string;
}

export class UseTemplateDto {
  @ApiProperty({ example: 1, description: '模板 id', required: true })
  templateId: number;

  @ApiProperty({ example: 0, description: '新画布归属项目 id', required: false })
  projectId?: number;

  @ApiProperty({ example: 0, description: '新画布归属团队 id(用户当前 active team)', required: false })
  teamId?: number;

  @ApiProperty({ example: '我的画布', description: '新画布标题(不传则用模板标题)', required: false })
  title?: string;
}

export class CaptureFromCanvasDto {
  @ApiProperty({ example: 'c_1700000000_xxxxxx', description: '画布 canvasId', required: true })
  sourceCanvasId: string;
}

export class ListAdminDto {
  @ApiProperty({ example: 1, required: false })
  page?: number;

  @ApiProperty({ example: 20, required: false })
  size?: number;

  @ApiProperty({ required: false })
  title?: string;

  @ApiProperty({ required: false })
  status?: number;
}
