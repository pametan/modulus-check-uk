/** A modulus-check algorithm as defined by the VocaLink weight table. */
export type Algorithm = 'MOD10' | 'MOD11' | 'DBLAL';

/**
 * One row of the VocaLink modulus weight table (valacdos.txt).
 * A row applies to every sort code in the inclusive range `start`–`end`.
 */
export interface WeightRow {
  /** Inclusive start of the 6-digit sort-code range. */
  start: string;
  /** Inclusive end of the 6-digit sort-code range. */
  end: string;
  /** Which modulus algorithm to apply. */
  alg: Algorithm;
  /** The 14 weights for digit positions u v w x y z a b c d e f g h. */
  weights: number[];
  /** Exception code (1–14), or 0 when none applies. */
  ex: number;
}

/** The outcome of a single modulus check (one weight-table row). */
export interface CheckDetail {
  /** Algorithm used for this check. */
  algorithm: Algorithm;
  /** Exception code applied to this check (0 if none). */
  exception: number;
  /** Whether this individual check passed. */
  passed: boolean;
  /**
   * Whether the check was actually carried out. Some exceptions (e.g. 3, 6)
   * legitimately skip a check; a skipped check never causes a failure.
   */
  performed: boolean;
}

/** The full result of validating a sort code + account number. */
export interface ModulusCheckResult {
  /**
   * Whether the account number is valid for the sort code. When the sort code
   * has no rule in the weight table, `valid` is `true` (it cannot be checked
   * and is presumed valid — see `checkable`).
   */
  valid: boolean;
  /**
   * `false` when no rule exists for the sort code, meaning no modulus check
   * could be performed. A modulus check only confirms an account number is
   * *possible* for a sort code, never that it is actually in use.
   */
  checkable: boolean;
  /** The normalised 6-digit sort code that was checked. */
  sortCode: string;
  /** The normalised account number that was checked. */
  accountNumber: string;
  /** Per-row detail of every check that was considered. */
  checks: CheckDetail[];
}
