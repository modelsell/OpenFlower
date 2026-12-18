import { IsArray, IsNumber, IsOptional, IsString, ValidateNested, Min, ArrayMaxSize } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class BatchImportUserItemDto {
    @ApiProperty({ description: '用户名' })
    @IsString()
    name: string;

    @ApiProperty({ description: '用户邮箱' })
    @IsString()
    email: string;

    @ApiProperty({ description: '用户密码（明文）' })
    @IsString()
    password: string;

    @ApiProperty({ description: '用户手机号（选填）', required: false })
    @IsOptional()
    @IsString()
    phone?: string;

    @ApiProperty({ description: '赠送绘画额度积分（drawMjCount）', type: Number })
    @IsNumber()
    @Min(0)
    drawMjCount: number;
}

export class BatchImportUsersDto {
    @ApiProperty({ description: '用户列表，最多 500 条', type: [BatchImportUserItemDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @ArrayMaxSize(500, { message: '单次导入最多支持 500 条用户' })
    @Type(() => BatchImportUserItemDto)
    users: BatchImportUserItemDto[];

    @ApiProperty({ description: '统一开通的套餐ID（选填）', required: false })
    @IsOptional()
    @IsNumber()
    packageId?: number;
}
