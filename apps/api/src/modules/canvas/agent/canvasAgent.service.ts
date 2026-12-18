import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { Repository } from 'typeorm';
import { ChatgptService } from '@/modules/chatgpt/chatgpt.service';
import { ModelDisplayConfigService } from '@/modules/modelDisplayConfig/modelDisplayConfig.service';
import { TeamService } from '@/modules/team/team.service';
import { CanvasEntity } from '../canvas.entity';
import { CanvasShareMemberEntity } from '../canvasShareMember.entity';
import {
  buildCanvasAgentPrompt,
  canvasAgentSystemMessage,
  CanvasAgentModels,
  normalizeCanvasAgentTurn,
  parseCanvasAgentResponse,
} from './canvasAgent.protocol';
import { collectCanvasAgentImages } from './canvasAgent.vision';

@Injectable()
export class CanvasAgentService {
  constructor(
    @InjectRepository(CanvasEntity) private readonly canvasRepo: Repository<CanvasEntity>,
    @InjectRepository(CanvasShareMemberEntity) private readonly shareRepo: Repository<CanvasShareMemberEntity>,
    private readonly teamService: TeamService,
    private readonly chatgptService: ChatgptService,
    private readonly modelDisplayConfigService: ModelDisplayConfigService,
  ) {}

  private async assertCanEdit(canvasId: string, userId: number): Promise<void> {
    if (!Number.isSafeInteger(userId) || userId < 1) throw new UnauthorizedException();
    const canvas = await this.canvasRepo.findOne({ where: { canvasId } });
    if (!canvas || canvas.deletedAt) throw new NotFoundException('画布不存在');
    if (Number(canvas.userId) === userId) return;
    if (canvas.teamId) {
      if (Number(canvas.teamShareActive) === 1 && await this.teamService.isTeamMember(canvas.teamId, userId)) return;
      throw new ForbiddenException('你没有编辑此画布的权限');
    }
    const share = await this.shareRepo.findOne({ where: { canvasId, userId, active: 1 } });
    if (!share) throw new ForbiddenException('你没有编辑此画布的权限');
  }

  async turn(raw: unknown, req: Request) {
    const turn = normalizeCanvasAgentTurn(raw);
    await this.assertCanEdit(turn.canvasId, Number(req.user?.id));
    const [chat, image, video] = await Promise.all([
      this.modelDisplayConfigService.clientList('chat'),
      this.modelDisplayConfigService.clientList('image'),
      this.modelDisplayConfigService.clientList('video'),
    ]);
    const modelNames = (items: { model: string }[]) => [...new Set(items.map((item) => item.model).filter(Boolean))];
    const models: CanvasAgentModels = { text: modelNames(chat), image: modelNames(image), video: modelNames(video), music: [] };
    const model = turn.model || models.text[0];
    if (!model || !models.text.includes(model)) throw new BadRequestException('请先选择后台已启用的对话模型');
    const selectedModel = chat.find((item) => item.model === model);
    const images = await collectCanvasAgentImages(turn.context, selectedModel?.capabilities);

    // One planning call only. Existing chatProcess resolves team payer/credentials and applies the normal chat charge.
    const output: any = await this.chatgptService.chatProcess({
      canvasId: turn.canvasId,
      prompt: buildCanvasAgentPrompt(turn, models),
      model,
      systemMessage: canvasAgentSystemMessage(images.length),
      ...(images.length ? { file_url: images } : {}),
      options: { model, enableTools: false, usingNetwork: false },
    }, req, undefined, () => undefined, { axiosData: { canvasId: turn.canvasId }, feeDeduction: true });

    // Recheck after the provider call in case editing permission changed while the model was planning.
    await this.assertCanEdit(turn.canvasId, Number(req.user?.id));
    return {
      ...parseCanvasAgentResponse(typeof output === 'string' ? output : output?.text, turn.context, models),
      contextInfo: { imageCount: images.length, visionEnabled: images.length > 0 },
    };
  }
}
