import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Promo codes come from PROMO_CODES in .env, e.g. "LUMEA15:15,WELCOME10:10". */
@Injectable()
export class PromoService {
  constructor(private readonly config: ConfigService) {}

  private get codes(): Record<string, number> {
    const raw = this.config.get<string>('PROMO_CODES', 'LUMEA15:15');
    return Object.fromEntries(
      raw
        .split(',')
        .map((pair) => pair.split(':').map((s) => s.trim()))
        .filter(([code, pct]) => code && Number(pct) > 0)
        .map(([code, pct]) => [code.toUpperCase(), Number(pct)]),
    );
  }

  /** Returns the discount in RWF, or throws if the code is unknown. */
  apply(code: string, subtotal: number) {
    const normalized = code.trim().toUpperCase();
    const percent = this.codes[normalized];
    if (!percent) throw new BadRequestException('This promo code is not valid');
    return { code: normalized, percent, discount: Math.round((subtotal * percent) / 100) };
  }
}
