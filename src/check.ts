import type { CheckDetail, ModulusCheckResult, WeightRow } from './types.js';
import { SUBSTITUTION_TABLE, WEIGHT_TABLE } from './generated/tables.js';

/**
 * Implementation of the Pay.UK / VocaLink "Validating Account Numbers — UK
 * Modulus Checking" specification (v8.90). The algorithm and every exception
 * (1–14) are validated against all 34 official test cases from the spec.
 *
 * Digit positions follow the spec's notation, concatenating the 6-digit sort
 * code and 8-digit account number:
 *
 *     u v w x y z  a b c d e f g h
 *     └─ sort code ┘ └── account ──┘
 */

interface SingleResult {
  passed: boolean;
  performed: boolean;
  /** Exception 6: foreign-currency account that cannot be checked. */
  uncheckable?: boolean;
}

const toDigits = (s: string): number[] => s.split('').map((d) => Number(d));

const sumDigits = (n: number): number =>
  String(n)
    .split('')
    .reduce((acc, d) => acc + Number(d), 0);

/** Standard modulus check used internally by exception 14. */
function standardRemainder(
  sortCode: string,
  account: string,
  weights: number[],
  modulus: number,
): number {
  const digits = toDigits(sortCode + account);
  let total = 0;
  for (let i = 0; i < 14; i += 1) total += digits[i] * weights[i];
  return total % modulus;
}

/** Run a single weight-table row against a sort code + account number. */
function runRow(row: WeightRow, sortCode: string, account: string): SingleResult {
  let sc = sortCode;
  let weights = row.weights.slice();
  const ex = row.ex;

  // Account digit notation.
  const a = Number(account[0]);
  const b = Number(account[1]);
  const c = Number(account[2]);
  const g = Number(account[6]);
  const h = Number(account[7]);

  // Exception 8: substitute sort code 090126 for check purposes.
  if (ex === 8) sc = '090126';

  // Exception 5: substitute the sort code (applies to both checks) if listed.
  if (ex === 5) {
    const replacement = SUBSTITUTION_TABLE.get(sortCode);
    if (replacement) sc = replacement;
  }

  // Exception 2 (Lloyds euro, first check): euro weight substitution by a, g.
  if (ex === 2) {
    if (a !== 0 && g !== 9) weights = [0, 0, 1, 2, 5, 3, 6, 4, 8, 7, 10, 9, 3, 1];
    else if (a !== 0 && g === 9) weights = [0, 0, 0, 0, 0, 0, 0, 0, 8, 7, 10, 9, 3, 1];
  }

  // Exception 9 (Lloyds euro, second check): substitute sort code with 309634,
  // keeping the table weights for this row.
  if (ex === 9) sc = '309634';

  // Exception 7: if g = 9, zeroise weighting positions u–b.
  if (ex === 7 && g === 9) {
    for (let i = 0; i < 8; i += 1) weights[i] = 0;
  }

  // Exception 10: if ab = 09 or 99 and g = 9, zeroise weighting positions u–b.
  if (ex === 10 && (`${a}${b}` === '09' || `${a}${b}` === '99') && g === 9) {
    for (let i = 0; i < 8; i += 1) weights[i] = 0;
  }

  // Exception 3: if c = 6 or 9, the double-alternate check is not carried out.
  if (ex === 3 && (c === 6 || c === 9)) return { passed: true, performed: false };

  // Exception 6: foreign-currency accounts cannot be checked.
  if (ex === 6 && [4, 5, 6, 7, 8].includes(a) && g === h) {
    return { passed: true, performed: true, uncheckable: true };
  }

  // Exception 14 (Coutts): modulus 11, with a modified-account fallback.
  if (ex === 14) {
    const first = standardRemainder(sc, account, weights, 11);
    if (first === 0) return { passed: true, performed: true };
    if (![0, 1, 9].includes(h)) return { passed: false, performed: true };
    // Remove the 8th digit and insert 0 as the 1st digit, for check purposes.
    const modified = `0${account.slice(0, 7)}`;
    const second = standardRemainder(sc, modified, weights, 11);
    return { passed: second === 0, performed: true };
  }

  const digits = toDigits(sc + account);

  if (row.alg === 'DBLAL') {
    let total = 0;
    for (let i = 0; i < 14; i += 1) total += sumDigits(digits[i] * weights[i]);
    if (ex === 1) total += 27; // Exception 1: add 27 before dividing.
    const remainder = total % 10;
    if (ex === 5) {
      if (remainder === 0 && h === 0) return { passed: true, performed: true };
      return { passed: 10 - remainder === h, performed: true };
    }
    return { passed: remainder === 0, performed: true };
  }

  // Standard modulus 10 or 11.
  const modulus = row.alg === 'MOD10' ? 10 : 11;
  let total = 0;
  for (let i = 0; i < 14; i += 1) total += digits[i] * weights[i];
  const remainder = total % modulus;

  if (ex === 4) {
    // Remainder must equal the two-digit check digit gh.
    return { passed: remainder === g * 10 + h, performed: true };
  }
  if (ex === 5) {
    if (remainder === 0 && g === 0) return { passed: true, performed: true };
    if (remainder === 1) return { passed: false, performed: true };
    return { passed: 11 - remainder === g, performed: true };
  }
  return { passed: remainder === 0, performed: true };
}

