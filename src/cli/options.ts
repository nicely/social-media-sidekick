import { ValidationError } from '../core/errors';

export function parseOptionalNumber(value: string | undefined, name: string): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) throw new ValidationError(`${name} must be a positive integer.`);
  return parsed;
}

export function parseLimit(value: string | undefined, defaultValue: number): number {
  return parseOptionalNumber(value, 'limit') ?? defaultValue;
}
