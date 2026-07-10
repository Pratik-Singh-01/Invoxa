import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class DemoCleanupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DemoCleanupService.name);
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    this.logger.log('Demo cleanup background service initialized');

    // Run cleanup once on startup
    this.cleanupExpiredDemoCompanies().catch((err) => {
      this.logger.error('Initial startup demo cleanup failed', err);
    });

    // Schedule cleanup to run every 15 minutes
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredDemoCompanies().catch((err) => {
        this.logger.error('Periodic demo cleanup cycle failed', err);
      });
    }, 15 * 60 * 1000);
  }

  onModuleDestroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.logger.log('Demo cleanup background service interval cleared');
    }
  }

  async cleanupExpiredDemoCompanies(): Promise<void> {
    this.logger.log('Demo cleanup process started');
    const now = new Date();

    try {
      // Find all companies where isDemo = true and expiresAt is in the past
      const expiredCompanies = await this.prisma.company.findMany({
        where: {
          isDemo: true,
          expiresAt: {
            lt: now,
          },
        },
        select: {
          id: true,
          businessName: true,
        },
      });

      if (expiredCompanies.length === 0) {
        this.logger.log('No expired demo companies found for cleanup');
        return;
      }

      this.logger.log(`Found ${expiredCompanies.length} expired demo company/companies to purge`);

      for (const company of expiredCompanies) {
        const tenantId = company.id;
        this.logger.log(`Purging demo workspace: ${company.businessName} (${tenantId})`);

        try {
          await this.prisma.$transaction(async (tx) => {
            // 1. Delete standalone models referencing tenantId
            await tx.chatMessage.deleteMany({ where: { tenantId } });
            await tx.notification.deleteMany({ where: { tenantId } });
            await tx.expense.deleteMany({ where: { tenantId } });

            // 2. Delete invoice chain
            await tx.emailHistory.deleteMany({ where: { tenantId } });
            await tx.invoicePayment.deleteMany({ where: { tenantId } });
            await tx.invoiceItem.deleteMany({ where: { tenantId } });
            await tx.invoice.deleteMany({ where: { tenantId } });

            // 3. Delete quotation chain
            await tx.quotationItem.deleteMany({ where: { tenantId } });
            await tx.quotation.deleteMany({ where: { tenantId } });

            // 4. Delete purchase order chain
            await tx.purchaseOrderItem.deleteMany({ where: { tenantId } });
            await tx.purchaseOrder.deleteMany({ where: { tenantId } });

            // 5. Delete inventory & stock chain
            await tx.stockMovement.deleteMany({ where: { tenantId } });
            await tx.stockAdjustment.deleteMany({ where: { tenantId } });
            await tx.stock.deleteMany({ where: { tenantId } });

            // 6. Delete product details
            await tx.productBarcode.deleteMany({ where: { tenantId } });
            await tx.productImage.deleteMany({ where: { tenantId } });
            await tx.productPrice.deleteMany({ where: { tenantId } });
            await tx.product.deleteMany({ where: { tenantId } });
            await tx.category.deleteMany({ where: { tenantId } });

            // 7. Delete supplier details
            await tx.supplierContact.deleteMany({ where: { tenantId } });
            await tx.supplierAddress.deleteMany({ where: { tenantId } });
            await tx.supplier.deleteMany({ where: { tenantId } });

            // 8. Delete customer details
            await tx.customerContact.deleteMany({ where: { tenantId } });
            await tx.customerAddress.deleteMany({ where: { tenantId } });
            await tx.customer.deleteMany({ where: { tenantId } });

            // 9. Delete company profile details (cascades exist in DB, but explicit cleanup is safer)
            await tx.companySettings.deleteMany({ where: { tenantId } });
            await tx.branding.deleteMany({ where: { tenantId } });
            await tx.bankAccount.deleteMany({ where: { tenantId } });
            await tx.financialYear.deleteMany({ where: { tenantId } });

            // 10. Delete role mapping & permission configurations
            await tx.rolePermissionMap.deleteMany({ where: { tenantId } });
            await tx.permission.deleteMany({ where: { tenantId } });
            await tx.userRoleMap.deleteMany({ where: { tenantId } });
            await tx.role.deleteMany({ where: { tenantId } });

            // 11. Delete sessions, tokens, etc.
            await tx.session.deleteMany({ where: { tenantId } });
            await tx.refreshToken.deleteMany({ where: { tenantId } });
            await tx.passwordReset.deleteMany({ where: { tenantId } });
            await tx.emailVerification.deleteMany({ where: { tenantId } });
            await tx.loginHistory.deleteMany({ where: { tenantId } });

            // 12. Delete users & company itself
            await tx.user.deleteMany({ where: { tenantId } });
            await tx.company.delete({ where: { id: tenantId } });
          });

          this.logger.log(`Purged demo company successfully: ${company.businessName} (${tenantId})`);
        } catch (innerError: any) {
          this.logger.error(
            `Failed to purge demo company ${tenantId} (${company.businessName}): ${innerError.message}`,
            innerError.stack
          );
        }
      }
    } catch (error: any) {
      this.logger.error(`Error during demo cleanup scan: ${error.message}`, error.stack);
    }

    this.logger.log('Demo cleanup process finished');
  }
}
