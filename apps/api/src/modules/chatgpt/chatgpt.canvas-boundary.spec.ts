import { ForbiddenException } from '@nestjs/common';
import type { Request } from 'express';
import { ChatgptService } from './chatgpt.service';

describe('ChatgptService canvas access', () => {
  const request = { user: { id: 7 }, query: {}, headers: {} } as Request;
  const body = { prompt: 'Draft a caption', model: 'fixture-chat', canvasId: 'canvas-one' };

  function setup() {
    const billingCheckpoint = new Error('Billing checkpoint');
    const prepareBillingOwner = jest.fn().mockRejectedValue(billingCheckpoint);
    const requireCanvasMember = jest.fn().mockResolvedValue(undefined);
    const resolveEnabled = jest.fn();
    const service = Object.assign(Object.create(ChatgptService.prototype), {
      canvasRepo: { findOne: jest.fn().mockResolvedValue({ canvasId: body.canvasId, teamId: 9, teamShareActive: 1 }) },
      canvasAccess: { requireCanvasMember },
      teamService: { isTeamMember: jest.fn().mockResolvedValue(true), getOwnerByCanvas: jest.fn().mockResolvedValue(12) },
      userBalanceService: { prepareBillingOwner },
      modelDisplayConfigService: { clientList: jest.fn().mockResolvedValue([{ model: body.model }]) },
      customChatCredentialService: { resolveEnabled },
    }) as ChatgptService;
    return { service, requireCanvasMember, prepareBillingOwner, billingCheckpoint, resolveEnabled };
  }

  it('checks the canvas before resolving billing and provider credentials', async () => {
    const { service, requireCanvasMember, prepareBillingOwner, resolveEnabled } = setup();
    requireCanvasMember.mockRejectedValue(new ForbiddenException());

    await expect(service.chatProcess(body, request)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.promptOptimize({ ...body, scene: 'text' }, request)).rejects.toBeInstanceOf(ForbiddenException);

    expect(requireCanvasMember).toHaveBeenCalledWith(7, body.canvasId);
    expect(prepareBillingOwner).not.toHaveBeenCalled();
    expect(resolveEnabled).not.toHaveBeenCalled();
  });

  it('uses the owner for an authorized team canvas and the caller for standalone chat', async () => {
    const { service, prepareBillingOwner, billingCheckpoint } = setup();

    await expect(service.chatProcess(body, request)).rejects.toBe(billingCheckpoint);
    await expect(service.chatProcess({ ...body, canvasId: '' }, request)).rejects.toBe(billingCheckpoint);

    expect(prepareBillingOwner.mock.calls).toEqual([[12], [7]]);
  });
});
