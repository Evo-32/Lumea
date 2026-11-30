import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsEmail } from 'class-validator';
import { Repository } from 'typeorm';
import { Subscriber } from '../database/entities';

class SubscribeDto {
  @ApiProperty()
  @IsEmail()
  email: string;
}

@ApiTags('newsletter')
@Controller('newsletter')
export class NewsletterController {
  constructor(@InjectRepository(Subscriber) private readonly subscribers: Repository<Subscriber>) {}

  @Post('subscribe')
  @HttpCode(200)
  async subscribe(@Body() { email }: SubscribeDto) {
    const normalized = email.toLowerCase().trim();
    if (!(await this.subscribers.exists({ where: { email: normalized } }))) {
      await this.subscribers.save({ email: normalized });
    }
    return { subscribed: true };
  }
}
