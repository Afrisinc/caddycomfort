import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { InventoryLogType } from '@prisma/client';
import prisma from '../config/database';
import { closeRedis, isRedisReady } from '../config/redis';
import cloudinary from '../utils/cloudinary';
import { cache } from '../utils/cache';
import { CATALOG_CATEGORIES, CATALOG_PRODUCTS, CatalogProduct } from './catalog-data';

const CLOUDINARY_ROOT = 'caddycomfort';
const BACKUP_DIR = path.resolve(__dirname, '../../backups');

interface Options {
  apply: boolean;
  stock: number | null;
  imagesDir: string;
}

function usage(message?: string): never {
  if (message) console.error(`Error: ${message}\n`);
  console.error(
    [
      'Usage: npm run catalog:import -- [--apply] [--stock <n>] [--images <dir>]',
      '',
      '  (no flags)     Dry run: validate images and print the plan. Changes nothing.',
      '  --apply        Upload images, back up the current catalog, then replace it.',
      '  --stock <n>    Initial stock for each newly created product (required with --apply',
      '                 when a product is created). Existing products keep their stock.',
      '  --images <dir> Folder holding the catalog photos (default: <repo>/images).',
    ].join('\n'),
  );
  process.exit(1);
}

function parseArgs(argv: string[]): Options {
  const options: Options = {
    apply: false,
    stock: null,
    imagesDir: path.resolve(__dirname, '../../../images'),
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--apply') options.apply = true;
    else if (arg === '--stock') {
      const value = Number(argv[++i]);
      if (!Number.isInteger(value) || value < 0) usage('--stock must be a whole number ≥ 0');
      options.stock = value;
    } else if (arg === '--images') {
      const dir = argv[++i];
      if (!dir) usage('--images needs a folder');
      options.imagesDir = path.resolve(dir);
    } else if (arg === '--help' || arg === '-h') usage();
    else usage(`unknown argument ${arg}`);
  }
  return options;
}

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

function validateCatalog(imagesDir: string): string[] {
  const errors: string[] = [];
  const categorySlugs = new Set(CATALOG_CATEGORIES.map((c) => c.slug));
  const seen = { slug: new Set<string>(), sku: new Set<string>(), name: new Set<string>() };

  const checkFile = (file: string, owner: string) => {
    if (!fs.existsSync(path.join(imagesDir, file))) errors.push(`${owner}: missing image ${file}`);
  };

  for (const category of CATALOG_CATEGORIES) {
    if (category.parentSlug && !categorySlugs.has(category.parentSlug)) {
      errors.push(`category ${category.slug}: unknown parent ${category.parentSlug}`);
    }
    if (seen.name.has(category.name)) errors.push(`duplicate category name ${category.name}`);
    seen.name.add(category.name);
    checkFile(category.imageFile, `category ${category.slug}`);
  }

  for (const product of CATALOG_PRODUCTS) {
    if (seen.slug.has(product.slug)) errors.push(`duplicate product slug ${product.slug}`);
    if (seen.sku.has(product.sku)) errors.push(`duplicate SKU ${product.sku}`);
    seen.slug.add(product.slug);
    seen.sku.add(product.sku);
    if (!categorySlugs.has(product.categorySlug)) {
      errors.push(`${product.slug}: unknown category ${product.categorySlug}`);
    }
    if (!(product.price > 0)) errors.push(`${product.slug}: price must be positive`);
    if (product.comparePrice !== null && product.comparePrice <= product.price) {
      errors.push(`${product.slug}: comparePrice must be higher than price`);
    }
    const colorKeys = product.colorImages.map((c) => slug(c.color));
    if (new Set(colorKeys).size !== colorKeys.length) {
      errors.push(`${product.slug}: duplicate colors`);
    }
    product.colorImages.forEach(({ file }) => checkFile(file, product.slug));
  }
  return errors;
}

async function upload(file: string, publicId: string, imagesDir: string): Promise<string> {
  const result = await cloudinary.uploader.upload(path.join(imagesDir, file), {
    public_id: publicId,
    overwrite: true,
    invalidate: true,
    format: 'jpg',
    resource_type: 'image',
    timeout: 120_000,
  });
  return result.secure_url;
}

