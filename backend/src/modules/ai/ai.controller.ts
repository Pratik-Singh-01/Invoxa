import { Controller, Post, Get, Delete, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';
import { IsString, IsNotEmpty, IsArray, IsOptional } from 'class-validator';

class ChatDto {
  @IsString()
  @IsNotEmpty()
  message!: string;

  @IsArray()
  @IsOptional()
  history?: { role: 'user' | 'model'; text: string }[];
}

@ApiTags('AI Assistant')
@Controller('ai')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class AiController {
  constructor(private readonly service: AiService) {}

  @Get('history')
  @ApiOperation({ summary: 'Get user chat history' })
  async getHistory(@CurrentUser() user: ICurrentUser) {
    const data = await this.service.getChatHistory(user.tenantId, user.id);
    return { success: true, data };
  }

  @Delete('history')
  @ApiOperation({ summary: 'Clear user chat history' })
  async clearHistory(@CurrentUser() user: ICurrentUser) {
    await this.service.clearChatHistory(user.tenantId, user.id);
    return { success: true, message: 'Chat history cleared successfully' };
  }

  @Post('chat')
  @ApiOperation({ summary: 'Chat with Invoxa Assistant' })
  async chat(@CurrentUser() user: ICurrentUser, @Body() body: ChatDto) {
    const reply = await this.service.generateResponse(user.tenantId, user.id, body.message, body.history);
    return { success: true, reply };
  }
}
