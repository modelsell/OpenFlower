import { HttpException, Logger } from '@nestjs/common';
import { Request } from 'express';
import { networkInterfaces } from 'os';
export function getLocalIpAddress() {
  const nets = networkInterfaces();
  const arr = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]!) {
      // 跳过非IPv4和本地回环接口
      if (net.family === 'IPv4' && !net.internal) {
        arr.push(net.address);
      }
    }
  }
  if (process.env.WISH_ISDEV == 'true') {
    return [...arr, 'localhost', '127.0.0.1'];
  } else {
    return [];
  }
}

type Axuns = 'chatTool';
