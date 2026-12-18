import { Logger } from '@nestjs/common';

const path = require('path');
const fs = require('fs');

// import path from 'path';
// import fs from 'fs';

const getLocalStoragePath = (() => {
  const filePath = path.join(__dirname, '../../../public/service_file');
  // 判断目录是否存在，父级 public 目录在全新环境下也可能不存在，需递归创建
  if (!fs.existsSync(filePath)) {
    fs.mkdirSync(filePath, { recursive: true });
  }
  return () => filePath;
})();

const WishUtils = {
  getLocalStoragePath: getLocalStoragePath as () => string,
  /**
   * @description:传入 数字 不足 1000 按 1000 然后是 1000的几倍 1001算2000
   */
  getThousand(num = 1, targetDeductToken = 1000) {
    Logger.debug(`getThousand: num:${num} targetDeductToken:${targetDeductToken}`);
    if (num < targetDeductToken) {
      return 1;
    }
    return Math.ceil(num / targetDeductToken);
  },
};

export default WishUtils;
