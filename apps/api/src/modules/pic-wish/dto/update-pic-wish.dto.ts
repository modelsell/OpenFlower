import { PartialType } from '@nestjs/swagger';
import { CreatePicWishDto } from './create-pic-wish.dto';

export class UpdatePicWishDto extends PartialType(CreatePicWishDto) {}
