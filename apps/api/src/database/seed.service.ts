import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { seedCatalog } from './seed-catalog';
import { Product } from './entities';

/** On first start (empty database) the sample catalogue is loaded automatically. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Seed');

  constructor(private readonly ds: DataSource) {}

  async onApplicationBootstrap() {
    const count = await this.ds.getRepository(Product).count();
    if (count > 0) return;
    const result = await seedCatalog(this.ds);
    this.logger.log(`Empty database: loaded ${result.categories} categories and ${result.products} products.`);
  }
}
