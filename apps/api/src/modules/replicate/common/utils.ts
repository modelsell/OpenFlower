import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';
import { baseRequest } from '@/common/utils/baseRequest';
import { HttpException, HttpStatus, Logger } from '@nestjs/common';

export default class RelicateUtils {
  /**
   * @description:提交试衣任务
   */
  static async taskEcommerce(GlobalConfigService: GlobalConfigService, data: any) {
    const url = await this.getCustomUrl(GlobalConfigService, '/v1/predictions');
    const token = await this.getCustomToken(GlobalConfigService);
    Logger.log(`taskEcommerce:
      url:${url}
      token: ${token}
      data: ${JSON.stringify(data)}
      `);
    const taskInfo = await baseRequest<Replicate.Ecommerce.Info>({
      url,
      method: 'POST',
      data,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    Logger.log(`taskEcommerce: taskInfo:${JSON.stringify(taskInfo)}`);
    return taskInfo;
  }

  /**
   * @description:获取自定义url
   */
  static async getCustomUrl(GlobalConfigService: GlobalConfigService, url: string) {
    const runwayUrl = await GlobalConfigService.getConfigs(['replicate_url']);
    return runwayUrl + url;
  }
  /**
   * @description:获取超时时间
   */
  static async getCustomTimeout(GlobalConfigService: GlobalConfigService) {
    const timeout = await GlobalConfigService.getConfigs(['replicate_timeout']);
    return timeout;
  }
  /**
   * @description:获取Token
   */
  static async getCustomToken(GlobalConfigService: GlobalConfigService) {
    const token = await GlobalConfigService.getConfigs(['replicate_token']);
    return token;
  }
}
