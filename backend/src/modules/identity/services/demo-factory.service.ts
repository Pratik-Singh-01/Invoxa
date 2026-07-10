import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { randomUUID } from 'crypto';

@Injectable()
export class DemoFactory {
  generateSuffix(): string {
    return Math.random().toString(16).substring(2, 8).toUpperCase();
  }

  async hashPassword(password: string): Promise<string> {
    return argon2.hash(password);
  }

  getBranding(tenantId: string) {
    return {
      companyId: tenantId,
      tenantId,
      logoUrl: null,
      stampUrl: null,
      primaryColor: '#0f172a',
      secondaryColor: '#64748b',
      theme: 'LIGHT',
      companyMotto: 'Empowering business via modern ERP',
    };
  }

  getCompanySettings(tenantId: string) {
    return {
      companyId: tenantId,
      tenantId,
      isOnboarded: true,
      currency: 'INR',
      invoicePrefix: 'INV',
      purchaseOrderPrefix: 'PO',
      quotationPrefix: 'QT',
      dateFormat: 'dd/MM/yyyy',
      decimalPrecision: 2,
      enableAi: true,
      timezone: 'Asia/Kolkata',
      taxPercentage: 18.00,
    };
  }

  getFinancialYear(tenantId: string) {
    const currentYear = new Date().getFullYear();
    return {
      companyId: tenantId,
      tenantId,
      name: `FY ${currentYear}-${(currentYear + 1).toString().substring(2)}`,
      startDate: new Date(currentYear, 3, 1), // April 1st
      endDate: new Date(currentYear + 1, 2, 31), // March 31st
      isClosed: false,
    };
  }

  getBankAccount(tenantId: string) {
    return {
      companyId: tenantId,
      tenantId,
      bankName: 'HDFC Bank',
      accountName: 'Demo Operating Account',
      accountNumber: '50100456123987',
      ifscCode: 'HDFC0000123',
      branchName: 'Mumbai Fort',
      isDefault: true,
    };
  }

  getOwnerUser(tenantId: string, suffix: string, passwordHash: string) {
    return {
      tenantId,
      companyId: tenantId,
      email: `demo-${suffix.toLowerCase()}@company.com`,
      passwordHash,
      fullName: `Demo Owner ${suffix}`,
      status: 'ACTIVE',
      isActive: true,
      tourCompleted: false,
    };
  }

  getCategories(tenantId: string) {
    return [
      { tenantId, name: 'Hardware', description: 'Physical components and computer systems' },
      { tenantId, name: 'Software Licenses', description: 'Enterprise software subscription and licenses' },
      { tenantId, name: 'Cloud Services', description: 'Hosting, database, and API resources' },
      { tenantId, name: 'Support & Consulting', description: 'Professional services and engineering support' },
      { tenantId, name: 'Office Supplies', description: 'General office stationery and equipment' },
    ];
  }

  getCustomers(tenantId: string, suffix: string) {
    const customerList = [];
    const companies = ['Notion', 'Linear', 'Vercel', 'Stripe', 'Supabase', 'Clerk', 'Framer', 'Arc', 'Raycast', 'Resend', 'Dub', 'Cal'];
    for (let i = 1; i <= 55; i++) {
      const cmpName = companies[i % companies.length];
      customerList.push({
        tenantId,
        customerCode: `CUS-${suffix}-${String(i).padStart(3, '0')}`,
        customerType: i % 3 === 0 ? 'INDIVIDUAL' : 'COMPANY',
        businessName: `${cmpName} Labs Inc ${i}`,
        displayName: `${cmpName} Labs ${i}`,
        email: `billing-${i}@${cmpName.toLowerCase()}.com`,
        phone: `+919999900${String(i).padStart(3, '0')}`,
        status: 'ACTIVE',
        isActive: true,
      });
    }
    return customerList;
  }

