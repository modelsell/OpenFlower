import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModelsellCredentialEntity } from './modelsell-credential.entity';
import { ModelsellCredentialService } from './modelsell-credential.service';
import { ModelsellController } from './modelsell.controller';
import { ModelsellExecutionContext } from './modelsell-context';
import { ModelsellJobRunner } from './modelsell-job-runner';
import { ModelsellRequestContextInterceptor } from './modelsell-request-context.interceptor';
import { ModelsellSupplierService } from './modelsell-supplier.service';
import { ModelsellIdentityEntity } from '../auth/modelsell-identity.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([ModelsellCredentialEntity, ModelsellIdentityEntity])],
  providers: [ModelsellCredentialService, ModelsellExecutionContext, ModelsellJobRunner, ModelsellRequestContextInterceptor, ModelsellSupplierService],
  controllers: [ModelsellController],
  exports: [ModelsellCredentialService, ModelsellExecutionContext, ModelsellJobRunner, ModelsellRequestContextInterceptor],
})
export class ModelsellModule {}
