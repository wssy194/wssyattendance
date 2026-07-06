/**
 * auth.service.ts
 * -----------------------------------------------------------------------
 * Login, token refresh, and password change. Deliberately returns the
 * same generic error message for "email not found" and "wrong password"
 * to avoid user-enumeration via the login endpoint.
 */
import { userRepository } from '../repositories/user.repository';
import { auditLogRepository } from '../repositories/auditLog.repository';
import { comparePassword, hashPassword } from '../utils/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { UnauthorizedError, ValidationError } from '../utils/errors';
import { SafeUser } from '../types';

function toSafeUser(user: { passwordHash: string } & Record<string, unknown>): SafeUser {
  const { passwordHash, ...safe } = user as any;
  return safe;
}

export const authService = {
  async login(email: string, password: string, ipAddress?: string) {
    const user = await userRepository.findByEmail(email);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Invalid email or password');
    }
    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
      await auditLogRepository.record({
        action: 'LOGIN_FAILED',
        description: `Failed login attempt for ${email}`,
        ipAddress,
      });
      throw new UnauthorizedError('Invalid email or password');
    }

    await userRepository.touchLastLogin(user.id);
    await auditLogRepository.record({
      userId: user.id,
      userLabel: user.email,
      action: 'LOGIN_SUCCESS',
      description: `${user.name} logged in`,
      ipAddress,
    });

    const accessToken = signAccessToken({ sub: user.id, role: user.role, email: user.email });
    const refreshToken = signRefreshToken({ sub: user.id });

    return { user: toSafeUser(user), accessToken, refreshToken };
  },

  async refresh(refreshToken: string) {
    const payload = verifyRefreshToken(refreshToken);
    const user = await userRepository.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Invalid session');
    }
    const accessToken = signAccessToken({ sub: user.id, role: user.role, email: user.email });
    return { user: toSafeUser(user), accessToken };
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw new UnauthorizedError('Invalid session');

    const valid = await comparePassword(currentPassword, user.passwordHash);
    if (!valid) throw new ValidationError('Current password is incorrect');

    const newHash = await hashPassword(newPassword);
    await userRepository.updatePassword(userId, newHash);
    await auditLogRepository.record({
      userId: user.id,
      userLabel: user.email,
      action: 'PASSWORD_CHANGED',
      description: `${user.name} changed their password`,
    });
  },
};
