import { CurrencyCode } from '../src/generated/prisma/client';
import { prisma } from '../src/db.ts';

async function main() {
  console.log('Seeding currencies...');

  const currencies = [
    { code: CurrencyCode.VND, symbol: '₫', name: 'Vietnamese Dong', isBase: true, decimalPlaces: 0 },
    { code: CurrencyCode.USD, symbol: '$', name: 'US Dollar', isBase: false, decimalPlaces: 2 },
    { code: CurrencyCode.EUR, symbol: '€', name: 'Euro', isBase: false, decimalPlaces: 2 },
    { code: CurrencyCode.JPY, symbol: '¥', name: 'Japanese Yen', isBase: false, decimalPlaces: 0 },
    { code: CurrencyCode.GBP, symbol: '£', name: 'British Pound', isBase: false, decimalPlaces: 2 },
    { code: CurrencyCode.CNY, symbol: '¥', name: 'Chinese Yuan', isBase: false, decimalPlaces: 2 },
    { code: CurrencyCode.KRW, symbol: '₩', name: 'South Korean Won', isBase: false, decimalPlaces: 0 },
    { code: CurrencyCode.SGD, symbol: 'S$', name: 'Singapore Dollar', isBase: false, decimalPlaces: 2 },
    { code: CurrencyCode.THB, symbol: '฿', name: 'Thai Baht', isBase: false, decimalPlaces: 2 },
  ];

  for (const curr of currencies) {
    await prisma.currency.upsert({
      where: { code: curr.code },
      update: {},
      create: {
        code: curr.code,
        symbol: curr.symbol,
        name: curr.name,
        isBase: curr.isBase,
        decimalPlaces: curr.decimalPlaces,
      },
    });
  }

  // Get base currency VND
  const baseCurrency = await prisma.currency.findUnique({ where: { code: 'VND' } });
  
  if (baseCurrency) {
    const exchangeRatesToSeed = [
      { code: 'USD', rate: 0.00004 }, // 1 VND = 0.00004 USD (1 USD = 25000 VND)
      { code: 'EUR', rate: 0.000036 },
    ];
    
    // Convert old transactions without currency to base currency (VND)
    console.log('Migrating old records to use base currency (VND)...');
    
    await prisma.transaction.updateMany({
      where: { currencyId: null },
      data: { currencyId: baseCurrency.id }
    });

    await prisma.budget.updateMany({
      where: { currencyId: null },
      data: { currencyId: baseCurrency.id }
    });

    await prisma.aiInsight.updateMany({
      where: { currencyId: null },
      data: { currencyId: baseCurrency.id }
    });
  }

  console.log('Seeding completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
