import { Body, Controller, Get, NotFoundException, Param, Post, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { sendPdf } from '../admin/admin.controller';
import { InvoicesService } from '../invoices/invoices.service';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, JwtAuthGuard, OptionalJwtAuthGuard } from '../auth/auth.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly invoices: InvoicesService,
  ) {}

  /** Guests can check out; if a token is sent, the order is linked to that account. */
  @ApiBearerAuth()
  @UseGuards(OptionalJwtAuthGuard)
  @Post()
  create(@Body() dto: CreateOrderDto, @CurrentUser() user?: AuthUser) {
    return this.orders.create(dto, user?.sub);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.orders.findMine(user.sub);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('mine/:number')
  mineByNumber(@CurrentUser() user: AuthUser, @Param('number') number: string) {
    return this.orders.findMineByNumber(user.sub, number);
  }

  /** Order status for guests (used by the confirmation page to follow the payment). */
  @ApiQuery({ name: 'key', description: 'accessKey returned when the order was created' })
  @Get(':number')
  byKey(@Param('number') number: string, @Query('key') key: string) {
    return this.orders.findByKey(number, key ?? '');
  }

  /** Invoice summary for a guest's paid order (null until the order is paid). */
  @ApiQuery({ name: 'key' })
  @Get(':number/invoice')
  async invoice(@Param('number') number: string, @Query('key') key: string) {
    const order = await this.orders.findByKey(number, key ?? '');
    return (await this.invoices.findByOrderId(order.id)) ?? null;
  }

  @ApiQuery({ name: 'key' })
  @Get(':number/invoice/pdf')
  async invoicePdf(@Param('number') number: string, @Query('key') key: string, @Res() res: Response) {
    const order = await this.orders.findByKey(number, key ?? '');
    await this.sendInvoice(order.id, res);
  }

  /** Same, for signed-in customers (from their order history). */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('mine/:number/invoice/pdf')
  async myInvoicePdf(@CurrentUser() user: AuthUser, @Param('number') number: string, @Res() res: Response) {
    const order = await this.orders.findMineByNumber(user.sub, number);
    await this.sendInvoice(order.id, res);
  }

  private async sendInvoice(orderId: string, res: Response) {
    const invoice = await this.invoices.findByOrderId(orderId);
    if (!invoice) throw new NotFoundException('The invoice is issued once the payment is confirmed');
    sendPdf(res, invoice.number, await this.invoices.pdf(invoice));
  }
}
