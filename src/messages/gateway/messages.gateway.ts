import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards, Logger } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { WsJwtGuard } from './ws-jwt.guard';

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    credentials: true,
  },
  namespace: '/messages',
})
export class MessagesGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(MessagesGateway.name);

  afterInit(server: Server) {
    this.logger.log('WebSocket gateway initialized');
  }

  @UseGuards(WsJwtGuard)
  handleConnection(client: Socket) {
    const userId = client.data.user?.id;
    this.logger.log(`User connected: ${userId} (${client.id})`);
    client.join(`user:${userId}`);
    this.server.to(`user:${userId}`).emit('user_online', { userId });
  }

  @UseGuards(WsJwtGuard)
  handleDisconnect(client: Socket) {
    const userId = client.data.user?.id;
    this.logger.log(`User disconnected: ${userId} (${client.id})`);
    this.server.to(`user:${userId}`).emit('user_offline', { userId });
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('join_conversation')
  handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    client.join(`conversation:${data.conversationId}`);
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('leave_conversation')
  handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    client.leave(`conversation:${data.conversationId}`);
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: {
      conversationId: string;
      senderId: string;
      type: string;
      content?: string;
      mediaUrl?: string;
      mediaType?: string;
      mediaDuration?: number;
    },
  ) {
    this.server.to(`conversation:${data.conversationId}`).emit('new_message', {
      ...data,
      createdAt: new Date(),
    });
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('typing_start')
  handleTypingStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; userId: string },
  ) {
    client.to(`conversation:${data.conversationId}`).emit('user_typing', {
      userId: data.userId,
      conversationId: data.conversationId,
      isTyping: true,
    });
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('typing_stop')
  handleTypingStop(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; userId: string },
  ) {
    client.to(`conversation:${data.conversationId}`).emit('user_typing', {
      userId: data.userId,
      conversationId: data.conversationId,
      isTyping: false,
    });
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('mark_read')
  handleMarkRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; userId: string; messageId?: string },
  ) {
    client.to(`conversation:${data.conversationId}`).emit('messages_read', {
      conversationId: data.conversationId,
      userId: data.userId,
      messageId: data.messageId,
      readAt: new Date(),
    });
  }
}
