import axios, { AxiosRequestConfig } from 'axios';
import { get_encoding } from '@dqbd/tiktoken';
import { removeSpecialCharacters } from '@/common/utils';
import { Logger } from '@nestjs/common';
import { createPublicOnlyAgents, normalizePublicHttpTarget } from '@/common/utils/publicHttpTarget';

const tokenizer = get_encoding('cl100k_base');

interface SendMessageResult {
  id?: string;
  text: string;
  role?: string;
  detail?: any;
  reasoning_content?: string;
}

function getFullUrl(proxyUrl) {
  const fallback = 'https://api.openai.com';
  if (!proxyUrl) return `${fallback}/v1/chat/completions`;
  const processedUrl = proxyUrl.endsWith('/') ? proxyUrl.slice(0, -1) : proxyUrl;
  if (processedUrl.includes('/v1/chat/completions') || processedUrl.includes('/chat/completions')) return processedUrl;
  return processedUrl.endsWith('/v1') ? `${processedUrl}/chat/completions` : `${processedUrl}/v1/chat/completions`;
}

export function sendMessageFromOpenAi(messagesHistory, inputs) {
  const { onProgress, maxToken, apiKey, model, temperature = 0.95, proxyUrl, axiosData = {}, restrictToPublicUrl = false } = inputs;
  const max_tokens = compilerToken(model, maxToken);

  const targetUrl = getFullUrl(proxyUrl);
  const options: AxiosRequestConfig = {
    method: 'POST',
    url: targetUrl,
    responseType: 'stream',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${removeSpecialCharacters(apiKey)}`,
      Accept: 'application/json',
    },
    maxRedirects: 0,
    ...(restrictToPublicUrl ? createPublicOnlyAgents() : {}),
    data: {
      max_tokens,
      stream: true,
      temperature,
      model,
      messages: messagesHistory,
      ...axiosData,
    },
  };

  const prompt = messagesHistory[messagesHistory.length - 1]?.content;

  return new Promise(async (resolve, reject) => {
    try {
      if (restrictToPublicUrl) options.url = await normalizePublicHttpTarget(targetUrl);
      const response = await axios<any>(options);
      const stream = response.data;
      const result: any = { text: '' };
      stream.on('data', (chunk) => {
        const splitArr = chunk
          .toString()
          .split('\n\n')
          .filter((line) => line.trim() !== '');
        for (const line of splitArr) {
          const data = line.replace('data:', '').trim();
          // 如果收到 "[DONE]"，直接返回结果
          if (data === '[DONE]') {
            result.text = result.text.trim();
            onProgress?.({ text: result.text });
            return resolve(result); // 使用 resolve 结束 Promise
          }
          let ISEND = false;
          try {
            ISEND = JSON.parse(data).choices[0].finish_reason === 'stop';
          } catch (error) {
            ISEND = false;
          }
          /* 如果结束 返回所有 */
          if (ISEND) {
            result.text = result.text.trim();
            onProgress?.({ text: result.text });
            return resolve(result);
          }
          try {
            const parsedData = JSON.parse(data);
            if (parsedData.id) {
              result.id = parsedData.id;
            }
            if (parsedData.choices?.length) {
              const choice = parsedData.choices[0];
              const delta = choice.delta || {};
              result.delta = delta.content;
              if (delta?.content) result.text += delta.content;
              if (delta.role) {
                result.role = delta.role;
              }
              // 处理 reasoning_content 字段
              if (choice?.message?.reasoning_content) {
                result.reasoning_content = choice.message.reasoning_content;
              } else if (delta?.reasoning_content) {
                result.reasoning_content = delta.reasoning_content;
              }

              result.detail = parsedData;
            }
            onProgress &&
              onProgress({
                text: result.text,
                reasoning_content: result.reasoning_content,
              });
          } catch {
            // A parser error can quote the upstream response.
            Logger.error('Failed to process a chat stream event', 'sendMessageFromOpenAi');
          }
        }
      });

      stream.on('end', () => {
        // 手动计算token
        if (result.detail && result.text) {
          const promptTokens = getTokenCount(prompt);
          const completionTokens = getTokenCount(result.text);
          result.detail.usage = {
            prompt_tokens: promptTokens,
            completion_tokens: completionTokens,
            total_tokens: promptTokens + completionTokens,
            estimated: true,
          };
        }
        return resolve(result);
      });
    } catch (error) {
      const status = error?.response?.status;
      Logger.error(`Chat request failed (status=${Number.isInteger(status) ? status : 'unknown'})`, 'sendMessageFromOpenAi');
      reject(error);
    }
  });
}

function extractTextFromContent(content: any): string {
  if (!content) return '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((block) => {
        if (!block) return '';
        if (typeof block === 'string') return block;
        if (block.type === 'text' && typeof block.text === 'string') return block.text;
        return '';
      })
      .join('');
  }
  if (typeof content === 'object' && typeof content.text === 'string') {
    return content.text;
  }
  return '';
}

export function getTokenCount(messsage: { content: any }[] | string) {
  let text = '';
  if (Array.isArray(messsage)) {
    text = messsage.reduce((pre: string, cur: any) => {
      return pre + extractTextFromContent(cur?.content);
    }, '');
  } else if (typeof messsage === 'string') {
    text = messsage;
  }
  if (!text) return 0;
  text = text.replace(/<\|endoftext\|>/g, '');
  return tokenizer.encode(text).length;
}

function compilerToken(model, maxToken) {
  let max = 0;

  /* 3.5 */
  if (model.includes(3.5)) {
    max = maxToken > 4096 ? 4096 : maxToken;
  }

  /* 4.0 */
  if (model.includes('gpt-4')) {
    max = maxToken > 8192 ? 8192 : maxToken;
  }

  /* 4.0 preview */
  if (model.includes('preview')) {
    max = maxToken > 4096 ? 4096 : maxToken;
  }

  /* 4.0 32k */
  if (model.includes('32k')) {
    max = maxToken > 32768 ? 32768 : maxToken;
  }

  return max == 0 ? maxToken : max;
}
