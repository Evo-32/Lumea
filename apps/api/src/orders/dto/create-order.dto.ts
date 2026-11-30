import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MOBILE_PROVIDERS, PAYMENT_METHODS } from '../../database/entities';
import type { MobileProvider, PaymentMethod } from '../../database/entities';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export const GIFT_BOX_SIZE = 4;

export class OrderItemDto {
  @ApiProperty()
  @IsString()
  productId: string;

  @ApiProperty({ minimum: 1, maximum: 20 })
  @IsInt()
  @Min(1)
  @Max(20)
  quantity: number;
}

export class GiftBoxDto {
  @ApiProperty({ type: [String], description: `Exactly ${GIFT_BOX_SIZE} product ids` })
  @IsArray()
  @ArrayMinSize(GIFT_BOX_SIZE)
  @ArrayMaxSize(GIFT_BOX_SIZE)
  @IsString({ each: true })
  productIds: string[];

  @ApiPropertyOptional({ example: 'Melanin Rich' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  skinTone?: string;

  @ApiPropertyOptional({ example: 'Imperial Violet' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  boxStyle?: string;

  @ApiPropertyOptional({ type: [String], example: ['Hand-dried Musanze Lavender Sprig'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  extras?: string[];

  @ApiPropertyOptional({ description: 'Up to 3 letters engraved on the lid' })
  @IsOptional()
  @Matches(/^[A-Za-z]{1,3}$/, { message: 'Monogram must be 1–3 letters' })
  monogram?: string;

  @ApiPropertyOptional({ description: 'Handwritten ritual card message' })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  message?: string;
}

export class CreateOrderDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  customerName: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty({ example: '+250788000123' })
  @IsString()
  @MinLength(9)
  phone: string;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  address: string;

  @ApiProperty({ example: 'Kigali' })
  @IsString()
  city: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @ApiProperty({ enum: PAYMENT_METHODS })
  @IsIn(PAYMENT_METHODS)
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional({ enum: MOBILE_PROVIDERS, description: 'Required for MOBILE_MONEY' })
  @ValidateIf((o: CreateOrderDto) => o.paymentMethod === 'MOBILE_MONEY')
  @IsIn(MOBILE_PROVIDERS)
  paymentProvider?: MobileProvider;

  @ApiPropertyOptional({ description: 'Number that receives the MoMo / Airtel prompt (defaults to phone)' })
  @IsOptional()
  @IsString()
  @MinLength(9)
  paymentPhone?: string;

  @ApiPropertyOptional({ description: 'Buyer TIN (9 digits) for business invoices', example: '123456789' })
  @IsOptional()
  @Matches(/^\d{9}$/, { message: 'TIN must be 9 digits' })
  buyerTin?: string;

  @ApiPropertyOptional({ example: 'LUMEA15' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  promoCode?: string;

  @ApiProperty({ type: [OrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[] = [];

  @ApiPropertyOptional({ type: [GiftBoxDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GiftBoxDto)
  giftBoxes?: GiftBoxDto[] = [];
}
