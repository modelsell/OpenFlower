import * as jwt from 'jsonwebtoken';
import {
  canAccessCanvasRecord,
  extractCanvasAuthToken,
  extractCanvasAuthUserId,
  verifyCanvasAuthToken,
} from './canvasCollabAuth';

describe('canvasCollabAuth', () => {
  test('accepts credentials only from the authentication frame', () => {
    expect(extractCanvasAuthToken({ token: 'abc' })).toBe('abc');
    expect(extractCanvasAuthToken({})).toBe('');
  });

  test('verifies jwt and extracts compatible user id fields', () => {
    const token = jwt.sign({ id: 42 }, 'secret-a', { expiresIn: 60 });
    const payload = verifyCanvasAuthToken(token, 'secret-a');
    expect(extractCanvasAuthUserId(payload)).toBe(42);
    expect(verifyCanvasAuthToken(token, 'wrong-secret')).toBe(null);
  });

  test('allows owner and active team member access', async () => {
    await expect(canAccessCanvasRecord(7, { userId: 7 })).resolves.toBe(true);
    await expect(canAccessCanvasRecord(8, { userId: 7, teamId: 3, teamShareActive: 1 }, {
      isTeamMember: async (teamId, userId) => teamId === 3 && userId === 8,
    })).resolves.toBe(true);
    await expect(canAccessCanvasRecord(9, { userId: 7, teamId: 3, teamShareActive: 0 }, {
      isTeamMember: async () => true,
    })).resolves.toBe(false);
  });
});
