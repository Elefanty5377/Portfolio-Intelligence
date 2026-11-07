/**
 * Money moved into or out of the portfolio from outside: deposits (positive)
 * and withdrawals (negative), one row each, on the "Cash Flows" sheet.
 *
 * Once cash is held as Cash rows on the Portfolio sheet, buying a stock just
 * moves value from cash to the stock, so only these rows are money added or
 * taken out. The dashboard takes them out of the portfolio's return.
 *
 * Amount is in Currency (blank = base currency). Amount (Base) is the same
 * flow in the base currency at the rate on the day; left blank, it's worked
 * out at today's rate.
 */
const CashFlows = (() => {
  const HEADERS = ['Date', 'Amount', 'Currency', 'Amount (Base)', 'Note'];

  function sheet() {
    return Utils.getOrCreateSheet(Config.spreadsheet(), Config.all().sheets.flows, HEADERS);
  }

  /** [{ date, amount, currency, amountBase, note }] oldest first; amountBase in the base currency. */
  function list() {
    const base = Config.all().baseCurrency;
    const tz = Config.all().reportTimezone || 'UTC';
    const records = Utils.parseHeaderRows(sheet().getDataRange().getValues());
    return records
      .map((row) => {
        const date = row['Date'] instanceof Date
          ? Utilities.formatDate(row['Date'], tz, 'yyyy-MM-dd')
          : String(row['Date'] || '').trim();
        const amount = Number(row['Amount']);
        const currency = String(row['Currency'] || '').trim().toUpperCase() || base;
        let amountBase = row['Amount (Base)'] === '' ? NaN : Number(row['Amount (Base)']);
        if (!isFinite(amountBase) && isFinite(amount)) {
          const rate = currency === base ? 1 : FX.rate(currency, base);
          amountBase = rate === null ? NaN : amount * rate;
        }
        if (Number.isFinite(amountBase)) amountBase = Math.round(amountBase * 100) / 100;
        return { date, amount, currency, amountBase, note: String(row['Note'] || '').trim() };
      })
      .filter((flow) => /^\d{4}-\d{2}-\d{2}$/.test(flow.date) && Number.isFinite(flow.amountBase) && flow.amountBase !== 0)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  return { list, sheet };
})();
