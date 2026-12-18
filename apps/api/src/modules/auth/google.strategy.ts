import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { Injectable } from '@nestjs/common';
import { AuthService } from './auth.service';
import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(private authService: AuthService, private readonly globalConfigService: GlobalConfigService) {
    super({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:9520/api/auth/google/callback',
      scope: ['email', 'profile'],
    });
  }

  async validate(accessToken: string, refreshToken: string, profile: any, done: VerifyCallback): Promise<any> {
    const { name, emails, photos } = profile;
    if (!profile.id || !emails?.[0]?.value || !(emails[0].verified === true || profile._json?.email_verified === true)) {
      return done(null, false);
    }
    const user = {
      subject: String(profile.id),
      email: String(emails[0].value).trim().toLowerCase(),
      firstName: name?.givenName,
      lastName: name?.familyName,
      picture: photos?.[0]?.value,
    };

    // Logic to find or create user will be handled in controller or service
    done(null, user as any);
  }
}
