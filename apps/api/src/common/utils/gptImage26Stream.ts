import { HttpException, HttpStatus } from '@nestjs/common';
import { StringDecoder } from 'node:string_decoder';

/** Consume Images API SSE inside the job worker; previews never become completed task assets. */
export async function consumeGptImage26Stream(source: AsyncIterable<Buffer | string> | string): Promise<Record<string, any>> {
  const decoder = new StringDecoder('utf8');
  const result: Record<string, any> = { data: [] };
  let pending = '';
  let dataLines: string[] = [];
  let eventType = '';

  const dispatch = () => {
    const payload = dataLines.join('\n');
    const event = eventType;
    dataLines = [];
    eventType = '';
    if (!payload || payload === '[DONE]') return;
    let value: any;
    try { value = JSON.parse(payload); } catch { throw new HttpException('图片流式响应包含无效 JSON', HttpStatus.BAD_GATEWAY); }
    const type = value.type || event;
    if (value.error || type === 'error' || String(type).endsWith('.failed')) throw new HttpException('图片流式生成失败，请检查模型权限和请求参数', HttpStatus.BAD_GATEWAY);
    if (type === 'image_generation.completed' || type === 'image_edit.completed') {
      if (typeof value.b64_json !== 'string' || !value.b64_json) throw new HttpException('图片完成事件缺少 b64_json', HttpStatus.BAD_GATEWAY);
      const { type: _type, b64_json, ...metadata } = value;
      result.data.push({ b64_json, ...metadata });
      for (const key of ['background', 'output_format', 'quality', 'size', 'safety_identifier', 'usage', 'svg_usage']) {
        if (value[key] !== undefined) result[key] = value[key];
      }
      if (value.created_at !== undefined) result.created = value.created_at;
    }
  };

  const line = (text: string) => {
    if (!text) dispatch();
    else if (text.startsWith('data:')) dataLines.push(text.slice(5).replace(/^ /, ''));
    else if (text.startsWith('event:')) eventType = text.slice(6).trim();
  };

  const read = (chunk: string) => {
    pending += chunk;
    let newline: number;
    while ((newline = pending.indexOf('\n')) >= 0) {
      line(pending.slice(0, newline).replace(/\r$/, ''));
      pending = pending.slice(newline + 1);
    }
  };

  if (typeof source === 'string') read(source);
  else if (source && typeof source[Symbol.asyncIterator] === 'function') {
    for await (const chunk of source) read(typeof chunk === 'string' ? chunk : decoder.write(chunk));
    read(decoder.end());
  } else throw new HttpException('上游未返回有效的图片 SSE 流', HttpStatus.BAD_GATEWAY);
  if (pending) line(pending.replace(/\r$/, ''));
  dispatch();
  if (!result.data.length) throw new HttpException('图片流已结束但未收到完成事件', HttpStatus.BAD_GATEWAY);
  return result;
}
