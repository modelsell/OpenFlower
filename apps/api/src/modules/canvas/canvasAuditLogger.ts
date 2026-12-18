import * as fs from 'fs';
import * as path from 'path';

export class CanvasAuditLogger {
  private static logPath() {
    return path.resolve(process.cwd(), 'logs', 'canvas-audit.log');
  }

  private static abnormalLogPath() {
    return path.resolve(process.cwd(), 'logs', 'canvas-audit-abnormal.log');
  }

  private static isAbnormal(event: string, payload: Record<string, any>) {
    if (event === 'quarantine_created') return true;
    if (event === 'quarantine_confirmed') return true;
    if (payload?.decision === 'quarantine') return true;
    if (payload?.reason && payload.reason !== 'ok') return true;
    return false;
  }

  private static appendJsonLine(file: string, row: Record<string, any>) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, `${JSON.stringify(row)}\n`, 'utf8');
  }

  static write(event: string, payload: Record<string, any> = {}) {
    try {
      const row = { ts: new Date().toISOString(), event, ...payload };
      this.appendJsonLine(this.logPath(), row);
      if (this.isAbnormal(event, payload)) {
        this.appendJsonLine(this.abnormalLogPath(), row);
      }
    } catch {}
  }
}
