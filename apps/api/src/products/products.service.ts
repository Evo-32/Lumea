import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Not, Repository } from 'typeorm';
import { Product } from '../database/entities';
import { QueryProductsDto } from './dto/query-products.dto';

const ORDER_BY: Record<string, [string, 'ASC' | 'DESC'][]> = {
  featured: [['p.featured', 'DESC'], ['p.reviewCount', 'DESC']],
  'price-asc': [['p.price', 'ASC']],
  'price-desc': [['p.price', 'DESC']],
  rating: [['p.rating', 'DESC'], ['p.reviewCount', 'DESC']],
  newest: [['p.createdAt', 'DESC']],
};

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) private readonly products: Repository<Product>) {}

  async findAll(query: QueryProductsDto) {
    const { category, concern, base, minPrice, maxPrice, q, giftBox, sort = 'featured' } = query;
    const page = query.page ?? 1;
    const limit = query.limit ?? 8;

    const qb = this.products.createQueryBuilder('p').leftJoinAndSelect('p.category', 'c');
    if (category) qb.andWhere('c.slug = :category', { category });
    if (concern) qb.andWhere('p.concern = :concern', { concern });
    if (base) qb.andWhere('p.botanicalBase = :base', { base });
    if (minPrice !== undefined) qb.andWhere('p.price >= :minPrice', { minPrice });
    if (maxPrice !== undefined) qb.andWhere('p.price <= :maxPrice', { maxPrice });
    if (giftBox) qb.andWhere('p.giftBoxEligible = :yes', { yes: true });
    if (q) {
      const term = `%${q.toLowerCase()}%`;
      // LOWER(...) LIKE works the same on SQLite and PostgreSQL
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('LOWER(p.name) LIKE :term', { term })
            .orWhere('LOWER(p.tagline) LIKE :term', { term })
            .orWhere('LOWER(p.botanicalBase) LIKE :term', { term })
            .orWhere('LOWER(p.concern) LIKE :term', { term }),
        ),
      );
    }
    (ORDER_BY[sort] ?? ORDER_BY.featured).forEach(([col, dir], i) =>
      i === 0 ? qb.orderBy(col, dir) : qb.addOrderBy(col, dir),
    );

    const [items, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  /** Options for the "Skin Concern" / "Botanical Base" dropdowns and the price slider. */
  async filters() {
    const rows = await this.products.find({ select: { concern: true, botanicalBase: true, price: true } });
    const prices = rows.map((r) => r.price);
    return {
      concerns: [...new Set(rows.map((r) => r.concern))].sort(),
      bases: [...new Set(rows.map((r) => r.botanicalBase))].sort(),
      minPrice: prices.length ? Math.min(...prices) : 0,
      maxPrice: prices.length ? Math.max(...prices) : 0,
    };
  }

  async findBySlug(slug: string) {
    const product = await this.products.findOne({ where: { slug } });
    if (!product) throw new NotFoundException(`Product "${slug}" not found`);

    const related = await this.products.find({
      where: [
        { id: Not(product.id), categoryId: product.categoryId },
        { id: Not(product.id), concern: product.concern },
      ],
      order: { rating: 'DESC' },
      take: 4,
    });

    return { ...product, related };
  }
}
