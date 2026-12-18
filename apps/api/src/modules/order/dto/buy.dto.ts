import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, Min, MaxLength } from 'class-validator';

export class BuyDto {
  @ApiProperty({ example: 1, description: '要购买的套餐Id', required: true })
  @IsInt()
  @Min(1)
  goodsId: number;

  @ApiProperty({ example: 'wxpay', description: '付款方式', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  payType: string;

  @ApiProperty({ example: 1, description: '购买数量', required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(999)
  count: number;

  @ApiProperty({ example: 'stripe', description: '支付平台', required: false })
  @IsOptional()
  @IsIn(['wechat', 'epay', 'mpay', 'hupi', 'stripe'])
  payPlatform?: string;
}
