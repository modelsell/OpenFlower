import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';

export const sunoUtils = {
  yiFengCreate(GlobalConfigService: GlobalConfigService) {
    const token = sunoUtils.getSunoToken(GlobalConfigService);
    const url = sunoUtils.getSunoApi(GlobalConfigService, '/suno/v1/music');
    return;
  },
  async getSunoApi(GlobalConfigService: GlobalConfigService, url) {
    return (await GlobalConfigService.getConfigs(['sunoProxyUrl'])) + url;
  },
  async getSunoToken(GlobalConfigService: GlobalConfigService) {
    return (await GlobalConfigService.getConfigs(['sunoProxyKey'])).trim();
  },
};
