/**
 * Helpers for converting non-standard account numbers to the standard 8-digit
 * form expected by modulus checking, per section 2.1.2 of the spec.
 *
 * These rules depend on the institution, so they are intentionally separate
 * from the core check — apply the one that matches your data, then validate.
 */

/** Left-pad a 6 or 7 digit account number to 8 digits with leading zeros. */
export function padShortAccount(accountNumber: string): string {
  const acc = accountNumber.replace(/\D/g, '');
  if (acc.length === 6) return `00${acc}`;
  if (acc.length === 7) return `0${acc}`;
  return acc;
}

/** Ten-digit accounts where the last 8 digits are used (e.g. NatWest). */
export function lastEightDigits(accountNumber: string): string {
  const acc = accountNumber.replace(/\D/g, '');
  return acc.slice(-8);
}

/** Ten-digit accounts where the first 8 digits are used (e.g. Co-op, Leeds BS). */
export function firstEightDigits(accountNumber: string): string {
  const acc = accountNumber.replace(/\D/g, '');
  return acc.slice(0, 8);
}

/**
 * Santander (formerly Alliance & Leicester Commercial Bank): replace the last
 * digit of the sort code with the first digit of the account number, then use
 * the last 8 digits of the account number.
 *
 * @returns the adjusted `{ sortCode, accountNumber }` pair.
 */
export function standardiseSantander(
  sortCode: string,
  accountNumber: string,
): { sortCode: string; accountNumber: string } {
  const sc = sortCode.replace(/\D/g, '');
  const acc = accountNumber.replace(/\D/g, '');
  return {
    sortCode: sc.slice(0, 5) + acc.charAt(0),
    accountNumber: acc.slice(-8),
  };
}
