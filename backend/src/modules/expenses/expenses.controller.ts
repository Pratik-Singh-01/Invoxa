import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ExpensesService } from './expenses.service';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';
import { CreateExpenseDto, UpdateExpenseDto } from './dto/expense.dto';

@ApiTags('Expenses')
@Controller('expenses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class ExpensesController {
  constructor(private readonly service: ExpensesService) {}

  @Get()
  @ApiOperation({ summary: 'List all expenses' })
  async listExpenses(
    @CurrentUser() user: ICurrentUser,
    @Query('search') search?: string,
    @Query('category') category?: string,
  ) {
    const data = await this.service.listExpenses(user.tenantId, search, category);
    return { success: true, data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get expense detail' })
  async getExpense(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.service.getExpense(user.tenantId, id);
    return { success: true, data };
  }

  @Post()
  @ApiOperation({ summary: 'Create a new expense' })
  async createExpense(
    @CurrentUser() user: ICurrentUser,
    @Body() body: CreateExpenseDto,
  ) {
    const data = await this.service.createExpense(user.tenantId, body, user.id);
    return { success: true, message: 'Expense created successfully', data };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an expense' })
  async updateExpense(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @Body() body: UpdateExpenseDto,
  ) {
    const data = await this.service.updateExpense(user.tenantId, id, body);
    return { success: true, message: 'Expense updated successfully', data };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an expense' })
  async deleteExpense(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    await this.service.deleteExpense(user.tenantId, id);
    return { success: true, message: 'Expense deleted successfully' };
  }
}
