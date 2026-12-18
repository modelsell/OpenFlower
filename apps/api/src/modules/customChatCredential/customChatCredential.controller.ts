import { Body, Controller, Delete, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SessionOnlyAuthGuard } from '@/common/auth/jwtAuth.guard';
import { CustomChatCredentialService } from './customChatCredential.service';
import { SaveCustomChatCredentialDto } from './dto/saveCustomChatCredential.dto';

@Controller('customChatCredential')
@ApiTags('customChatCredential')
@ApiBearerAuth()
@UseGuards(SessionOnlyAuthGuard)
export class CustomChatCredentialController {
  constructor(private readonly credentialService: CustomChatCredentialService) {}

  @Get()
  getStatus(@Req() req) {
    return this.credentialService.getStatus(Number(req.user.id));
  }

  @Post()
  save(@Req() req, @Body() body: SaveCustomChatCredentialDto) {
    return this.credentialService.save(Number(req.user.id), body);
  }

  @Delete()
  remove(@Req() req) {
    return this.credentialService.remove(Number(req.user.id));
  }

  @Post('test')
  test(@Req() req, @Body('model') model: string) {
    return this.credentialService.testConnection(Number(req.user.id), model);
  }
}
