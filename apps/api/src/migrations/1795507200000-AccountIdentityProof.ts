import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from 'typeorm';

export class AccountIdentityProof1795507200000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    const duplicate = await runner.query("SELECT 1 FROM users WHERE phone IS NOT NULL AND TRIM(phone) <> '' GROUP BY phone HAVING COUNT(*) > 1 LIMIT 1");
    if (duplicate.length) throw new Error('Resolve duplicate nonempty user phone numbers before enabling account identity proof');
    await runner.query("UPDATE users SET phone = NULL WHERE phone IS NOT NULL AND TRIM(phone) = ''");
    for (const column of [
      new TableColumn({ name: 'emailVerifiedAt', type: 'datetime', isNullable: true }),
      new TableColumn({ name: 'googleSubject', type: 'varchar', length: '255', isNullable: true }),
      new TableColumn({ name: 'sessionVersion', type: 'int', default: '0' }),
      new TableColumn({ name: 'resetDigest', type: 'varchar', length: '64', isNullable: true }),
      new TableColumn({ name: 'resetExpiresAt', type: 'datetime', isNullable: true }),
    ]) {
      if (!(await runner.hasColumn('users', column.name))) await runner.addColumn('users', column);
    }
    for (const [name, column] of [['UQ_users_google_subject', 'googleSubject'], ['UQ_users_phone_verified', 'phone']]) {
      const table = await runner.getTable('users');
      if (!table.indices.some(i => i.name === name)) await runner.createIndex('users', new TableIndex({ name, columnNames: [column], isUnique: true }));
    }
  }

  async down(runner: QueryRunner) {
    for (const name of ['UQ_users_google_subject', 'UQ_users_phone_verified']) await runner.dropIndex('users', name);
    for (const name of ['resetExpiresAt', 'resetDigest', 'sessionVersion', 'googleSubject', 'emailVerifiedAt']) await runner.dropColumn('users', name);
  }
}
