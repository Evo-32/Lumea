import { Body, Controller, Post } from '@nestjs/common';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContactMessage } from '../database/entities';

class ContactDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  subject: string;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  message: string;
}

@ApiTags('contact')
@Controller('contact')
export class ContactController {
  constructor(@InjectRepository(ContactMessage) private readonly messages: Repository<ContactMessage>) {}

  /** Stores the message. TODO: also email it to the team (e.g. with Resend or Nodemailer). */
  @Post()
  async create(@Body() dto: ContactDto) {
    const saved = await this.messages.save(this.messages.create(dto));
    return { received: true, id: saved.id };
  }
}