  getSuppliers(tenantId: string, suffix: string) {
    const supplierList = [];
    const vendors = ['DHL Logistics', 'AWS Cloud', 'GCP Hosting', 'GitHub Enterprise', 'PostgreSQL Cloud', 'Slack Corp', 'Zoom Video'];
    for (let i = 1; i <= 25; i++) {
      const vendName = vendors[i % vendors.length];
      supplierList.push({
        tenantId,
        supplierCode: `SUP-${suffix}-${String(i).padStart(3, '0')}`,
        supplierType: 'COMPANY',
        businessName: `${vendName} India Pvt Ltd ${i}`,
        displayName: `${vendName} ${i}`,
        email: `support-${i}@${vendName.toLowerCase().replace(' ', '')}.com`,
        phone: `+918888800${String(i).padStart(3, '0')}`,
        status: 'ACTIVE',
        isActive: true,
      });
    }
    return supplierList;
  }

  getProducts(tenantId: string, suffix: string, categoryIds: string[]) {
    const productList = [];
    const prodNames = ['MacBook Pro 16', 'Advanced Cloud Compute', 'Custom VPN Router', 'Enterprise Chat Bot', 'Premium Database Cluster', 'OAuth Gateway Client', 'SaaS Dashboard Boilerplate'];
    for (let i = 1; i <= 105; i++) {
      const pName = prodNames[i % prodNames.length];
      const categoryId = categoryIds[i % categoryIds.length];
      productList.push({
        tenantId,
        sku: `PROD-${suffix}-${String(i).padStart(3, '0')}`,
        name: `${pName} Edition ${i}`,
        description: `High performance premium business module version ${i}`,
        productType: i % 5 === 0 ? 'SERVICE' : 'GOODS',
        hsnCode: `HSN-${900 + i}`,
        status: 'ACTIVE',
        isActive: true,
        categoryId,
      });
    }
    return productList;
  }

  getQuotations(tenantId: string, suffix: string, customerIds: string[], productIds: string[], userId: string) {
    const qList = [];
    let qSeq = 3000;
    for (let i = 1; i <= 15; i++) {
      qSeq++;
      const custId = customerIds[i % customerIds.length];
      const prodId = productIds[i % productIds.length];
      const quantity = 2 + (i % 3);
      const unitPrice = 400 + (i * 25);
      const subTotal = unitPrice * quantity;
      const taxTotal = subTotal * 0.18;
      const grandTotal = subTotal + taxTotal;

      const date = new Date();
      date.setDate(date.getDate() - (i % 15));

      const expiryDate = new Date(date);
      expiryDate.setDate(expiryDate.getDate() + 30);

      qList.push({
        quotationNumber: `QT-${suffix}-${qSeq}`,
        customerId: custId,
        date,
        expiryDate,
        subTotal,
        taxTotal,
        grandTotal,
        status: i % 4 === 0 ? 'DRAFT' : 'SENT',
        createdBy: userId,
        tenantId,
        items: [
          {
            productId: prodId,
            tenantId,
            quantity,
            unitPrice,
            taxRate: 18.00,
            taxAmount: taxTotal,
            totalAmount: grandTotal,
          }
        ]
      });
    }
    return qList;
  }

  getInvoices(tenantId: string, suffix: string, customerIds: string[], productIds: string[], userId: string) {
    const invoiceList = [];
    let invoiceSeq = 1000;
    for (let i = 1; i <= 210; i++) {
      invoiceSeq++;
      const customerId = customerIds[i % customerIds.length];
      const productId = productIds[i % productIds.length];
      const quantity = 1 + (i % 5);
      const price = 500 + (i * 20);
      const subTotal = price * quantity;
      const taxTotal = subTotal * 0.18;
      const grandTotal = subTotal + taxTotal;

      const date = new Date();
      date.setMonth(date.getMonth() - (i % 12));
      date.setDate(date.getDate() - (i % 28));

      const dueDate = new Date(date);
      dueDate.setDate(dueDate.getDate() + 15);

      const isUnpaid = i % 10 === 0;
      const paymentStatus = isUnpaid ? 'UNPAID' : 'PAID';
      const amountPaid = isUnpaid ? 0 : grandTotal;
      const amountDue = isUnpaid ? grandTotal : 0;

      invoiceList.push({
        invoiceNumber: `INV-${suffix}-${invoiceSeq}`,
        customerId,
        date,
        dueDate,
        subTotal,
        taxTotal,
        grandTotal,
        amountPaid,
        amountDue,
        paymentStatus,
        status: 'COMPLETED',
        createdBy: userId,
        tenantId,
        items: [
          {
            productId,
            tenantId,
            quantity,
            unitPrice: price,
            taxRate: 18.00,
            taxAmount: taxTotal,
            totalAmount: grandTotal,
          }
        ],
        payments: isUnpaid ? [] : [
          {
            tenantId,
            paymentDate: date,
            amount: grandTotal,
            paymentMode: 'BANK_TRANSFER',
            referenceNumber: `REF-${suffix}-${invoiceSeq}`,
            createdBy: userId,
          }
        ]
      });
    }
    return invoiceList;
  }

