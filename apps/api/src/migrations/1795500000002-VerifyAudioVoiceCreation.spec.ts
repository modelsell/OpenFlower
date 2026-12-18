import { VerifyAudioVoiceCreation1795500000002 } from './1795500000002-VerifyAudioVoiceCreation';

describe('voice creation verification migration', () => {
  it.each([false, true])('backfills mixed-collation tables with an existing column: %s', async exists => {
    const runner = { hasColumn: jest.fn().mockResolvedValue(exists), query: jest.fn() };
    await new VerifyAudioVoiceCreation1795500000002().up(runner as any);
    expect(runner.hasColumn).toHaveBeenCalledWith('audio_voice', 'creationVerified');
    const queries = runner.query.mock.calls.map(([sql]) => sql);
    expect(queries.filter(sql => sql.startsWith('ALTER TABLE'))).toHaveLength(exists ? 0 : 1);
    const update = queries.at(-1);
    expect(update).toContain('UPDATE audio_voice');
    expect(update).toContain('BINARY g.model = BINARY v.serviceModel');
    expect(update).toContain('BINARY g.mode = BINARY v.mode');
    expect(update).toContain('g.userId = v.userId');
  });
});
