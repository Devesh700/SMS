import { prisma } from "../../lib/prisma";
import { Prisma } from "@prisma/client";
import { ExpenseStatus } from "@school-erp/shared-types";

export class ExpenseRepository {
  async findById(schoolId: string, id: string) {
    return prisma.expense.findFirst({
      where: { id, schoolId },
    });
  }

  async findMany(
    schoolId: string,
    filter?: { category?: string; status?: ExpenseStatus; startDate?: string; endDate?: string }
  ) {
    const where: Prisma.ExpenseWhereInput = {
      schoolId,
      ...(filter?.category ? { category: filter.category } : {}),
      ...(filter?.status ? { status: filter.status } : {}),
      ...(filter?.startDate && filter?.endDate
        ? {
            incurredAt: {
              gte: new Date(filter.startDate),
              lte: new Date(filter.endDate),
            },
          }
        : {}),
    };

    return prisma.expense.findMany({
      where,
      orderBy: { incurredAt: "desc" },
    });
  }

  async create(
    schoolId: string,
    data: {
      category: string;
      vendor?: string | null;
      description?: string | null;
      invoiceNumber?: string | null;
      paymentMode?: string | null;
      amount: number;
      incurredAt: Date;
    }
  ) {
    return prisma.expense.create({
      data: {
        schoolId,
        category: data.category,
        vendor: data.vendor ?? null,
        description: data.description ?? null,
        invoiceNumber: data.invoiceNumber ?? null,
        paymentMode: data.paymentMode ?? null,
        amount: new Prisma.Decimal(data.amount),
        status: ExpenseStatus.PENDING,
        incurredAt: data.incurredAt,
      },
    });
  }

  async update(
    id: string,
    data: {
      category?: string;
      vendor?: string | null;
      description?: string | null;
      invoiceNumber?: string | null;
      paymentMode?: string | null;
      amount?: number;
      incurredAt?: Date;
    }
  ) {
    return prisma.expense.update({
      where: { id },
      data: {
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.vendor !== undefined ? { vendor: data.vendor } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.invoiceNumber !== undefined ? { invoiceNumber: data.invoiceNumber } : {}),
        ...(data.paymentMode !== undefined ? { paymentMode: data.paymentMode } : {}),
        ...(data.amount !== undefined ? { amount: new Prisma.Decimal(data.amount) } : {}),
        ...(data.incurredAt !== undefined ? { incurredAt: data.incurredAt } : {}),
      },
    });
  }

  async updateStatus(schoolId: string, id: string, status: ExpenseStatus, approvedBy?: string) {
    return prisma.expense.updateMany({
      where: { id, schoolId },
      data: {
        status,
        ...(approvedBy ? { approvedBy } : {}),
      },
    });
  }
}

export const expenseRepository = new ExpenseRepository();
