import Keyv from 'keyv';
import { v4 as uuidv4 } from 'uuid';
import { get_encoding } from '@dqbd/tiktoken';
import { Logger } from '@nestjs/common';

const tokenizer = get_encoding('cl100k_base');

export type Role = 'user' | 'assistant' | 'function';

interface Options {
  store: Keyv;
  namespace: string;
  expires?: number;
}

export interface MessageInfo {
  id: string;
  text: string;
  role: Role;
  name?: string;
  usage: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  parentMessageId?: string;
  conversationId?: string;
  reasoningContent?: string;
}

export interface BuildMessageOptions {
  systemMessage?: string;
  parentMessageId: string;
  maxRounds?: number;
  maxModelToken?: number;
  maxResponseTokens?: number;
  name?: string;
}

// export interface BuildMessageRes {
//   message: any[]
//   numTokens: number
//   maxTokens: number
// }
export type BuildMessageRes = any[];

export interface ConversationStoreInterface {
  forConversation(userId: number, groupId: number | undefined): ConversationStore;
  getData(id: string): Promise<string>;
  setData(message: MessageInfo, expires?: number): Promise<void>;
  getUuid(): string;
  buildMessageFromParentMessageId(string, opt?: BuildMessageOptions, isOnMessage?: boolean, isGpts?: boolean): Promise<any>;
}

export class ConversationStore implements ConversationStoreInterface {
  private namespace: string;
  private store: Keyv;
  private expires: number;

  constructor(options: Options) {
    const { store, namespace, expires } = this.formatOptions(options);
    this.store = store;
    this.namespace = namespace;
    this.expires = expires;
  }

  public formatOptions(options: Options) {
    const { store, expires = 1000 * 60 * 60 * 24 * 3, namespace = 'chat' } = options;
    return { store, namespace, expires };
  }

  public forConversation(userId: number, groupId: number | undefined) {
    if (!Number.isSafeInteger(userId) || userId < 1) throw new Error('Invalid chat owner');
    return new ConversationStore({ store: this.store, namespace: `user:${userId}:group:${Number(groupId) || 0}`, expires: this.expires });
  }

  public generateKey(key) {
    return this.namespace ? `${this.namespace}-${key}` : key;
  }

  public async getData(id: string): Promise<any> {
    const res = await this.store.get(this.generateKey(id));
    return res;
  }

  public async setData(message, expires = this.expires): Promise<void> {
    await this.store.set(this.generateKey(message.id), message, expires);
  }

  /**
   * @desc 通过传入prompt和parentMessageId 递归往上拿到历史记录组装为模型需要的上下文、
   *       可以传入maxRounds限制最大轮次的对话 传入maxModelToken, maxResponseTokens 则通过计算上下文占用的token计算出最大容量
   */
  public async buildMessageFromParentMessageId(text: string, options: BuildMessageOptions, isOnMessage?: boolean) {
    const { maxRounds, maxModelToken, maxResponseTokens, systemMessage = '', name } = options;
    let { parentMessageId } = options;
    const messages = [];
    let nextNumTokensEstimate = 0;
    if (systemMessage) {
      messages.push({ role: 'system', content: systemMessage });
    }
    const systemMessageOffset = messages.length;
    let round = 0;
    let nextMessages = text || isOnMessage ? messages.concat([{ role: 'user', content: text, name }]) : messages;
    do {
      /* 没有parentMessageId就没有历史  直接返回 */
      if (!parentMessageId) {
        break;
      }
      const parentMessage = await this.getData(parentMessageId);
      if (!parentMessage) {
        Logger.debug(`没有找到parentMessageId:${parentMessageId} 退出`);
        break;
      }
      const { text, name, role } = parentMessage;
      /* 将本轮消息插入到列表中 */
      nextMessages = nextMessages.slice(0, systemMessageOffset).concat([{ role, content: text, name }, ...nextMessages.slice(systemMessageOffset)]);
      round++;
      /* 如果超出了限制的最大轮次 就退出 不包含本次发送的本身 */
      if (maxRounds && round >= maxRounds) {
        Logger.debug(`超出最大轮次限制${maxRounds} 停止`);
        break;
      }
      /* 如果传入maxModelToken， maxResponseTokens 则判断是否超过边界   */
      if (maxModelToken && Math.abs(maxResponseTokens)) {
        const maxNumTokens = maxModelToken - maxResponseTokens; // 模型最大token限制减去限制回复剩余空间
        /* 当前的对话历史列表合并的总token容量 */
        nextNumTokensEstimate = await this._getTokenCount(nextMessages);
        /* 200是添加的一个安全区间 防止少量超过 待优化 */
        const isValidPrompt = nextNumTokensEstimate + 200 <= maxNumTokens;
        /* 如果大于这个区间了说明本轮加入之后导致超过限制、则递归删除头部的对话轮次来保证不出边界 */
        if (!isValidPrompt && maxNumTokens > 0) {
          Logger.debug(`裁剪超过 ${maxNumTokens} tokens 的上下文`);
          nextMessages = this._recursivePruning(nextMessages, maxNumTokens, systemMessage);
        }
      }
      parentMessageId = parentMessage.parentMessageId;
    } while (true);
    const maxTokens = Math.max(1, Math.min(maxModelToken - nextNumTokensEstimate, maxResponseTokens));
    // Logger.debug(`本轮调用：模型：${model}`)
    Logger.debug(`本次携带上下文的长度${nextMessages.length}，token长度${nextNumTokensEstimate}`);
    return { context: nextMessages, round: nextMessages.length, historyToken: nextNumTokensEstimate };
  }

  protected _getTokenCount(messages: any[]) {
    const extractTextFromContent = (content: any) => {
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
    };

    let text = messages.reduce((pre: string, cur: any) => {
      return pre + extractTextFromContent(cur?.content);
    }, '');
    if (!text) return 0;
    text = text.replace(/<\|endoftext\|>/g, '');
    return tokenizer.encode(text).length;
  }

  /* 递归删除 当token超过模型限制容量  删除到在限制区域内  */
  protected _recursivePruning(messages: MessageInfo[], maxNumTokens: number, systemMessage: string) {
    const currentTokens = this._getTokenCount(messages);
    if (currentTokens <= maxNumTokens) {
      return messages;
    }

    /* 保护最后一条消息（当前用户提问），优先删除历史记录 */
    const preserveCount = systemMessage ? 2 : 1;
    if (messages.length > preserveCount) {
      /* 有系统预设则跳过第一条删除 没有则直接删除 */
      messages.splice(systemMessage ? 1 : 0, 1);
      return this._recursivePruning(messages, maxNumTokens, systemMessage);
    }

    /* 如果只剩下最后一条消息（和系统预设），仍然超长，则截断最后一条消息 */
    const lastMsgIndex = messages.length - 1;
    const lastMsg = messages[lastMsgIndex] as any;

    /* 防止死循环，如果内容已经很短但仍超长（极少情况），则停止截断 */
    if (lastMsg.content.length < 10) {
      return messages;
    }

    /* 估算截断比例，保留 90% 的预估长度以确保安全 */
    const ratio = maxNumTokens / currentTokens;
    const newLength = Math.floor(lastMsg.content.length * ratio * 0.9);

    /* 保留后半部分（通常是用户的问题），截断前半部分（通常是引用或历史上下文） */
    lastMsg.content = '...[Truncated]' + lastMsg.content.slice(-newLength);

    /* 继续递归检查，确保截断后满足要求 */
    return this._recursivePruning(messages, maxNumTokens, systemMessage);
  }

  public getUuid() {
    return uuidv4();
  }
}
