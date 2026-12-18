import { MigrationInterface, QueryRunner } from 'typeorm';

export class SecureFinancialFulfillment1795507200000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    // Old rows keep null claim identifiers. Never deduplicate or rewrite historical balances.
    const additions = [
      ['order', 'entitlement', 'JSON NULL'], ['order', 'checkoutSessionId', 'VARCHAR(191) NULL'],
      ['signin', 'claimKey', 'VARCHAR(64) NULL'],
      ['activation_code', 'taskUserId', 'INT NULL'], ['activation_code', 'taskEvidence', 'VARCHAR(512) NULL'],
      ['activation_code', 'taskEvidenceHash', 'VARCHAR(64) NULL'], ['activation_code', 'taskReviewerId', 'INT NULL'],
    ];
    for (const [table, column, definition] of additions) {
      if (!(await runner.hasColumn(table, column))) await runner.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    }
    for (const [table, column, name] of [
      ['signin', 'claimKey', 'uq_signin_new_claim'], ['activation_code', 'taskUserId', 'uq_activation_task_user'],
      ['activation_code', 'taskEvidenceHash', 'uq_activation_task_evidence'],
    ]) {
      const indexes = await runner.query('SELECT INDEX_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=? AND NON_UNIQUE=0', [table, column]);
      if (!indexes.length) await runner.query(`CREATE UNIQUE INDEX \`${name}\` ON \`${table}\` (\`${column}\`)`);
    }
    // MODIFY preserves existing transaction references and the existing unique index.
    await runner.query('ALTER TABLE `order` MODIFY COLUMN `tradeId` VARCHAR(191) NULL');
    await runner.query('ALTER TABLE `sales_order` MODIFY COLUMN `withdrawalAmount` DECIMAL(12,2) NOT NULL');
  }

  async down(): Promise<void> {
    // Prior versions can read the widened columns. Preserve receipts and claim ownership on application rollback.
  }
}
