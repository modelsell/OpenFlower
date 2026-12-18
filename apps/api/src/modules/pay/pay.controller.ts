import { Body, Controller, Get, Headers, Post, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PayService } from './pay.service';
import { Request } from 'express';

type PaymentRequest = Request & { rawBody?: Buffer };

@Controller('pay')
@ApiTags('pay')
export class PayController {
  constructor(private readonly payService: PayService) {}

  @Post('notify')
  notifyPost(@Body() body, @Req() req: PaymentRequest) {
    return this.payService.notify(body, req);
  }

  @Get('notify')
  notifyGet(@Query() query) {
    return this.payService.notify(query);
  }

  @Post('notify/stripe')
  notifyStripe(@Req() req: PaymentRequest, @Headers('stripe-signature') signature: string) {
    return this.payService.notifyStripe(signature, req.rawBody);
  }
}
