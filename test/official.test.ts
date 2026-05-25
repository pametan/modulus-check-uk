import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { checkAccount, isValidAccount } from '../src/index.js';

/**
 * The 34 official test cases from chapter 3 of the Pay.UK / VocaLink
 * "Validating Account Numbers — UK Modulus Checking" specification (v8.90).
 * Between them they exercise every algorithm and every exception (1–14).
 */
const officialCases: ReadonlyArray<readonly [number, string, string, string, boolean]> = [
  [1, 'Pass modulus 10 check', '089999', '66374958', true],
  [2, 'Pass modulus 11 check', '107999', '88837491', true],
  [3, 'Pass modulus 11 and double alternate checks', '202959', '63748472', true],
  [4, 'Exception 10/11, first passes second fails', '871427', '46238510', true],
  [5, 'Exception 10/11, first fails second passes', '872427', '46238510', true],
  [6, 'Exception 10, ab=09 g=9, first passes', '871427', '09123496', true],
  [7, 'Exception 10, ab=99 g=9, first passes', '871427', '99123496', true],
  [8, 'Exception 3, c=6 so second ignored', '820000', '73688637', true],
  [9, 'Exception 3, c=9 so second ignored', '827999', '73988638', true],
  [10, 'Exception 3, c<>6/9 both checks pass', '827101', '28748352', true],
  [11, 'Exception 4, remainder equals check digit', '134020', '63849203', true],
  [12, 'Exception 1, 27 added passes dbl alternate', '118765', '64371389', true],
  [13, 'Exception 6, foreign currency account', '200915', '41011166', true],
  [14, 'Exception 5, passes', '938611', '07806039', true],
  [15, 'Exception 5, passes with substitution', '938600', '42368003', true],
  [16, 'Exception 5, both remainders 0 and pass', '938063', '55065200', true],
  [17, 'Exception 7, passes (would fail standard)', '772798', '99345694', true],
  [18, 'Exception 8, passes', '086090', '06774744', true],
  [19, 'Exception 2/9, first check passes', '309070', '02355688', true],
  [20, 'Exception 2/9, second passes with substitution', '309070', '12345668', true],
  [21, 'Exception 2/9, a<>0 g<>9 passes', '309070', '12345677', true],
  [22, 'Exception 2/9, a<>0 g=9 passes', '309070', '99345694', true],
  [23, 'Exception 5, first digit correct second incorrect', '938063', '15764273', false],
  [24, 'Exception 5, first incorrect second correct', '938063', '15764264', false],
  [25, 'Exception 5, first incorrect remainder 1', '938063', '15763217', false],
  [26, 'Exception 1, fails double alternate', '118765', '64371388', false],
  [27, 'Pass modulus 11, fail double alternate', '203099', '66831036', false],
  [28, 'Fail modulus 11, pass double alternate', '203099', '58716970', false],
  [29, 'Fail modulus 10 check', '089999', '66374959', false],
  [30, 'Fail modulus 11 check', '107999', '88837493', false],
  [31, 'Exception 12/13, passes modulus 11 (first)', '074456', '12345112', true],
  [32, 'Exception 12/13, passes modulus 11 (first)', '070116', '34012583', true],
  [33, 'Exception 12/13, fails mod 11 passes mod 10', '074456', '11104102', true],
  [34, 'Exception 14, first fails second passes', '180002', '00000190', true],
];

for (const [no, description, sortCode, account, expected] of officialCases) {
  test(`#${no} — ${description} (${sortCode} ${account})`, () => {
    assert.equal(
      isValidAccount(sortCode, account),
      expected,
      `expected ${expected ? 'valid' : 'invalid'}`,
    );
  });
}

test('separators in input are ignored', () => {
  assert.equal(isValidAccount('08-99-99', '6637 4958'), true);
});

test('unknown sort code is reported as uncheckable but presumed valid', () => {
  const result = checkAccount('000000', '00000000');
  assert.equal(result.checkable, false);
  assert.equal(result.valid, true);
});

test('malformed input is invalid and not checkable', () => {
  const result = checkAccount('123', '456');
  assert.equal(result.checkable, false);
  assert.equal(result.valid, false);
});

test('result exposes per-check detail', () => {
  const result = checkAccount('202959', '63748472');
  assert.equal(result.checks.length, 2);
  assert.ok(result.checks.every((c) => c.passed));
});
