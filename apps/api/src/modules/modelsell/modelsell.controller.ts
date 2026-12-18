import { Body, Controller, Delete, Get, Header, Post, Req, UseGuards, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SessionOnlyAuthGuard } from '@/common/auth/jwtAuth.guard';
import { SaveModelsellCredentialDto } from './dto/save-modelsell-credential.dto';
import { SetModelsellExecutionModeDto } from './dto/set-modelsell-execution-mode.dto';
import { ModelsellCredentialService } from './modelsell-credential.service';
import { ModelsellSupplierService } from './modelsell-supplier.service';
import { SelectModelsellSupplierDto } from './dto/select-modelsell-supplier.dto';

@Controller('modelsell')
@ApiTags('modelsell')
@ApiBearerAuth()
@UseGuards(SessionOnlyAuthGuard)
export class ModelsellController {
  constructor(
    private readonly credentialService: ModelsellCredentialService,
    private readonly supplierService: ModelsellSupplierService,
  ) {}

  @Get('suppliers')
  @Header('Cache-Control', 'no-store')
  getSuppliers(@Req() req) {
    return this.supplierService.list(Number(req.user.id));
  }

  @Post('supplier')
  @Header('Cache-Control', 'no-store')
  selectSupplier(@Req() req, @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })) body: SelectModelsellSupplierDto) {
    return this.supplierService.select(Number(req.user.id), body.group, body.routingStrategy);
  }

  @Get('credential')
  getCredential(@Req() req) {
    return this.credentialService.getStatus(Number(req.user.id));
  }

  @Post('credential')
  saveCredential(@Req() req, @Body() body: SaveModelsellCredentialDto) {
    return this.credentialService.save(Number(req.user.id), body);
  }

  @Post('mode')
  setExecutionMode(@Req() req, @Body() body: SetModelsellExecutionModeDto) {
    return this.credentialService.setExecutionMode(Number(req.user.id), body.mode);
  }

  @Delete('credential')
  removeCredential(@Req() req) {
    return this.credentialService.remove(Number(req.user.id));
  }

  @Post('test')
  testConnection(@Req() req) {
    return this.credentialService.testConnection(Number(req.user.id));
  }
}
