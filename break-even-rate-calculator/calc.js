/* Break-Even Rate Calculator — browser + Node. Pure functions, no I/O.
 * Math is identical to the local planning-tool library (computeRates and margin conversion).
 * Nothing in this file stores, sends, or logs user input.
 */
'use strict';

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BreakEvenCalc = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const COST_FIELDS = ['rent', 'insurance', 'vehicle', 'tools', 'health', 'admin', 'software', 'other'];

  function num(v, name) {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) throw new Error(`Invalid value for ${name}: ${v}`);
    return n;
  }

  function markupToMargin(markupPct) { const m = num(markupPct, 'markupPct') / 100; return +(m / (1 + m) * 100).toFixed(2); }
  function marginToMarkup(marginPct) {
    const g = num(marginPct, 'marginPct') / 100;
    if (g >= 1) throw new Error('marginPct must be < 100');
    return +(g / (1 - g) * 100).toFixed(2);
  }

  function computeRates(input) {
    const monthly = {};
    let monthlyOverhead = 0;
    for (const f of COST_FIELDS) { monthly[f] = num(input.monthlyCosts?.[f] ?? 0, f); monthlyOverhead += monthly[f]; }
    const salary = num(input.targetSalary ?? 0, 'targetSalary');
    const hoursPerWeek = num(input.billableHoursPerWeek, 'billableHoursPerWeek');
    const weeks = num(input.workingWeeksPerYear ?? 48, 'workingWeeksPerYear');
    const marginPct = num(input.targetMarginPct ?? 20, 'targetMarginPct');
    if (hoursPerWeek <= 0 || weeks <= 0) throw new Error('billableHoursPerWeek and workingWeeksPerYear must be > 0');
    if (marginPct >= 100) throw new Error('targetMarginPct must be < 100');
    const annualHours = hoursPerWeek * weeks;
    const annualCost = monthlyOverhead * 12 + salary;
    const breakEven = annualCost / annualHours;
    const target = breakEven / (1 - marginPct / 100);
    const current = input.currentHourlyRate != null ? num(input.currentHourlyRate, 'currentHourlyRate') : null;
    return {
      monthlyOverhead: round2(monthlyOverhead), annualCost: round2(annualCost), annualBillableHours: annualHours,
      breakEvenHourly: round2(breakEven), targetHourly: round2(target), targetMarginPct: marginPct,
      equivalentMarkupPct: marginToMarkup(marginPct),
      currentHourlyRate: current,
      currentGapHourly: current == null ? null : round2(current - breakEven),
      currentBelowBreakEven: current == null ? null : current < breakEven,
    };
  }

  function round2(n) { return Math.round(n * 100) / 100; }

  return { COST_FIELDS, computeRates, markupToMargin, marginToMarkup };
});
