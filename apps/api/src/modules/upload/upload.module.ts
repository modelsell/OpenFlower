import { Global, Module } from '@nestjs/common';
import { UploadService } from './upload.service';
import { UploadController } from './upload.controller';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { MulterModule } from '@nestjs/platform-express';

@Global()
@Module({
  // imports: [MulterModule.register({
  //   storage: diskStorage({
  //     destination: join(__dirname, "../../../public"),
  //     filename: (_, file, callback) => {
  //       const fileName = `${new Date().getTime() + extname(file.originalname)}`
  //       return callback(null, fileName)
  //     }
  //   })
  // })],
  providers: [UploadService],
  controllers: [UploadController],
  exports: [UploadService],
})
export class UploadModule {}
