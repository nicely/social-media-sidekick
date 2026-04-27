export function truncate(value: string | null | undefined, maxLength = 80): string {
  if (!value) return '';
  return value.length > maxLength ? `${value.slice(0, maxLength - 1)}...` : value;
}
