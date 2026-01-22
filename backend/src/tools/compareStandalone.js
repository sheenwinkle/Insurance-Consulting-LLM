import db from '../db/database.js';

// Raw comparison by product IDs (2-4 items)
export async function compareProductsRawStandalone(productIds, opts = {}) {
  if (!Array.isArray(productIds)) return { error: 'productIds must be an array' };
  if (productIds.length < 2) return { error: 'At least 2 products are required for comparison' };
  if (productIds.length > 4) return { error: 'You can compare up to 4 products at once' };

  const placeholders = productIds.map(() => '?').join(',');
  const products = db.prepare(`
    SELECT
      id, name, provider, type, base_premium,
      min_age, max_age,
      coverage_hospital, coverage_dental, coverage_optical, coverage_physio, coverage_extras,
      annual_limit, student_discount, family_discount, excess_amount, features
    FROM insurance_products
    WHERE id IN (${placeholders})
  `).all(...productIds);

  if (products.length !== productIds.length) {
    return { error: 'Some product IDs do not exist' };
  }

  const userAge = Number.isFinite(opts.userAge) ? Number(opts.userAge) : undefined;
  const normalized = products.map(p => {
    const price = Number(p.base_premium) || 0;
    const ageMin = p.min_age != null ? Number(p.min_age) : null;
    const ageMax = p.max_age != null ? Number(p.max_age) : null;
    const ageRangeStr =
      ageMin == null && ageMax == null
        ? 'All ages'
        : ageMin != null && ageMax != null
          ? `${ageMin}-${ageMax}`
          : ageMin != null
            ? `${ageMin}+`
            : `<=${ageMax}`;

    const coverage = {
      hospital: !!p.coverage_hospital,
      dental: !!p.coverage_dental,
      optical: !!p.coverage_optical,
      physio: !!p.coverage_physio,
      extras: !!p.coverage_extras
    };

    const coverageCount = Object.values(coverage).filter(Boolean).length;

    const ageFit = (() => {
      if (userAge == null) return { fits: null, reason: 'userAge not provided' };
      if (ageMin != null && userAge < ageMin) return { fits: false, reason: `below minimum age ${ageMin}` };
      if (ageMax != null && userAge > ageMax) return { fits: false, reason: `above maximum age ${ageMax}` };
      return { fits: true, reason: 'within eligible age range' };
    })();

    return {
      id: p.id,
      name: p.name,
      provider: p.provider,
      type: p.type,
      monthlyPremium: `$${price.toFixed(2)}`,
      ageRange: ageRangeStr,
      coverage,
      coverageCount,
      annualLimit: p.annual_limit != null ? `$${Number(p.annual_limit).toFixed(2)}` : 'Unlimited',
      discounts: {
        student: p.student_discount > 0 ? `${(p.student_discount * 100).toFixed(0)}%` : 'None',
        family: p.family_discount > 0 ? `${(p.family_discount * 100).toFixed(0)}%` : 'None'
      },
      excess: `$${(Number(p.excess_amount) || 0).toFixed(2)}`,
      ageFit,
      features: (() => {
        try { return JSON.parse(p.features || '[]'); } catch { return []; }
      })()
    };
  });

  const byPriceAsc = [...normalized].sort(
    (a, b) => parseFloat(a.monthlyPremium.slice(1)) - parseFloat(b.monthlyPremium.slice(1))
  );
  const byCoverageDesc = [...normalized].sort((a, b) => b.coverageCount - a.coverageCount);
  const byAnnualLimitDesc = [...normalized].sort((a, b) => {
    const av = a.annualLimit === 'Unlimited' ? Number.POSITIVE_INFINITY : parseFloat(a.annualLimit.slice(1));
    const bv = b.annualLimit === 'Unlimited' ? Number.POSITIVE_INFINITY : parseFloat(b.annualLimit.slice(1));
    return bv - av;
  });

  const ageSuitable = userAge == null
    ? []
    : normalized.filter(p => p.ageFit && p.ageFit.fits === true);

  const summary = {
    cheapest: byPriceAsc[0]?.name,
    mostComprehensive: byCoverageDesc[0]?.name,
    highestLimit: byAnnualLimitDesc[0]?.name,
    bestForAge: userAge == null ? null : (ageSuitable[0]?.name || null),
    rankings: {
      priceAsc: byPriceAsc.map(p => p.name),
      coverageDesc: byCoverageDesc.map(p => p.name),
      annualLimitDesc: byAnnualLimitDesc.map(p => p.name)
    }
  };

  return { products: normalized, summary };
}

// Resolve names -> IDs then compare
export async function compareProductsByNameStandalone(productNames, opts = {}) {
  const names = [...new Set((productNames || []).map(n => String(n || '').trim()).filter(Boolean))];
  if (names.length < 2) return { error: 'At least 2 valid names required' };
  if (names.length > 4) return { error: 'You can compare up to 4 products at once' };

  const placeholders = names.map(() => '?').join(',');
  const rows = db.prepare(`SELECT id, name FROM insurance_products WHERE name IN (${placeholders})`).all(...names);
  if (!rows || rows.length < 2) return { error: 'Not enough products found by given names' };
  const idByName = new Map(rows.map(r => [r.name, r.id]));
  const productIds = names.map(n => idByName.get(n)).filter(Boolean);
  if (productIds.length < 2) return { error: 'Could not resolve at least 2 product IDs from names' };
  return compareProductsRawStandalone(productIds, opts);
}

