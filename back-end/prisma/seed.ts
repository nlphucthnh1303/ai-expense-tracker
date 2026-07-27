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
    { code: CurrencyCode.AUD, symbol: 'A$', name: 'Australian Dollar', isBase: false, decimalPlaces: 2 },
    { code: CurrencyCode.CAD, symbol: 'C$', name: 'Canadian Dollar', isBase: false, decimalPlaces: 2 },
  ];

  for (const curr of currencies) {
    await prisma.currency.upsert({
      where: { code: curr.code },
      update: {
        symbol: curr.symbol,
        name: curr.name,
        isBase: curr.isBase,
        decimalPlaces: curr.decimalPlaces,
      },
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
    const exchangeRatesToSeed: Record<string, number> = {
      USD: 0.00004,
      EUR: 0.000037,
      GBP: 0.00003125,
      JPY: 0.00625,
      CNY: 0.000294,
      KRW: 0.0555,
      SGD: 0.000054,
      THB: 0.001428,
      AUD: 0.0000606,
      CAD: 0.0000555,
    };
    
    for (const [code, rate] of Object.entries(exchangeRatesToSeed)) {
      const targetCurr = await prisma.currency.findUnique({ where: { code: code as CurrencyCode } });
      if (targetCurr) {
        await prisma.exchangeRate.upsert({
          where: {
            fromCurrencyId_toCurrencyId_effectiveDate: {
              fromCurrencyId: baseCurrency.id,
              toCurrencyId: targetCurr.id,
              effectiveDate: new Date('2026-01-01'),
            },
          },
          update: { rate },
          create: {
            fromCurrencyId: baseCurrency.id,
            toCurrencyId: targetCurr.id,
            rate,
            effectiveDate: new Date('2026-01-01'),
          },
        });
      }
    }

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
