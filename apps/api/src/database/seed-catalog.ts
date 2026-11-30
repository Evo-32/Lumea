import { DataSource } from 'typeorm';
import * as catalog from './catalog.json';
import { Category, Product } from './entities';

/** Inserts or updates the sample categories and products from catalog.json. */
export async function seedCatalog(ds: DataSource) {
  const categories = ds.getRepository(Category);
  const products = ds.getRepository(Product);
  const ids: Record<string, string> = {};

  for (const c of catalog.categories) {
    const existing = await categories.findOne({ where: { slug: c.slug } });
    const saved = await categories.save({ ...existing, ...c });
    ids[c.slug] = saved.id;
  }

  for (const p of catalog.products) {
    const { category, ...data } = p;
    const existing = await products.findOne({ where: { slug: p.slug } });
    await products.save({
      ...existing,
      ...data,
      badge: data.badge ?? null,
      imageUrl: (data as { imageUrl?: string }).imageUrl ?? existing?.imageUrl ?? null,
      categoryId: ids[category],
    });
  }

  return { categories: catalog.categories.length, products: catalog.products.length };
}
