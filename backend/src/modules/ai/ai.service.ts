import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AiService {
  private readonly apiKey: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.apiKey = this.configService.get<string>('GEMINI_API_KEY') || '';
    if (this.apiKey) {
      console.log('✓ Gemini API key loaded');
    }
  }

  async getChatHistory(tenantId: string, userId: string) {
    return this.prisma.chatMessage.findMany({
      where: { tenantId, userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async clearChatHistory(tenantId: string, userId: string) {
    return this.prisma.chatMessage.deleteMany({
      where: { tenantId, userId },
    });
  }

  async generateResponse(
    tenantId: string,
    userId: string,
    message: string,
    history: { role: 'user' | 'model'; text: string }[] = []
  ) {
    const settings = await this.prisma.companySettings.findUnique({
      where: { companyId: tenantId },
    });

    if (settings && settings.enableAi === false) {
      throw new BadRequestException('AI Assistant is currently disabled in your business settings.');
    }

    const activeApiKey = this.apiKey;
    const isMockMode = !activeApiKey || process.env.MOCK_AI_MODE === 'true';

    if (isMockMode) {
      // Save user message to database
      await this.prisma.chatMessage.create({
        data: { tenantId, userId, role: 'user', text: message },
      });

      const reply = `[Mock AI Assistant Mode]

I received your message: "${message}".

To connect to the live Gemini API, please configure a valid Google AI Studio API key in your \`.env\` file (GEMINI_API_KEY).

As your Invoxa AI Copilot, I can help you with product descriptions, GST Tax rule explanations, and navigating through ERP settings.`;

      // Save model reply to database
      await this.prisma.chatMessage.create({
        data: { tenantId, userId, role: 'model', text: reply },
      });

      return reply;
    }

    // Save user message to database
    await this.prisma.chatMessage.create({
      data: { tenantId, userId, role: 'user', text: message },
    });

    // Load recent history context if empty
    let contextHistory = history;
    if (history.length === 0) {
      const dbHistory = await this.prisma.chatMessage.findMany({
        where: { tenantId, userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
      dbHistory.reverse();
      contextHistory = dbHistory.map(m => ({
        role: m.role as 'user' | 'model',
        text: m.text,
      }));
    }

    try {
      const systemInstruction = `You are Invoxa Assistant, a helpful AI assistant built directly into Invoxa (an AI Powered Cloud ERP for Small Businesses). 
Your target users are small businesses, retail shops, traders, wholesalers, and startups in India.
You help them manage customers, suppliers, inventory (products, categories, stock adjustments), sales (quotations, invoices, payments), purchasing (purchase orders), and basic expenses.
You can answer questions about the ERP, help draft product descriptions, clarify GST topics (like CGST, SGST, IGST, HSN codes, and slabs), and help with business strategies.
Keep responses concise, professional, and easy to read.`;

      const contents = [];
      for (const turn of contextHistory) {
        // Exclude the last item if it's the message we just saved to avoid duplicates
        if (turn.text === message) continue;
        contents.push({
          role: turn.role === 'user' ? 'user' : 'model',
          parts: [{ text: turn.text }],
        });
      }
      
      contents.push({
        role: 'user',
        parts: [{ text: `${systemInstruction}\n\nUser Question: ${message}` }],
      });

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${activeApiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ contents }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Gemini API Error details:', errorText);
        let errorMessage = `Gemini API responded with status ${response.status}`;
        try {
          const errorJson = JSON.parse(errorText);
          if (errorJson.error?.message) {
            errorMessage = errorJson.error.message;
          }
        } catch (_) {}
        
        const reply = `[Gemini API Error] ${errorMessage}`;

        await this.prisma.chatMessage.create({
          data: { tenantId, userId, role: 'model', text: reply },
        });

        return reply;
      }

      const data = await response.json();
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!reply) {
        throw new Error('Empty response from Gemini API');
      }

      // Save model reply to database
      await this.prisma.chatMessage.create({
        data: { tenantId, userId, role: 'model', text: reply },
      });

      return reply;
    } catch (error) {
      console.error('Error generating response from Gemini API:', error);
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      const reply = `[AI Connection Error] ${errMsg}`;

      await this.prisma.chatMessage.create({
        data: { tenantId, userId, role: 'model', text: reply },
      });

      return reply;
    }
  }
}