async function uploadAll(imagesDir: string) {
  const jobs: Array<{ key: string; file: string; publicId: string }> = [];
  for (const category of CATALOG_CATEGORIES) {
    jobs.push({
      key: `category:${category.slug}`,
      file: category.imageFile,
      publicId: `${CLOUDINARY_ROOT}/categories/${category.slug}`,
    });
  }
  for (const product of CATALOG_PRODUCTS) {
    for (const { color, file } of product.colorImages) {
      jobs.push({
        key: `product:${product.slug}:${color}`,
        file,
        publicId: `${CLOUDINARY_ROOT}/products/${product.slug}/${slug(color)}`,
      });
    }
  }

  const urls = new Map<string, string>();
  const concurrency = 4;
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      urls.set(job.key, await upload(job.file, job.publicId, imagesDir));
      done++;
      process.stdout.write(`\r  Uploaded ${done}/${jobs.length} images`);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  process.stdout.write('\n');
  return urls;
}

function productData(product: CatalogProduct, categoryId: string, urls: Map<string, string>) {
  const images = product.colorImages.map(({ color }) => {
    const url = urls.get(`product:${product.slug}:${color}`);
    if (!url) throw new Error(`No uploaded image for ${product.slug} / ${color}`);
    return url;
  });
  return {
    name: product.name,
    sku: product.sku,
    description: product.description,
    price: product.price,
    salePrice: null,
    comparePrice: product.comparePrice,
    categoryId,
    imageUrl: images[0],
    images,
    sizes: product.sizes,
    colors: product.colorImages.map((c) => c.color),
    tags: product.tags,
    isActive: true,
    isFeatured: product.isFeatured,
  };
}

