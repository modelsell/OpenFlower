import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, Query } from '@nestjs/common';
import { PicWishService } from './pic-wish.service';
import { CreatePicWishDto } from './dto/create-pic-wish.dto';
import { UpdatePicWishDto } from './dto/update-pic-wish.dto';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { Request } from 'express';
import { AuthGuard } from '@nestjs/passport';
import { EnhanceImageDto } from './dto/enhance-image.dto';
import { InpaintImageDto } from './dto/inpaint-image.dto';

@ApiTags('picWish')
@Controller('picWish')
@UseGuards(AuthGuard('jwt'))
export class PicWishController {
  constructor(private readonly picWishService: PicWishService) { }

  @Get('picResult')
  @ApiOperation({ summary: '获取pic生成任务结果' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  picResult(@Req() req: Request, @Query('id') id: string) {
    return this.picWishService.picResult(Number(req.user.id), id);
  }

  @Post('delPic')
  @ApiOperation({ summary: '删除图片' })
  @ApiParam({ name: 'id', description: '要删除的图片ID' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  delPic(@Req() req: Request) {
    return this.picWishService.delPic(req);
  }

  @Get('getPicList')
  @ApiOperation({ summary: '获取图片列表' })
  @ApiParam({ name: 'page', description: '页数' })
  @ApiParam({ name: 'size', description: '每页数量' })
  @ApiParam({ name: 'type', description: '要查询的图片类型' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getPicList(@Req() req: Request, @Query() params: any) {
    return this.picWishService.getPicList(req, params);
  }

  @Post('segmentation')
  @ApiOperation({ summary: '抠图' })
  @ApiParam({ name: 'image_url', description: '图片链接' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  segmentation(@Req() req: Request) {
    const jsonData = {
      image_url: req.body.image_url,
      sync: 0,
      return_type: 1,
    };
    return this.picWishService.modifyPic(req, jsonData, 'segmentation');
  }

  // @Post('scale')
  // @ApiOperation({ summary: '图片变清晰' })
  // @ApiParam({ name: 'image_url', description: '图片链接' })
  // @UseGuards(JwtAuthGuard)
  // @ApiBearerAuth()
  // scale(@Req() req: Request) {
  //   const jsonData = {
  //     image_url: req.body.image_url,
  //     sync: 0,
  //     type: 'clean',
  //     return_type: 1,
  //   };
  //   return this.picWishService.modifyPic(req, jsonData, 'scale');
  // }

  @Post('segment')
  @ApiOperation({ summary: '抠图' })
  @ApiParam({ name: 'image_url', description: '图片链接' })
  @UseGuards(JwtAuthGuard)
  async segmentImage(@Req() req: Request, @Body() body: { image_url: string }) {
    return await this.picWishService.modifyPic(req, body, 'segmentation');
  }

  @Post('scale')
  @ApiOperation({ summary: '图片增强' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async upscale(@Req() req: Request, @Body() body: EnhanceImageDto) {
    return await this.picWishService.modifyPic(req, body, 'scale');
  }

  @Post('enhance')
  async enhanceImage(@Req() req, @Body() enhanceDto: EnhanceImageDto) {
    return this.picWishService.modifyPic(req, enhanceDto, 'enhance');
  }

  @Post('colorize')
  @ApiOperation({ summary: '图片上色' })
  @ApiParam({ name: 'image_url', description: '图片链接' })
  @UseGuards(JwtAuthGuard)
  async colorize(@Req() req: Request, @Body() body: { image_url: string }) {
    return await this.picWishService.modifyPic(req, body, 'colorize');
  }

  @Post('imgStyle')
  @ApiOperation({ summary: '风格迁移' })
  @ApiParam({ name: 'image_url', description: '图片链接' })
  @UseGuards(JwtAuthGuard)
  async styleTransfer(@Req() req: Request, @Body() body: { image_url: string; style_url: string }) {
    return await this.picWishService.modifyPic(req, body, 'imgStyle');
  }

  @Post('watermark')
  @ApiOperation({ summary: '去除水印' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async removeWatermark(
    @Req() req: Request,
    @Body() body: { imageUrl: string; areas: Array<{ x: number; y: number; w: number; h: number }>; imageWidth?: number; imageHeight?: number; canvasId?: string },
  ) {
    return await this.picWishService.modifyPic(req, body, 'watermark');
  }

  @Post('inpaint')
  @ApiOperation({ summary: '局部重绘（红框 Prompting + Mask 回贴）' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async inpaint(
    @Req() req: Request,
    @Body() body: InpaintImageDto,
  ) {
    return await this.picWishService.modifyPic(req, body, 'inpaint');
  }

  @Post('multiAngle')
  @ApiOperation({ summary: '多角度生成' })
  @ApiParam({ name: 'image_url', description: '图片链接' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async multiAngle(
    @Req() req: Request,
    @Body()
    body: {
      image_url: string;
      horizontal_angle?: number;
      vertical_angle?: number;
      zoom?: number;
      canvasId?: string;
    },
  ) {
    return await this.picWishService.generateMultiAngle(req, body);
  }

  @Post('generatePoster')
  async generatePoster(
    @Req() req: Request,
    @Body()
    body: {
      title: string;
      sub_title?: string;
      body_text?: string;
      prompt_text_zh?: string;
      prompt_text_en?: string;
      wh_ratios?: string;
      lora_name?: string;
      lora_weight?: number;
      ctrl_ratio?: number;
      ctrl_step?: number;
      creative_title_layout?: boolean;
      generate_num?: number;
    },
  ) {
    return await this.picWishService.generatePoster(req, body);
  }

  @Post('focusSegment')
  @ApiOperation({ summary: '焦点编辑：语义分割识别' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async focusSegment(
    @Req() req: Request,
    @Body()
    body: {
      imageUrl: string;
      relX: number;
      relY: number;
      canvasId?: string;
    },
  ) {
    return await this.picWishService.focusSegment(req, body);
  }
}
