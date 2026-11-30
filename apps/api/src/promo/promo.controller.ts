import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsInt, IsString, Min } from 'class-validator';
import { PromoService } from './promo.service';

class ValidatePromoDto {
  @ApiProperty({ example: 'LUMEA15' })
  @IsString()
  code: string;

  @ApiProperty({ description: 'Cart subtotal in RWF' })
  @IsInt()
  @Min(0)
  subtotal: number;
}

@ApiTags('promo')
@Controller('promo')
export class PromoController {
  constructor(private readonly promo: PromoService) {}

  @Post('validate')
  @HttpCode(200)
  validate(@Body() dto: ValidatePromoDto) {
    return this.promo.apply(dto.code, dto.subtotal);
  }
}
