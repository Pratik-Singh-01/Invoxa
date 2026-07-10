import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DemoFactory } from './demo-factory.service';

@Injectable()
export class DemoSeedService {
  constructor(private readonly factory: DemoFactory) {}

  async seedData(tx: Prisma.TransactionClient, tenantId: string, userId: string, suffix: string): Promise<void> {
    // 1. Seed Categories
    const categoriesData = this.factory.getCategories(tenantId);
    await tx.category.createMany({ data: categoriesData });
    const dbCategories = await tx.category.findMany({
      where: { tenantId },
      select: { id: true }
    });
    const categoryIds = dbCategories.map(c => c.id);

    // 2. Seed Customers
    const customersData = this.factory.getCustomers(tenantId, suffix);
    await tx.customer.createMany({ data: customersData });
    const dbCustomers = await tx.customer.findMany({
      where: { tenantId },
      orderBy: { customerCode: 'asc' }
    });

    // Seed billing addresses and contacts for customers
    const customerAddresses = dbCustomers.map(cust => ({
      customerId: cust.id,
      tenantId,
      addressType: 'BILLING',
      addressLine1: `Suite ${Math.floor(Math.random() * 900) + 100}, tech hub`,
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400001',
      country: 'India',
      isDefault: true,
    }));
    const customerContacts = dbCustomers.map(cust => ({
      customerId: cust.id,
      tenantId,
      name: `Finance Contact of ${cust.displayName}`,
      email: cust.email,
      phone: cust.phone,
      isPrimary: true,
    }));
    await tx.customerAddress.createMany({ data: customerAddresses });
    await tx.customerContact.createMany({ data: customerContacts });

    // 3. Seed Suppliers
    const suppliersData = this.factory.getSuppliers(tenantId, suffix);
    await tx.supplier.createMany({ data: suppliersData });
    const dbSuppliers = await tx.supplier.findMany({
      where: { tenantId },
      orderBy: { supplierCode: 'asc' }
    });

    // Seed addresses and contacts for suppliers
    const supplierAddresses = dbSuppliers.map(supp => ({
      supplierId: supp.id,
      tenantId,
      addressType: 'OFFICE',
      addressLine1: `Tower ${String.fromCharCode(65 + (Math.floor(Math.random() * 6)))}, Industrial estate`,
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560001',
      country: 'India',
      isDefault: true,
    }));
    const supplierContacts = dbSuppliers.map(supp => ({
      supplierId: supp.id,
      tenantId,
      name: `Account Representative of ${supp.displayName}`,
      email: supp.email,
      phone: supp.phone,
      isPrimary: true,
    }));
    await tx.supplierAddress.createMany({ data: supplierAddresses });
    await tx.supplierContact.createMany({ data: supplierContacts });

    // 4. Seed Products
    const productsData = this.factory.getProducts(tenantId, suffix, categoryIds);
    await tx.product.createMany({ data: productsData });
    const dbProducts = await tx.product.findMany({
      where: { tenantId },
      orderBy: { sku: 'asc' }
    });

    // Seed prices, stocks, and stock movements for products
    const priceList = [];
    const stockList = [];
    const stockMovementList = [];

    for (const prod of dbProducts) {
      const randPrice = 500 + (Math.floor(Math.random() * 50) * 100);
      const isLowStock = prod.sku.includes('005');
      const qty = isLowStock ? 2 : 25;

      priceList.push({
        productId: prod.id,
        tenantId,
        priceType: 'RETAIL',
        amount: randPrice,
      });

      stockList.push({
        productId: prod.id,
        tenantId,
        quantity: qty,
        minLevel: 10,
      });

      // Opening stock movement
      stockMovementList.push({
        productId: prod.id,
        tenantId,
        movementType: 'IN',
        quantity: qty,
        referenceType: 'OPENING_STOCK',
        createdBy: userId,
      });
    }

    await tx.productPrice.createMany({ data: priceList });
    await tx.stock.createMany({ data: stockList });
    await tx.stockMovement.createMany({ data: stockMovementList });

    // 5. Seed Quotations (nested create via loops - fast since only 15)
    const quotationsData = this.factory.getQuotations(
      tenantId,
      suffix,
      dbCustomers.map(c => c.id),
      dbProducts.map(p => p.id),
      userId
    );
    for (const q of quotationsData) {
      await tx.quotation.create({
        data: {
          quotationNumber: q.quotationNumber,
          customerId: q.customerId,
          date: q.date,
          expiryDate: q.expiryDate,
          subTotal: q.subTotal,
          taxTotal: q.taxTotal,
          grandTotal: q.grandTotal,
          status: q.status,
          createdBy: q.createdBy,
          tenantId: q.tenantId,
          items: {
            create: q.items
          }
        }
      });
    }

    // 6. Seed Invoices (bulk insert with mapping)
    const invoicesRaw = this.factory.getInvoices(
      tenantId,
      suffix,
      dbCustomers.map(c => c.id),
      dbProducts.map(p => p.id),
      userId
    );
    const invoicesToCreate = invoicesRaw.map(({ items, payments, ...inv }) => inv);
    await tx.invoice.createMany({ data: invoicesToCreate });

    const dbInvoices = await tx.invoice.findMany({
      where: { tenantId },
      orderBy: { invoiceNumber: 'asc' }
    });

    const invoiceItemsToCreate: any[] = [];
    const invoicePaymentsToCreate: any[] = [];

    dbInvoices.forEach((dbInv, idx) => {
      const rawInv = invoicesRaw[idx];
      if (rawInv) {
        rawInv.items.forEach(item => {
          invoiceItemsToCreate.push({
            ...item,
            invoiceId: dbInv.id
          });
        });
        rawInv.payments.forEach(pay => {
          invoicePaymentsToCreate.push({
            ...pay,
            invoiceId: dbInv.id
          });
        });
      }
    });

    await tx.invoiceItem.createMany({ data: invoiceItemsToCreate });
    if (invoicePaymentsToCreate.length > 0) {
      await tx.invoicePayment.createMany({ data: invoicePaymentsToCreate });
    }

    // 7. Seed Purchase Orders (bulk insert with mapping)
    const poRaw = this.factory.getPurchaseOrders(
      tenantId,
      suffix,
      dbSuppliers.map(s => s.id),
      dbProducts.map(p => p.id),
      userId
    );
    const poToCreate = poRaw.map(({ items, ...po }) => po);
    await tx.purchaseOrder.createMany({ data: poToCreate });

    const dbPos = await tx.purchaseOrder.findMany({
      where: { tenantId },
      orderBy: { poNumber: 'asc' }
    });

    const poItemsToCreate: any[] = [];
    dbPos.forEach((dbPo, idx) => {
      const rawPo = poRaw[idx];
      if (rawPo) {
        rawPo.items.forEach(item => {
          poItemsToCreate.push({
            ...item,
            purchaseOrderId: dbPo.id
          });
        });
      }
    });

    await tx.purchaseOrderItem.createMany({ data: poItemsToCreate });

    // 8. Seed Expenses
    const expensesData = this.factory.getExpenses(tenantId, userId);
    await tx.expense.createMany({ data: expensesData });

    // 9. Seed Notifications
    const notificationsData = this.factory.getNotifications(tenantId);
    await tx.notification.createMany({ data: notificationsData });

    // 10. Seed AI Chats
    const chatData = this.factory.getChatMessages(tenantId, userId);
    await tx.chatMessage.createMany({ data: chatData });
  }
}
