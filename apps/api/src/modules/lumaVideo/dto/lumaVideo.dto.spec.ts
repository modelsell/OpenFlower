import { ValidationPipe } from '@nestjs/common';
import { lumaVideoAddDto } from './lumaVideo.dto';

describe('lumaVideoAddDto', () => {
  it('retains minimal draft-to-final fields without requiring inherited prompt or ratio', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true });
    const body = { model: 'doubao-seedance-2-5-260628', catalogModel: 'seedance-2.5', mode: 'seedanceModel', draft: false, draft_task_id: 'task_gateway_draft', resolution: '1080p', service_tier: 'default' };
    await expect(pipe.transform(body, { type: 'body', metatype: lumaVideoAddDto })).resolves.toMatchObject(body);
  });
  it('retains Seedance 2.5 options and permits audio-only requests', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true });
    const body = {
      model: 'doubao-seedance-2-5-260628', catalogModel: 'seedance-2.5', mode: 'seedanceModel', duration: -1,
      reference_audio_urls: ['https://example.com/audio.wav'], reference_video_metas: [],
      omni_reference_task_type: 'auto', output_format: 'mov', return_last_frame: true, tools: [{ type: 'web_search' }],
    };
    await expect(pipe.transform(body, { type: 'body', metatype: lumaVideoAddDto })).resolves.toMatchObject(body);
    await expect(pipe.transform({ ...body, model: 'doubao-seedance-2-0-260128', catalogModel: 'seedance-2.0' }, { type: 'body', metatype: lumaVideoAddDto })).rejects.toThrow('Bad Request');
  });

  it('keeps video routing and Seedance fields after global whitelist validation', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true });
    const result = await pipe.transform(
      {
        user_prompt: '生成海边日落',
        aspect_ratio: '16:9',
        mode: 'seedanceModel',
        model: 'doubao-seedance-2-0-mini-260615',
        catalogModel: 'doubao-seedance-2-0-mini-260615',
        cnPrompt: '生成海边日落',
        enPrompt: '生成海边日落',
        seconds: 5,
        resolution: '720p',
        images: ['https://cdn.example.com/reference.png'],
        head_image: 'https://cdn.example.com/head.png',
        tail_image: 'https://cdn.example.com/tail.png',
        generate_audio: false,
        watermark: true,
        reference_video_urls: ['http://media.example.com:9000/preview/reference.mp4'],
      },
      { type: 'body', metatype: lumaVideoAddDto },
    );

    expect(result).toEqual(expect.objectContaining({
      mode: 'seedanceModel',
      model: 'doubao-seedance-2-0-mini-260615',
      catalogModel: 'doubao-seedance-2-0-mini-260615',
      cnPrompt: '生成海边日落',
      enPrompt: '生成海边日落',
      resolution: '720p',
      images: ['https://cdn.example.com/reference.png'],
      head_image: 'https://cdn.example.com/head.png',
      tail_image: 'https://cdn.example.com/tail.png',
      generate_audio: false,
      watermark: true,
      reference_video_urls: ['http://media.example.com:9000/preview/reference.mp4'],
    }));
  });
});
