import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateExpenseDto, UpdateExpenseDto } from './dto/expense.dto';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  async listExpenses(tenantId: string, search?: string, category?: string) {
    const whereClause: any = {
      tenantId,
    };

    if (category) {
      whereClause.category = category;
    }

    if (search) {
      whereClause.description = { contains: search, mode: 'insensitive' };
    }

    return this.prisma.expense.findMany({
      where: whereClause,
      orderBy: { date: 'desc' },
    });
  }

  async getExpense(tenantId: string, id: string) {
    const expense = await this.prisma.expense.findFirst({
      where: { id, tenantId },
    });

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    return expense;
  }

  async createExpense(tenantId: string, dto: CreateExpenseDto, userId: string) {
    return this.prisma.expense.create({
      data: {
        tenantId,
        description: dto.description,
        amount: dto.amount,
        category: dto.category,
        date: new Date(dto.date),
        createdBy: userId,
      },
    });
  }

  async updateExpense(tenantId: string, id: string, dto: UpdateExpenseDto) {
    await this.getExpense(tenantId, id);

    const updateData: any = {};
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.amount !== undefined) updateData.amount = dto.amount;
    if (dto.category !== undefined) updateData.category = dto.category;
    if (dto.date !== undefined) updateData.date = new Date(dto.date);

    return this.prisma.expense.update({
      where: { id },
      data: updateData,
    });
  }

  async deleteExpense(tenantId: string, id: string) {
    await this.getExpense(tenantId, id);

    return this.prisma.expense.delete({
      where: { id },
    });
  }
}
