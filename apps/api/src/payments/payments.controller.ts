import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';
import { PaymentsService } from './payments.service';

class KeyDto {
  @ApiProperty({ description: 'The order access key returned at checkout' })
  @IsString()
  key: string;
}

class SimulateDto extends KeyDto {
  @ApiProperty({ enum: ['approve', 'decline'] })
  @IsIn(['approve', 'decline'])
  outcome: 'approve' | 'decline';
}

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get('mode')
  mode() {
    return { mode: this.payments.sandbox ? 'sandbox' : 'live' };
  }

  /** Sandbox only: approve/decline the MoMo, Airtel or card payment as if done on the phone. */
  @Post(':number/simulate')
  @HttpCode(200)
  async simulate(@Param('number') number: string, @Body() dto: SimulateDto) {
    const { accessKey, ...order } = await this.payments.simulate(number, dto.key, dto.outcome);
    return order;
  }

  @Post(':number/retry')
  @HttpCode(200)
  async retry(@Param('number') number: string, @Body() dto: KeyDto) {
    const { accessKey, ...order } = await this.payments.retry(number, dto.key);
    return order;
  }

  // TODO (live): POST /payments/webhook/mtn and /payments/webhook/airtel
  // Verify the provider signature, find the order by paymentReference, then call payments.markPaid(order).
}
