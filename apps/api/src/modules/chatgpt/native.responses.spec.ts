import axios from 'axios';
import { Readable } from 'node:stream';
import { runNativeChat } from './native';

jest.mock('axios');
jest.mock('./openai', () => ({ getTokenCount: jest.fn().mockReturnValue(0) }));
jest.mock('@/common/utils/compileNetwork', () => ({ compileNetwork: jest.fn() }));

describe('native Responses chat request', () => {
  const params = {
    apiKey: 'test-key',
    model: 'gpt-5.6-sol',
    proxyUrl: 'https://gateway.example/v1',
  };
  const response = {
    id: 'resp-test',
    output: [{
      type: 'message',
      role: 'assistant',
      content: [{ type: 'output_text', text: '下一轮回复', annotations: [] }],
    }],
  };
  const post = axios.post as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    post.mockResolvedValue({ data: response });
  });

  it.each([
    ['plain text', { content: '历史回复' }],
    ['text blocks', { content: [{ type: 'text', text: '历史回复' }] }],
    ['string blocks', { content: ['历史回复'] }],
    ['contentBlocks', { content: 'fallback', contentBlocks: [{ type: 'text', text: '历史回复' }] }],
  ])('replays assistant %s with output content', async (_label, history) => {
    post.mockImplementation(async (_url, payload) => {
      for (const message of payload.input) {
        if (message.role === 'assistant' && message.content.some((part: any) => !['output_text', 'refusal'].includes(part.type))) {
          throw new Error("status_code=400, Invalid value: 'input_text'. Supported values are: 'output_text' and 'refusal'.");
        }
      }
      return { data: response };
    });

    await expect(runNativeChat({
      ...params,
      messages: [
        { role: 'user', content: '上一轮问题' },
        { role: 'assistant', ...history },
        { role: 'user', content: '继续' },
      ],
    })).resolves.toMatchObject({ id: 'resp-test', text: '下一轮回复' });

    expect(post).toHaveBeenCalledWith('https://gateway.example/v1/responses', {
      model: 'gpt-5.6-sol',
      stream: false,
      input: [
        { role: 'user', content: [{ type: 'input_text', text: '上一轮问题' }] },
        { role: 'assistant', content: [{ type: 'output_text', text: '历史回复', annotations: [] }] },
        { role: 'user', content: [{ type: 'input_text', text: '继续' }] },
      ],
    }, expect.any(Object));
  });

  it('preserves instructions and user text/image inputs in a new conversation', async () => {
    await runNativeChat({
      ...params,
      messages: [
        { role: 'system', content: '系统指令' },
        { role: 'developer', content: [{ type: 'text', text: '开发者指令' }] },
        { role: 'user', content: [
          { type: 'text', text: '描述图片' },
          { type: 'image_url', image_url: { url: 'https://cdn.example/image.png' } },
          { type: 'image', data: 'aW1hZ2U=', mimeType: 'image/png' },
        ] },
      ],
    });

    expect(post.mock.calls[0][1].input).toEqual([
      { role: 'system', content: [{ type: 'input_text', text: '系统指令' }] },
      { role: 'developer', content: [{ type: 'input_text', text: '开发者指令' }] },
      { role: 'user', content: [
        { type: 'input_text', text: '描述图片' },
        { type: 'input_image', image_url: 'https://cdn.example/image.png' },
        { type: 'input_image', image_url: 'data:image/png;base64,aW1hZ2U=' },
      ] },
    ]);
  });

  it('streams the next reply while sending valid assistant history', async () => {
    const events = [
      { type: 'response.created', response: { id: 'resp-test' } },
      { type: 'response.output_text.delta', delta: '下一轮' },
      { type: 'response.output_text.delta', delta: '回复' },
      { type: 'response.completed', response },
    ];
    post.mockResolvedValue({ data: Readable.from(events.map((event) => `data: ${JSON.stringify(event)}\n\n`)) });
    const onProgress = jest.fn();

    await expect(runNativeChat({
      ...params,
      messages: [
        { role: 'assistant', content: '历史回复' },
        { role: 'user', content: '继续' },
      ],
      onProgress,
    })).resolves.toMatchObject({ id: 'resp-test', text: '下一轮回复' });

    expect(post.mock.calls[0][1]).toMatchObject({
      stream: true,
      input: [
        { role: 'assistant', content: [{ type: 'output_text', text: '历史回复', annotations: [] }] },
        { role: 'user', content: [{ type: 'input_text', text: '继续' }] },
      ],
    });
    expect(post.mock.calls[0][2]).toMatchObject({ responseType: 'stream' });
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({ text: '下一轮回复', isFinish: true }));
  });

  it('preserves function call outputs and their call IDs', async () => {
    await runNativeChat({
      ...params,
      messages: [
        { role: 'tool', tool_call_id: 'call-tool', content: '4' },
        { role: 'function', tool_call_id: 'call-function', content: '结果' },
      ],
    });

    expect(post.mock.calls[0][1].input).toEqual([
      { type: 'function_call_output', call_id: 'call-tool', output: '4' },
      { type: 'function_call_output', call_id: 'call-function', output: '结果' },
    ]);
  });
});
