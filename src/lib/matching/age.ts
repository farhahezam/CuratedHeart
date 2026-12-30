import { any, preferredAge, type Person } from "../imports/normalize";
export const ceilings = [20, 22, 24] as const;
export type Caps = readonly [number, number, number];
export const protection = "Young adult age protection restriction";
export const personal = "Personal age preference not satisfied";
export const mutual = "Mutual age preference incompatibility";
export function maximum(age: number, caps: Caps = ceilings) {
  if (age < 18) return 0;
  if (age > 20) return 120;
  const i = age - 18;
  return Math.min(ceilings[i], caps[i] ?? ceilings[i]);
}
export function ageStatus(p: Person) {
  const n = p.currentAge;
  if (n != null && (!Number.isInteger(n) || n < 1 || n > 120))
    return "Age information requires review";
  if (n != null && n < 18) return "Underage — ineligible";
  if (n == null || !p.adult) return "Adult eligibility not confirmed";
  if (!any(p.raw.ageRange) && !preferredAge(p.raw.ageRange, n))
    return "Age information requires review";
  return "";
}
export function ageFacts(p: Person) {
  const age = p.currentAge ?? 0;
  return {
    age,
    issue: ageStatus(p),
    range: any(p.raw.ageRange) ? [18, 120] : preferredAge(p.raw.ageRange, age),
  };
}
type Facts = ReturnType<typeof ageFacts>;
export function ageConflict(a: Facts, b: Facts, caps: Caps) {
  if (a.issue || b.issue) return [a.issue, b.issue].filter(Boolean).sort()[0];
  if (a.age > maximum(b.age, caps) || b.age > maximum(a.age, caps))
    return protection;
  const left = a.range && a.range[0] <= b.age && b.age <= a.range[1];
  const right = b.range && b.range[0] <= a.age && a.age <= b.range[1];
  return left && right ? "" : !left && !right ? mutual : personal;
}
export function permitted(p: Person, caps: Caps) {
  const { age, range, issue } = ageFacts(p);
  if (issue || !range) return [];
  const possible: number[] = [];
  for (
    let n = Math.max(18, range[0]);
    n <= Math.min(range[1], maximum(age, caps));
    n++
  )
    if (age <= maximum(n, caps)) possible.push(n);
  return possible;
}
