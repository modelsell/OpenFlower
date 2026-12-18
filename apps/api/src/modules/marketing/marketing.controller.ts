import { Controller, Get } from '@nestjs/common';
import { MarketingService } from './marketing.service';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('marketing')
@Controller('marketing')
export class MarketingController {
  constructor(private readonly marketingService: MarketingService) {}

  @Get('assets')
  @ApiOperation({ summary: '获取营销素材列表' })
  async getAssets() {
    return await this.marketingService.getAssets();
  }
}
