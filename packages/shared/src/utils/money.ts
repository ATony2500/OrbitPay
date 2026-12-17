/**
 * Money utilities.
 * All monetary values in OrbitPay are stored and transmitted as decimal strings.
 * Never use JavaScript floating-point arithmetic for financial amounts.
 */

/**
 * Format a decimal string amount for display.
 * e.g. formatAmount("500.00", "USDC") => "$500.00 USDC"
 */
export function formatAmount(amount: string, assetCode: string): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return `${amount} ${assetCode}`;
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 7 })} ${assetCode}`;
}

/**
 * Validate that a string is a valid positive decimal amount.
 */
export function isValidAmount(value: string): boolean {
  if (!value || typeof value !== 'string') return false;
  const num = parseFloat(value);
  return !isNaN(num) && num > 0 && /^\d+(\.\d{1,7})?$/.test(value);
}

/**
 * Convert a Stellar stroop value (integer string) to a decimal XLM string.
 * 1 XLM = 10,000,000 stroops.
 */
export function stroopsToXlm(stroops: string): string {
  const n = BigInt(stroops);
  const whole = n / BigInt(10_000_000);
  const frac = n % BigInt(10_000_000);
  return `${whole}.${frac.toString().padStart(7, '0')}`;
}

/**
 * Convert an XLM decimal string to stroops (integer string).
 */
export function xlmToStroops(xlm: string): string {
  const [whole, frac = '0'] = xlm.split('.');
  const fracPadded = frac.padEnd(7, '0').slice(0, 7);
  return (BigInt(whole) * BigInt(10_000_000) + BigInt(fracPadded)).toString();
}
