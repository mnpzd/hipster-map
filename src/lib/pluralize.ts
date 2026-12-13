/**
 * Returns the correct Russian form for a given number.
 *
 * @param n - The number to decline for.
 * @param forms - Three forms: [n=1, n=2..4, n=0..5, 11..14, …].
 *   Example: ['место', 'места', 'мест']
 * @returns A string like "1 место", "3 места", "11 мест".
 *
 * Rules (Russian):
 *   1, 21, 31, 41, … (but NOT 11)       → forms[0]  ("место")
 *   2, 3, 4, 22, 23, 24, … (but NOT 12) → forms[1]  ("места")
 *   0, 5–20, 11–14, 25–30, …            → forms[2]  ("мест")
 */
export function pluralize(
  n: number,
  forms: [string, string, string],
): string {
  const mod10 = n % 10
  const mod100 = n % 100

  if (mod10 === 1 && mod100 !== 11) {
    return `${n} ${forms[0]}`
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return `${n} ${forms[1]}`
  }
  return `${n} ${forms[2]}`
}