/**
 * Validate a UK sort code and account number, returning full detail of the
 * checks performed.
 *
 * @param sortCode      6-digit sort code (spaces, dashes and other separators are ignored).
 * @param accountNumber 8-digit account number (separators are ignored).
 */
export function checkAccount(sortCode: string, accountNumber: string): ModulusCheckResult {
  const sc = String(sortCode).replace(/\D/g, '');
  const acc = String(accountNumber).replace(/\D/g, '');

  const base: Omit<ModulusCheckResult, 'valid' | 'checkable' | 'checks'> = {
    sortCode: sc,
    accountNumber: acc,
  };

  // Structural sanity: a check needs a 6-digit sort code and 8-digit account.
  if (sc.length !== 6 || acc.length !== 8) {
    return { ...base, valid: false, checkable: false, checks: [] };
  }

  const rows = WEIGHT_TABLE.filter((r) => sc >= r.start && sc <= r.end);

  // No rule for this sort code: it cannot be modulus-checked, presume valid.
  if (rows.length === 0) {
    return { ...base, valid: true, checkable: false, checks: [] };
  }

  const exceptions = new Set(rows.map((r) => r.ex));
  const eitherPasses =
    (exceptions.has(10) && exceptions.has(11)) ||
    (exceptions.has(12) && exceptions.has(13)) ||
    (exceptions.has(2) && exceptions.has(9));

  const checks: CheckDetail[] = [];
  for (const row of rows) {
    const result = runRow(row, sc, acc);

    // Exception 6: foreign-currency account — cannot be checked, presume valid.
    if (result.uncheckable) {
      return { ...base, valid: true, checkable: false, checks };
    }

    checks.push({
      algorithm: row.alg,
      exception: row.ex,
      passed: result.passed,
      performed: result.performed,
    });

    // Exception 2: if the first check passes, the second is not required.
    if (row.ex === 2 && result.passed) {
      return { ...base, valid: true, checkable: true, checks };
    }
  }

  const performed = checks.filter((c) => c.performed);
  const valid = eitherPasses
    ? performed.some((c) => c.passed)
    : performed.every((c) => c.passed);

  return { ...base, valid, checkable: true, checks };
}

/**
 * Convenience wrapper returning only whether the account number is valid.
 * Sort codes with no rule (uncheckable) return `true`.
 */
export function isValidAccount(sortCode: string, accountNumber: string): boolean {
  return checkAccount(sortCode, accountNumber).valid;
}
