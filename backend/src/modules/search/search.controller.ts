import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { SearchService } from './search.service';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';

@ApiTags('Search')
@Controller('search')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @ApiOperation({ summary: 'Global search across products, customers, suppliers, invoices, quotations, and purchase orders' })
  @ApiQuery({ name: 'q', required: true, description: 'Search query string' })
  async search(
    @CurrentUser() user: ICurrentUser,
    @Query('q') query: string,
  ) {
    const data = await this.searchService.searchAll(user.tenantId, query);
    return {
      success: true,
      message: 'Global search results retrieved successfully',
      data,
    };
  }
}
