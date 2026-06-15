export function formatPhone(input: string): string {
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('992')) digits = digits.slice(3);
  digits = digits.slice(0, 9);
  const parts = ['+992'];
  if (digits.length > 0) parts.push(digits.slice(0, 3));
  if (digits.length > 3) parts.push(digits.slice(3, 6));
  if (digits.length > 6) parts.push(digits.slice(6, 9));
  return parts.join(' ').trim();
}
export function canonicalPhone(input: string): string {
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('992')) digits = digits.slice(3);
  return `+992${digits.slice(0, 9)}`;
}
export function isValidPhone(input: string): boolean {
  return /^\+992\d{9}$/.test(canonicalPhone(input));
}
