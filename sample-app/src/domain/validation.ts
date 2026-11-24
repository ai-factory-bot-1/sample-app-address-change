import type { z } from 'zod';
import type { FieldErrors } from './types.ts';

/** Turns Zod issues into one message per field path (the first issue wins). */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const fields: FieldErrors = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    if (!(path in fields)) fields[path] = issue.message;
  }
  return fields;
}
