export interface CatalogCategory {
  slug: string;
  name: string;
  description: string;
  parentSlug: string | null;
  imageFile: string;
}

export interface CatalogProduct {
  slug: string;
  name: string;
  sku: string;
  description: string;
  price: number;
  comparePrice: number | null;
  categorySlug: string;
  sizes: string[];
  colorImages: Array<{ color: string; file: string }>;
  tags: string[];
  isFeatured: boolean;
}

const SIZES = ['S', 'M', 'L', 'XL'];

const FLARED_SET_IMAGES = [
  { color: 'Plum', file: 'IMG_6741.PNG' },
  { color: 'Olive Green', file: 'IMG_6743.PNG' },
  { color: 'Brown', file: 'IMG_6742.PNG' },
  { color: 'Black', file: 'IMG_6740.PNG' },
];

const CAPRI_SET_IMAGES = [
  { color: 'Burgundy', file: 'IMG_6926.PNG' },
  { color: 'Light Blue', file: 'IMG_6925.PNG' },
  { color: 'Black', file: 'IMG_6923.PNG' },
  { color: 'Creamy', file: 'IMG_6746.PNG' },
];

const COMFORT = ['comfort-collection', 'flared-jacket-set'];
const MOVE = ['move-collection', 'off-shoulder-capri-set'];

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  {
    slug: 'activewear',
    name: 'Activewear',
    description: 'Matching sets, tops, sports bras and leggings made to move in comfort.',
    parentSlug: null,
    imageFile: 'IMG_6741.PNG',
  },
  {
    slug: 'matching-sets',
    name: 'Matching Sets',
    description: 'Complete coordinated outfits, priced lower than buying each piece separately.',
    parentSlug: 'activewear',
    imageFile: 'IMG_6743.PNG',
  },
  {
    slug: 'tops-jackets',
    name: 'Tops & Jackets',
    description: 'Zip-up jackets and long-sleeve tops.',
    parentSlug: 'activewear',
    imageFile: 'IMG_6724.PNG',
  },
  {
    slug: 'sports-bras',
    name: 'Sports Bras',
    description: 'Padded sports bras.',
    parentSlug: 'activewear',
    imageFile: 'IMG_6742.PNG',
  },
  {
    slug: 'leggings',
    name: 'Leggings',
    description: 'Flared and capri leggings.',
    parentSlug: 'activewear',
    imageFile: 'IMG_6730.PNG',
  },
];

export const CATALOG_PRODUCTS: CatalogProduct[] = [
  {
    slug: 'flared-jacket-set',
    name: 'Flared Jacket Set',
    sku: 'CMC-FJS-SET',
    description:
      'A three-piece set from the Comfort Collection: a padded bra, high-waisted flared wide-leg leggings and a fitted zip-up long-sleeve jacket with thumb holes.\n\nEvery piece is also sold separately: Padded Bra, Flared Leggings and Zip-Up Jacket.',
    price: 75000,
    comparePrice: 85000,
    categorySlug: 'matching-sets',
    sizes: SIZES,
    colorImages: FLARED_SET_IMAGES,
    tags: COMFORT,
    isFeatured: true,
  },
  {
    slug: 'padded-bra',
    name: 'Padded Bra',
    sku: 'CMC-FJS-BRA',
    description:
      'The padded bra from the Flared Jacket Set, Comfort Collection.\n\nShown with the Flared Leggings and Zip-Up Jacket, each sold separately, or get all three in the Flared Jacket Set.',
    price: 22000,
    comparePrice: null,
    categorySlug: 'sports-bras',
    sizes: SIZES,
    colorImages: FLARED_SET_IMAGES,
    tags: COMFORT,
    isFeatured: false,
  },
  {
    slug: 'flared-leggings',
    name: 'Flared Leggings',
    sku: 'CMC-FJS-LEG',
    description:
      'High-waisted flared wide-leg leggings with a side pocket, from the Flared Jacket Set, Comfort Collection.\n\nAlso available as part of the Flared Jacket Set with the Padded Bra and Zip-Up Jacket.',
    price: 33000,
    comparePrice: null,
    categorySlug: 'leggings',
    sizes: SIZES,
    colorImages: [
      { color: 'Plum', file: 'IMG_6728.PNG' },
      { color: 'Olive Green', file: 'IMG_6730.PNG' },
      { color: 'Brown', file: 'IMG_6731.PNG' },
      { color: 'Black', file: 'IMG_6729.PNG' },
    ],
    tags: COMFORT,
    isFeatured: false,
  },
  {
    slug: 'zip-up-jacket',
    name: 'Zip-Up Jacket',
    sku: 'CMC-FJS-JKT',
    description:
      'A fitted zip-up long-sleeve jacket with a stand-up collar and thumb holes, from the Flared Jacket Set, Comfort Collection.\n\nAlso available as part of the Flared Jacket Set with the Padded Bra and Flared Leggings.',
    price: 30000,
    comparePrice: null,
    categorySlug: 'tops-jackets',
    sizes: SIZES,
    colorImages: [
      { color: 'Plum', file: 'IMG_6724.PNG' },
      { color: 'Olive Green', file: 'IMG_6723.PNG' },
      { color: 'Brown', file: 'IMG_6725.PNG' },
      { color: 'Black', file: 'IMG_6726.PNG' },
    ],
    tags: COMFORT,
    isFeatured: false,
  },
  {
    slug: 'off-shoulder-capri-set',
    name: 'Off-Shoulder Capri Set',
    sku: 'CMC-OCS-SET',
    description:
      'A two-piece set from the Move Collection: an off-shoulder long-sleeve top with thumb holes and high-waisted capri leggings.\n\nBoth pieces are also sold separately: Off-Shoulder Long-Sleeve Top and Capri Leggings.',
    price: 45000,
    comparePrice: 47000,
    categorySlug: 'matching-sets',
    sizes: SIZES,
    colorImages: CAPRI_SET_IMAGES,
    tags: MOVE,
    isFeatured: true,
  },
  {
    slug: 'off-shoulder-long-sleeve-top',
    name: 'Off-Shoulder Long-Sleeve Top',
    sku: 'CMC-OCS-TOP',
    description:
      'An off-shoulder long-sleeve top with thumb holes, from the Off-Shoulder Capri Set, Move Collection.\n\nShown with the Capri Leggings, sold separately or together in the Off-Shoulder Capri Set.',
    price: 25000,
    comparePrice: null,
    categorySlug: 'tops-jackets',
    sizes: SIZES,
    colorImages: CAPRI_SET_IMAGES,
    tags: MOVE,
    isFeatured: false,
  },
  {
    slug: 'capri-leggings',
    name: 'Capri Leggings',
    sku: 'CMC-OCS-LEG',
    description:
      'High-waisted capri leggings, from the Off-Shoulder Capri Set, Move Collection.\n\nShown with the Off-Shoulder Long-Sleeve Top, sold separately or together in the Off-Shoulder Capri Set.',
    price: 22000,
    comparePrice: null,
    categorySlug: 'leggings',
    sizes: SIZES,
    colorImages: CAPRI_SET_IMAGES,
    tags: MOVE,
    isFeatured: false,
  },
];
