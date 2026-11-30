import { Body, Controller, Get, Header, HttpCode, NotFoundException, Param, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import type { Response } from 'express';
import { Repository } from 'typeorm';
import { Order } from '../database/entities';
import { InvoicesService } from '../invoices/invoices.service';
import { PaymentsService } from '../payments/payments.service';
import { AdminGuard } from './admin.guard';
import { DashboardService } from './dashboard.service';

class RecordEbmDto {
  @ApiProperty({ description: 'Receipt number printed by your EBM' })
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  receiptNumber: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  sdcId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  signature?: string;
}

@ApiTags('admin')
@ApiHeader({ name: 'x-admin-key', required: true })
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly invoices: InvoicesService,
    private readonly payments: PaymentsService,
    private readonly dashboard: DashboardService,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
  ) {}

  /** Used by the admin page to check the key. */
  @Get('ping')
  ping() {
    return { ok: true };
  }

  /** Sales, best sellers and payment mix for a period (default: last 30 days). */
  @Get('dashboard')
  dashboardData(@Query('from') from?: string, @Query('to') to?: string) {
    return this.dashboard.build(from, to);
  }

  @Get('invoices')
  list(@Query('from') from?: string, @Query('to') to?: string) {
    return this.invoices.list(from, to);
  }

  @Get('invoices/summary')
  summary(@Query('year') year?: string) {
    return this.invoices.summary(Number(year) || new Date().getFullYear());
  }

  @Get('invoices/export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportCsv(@Res() res: Response, @Query('from') from?: string, @Query('to') to?: string) {
    const name = `lumea-invoices-${from ?? 'all'}-to-${to ?? 'today'}.csv`;
    res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    res.send(await this.invoices.csv(from, to));
  }

  @Get('invoices/:number/pdf')
  async pdf(@Param('number') number: string, @Res() res: Response) {
    const invoice = await this.invoices.findByNumber(number);
    sendPdf(res, invoice.number, await this.invoices.pdf(invoice));
  }

  /** Record the official RRA EBM receipt you issued for this sale. */
  @Patch('invoices/:number/ebm')
  recordEbm(@Param('number') number: string, @Body() dto: RecordEbmDto) {
    return this.invoices.recordEbm(number, dto);
  }

  /** Orders still waiting for money (cash on delivery, or pending mobile money / card). */
  @Get('orders/unpaid')
  unpaid() {
    return this.orders.find({
      where: [{ paymentStatus: 'UNPAID' }, { paymentStatus: 'PENDING' }, { paymentStatus: 'FAILED' }],
      order: { createdAt: 'DESC' },
      take: 200,
    });
  }

  /** E.g. the courier collected cash: marks the order paid and issues its invoice. */
  @Post('orders/:number/mark-paid')
  @HttpCode(200)
  async markPaid(@Param('number') number: string) {
    const order = await this.orders.findOne({ where: { number } });
    if (!order) throw new NotFoundException('Order not found');
    const paid = await this.payments.markPaid(order);
    return { order: paid, invoice: await this.invoices.findByOrderId(paid.id) };
  }
}

export function sendPdf(res: Response, number: string, pdf: Buffer) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="LUMEA-invoice-${number}.pdf"`);
  res.send(pdf);
}
