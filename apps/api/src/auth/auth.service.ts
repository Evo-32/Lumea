import { ConflictException, Injectable, Logger, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { User } from '../database/entities';
import { LoginDto, RegisterDto } from './dto/auth.dto';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** The single admin account comes from ADMIN_EMAIL / ADMIN_PASSWORD in .env. */
  get adminEmail(): string | null {
    return this.config.get<string>('ADMIN_EMAIL')?.toLowerCase().trim() || null;
  }

  isAdmin(email: string | null | undefined) {
    return !!this.adminEmail && email?.toLowerCase() === this.adminEmail;
  }

  /** Creates the admin account on startup, and keeps its password in sync with .env. */
  async onModuleInit() {
    const email = this.adminEmail;
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) {
      this.logger.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set: nobody can open the admin dashboard.');
      return;
    }
    const existing = await this.users.createQueryBuilder('u').addSelect('u.passwordHash').where('u.email = :email', { email }).getOne();
    if (existing && (await bcrypt.compare(password, existing.passwordHash))) return;
    await this.users.save({
      ...existing,
      email,
      name: existing?.name ?? 'LUMEA Admin',
      phone: existing?.phone ?? null,
      passwordHash: await bcrypt.hash(password, 10),
    });
    this.logger.log(`Admin account ready: ${email}`);
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    if (await this.users.exists({ where: { email } })) {
      throw new ConflictException('An account with this email already exists');
    }
    const user = await this.users.save(
      this.users.create({
        email,
        name: dto.name.trim(),
        phone: dto.phone ?? null,
        passwordHash: await bcrypt.hash(dto.password, 10),
      }),
    );
    return this.session(user);
  }

  async login(dto: LoginDto) {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: dto.email.toLowerCase().trim() })
      .getOne();
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Incorrect email or password');
    }
    return this.session(user);
  }

  async me(userId: string) {
    const user = await this.users.findOneByOrFail({ id: userId });
    return this.publicUser(user);
  }

  private async session(user: User) {
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email, name: user.name });
    return { accessToken, user: this.publicUser(user) };
  }

  private publicUser(user: User) {
    return { id: user.id, email: user.email, name: user.name, phone: user.phone, isAdmin: this.isAdmin(user.email) };
  }
}
