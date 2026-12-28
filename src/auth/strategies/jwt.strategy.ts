import {
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from '../auth.service';
import { SecurityConfigService } from '../../config/config.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(
    private readonly authService: AuthService,
    private readonly securityConfig: SecurityConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: securityConfig.jwtAccessSecret,
      ignoreExpiration: false,
      passReqToCallback: true,
    });
  }

  async validate(req: any, payload: Record<string, any>): Promise<any> {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      throw new UnauthorizedException('Token manquant');
    }

    const session = await this.authService.getSession(payload.sub, token);
    if (!session) {
      throw new UnauthorizedException('Session invalide ou révoquée');
    }

    return {
      id: payload.sub,
      email: payload.email,
      pseudo: payload.pseudo,
      role: 'user',
    };
  }
}
