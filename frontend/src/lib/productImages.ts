import { slugify } from '@/lib/productForm';
import { Product } from '@/types/api';

export function productImages(product: Pick<Product, 'images' | 'imageUrl'>): string[] {
  if (product.images.length > 0) return product.images;
  return product.imageUrl ? [product.imageUrl] : [];
}

function imageFileKey(url: string): string {
  const path = url.split(/[?#]/)[0];
  const file = path.slice(path.lastIndexOf('/') + 1);
  return file.replace(/\.[^.]+$/, '').toLowerCase();
}

export function colorImageIndex(images: readonly string[], color: string): number | undefined {
  const key = slugify(color);
  if (!key) return undefined;
  const index = images.findIndex((url) => imageFileKey(url) === key);
  return index >= 0 ? index : undefined;
}
