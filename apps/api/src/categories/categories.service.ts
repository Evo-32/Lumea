import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../database/entities';

@Injectable()
export class CategoriesService {
  constructor(@InjectRepository(Category) private readonly categories: Repository<Category>) {}

  /** All categories with how many products each holds (used by the filter pills and category tiles). */
  async findAll() {
    const rows = await this.categories
      .createQueryBuilder('c')
      .leftJoin('c.products', 'p')
      .select(['c.id AS id', 'c.slug AS slug', 'c.name AS name', 'c.sortOrder AS "sortOrder"'])
      .addSelect('COUNT(p.id)', 'productCount')
      .groupBy('c.id')
      .orderBy('c.sortOrder', 'ASC')
      .getRawMany<{ id: string; slug: string; name: string; sortOrder: number; productCount: string | number }>();
    return rows.map((r) => ({ ...r, sortOrder: Number(r.sortOrder), productCount: Number(r.productCount) }));
  }
}
