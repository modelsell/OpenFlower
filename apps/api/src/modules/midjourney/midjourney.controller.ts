import { SuperAuthGuard } from '@/common/auth/superAuth.guard';
import { MidjourneyService } from './midjourney.service';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { Body, Controller, Get, Param, Post, Query, Req, Res, UseGuards, Sse, MessageEvent } from '@nestjs/common';
import { Observable } from 'rxjs';
import { ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { downloadPublicImage } from '@/common/utils/publicHttpTarget';
import { Request, Response } from 'express';
import { GetListDto } from './dto/getList.dto';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';

const nonEmptyArray = (...values: any[]): any[] => values.find(value => Array.isArray(value) && value.length > 0) || [];
const nonEmptyUsage = (...values: any[]): any => values.find(value => value && typeof value === 'object' && Object.keys(value).length > 0);

function storedFileInfo(record: any): any {
  try { return typeof record?.fileInfo === 'string' ? JSON.parse(record.fileInfo) : record?.fileInfo || {}; } catch { return {}; }
}

@Controller('midjourney')
export class MidjourneyController {
  constructor(private readonly midjourneyService: MidjourneyService) { }

  @Get('drawList')
  @ApiOperation({ summary: '获取我的绘画列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getDrawList(@Req() req: Request, @Query() params: any) {
    return await this.midjourneyService.getDrawList(req, params);
  }

  @Get('getList')
  @ApiOperation({ summary: '获取绘画列表' })
  async getList(@Query() params: GetListDto) {
    return await this.midjourneyService.getList(params);
  }

  @Get('getFullPrompt')
  @ApiOperation({ summary: '获取绘画列表' })
  async getFullPrompt(@Query('id') id: number) {
    return await this.midjourneyService.getFullPrompt(id);
  }

  @Get('adminDrawList')
  @ApiOperation({ summary: '管理端获取绘画列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async getAdminDrawList(@Req() req: Request, @Query() params: GetListDto) {
    return await this.midjourneyService.getAdminDrawList(req, params);
  }

  @Post('rec')
  @ApiOperation({ summary: '推荐图片' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  async recDraw(@Body() params: any) {
    return await this.midjourneyService.recDraw(params);
  }

  @Post('category')
  @ApiOperation({ summary: '分类图片' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  async categoryDraw(@Body() params: any) {
    return await this.midjourneyService.categoryDraw(params);
  }

  @Post('download')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '下载绘画' })
  async download(@Body('url') url: string, @Res() res: Response) {
    const buffer = await downloadPublicImage(url);
    res.set({ 'Content-Type': 'image/png' });
    res.send(buffer);
  }

  @Post('delete')
  @ApiOperation({ summary: '删除绘画' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async deleteDraw(@Body('id') id: number, @Req() req: Request) {
    return await this.midjourneyService.deleteDraw(id, req);
  }

  @Post('del')
  @ApiOperation({ summary: '删除log' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  async delLog(@Req() req: Request, @Body() body: any) {
    return await this.midjourneyService.delLog(req, body);
  }

  @Post('setPrompt')
  @ApiOperation({ summary: '添加修改prompt提示词' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  async setPrompt(@Req() req: Request, @Body() body: any) {
    return await this.midjourneyService.setPrompt(req, body);
  }

  @Post('delPrompt')
  @ApiOperation({ summary: '添加修改prompt提示词' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  async delPrompt(@Req() req: Request, @Body() body: any) {
    return await this.midjourneyService.delPrompt(req, body);
  }

  @Get('queryPrompts')
  @ApiOperation({ summary: '查询prompt列表' })
  async queryPrompt() {
    return await this.midjourneyService.queryPrompt();
  }

  @Get('proxy')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: '代理图片' })
  @ApiBearerAuth()
  async proxyImg(@Query() params: { url: string }) {
    return await this.midjourneyService.proxyImg(params);
  }

  @Get('fetch')
  @ApiOperation({ summary: '获取种子' })
  @ApiParam({ name: 'message_id', required: true, description: '查询种子id' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getMessageInfo(@Req() req: Request, @Query() params: { message_id: string }) {
    await this.midjourneyService.requireReadableDraw(Number(req.user.id), { message_id: params.message_id });
    return await this.midjourneyService.getMessage(params.message_id, []);
  }

  @Get('task/:message_id/fetch')
  @ApiOperation({ summary: '查询单任务进度' })
  @ApiParam({ name: 'message_id', required: true, description: '任务ID' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getTaskProgress(@Req() req: Request, @Param('message_id') message_id: string) {
    // 传递非空对象以触发进度查询分支（非 seed 查询）
    await this.midjourneyService.requireReadableDraw(Number(req.user.id), { message_id });
    const res = await this.midjourneyService.getMessage(message_id, { type: null });
    return res;
  }

  @Sse('task/:message_id/stream')
  @ApiOperation({ summary: 'SSE：查询单任务进度（事件流）' })
  @ApiParam({ name: 'message_id', required: true, description: '任务ID' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  sseTaskProgress(@Req() req: Request, @Param('message_id') message_id: string): Observable<MessageEvent> {
    const self = this;
    return new Observable<MessageEvent>((subscriber) => {
      let stopped = false;
      const startTime = Date.now();
      const intervalMs = 5000;
      const heartbeatMs = 15000;
      let lastHeartbeat = Date.now();
      const timer = setInterval(async () => {
        if (stopped) return;
        try {
          // 先查询数据库状态作为兜底，确保能及时获取失败状态
          const ownedDraw = await self.midjourneyService.requireActiveDraw(req, { message_id });
          let dbRec: any = null;
          try {
            dbRec = ownedDraw;
            // 如果数据库状态是失败，直接返回错误，不再查询上游
            if (dbRec && (dbRec.status === 4 || dbRec.status === 5)) {
              const msg = dbRec.failedReason || (dbRec.status === 5 ? '任务超时' : '任务执行失败');
              // 只发送一个error事件，避免前端重复弹窗
              subscriber.next({ type: 'error', data: { type: 'error', message: msg, status: dbRec.status === 4 ? 'FAILURE' : 'TIMEOUT' } });
              clearInterval(timer);
              stopped = true;
              subscriber.complete();
              return;
            }
          } catch (dbErr) {
            // 数据库查询失败不影响上游查询
          }

          const res: any = await self.midjourneyService.getMessage(message_id, { type: null });
          const status = res?.status;
          const progress = res?.progress;
          let imageUrl = res?.imageUrl;
          let imageUrls = res?.imageUrls;
          // normalize partnerTaskInfo.imgUrls -> imgUrls/imageUrls
          const partnerImgUrls = Array.isArray(res?.partnerTaskInfo?.imgUrls) ? res.partnerTaskInfo.imgUrls : [];
          const clean = (u: any) =>
            String((typeof u === 'string' ? u : u?.url || '') || '')
              .replace(/`/g, '')
              .trim();
          const imgUrls = partnerImgUrls.map((it: any) => clean(it)).filter((u: string) => !!u);
          if (imgUrls.length > 0) {
            imageUrls = imgUrls.map((u: string) => ({ url: u }));
            if (!imageUrl) imageUrl = imgUrls[0];
          }
          // sanitize single imageUrl
          if (imageUrl) imageUrl = clean(imageUrl);

          // heartbeat
          if (Date.now() - lastHeartbeat >= heartbeatMs) {
            subscriber.next({ type: 'heartbeat', data: { type: 'heartbeat', t: Date.now() } });
            lastHeartbeat = Date.now();
          }

          // progress event
          subscriber.next({ type: 'progress', data: { type: 'progress', status, progress, message_id } });

          const isDone =
            status === 'SUCCESS' ||
            status === 'FAILURE' ||
            String(progress || '').replace('%', '') === '100' ||
            !!imageUrl ||
            (Array.isArray(imageUrls) && imageUrls.length > 0);
          if (isDone) {
            // 上游明确失败时：直接从 getMessage 返回值读取 failReason，无需等 drawFailed 写入DB（避免竞态）
            if (status === 'FAILURE') {
              const failMsg =
                res?.failReason ||
                res?.partnerTaskInfo?.comment ||
                '图片生成失败，请稍后重试';
              subscriber.next({ type: 'error', data: { type: 'error', message: failMsg, status: 'FAILURE' } });
              clearInterval(timer);
              stopped = true;
              subscriber.complete();
              return;
            }
            let layers = nonEmptyArray(res?.layers);
            let usage = nonEmptyUsage(res?.usage);
            let svgUsage = nonEmptyUsage(res?.svg_usage);
            let images = nonEmptyArray(res?.images, imageUrls);
            if (status === 'SUCCESS' && (!imageUrl || !nonEmptyArray(imageUrls).length || !layers.length || !usage)) {
              try {
                const rec: any = await (self as any).midjourneyService.midjourneyEntity.findOne({ where: { message_id: message_id } });
                if (rec?.fileInfo) {
                  const fi = storedFileInfo(rec);
                  const imgs = Array.isArray(fi?.images) ? fi.images.map((i: any) => ({ ...i, url: i.cosUrl || i.originalUrl })) : [];
                  if (imgs.length > 0) {
                    if (!imageUrl || !nonEmptyArray(imageUrls).length) {
                      imageUrls = imgs;
                      imageUrl = imgs[0]?.url || imageUrl;
                    }
                  } else if (fi?.cosUrl && (!imageUrl || !nonEmptyArray(imageUrls).length)) {
                    imageUrl = fi.cosUrl;
                    imageUrls = [{ url: fi.cosUrl }];
                  }
                  images = nonEmptyArray(res?.images, imgs, imageUrls);
                  layers = nonEmptyArray(layers, rec?.layers, fi?.layers);
                  usage = nonEmptyUsage(usage, rec?.usage, fi?.usage);
                  svgUsage = nonEmptyUsage(svgUsage, rec?.svg_usage, fi?.svg_usage);
                }
              } catch { }
            }
            const imgUrlsOut = Array.isArray(imageUrls) ? imageUrls.map((x: any) => clean(x)).filter(Boolean) : imgUrls;
            await self.midjourneyService.requireActiveDraw(req, { message_id });
            subscriber.next({ type: 'result', data: { type: 'result', status, progress, imageUrl, imageUrls, images, layers, usage, svg_usage: svgUsage, imgUrls: imgUrlsOut } });
            subscriber.next({ type: 'done', data: { type: 'done', durationSpent: Math.floor((Date.now() - startTime) / 1000) } });
            clearInterval(timer);
            stopped = true;
            subscriber.complete();
          }
        } catch (err: any) {
          if ([401, 403, 404].includes(err?.getStatus?.())) {
            stopped = true;
            subscriber.next({ type: 'denied', data: {} });
            subscriber.complete();
            return;
          }
          // 不中断流，继续轮询，避免瞬时错误导致进度查询终止
          subscriber.next({ type: 'error', data: { type: 'error', message: err?.message || 'fetch error' } });
        }
      }, intervalMs);

      return () => {
        stopped = true;
        clearInterval(timer);
      };
    });
  }

  @Sse('task/by-id/:id/stream')
  @ApiOperation({ summary: 'SSE：按数据库ID查询任务进度（事件流）' })
  @ApiParam({ name: 'id', required: true, description: '数据库记录ID' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  sseTaskProgressById(@Req() req: Request, @Param('id') id: string): Observable<MessageEvent> {
    const self = this;
    const rid = Number(id);
    return new Observable<MessageEvent>((subscriber) => {
      let stopped = false;
      const startTime = Date.now();
      const intervalMs = 5000;
      const heartbeatMs = 15000;
      let lastHeartbeat = Date.now();

      // 1. 发送轻量首包（激活包）：避免在首次 poll 5秒间隔期间因静默被 Nginx/Vite代理判定为超时并掐断连接
      subscriber.next({ type: 'heartbeat', data: { type: 'heartbeat', t: Date.now() } });

      const poll = async () => {
        if (stopped) return;
        try {
          const rec: any = await self.midjourneyService.requireActiveDraw(req, { id: rid });
          if (!rec) {
            subscriber.next({ type: 'error', data: { type: 'error', message: 'record not found' } });
            stopped = true;
            subscriber.complete();
            return;
          }

          // heartbeat
          if (Date.now() - lastHeartbeat >= heartbeatMs) {
            subscriber.next({ type: 'heartbeat', data: { type: 'heartbeat', t: Date.now() } });
            lastHeartbeat = Date.now();
          }

          // 优先检查数据库失败状态，避免上游查询失败导致前端无法获取失败信息
          if (rec.status === 4 || rec.status === 5) {
            const msg = rec.failedReason || (rec.status === 5 ? '任务超时' : '任务执行失败');
            // 只发送一个error事件，避免前端重复弹窗
            subscriber.next({ type: 'error', data: { type: 'error', message: msg, status: rec.status === 4 ? 'FAILURE' : 'TIMEOUT' } });
            stopped = true;
            subscriber.complete();
            return;
          }

          const mid = rec.message_id;
          if (mid) {
            const res: any = await self.midjourneyService.getMessage(mid, { type: null });
            const status = res?.status;
            const progress = res?.progress;
            let imageUrl = res?.imageUrl;
            let imageUrls = res?.imageUrls;
            const partnerImgUrls = Array.isArray(res?.partnerTaskInfo?.imgUrls) ? res.partnerTaskInfo.imgUrls : [];
            const clean = (u: any) =>
              String((typeof u === 'string' ? u : u?.url || '') || '')
                .replace(/`/g, '')
                .trim();
            const imgUrls = partnerImgUrls.map((it: any) => clean(it)).filter((u: string) => !!u);
            if (imgUrls.length > 0) {
              imageUrls = imgUrls.map((u: string) => ({ url: u }));
              if (!imageUrl) imageUrl = imgUrls[0];
            }
            if (imageUrl) imageUrl = clean(imageUrl);
            subscriber.next({ type: 'progress', data: { type: 'progress', status, progress, message_id: mid } });
            // 上游明确失败时：直接从 getMessage 返回值读取 failReason，无需等 drawFailed 写入DB（避免竞态）
            if (status === 'FAILURE') {
              const failMsg =
                res?.failReason ||
                res?.partnerTaskInfo?.comment ||
                rec.failedReason ||
                '图片生成失败，请稍后重试';
              subscriber.next({ type: 'error', data: { type: 'error', message: failMsg, status: 'FAILURE' } });
              stopped = true;
              subscriber.complete();
              return;
            }
            const isDone =
              status === 'SUCCESS' ||
              String(progress || '').replace('%', '') === '100' ||
              !!imageUrl ||
              (Array.isArray(imageUrls) && imageUrls.length > 0);
            if (isDone) {
              const fi = storedFileInfo(rec);
              const storedImages = nonEmptyArray(rec?.images, fi?.images).map(item => ({ ...item, url: item.cosUrl || item.url || item.originalUrl }));
              if (!nonEmptyArray(imageUrls).length && storedImages.length) imageUrls = storedImages;
              if (!imageUrl) imageUrl = imageUrls?.[0]?.url || fi?.cosUrl;
              const images = nonEmptyArray(res?.images, storedImages, imageUrls);
              const layers = nonEmptyArray(res?.layers, rec?.layers, fi?.layers);
              const usage = nonEmptyUsage(res?.usage, rec?.usage, fi?.usage);
              const svgUsage = nonEmptyUsage(res?.svg_usage, rec?.svg_usage, fi?.svg_usage);
              const imgUrlsOut = Array.isArray(imageUrls) ? imageUrls.map((x: any) => clean(x)).filter(Boolean) : imgUrls;
              await self.midjourneyService.requireActiveDraw(req, { id: rid });
              subscriber.next({ type: 'result', data: { type: 'result', status, progress, imageUrl, imageUrls, images, layers, usage, svg_usage: svgUsage, imgUrls: imgUrlsOut } });
              subscriber.next({ type: 'done', data: { type: 'done', durationSpent: Math.floor((Date.now() - startTime) / 1000) } });
              stopped = true;
              subscriber.complete();
            }
          } else {
            // 无 message_id 时使用 DB 文件信息判断
            if (rec.status === 4 || rec.status === 5) {
              const msg = rec.failedReason || (rec.status === 5 ? '任务超时' : '任务执行失败');
              subscriber.next({ type: 'error', data: { type: 'error', message: msg, status: rec.status } });
              stopped = true;
              subscriber.complete();
              return;
            }
            let imgUrls: any[] = [];
            const fi = storedFileInfo(rec);
            try {
              if (fi?.images && Array.isArray(fi.images)) {
                imgUrls = fi.images.map((i: any) => ({ ...i, url: i.cosUrl || i.originalUrl }));
              } else if (fi?.cosUrl) {
                imgUrls = [{ url: fi.cosUrl }];
              }
            } catch { }
            if (imgUrls.length > 0) {
              subscriber.next({
                type: 'result',
                data: {
                  type: 'result',
                  status: 'SUCCESS',
                  progress: '100%',
                  imageUrl: imgUrls[0]?.url || null,
                  imageUrls: imgUrls,
                  images: imgUrls,
                  layers: nonEmptyArray(rec?.layers, fi?.layers),
                  usage: nonEmptyUsage(rec?.usage, fi?.usage),
                  svg_usage: nonEmptyUsage(rec?.svg_usage, fi?.svg_usage),
                  imgUrls: imgUrls.map((x) => x.url),
                },
              });
              subscriber.next({ type: 'done', data: { type: 'done', durationSpent: Math.floor((Date.now() - startTime) / 1000) } });
              stopped = true;
              subscriber.complete();
            } else {
              // 3. 针对不同状态进行更加安全的伪进度下发
              let p = typeof rec.progress === 'string' ? parseInt(rec.progress.replace('%', ''), 10) : Number(rec.progress);

              // 仅在明确进入“绘制中”(status=2) 但暂无进度时，才下发 1% 进度激活前端的绘制加载状态
              if (rec.status === 2 && (isNaN(p) || p <= 0)) {
                p = 1;
              }
              const progressStr = (isNaN(p) || p === 0) ? rec.progress : `${p}%`;

              subscriber.next({ type: 'progress', data: { type: 'progress', status: rec.status, progress: progressStr, message_id: null } });
            }
          }
        } catch (err: any) {
          if ([401, 403, 404].includes(err?.getStatus?.())) {
            stopped = true;
            subscriber.next({ type: 'denied', data: {} });
            subscriber.complete();
            return;
          }
          // 不中断流，继续轮询，避免瞬时错误导致进度查询终止
          subscriber.next({ type: 'error', data: { type: 'error', message: err?.message || 'fetch error' } });
        }
      };

      // 撤销首次全局 poll()，利用刚进入时的首包心跳激活网络，保护第三方 API 频次限制，并依靠 timer 继续 5 秒轮询
      const timer = setInterval(poll, intervalMs);

      return () => {
        stopped = true;
        clearInterval(timer);
      };
    });
  }
}
