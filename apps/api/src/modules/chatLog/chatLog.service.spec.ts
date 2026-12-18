import { ChatLogService } from './chatLog.service';

describe('ChatLogService chatList', () => {
  it('returns no messages when the requested group does not belong to the user', async () => {
    const chatLogRepository = { find: jest.fn() };
    const chatGroupRepository = { findOne: jest.fn().mockResolvedValue(null) };
    const service = new ChatLogService(chatLogRepository as any, {} as any, chatGroupRepository as any);

    await expect(service.chatList({ user: { id: 3 } } as any, { groupId: 9 })).resolves.toEqual([]);

    expect(chatGroupRepository.findOne).toHaveBeenCalledWith({
      where: { id: 9, userId: 3, isDelete: false },
    });
    expect(chatLogRepository.find).not.toHaveBeenCalled();
  });
});