  getPurchaseOrders(tenantId: string, suffix: string, supplierIds: string[], productIds: string[], userId: string) {
    const poList = [];
    let poSeq = 5000;
    for (let i = 1; i <= 35; i++) {
      poSeq++;
      const supplierId = supplierIds[i % supplierIds.length];
      const productId = productIds[i % productIds.length];
      const quantity = 10 + (i * 2);
      const unitPrice = 300 + (i * 10);
      const subTotal = unitPrice * quantity;
      const taxTotal = subTotal * 0.18;
      const grandTotal = subTotal + taxTotal;

      const date = new Date();
      date.setMonth(date.getMonth() - (i % 6));

      const deliveryDate = new Date(date);
      deliveryDate.setDate(deliveryDate.getDate() + 10);

      poList.push({
        poNumber: `PO-${suffix}-${poSeq}`,
        supplierId,
        date,
        deliveryDate,
        subTotal,
        taxTotal,
        grandTotal,
        status: i % 7 === 0 ? 'PENDING' : 'APPROVED',
        createdBy: userId,
        tenantId,
        items: [
          {
            productId,
            tenantId,
            quantity,
            unitPrice,
            taxRate: 18.00,
            taxAmount: taxTotal,
            totalAmount: grandTotal,
          }
        ]
      });
    }
    return poList;
  }

  getExpenses(tenantId: string, userId: string) {
    const expenseList = [];
    const categories = ['RENT', 'SOFTWARE', 'UTILITIES', 'TRAVEL', 'MARKETING'];
    for (let i = 1; i <= 55; i++) {
      const cat = categories[i % categories.length];
      const amount = 2000 + (i * 150);
      const date = new Date();
      date.setMonth(date.getMonth() - (i % 12));

      expenseList.push({
        tenantId,
        description: `Showcase demo monthly expense for ${cat.toLowerCase()} - billing cycle ${i}`,
        amount,
        category: cat,
        date,
        createdBy: userId,
      });
    }
    return expenseList;
  }

  getNotifications(tenantId: string) {
    return [
      { tenantId, title: 'Overdue Invoice Alert', message: 'Invoice INV-DEMO-1002 is 14 days overdue.', isRead: false },
      { tenantId, title: 'Low Stock Alert', message: 'MacBook Pro 16 is below reorder level (2 left).', isRead: false },
      { tenantId, title: 'Purchase Approved', message: 'Purchase Order PO-DEMO-5004 has been approved.', isRead: false },
      { tenantId, title: 'New Customer Created', message: 'Notion Labs Inc 4 registered successfully.', isRead: false },
    ];
  }

  getChatMessages(tenantId: string, userId: string) {
    return [
      { tenantId, userId, role: 'user', text: 'Can you summarize my revenue for this month?' },
      { tenantId, userId, role: 'model', text: 'Your total revenue for this month is ₹1,85,000, which is up by 12% compared to last month. You have 3 overdue invoices.' },
      { tenantId, userId, role: 'user', text: 'Show me the top selling products.' },
      { tenantId, userId, role: 'model', text: 'The top selling product is MacBook Pro 16 with 12 units sold, followed by Premium Database Cluster with 8 units sold.' },
    ];
  }
}
