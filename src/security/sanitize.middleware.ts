const DANGEROUS_KEY = /^(\$|\.)/;

function sanitizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (DANGEROUS_KEY.test(key)) continue;
      result[key] = sanitizeValue(val);
    }
    return result;
  }
  return value;
}

function sanitizeSource(source: unknown): unknown {
  if (!source || typeof source !== 'object') return source;
  return sanitizeValue(source);
}

export function sanitizeRequest(req: any, _res: any, next: () => void): void {
  try {
    if (req.query && typeof req.query === 'object') {
      Object.defineProperty(req, 'query', {
        value: sanitizeSource(req.query),
        configurable: true,
        enumerable: true,
        writable: false,
      });
    }
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeSource(req.body);
    }
    if (req.params && typeof req.params === 'object') {
      req.params = sanitizeSource(req.params);
    }
  } catch {
    // never block the request on sanitization failures
  }
  next();
}