async function waitForRedis(ms: number) {
  const start = Date.now();
  while (!isRedisReady() && Date.now() - start < ms) {
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return isRedisReady();
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const catalogSlugs = new Set(CATALOG_PRODUCTS.map((p) => p.slug));
  const catalogSkus = new Set(CATALOG_PRODUCTS.map((p) => p.sku));
  const categorySlugs = new Set(CATALOG_CATEGORIES.map((c) => c.slug));

  console.log(`Mode: ${options.apply ? 'APPLY' : 'DRY RUN (nothing will change)'}`);
  console.log(`Images: ${options.imagesDir}\n`);

  const errors = validateCatalog(options.imagesDir);
  if (errors.length > 0) {
    console.error('Catalog is invalid:\n' + errors.map((e) => `  - ${e}`).join('\n'));
    process.exitCode = 1;
    return;
  }

  const [existingProducts, existingCategories] = await Promise.all([
    prisma.product.findMany({ include: { _count: { select: { orderItems: true } } } }),
    prisma.category.findMany(),
  ]);

  const skuClash = existingProducts.find(
    (p) => catalogSkus.has(p.sku) && !catalogSlugs.has(p.slug),
  );
  if (skuClash) {
    console.error(`SKU ${skuClash.sku} is already used by "${skuClash.name}" (${skuClash.slug}).`);
    process.exitCode = 1;
    return;
  }

  const outgoing = existingProducts.filter((p) => !catalogSlugs.has(p.slug));
  const toDelete = outgoing.filter((p) => p._count.orderItems === 0);
  const toDeactivate = outgoing.filter((p) => p._count.orderItems > 0);
  const existingBySlug = new Map(existingProducts.map((p) => [p.slug, p]));
  const toCreate = CATALOG_PRODUCTS.filter((p) => !existingBySlug.has(p.slug));
  const toUpdate = CATALOG_PRODUCTS.filter((p) => existingBySlug.has(p.slug));
  const oldCategories = existingCategories.filter((c) => !categorySlugs.has(c.slug));

  const list = (items: string[]) =>
    items.length ? items.map((i) => `    - ${i}`).join('\n') : '    (none)';
  console.log('Plan');
  console.log(`  Delete products:\n${list(toDelete.map((p) => `${p.name} (${p.slug})`))}`);
  console.log(
    `  Hide products that have orders (kept for order history):\n${list(toDeactivate.map((p) => `${p.name} (${p.slug})`))}`,
  );
  console.log(`  Delete categories:\n${list(oldCategories.map((c) => `${c.name} (${c.slug})`))}`);
  console.log(
    `  Create or update categories:\n${list(CATALOG_CATEGORIES.map((c) => `${c.name} (${c.slug})${c.parentSlug ? ` under ${c.parentSlug}` : ''}`))}`,
  );
  console.log(
    `  Create products:\n${list(toCreate.map((p) => `${p.name} ${p.sku} ${p.price.toLocaleString()} RWF, ${p.colorImages.length} colors`))}`,
  );
  console.log(
    `  Update products (stock kept):\n${list(toUpdate.map((p) => `${p.name} ${p.sku}`))}`,
  );
  const imageCount =
    CATALOG_CATEGORIES.length + CATALOG_PRODUCTS.reduce((n, p) => n + p.colorImages.length, 0);
  console.log(`  Upload ${imageCount} images to Cloudinary under ${CLOUDINARY_ROOT}/\n`);

  if (!options.apply) {
    console.log('Dry run complete. Re-run with --apply to make these changes.');
    return;
  }

  if (toCreate.length > 0 && options.stock === null) {
    usage('--stock <n> is required with --apply because new products will be created');
  }

  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const backupFile = path.join(
    BACKUP_DIR,
    `catalog-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
  );
  fs.writeFileSync(
    backupFile,
    JSON.stringify({ products: existingProducts, categories: existingCategories }, null, 2),
  );
  console.log(
    `Backed up ${existingProducts.length} products and ${existingCategories.length} categories to ${backupFile}`,
  );

  console.log('Uploading images...');
  const urls = await uploadAll(options.imagesDir);

  const stock = options.stock ?? 0;
  const summary = await prisma.$transaction(
    async (tx) => {
      if (toDelete.length > 0) {
        await tx.product.deleteMany({ where: { id: { in: toDelete.map((p) => p.id) } } });
      }
      if (toDeactivate.length > 0) {
        await tx.product.updateMany({
          where: { id: { in: toDeactivate.map((p) => p.id) } },
          data: { isActive: false, isFeatured: false },
        });
      }

      const keptCategories: string[] = [];
      if (oldCategories.length > 0) {
        await tx.category.updateMany({
          where: { id: { in: oldCategories.map((c) => c.id) } },
          data: { parentId: null },
        });
        for (const category of oldCategories) {
          const inUse = await tx.product.count({ where: { categoryId: category.id } });
          if (inUse > 0) keptCategories.push(category.name);
          else await tx.category.delete({ where: { id: category.id } });
        }
      }

      const categoryIds = new Map<string, string>();
      for (const category of CATALOG_CATEGORIES) {
        const data = {
          name: category.name,
          description: category.description,
          image: urls.get(`category:${category.slug}`)!,
          parentId: category.parentSlug ? categoryIds.get(category.parentSlug)! : null,
        };
        const saved = await tx.category.upsert({
          where: { slug: category.slug },
          create: { slug: category.slug, ...data },
          update: data,
        });
        categoryIds.set(category.slug, saved.id);
      }

      for (const product of CATALOG_PRODUCTS) {
        const data = productData(product, categoryIds.get(product.categorySlug)!, urls);
        const existing = existingBySlug.get(product.slug);
        if (existing) {
          await tx.product.update({ where: { id: existing.id }, data });
          continue;
        }
        const created = await tx.product.create({
          data: { ...data, slug: product.slug, stockQuantity: stock },
        });
        if (stock > 0) {
          await tx.inventoryLog.create({
            data: {
              productId: created.id,
              type: InventoryLogType.RESTOCK,
              quantity: stock,
              reason: 'Initial stock',
            },
          });
        }
      }

      return { keptCategories };
    },
    { maxWait: 15_000, timeout: 120_000 },
  );

  if (summary.keptCategories.length > 0) {
    console.log(
      `Kept old categories that still hold hidden products: ${summary.keptCategories.join(', ')}`,
    );
  }

  if (await waitForRedis(5000)) {
    await cache.invalidate('products', 'categories');
    const host = new URL(process.env.REDIS_URL ?? 'redis://unknown').host;
    console.log(
      `Cleared the product and category cache on Redis at ${host}. If the live site uses a different Redis, it refreshes within an hour.`,
    );
  } else {
    console.log(
      'Could not reach Redis from here: the live site may show the old catalog for up to an hour until its cache expires.',
    );
  }

  console.log(
    `\nDone: ${toCreate.length} created, ${toUpdate.length} updated, ${toDelete.length} deleted, ${toDeactivate.length} hidden.`,
  );
}

main()
  .catch((error) => {
    console.error('\nImport failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await closeRedis();
  });
