import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Category } from './category.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', unique: true })
  slug: string;

  @Column({ type: 'varchar' })
  name: string;

  /** Short line shown on product cards */
  @Column({ type: 'varchar' })
  tagline: string;

  @Column({ type: 'text' })
  description: string;

  /** Small pill on the card image, e.g. "BEST SELLER" */
  @Column({ type: 'varchar', nullable: true })
  badge: string | null;

  /** Price in whole Rwandan francs */
  @Column({ type: 'integer' })
  price: number;

  @Column({ type: 'real', default: 0 })
  rating: number;

  @Column({ type: 'integer', default: 0 })
  reviewCount: number;

  /** Skin concern filter value, e.g. "Hydration" */
  @Index()
  @Column({ type: 'varchar' })
  concern: string;

  /** Botanical base filter value, e.g. "Lavender" */
  @Index()
  @Column({ type: 'varchar' })
  botanicalBase: string;

  @Column({ type: 'simple-json' })
  ingredients: string[];

  @Column({ type: 'text' })
  howToUse: string;

  @Column({ type: 'varchar' })
  size: string;

  /** Shape of the placeholder illustration until real photos exist: mist | dropper | pump | jar | tube | balm */
  @Column({ type: 'varchar', default: 'dropper' })
  vessel: string;

  /** Optional real photo, e.g. "/images/products/radiance-nectar-serum.jpg" */
  @Column({ type: 'varchar', nullable: true })
  imageUrl: string | null;

  @Column({ type: 'boolean', default: false })
  featured: boolean;

  /** Can be picked for the Bespoke Coffret */
  @Column({ type: 'boolean', default: true })
  giftBoxEligible: boolean;

  @Column({ type: 'integer', default: 100 })
  stock: number;

  @Index()
  @Column({ type: 'varchar' })
  categoryId: string;

  @ManyToOne(() => Category, (c) => c.products, { eager: true })
  category: Category;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
