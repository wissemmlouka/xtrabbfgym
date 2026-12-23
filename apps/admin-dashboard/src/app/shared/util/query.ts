import { HttpParams } from '@angular/common/http';

type Value = string | number | boolean | null | undefined;

/** Query string without the empty filters. */
export function query(values: Record<string, Value | string[]>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) value.forEach((v) => (params = params.append(key, v)));
    else if (value !== null && value !== undefined && value !== '' && value !== false) params = params.set(key, value);
  }
  return params;
}
