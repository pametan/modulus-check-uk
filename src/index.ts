/**
 * modulus-check — validate UK sort code + account number combinations against
 * the official Pay.UK / VocaLink modulus-checking rules.
 *
 * @packageDocumentation
 */
export { checkAccount, isValidAccount } from './check.js';
export {
  padShortAccount,
  lastEightDigits,
  firstEightDigits,
  standardiseSantander,
} from './standardise.js';
export type {
  Algorithm,
  WeightRow,
  CheckDetail,
  ModulusCheckResult,
} from './types.js';
