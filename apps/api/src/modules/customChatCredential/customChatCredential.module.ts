import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomChatCredentialController } from './customChatCredential.controller';
import { CustomChatCredentialEntity } from './customChatCredential.entity';
import { CustomChatCredentialService } from './customChatCredential.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([CustomChatCredentialEntity])],
  controllers: [CustomChatCredentialController],
  providers: [CustomChatCredentialService],
  exports: [CustomChatCredentialService],
})
export class CustomChatCredentialModule {}
