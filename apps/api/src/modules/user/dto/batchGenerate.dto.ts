import { IsNumber, IsOptional, IsString, Min, Max, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class BatchGenerateUsersDto {
    @ApiProperty({ description: '账号前缀，例如 test2024_' })
    @IsString()
    @IsNotEmpty({ message: '账号前缀不能为空' })
    prefix: string;

    @ApiProperty({ description: '生成数量，最多 500', type: Number })
    @IsNumber()
    @Min(1, { message: '生成数量至少为 1' })
    @Max(500, { message: '单次最多生成 500 个账号' })
    count: number;

    @ApiProperty({ description: '统一密码（明文）' })
    @IsString()
    @IsNotEmpty({ message: '密码不能为空' })
    password: string;

    @ApiProperty({ description: '赠送绘画额度积分（drawMjCount）', type: Number })
    @IsNumber()
    @Min(0)
    drawMjCount: number;

    @ApiProperty({ description: '统一开通的套餐ID（选填）', required: false })
    @IsOptional()
    @IsNumber()
    packageId?: number;
}
