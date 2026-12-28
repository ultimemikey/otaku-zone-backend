import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { SecurityConfigService } from '../../config/config.service';
import { JwtPayload } from '../../auth/auth.service';

@Injectable()
export class WsJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly securityConfig: SecurityConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = context.switchToWs().getClient<SocketWithAuth>();
    const token = client.handshake.auth?.token ?? client.handshake.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      throw new UnauthorizedException('Token d\'authentification requis');
    }

    try {
      const payload = this.jwtService.verify<JwtPayload>(token, {
        secret: this.securityConfig.jwtAccessSecret,
      });
      client.data.user = {
        id: payload.sub,
        email: payload.email,
        pseudo: payload.pseudo,
      };
      return true;
    } catch {
      throw new UnauthorizedException('Token invalide');
    }
  }
}

interface SocketWithAuth {
  handshake: {
    auth: Record<string, any>;
    headers: Record<string, string>;
  };
  data: { user?: { id: string; email: string; pseudo: string } };
}
