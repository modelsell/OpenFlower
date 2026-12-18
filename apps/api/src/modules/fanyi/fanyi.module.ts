import { Global, Module } from '@nestjs/common';
import { FanyiService } from './fanyi.service';
import { FanyiController } from './fanyi.controller';
import { ChatgptService } from '../chatgpt/chatgpt.service';

@Global()
@Module({
  providers: [FanyiService],
  controllers: [FanyiController],
  exports: [FanyiService],
  imports: [],
})
export class FanyiModule {}
