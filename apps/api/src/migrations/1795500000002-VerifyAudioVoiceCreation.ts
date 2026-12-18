import { MigrationInterface, QueryRunner } from 'typeorm';

export class VerifyAudioVoiceCreation1795500000002 implements MigrationInterface {
  async up(runner: QueryRunner) {
    // MySQL commits the ALTER even if the backfill fails on the first attempt.
    if (!(await runner.hasColumn('audio_voice', 'creationVerified'))) {
      await runner.query('ALTER TABLE audio_voice ADD COLUMN creationVerified TINYINT(1) NOT NULL DEFAULT 0');
    }
    // Only completed, same-owner local creation events establish prior ownership of shared provider voices.
    await runner.query(`UPDATE audio_voice v SET creationVerified = 1 WHERE EXISTS (
      SELECT 1 FROM audio_generation g WHERE g.userId = v.userId AND BINARY g.model = BINARY v.serviceModel
        AND BINARY g.mode = BINARY v.mode AND g.mode IN ('voice_design', 'voice_clone') AND g.status = 2
        AND BINARY JSON_UNQUOTE(JSON_EXTRACT(g.requestMetadata, '$.credentialScope')) = BINARY v.credentialScope
        AND ((v.upstreamVoiceId IS NOT NULL AND BINARY JSON_UNQUOTE(JSON_EXTRACT(g.resultMetadata, '$.voiceId')) = BINARY v.upstreamVoiceId)
             OR (v.upstreamVoiceId IS NULL AND JSON_UNQUOTE(JSON_EXTRACT(g.resultMetadata, '$.localPresetId')) = CAST(v.id AS CHAR))))`);
  }
  async down(runner: QueryRunner) {
    await runner.query('ALTER TABLE audio_voice DROP COLUMN creationVerified');
  }
}
