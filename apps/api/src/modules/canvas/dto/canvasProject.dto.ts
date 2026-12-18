import { IsString, IsOptional, IsInt, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCanvasProjectDto {
  @ApiProperty({ description: 'Project Name' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({ description: 'Description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Theme Color', required: false })
  @IsOptional()
  @IsString()
  theme?: string;

  @ApiProperty({ description: 'Team ID', required: false })
  @IsOptional()
  @IsInt()
  teamId?: number;
}

export class UpdateCanvasProjectDto {
  @ApiProperty({ description: 'Project ID' })
  @IsNotEmpty()
  @IsInt()
  id: number;

  @ApiProperty({ description: 'Project Name', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ description: 'Description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Theme Color', required: false })
  @IsOptional()
  @IsString()
  theme?: string;

  @ApiProperty({ description: 'Cover Image', required: false })
  @IsOptional()
  @IsString()
  coverImage?: string;

  @ApiProperty({ description: 'Team Share Active (0=private, 1=team visible)', required: false })
  @IsOptional()
  @IsInt()
  teamShareActive?: number;
}

export class MoveCanvasDto {
  @ApiProperty({ description: 'Canvas ID' })
  @IsNotEmpty()
  @IsString()
  canvasId: string;

  @ApiProperty({ description: 'Target Project ID', required: false })
  @IsOptional()
  @IsInt()
  canvasProjectId?: number;
}
