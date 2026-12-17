import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SEED_PASSWORD = 'Password123!';

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

async function seedUsers() {
  const password = await hashPassword(SEED_PASSWORD);

  const customers = [
    {
      email: 'sarah.j@example.com',
      firstName: 'Sarah',
      lastName: 'Johnson',
      phone: '+250 788 123 456',
      isVerified: true,
      isActive: true,
    },
    {
      email: 'michael.b@example.com',
      firstName: 'Michael',
      lastName: 'Brown',
      phone: '+250 788 234 567',
      isVerified: true,
      isActive: true,
    },
    {
      email: 'emily.d@example.com',
      firstName: 'Emily',
      lastName: 'Davis',
      phone: '+250 788 345 678',
      isVerified: true,
      isActive: true,
    },
    {
      email: 'david.w@example.com',
      firstName: 'David',
      lastName: 'Wilson',
      phone: '+250 788 456 789',
      isVerified: true,
      isActive: true,
    },
    {
      email: 'jessica.m@example.com',
      firstName: 'Jessica',
      lastName: 'Martinez',
      phone: '+250 788 567 890',
      isVerified: false,
      isActive: true,
    },
    {
      email: 'suspended.user@example.com',
      firstName: 'Alex',
      lastName: 'Turner',
      phone: '+250 788 678 901',
      isVerified: true,
      isActive: false,
    },
  ];

  const created: { id: string; email: string }[] = [];

  for (const customer of customers) {
    const user = await prisma.user.upsert({
      where: { email: customer.email },
      update: {},
      create: {
        email: customer.email,
        password,
        firstName: customer.firstName,
        lastName: customer.lastName,
        name: `${customer.firstName} ${customer.lastName}`,
        phone: customer.phone,
        role: UserRole.CUSTOMER,
        isVerified: customer.isVerified,
        isActive: customer.isActive,
      },
    });
    created.push({ id: user.id, email: user.email });
  }

  console.log(`Seeded ${created.length} customer users (password: "${SEED_PASSWORD}")`);
  return created;
}

async function seedCoupons() {
  const coupons = [
    {
      code: 'SUMMER2024',
      description: 'Summer sale discount',
      discountType: 'PERCENTAGE' as const,
      discountValue: 20,
      minPurchaseAmount: 100000,
      maxDiscountAmount: 50000,
      usageLimit: 100,
      validFrom: new Date('2024-06-01'),
      validUntil: new Date('2024-08-31'),
      isActive: true,
    },
    {
      code: 'WELCOME10',
      description: 'New customer welcome discount',
      discountType: 'PERCENTAGE' as const,
      discountValue: 10,
      minPurchaseAmount: 50000,
      maxDiscountAmount: 20000,
      perUserLimit: 1,
      validFrom: new Date('2024-01-01'),
      isActive: true,
    },
    {
      code: 'FREESHIP',
      description: 'Free shipping on your order',
      discountType: 'FREE_SHIPPING' as const,
      discountValue: 1,
      minPurchaseAmount: 150000,
      usageLimit: 500,
      validFrom: new Date('2025-01-01'),
      validUntil: new Date('2026-12-31'),
      isActive: true,
    },
    {
      code: 'FLASH50',
      description: 'Flash sale 50% off',
      discountType: 'PERCENTAGE' as const,
      discountValue: 50,
      minPurchaseAmount: 200000,
      maxDiscountAmount: 100000,
      usageLimit: 100,
      validFrom: new Date('2025-11-11'),
      validUntil: new Date('2025-11-11T23:59:59'),
      isActive: true,
    },
  ];

  for (const coupon of coupons) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      update: {},
      create: coupon,
    });
  }

  console.log(`Seeded ${coupons.length} coupons`);
}

async function main() {
  await seedUsers();
  await seedCoupons();
  console.log('Catalog: run `npm run catalog:import` to load categories and products.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
