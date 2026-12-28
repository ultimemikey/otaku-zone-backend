import { ExceptionFilter, Catch, ArgumentsHost } from '@nestjs/common';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const status = 500;
    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      message: 'Erreur interne du serveur',
    });
  }
}
