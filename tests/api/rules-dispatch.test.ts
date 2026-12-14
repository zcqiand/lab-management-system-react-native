/**
 * rules 域直连前缀判定（REQ-2026-044 批③）。
 *
 * 前缀清单转录自 react 仓 e625725 终态（批② 全集）；用例覆盖 14 条 rules 域
 * 代表路径命中 + 本栈自留域（auth/receipts/contracts）不命中。Task 2 的
 * mutator 消费 resolveRulesBase 分流 baseURL。
 */
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

import {customFetch} from '../../src/api/mutator';
import {
  RULES_DOMAIN_PREFIXES,
  isRulesDomain,
  resolveRulesBase,
} from '../../src/api/rules-dispatch';

if (!process.env.RN_LAB_RULES_API_URL) {
  process.env.RN_LAB_RULES_API_URL = 'http://127.0.0.1:5214';
}

if (!process.env.RN_API_BASE_URL) {
  process.env.RN_API_BASE_URL = 'http://127.0.0.1:5204';
}

const RULES_KEY = 'RN_LAB_RULES_API_URL';

const RULES_DOMAIN_PATHS = [
  '/api/inspection/specialties',
  '/api/inspection/objects',
  '/api/inspection/parameters',
  '/api/inspection/standards',
  '/api/inspection/links/object-parameter',
  '/api/inspection/links/object-standard',
  '/api/inspection/links/specialty-object',
  '/api/calculation-methods',
  '/api/technical-requirements',
  '/api/param-interfaces',
  '/api/report-names',
  '/api/report-name-interfaces',
  '/api/catalog/brands',
  '/api/calc/evaluate',
];

describe('resolveRulesBase', () => {
  afterEach(() => {
    delete process.env[RULES_KEY];
    process.env[RULES_KEY] = 'http://127.0.0.1:5214';
  });

  it.each(RULES_DOMAIN_PATHS)(
    'routes rules-domain path %s to the rules base url',
    path => {
      expect(resolveRulesBase(path)).toBe('http://127.0.0.1:5214');
    },
  );

  it.each(['/api/auth/native-login', '/api/receipts', '/api/contracts'])(
    'keeps stack-local path %s on the current base url',
    path => {
      expect(resolveRulesBase(path)).toBeNull();
    },
  );
});

describe('isRulesDomain', () => {
  it.each(RULES_DOMAIN_PATHS)('matches rules-domain path %s', path => {
    expect(isRulesDomain(path)).toBe(true);
  });

  it.each(['/api/auth/native-login', '/api/receipts', '/api/contracts'])(
    'rejects stack-local path %s',
    path => {
      expect(isRulesDomain(path)).toBe(false);
    },
  );

  it('declared prefix list has no duplicates', () => {
    expect(new Set(RULES_DOMAIN_PREFIXES).size).toBe(RULES_DOMAIN_PREFIXES.length);
  });
});

describe('customFetch rules 域分流（REQ-2026-044 批③）', () => {
  const fetchMock =
    jest.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>();
  const originalFetch = (global as {fetch: unknown}).fetch;

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => null,
    } as Response);
    (global as {fetch: unknown}).fetch = fetchMock;
  });

  afterEach(() => {
    (global as {fetch: unknown}).fetch = originalFetch;
    jest.restoreAllMocks();
    delete process.env[RULES_KEY];
    process.env[RULES_KEY] = 'http://127.0.0.1:5214';
  });

  it('rules 域路径首参以 RN_LAB_RULES_API_URL 值开头（分流直连）', async () => {
    await customFetch('/api/inspection/specialties');

    const first = fetchMock.mock.calls[0]?.[0];
    expect(String(first)).toBe(
      `${process.env.RN_LAB_RULES_API_URL}/api/inspection/specialties`,
    );
  });

  it('本栈自留域路径首参以 RN_API_BASE_URL 值开头（分流不误伤）', async () => {
    await customFetch('/api/auth/native-login');

    const first = fetchMock.mock.calls[0]?.[0];
    expect(String(first)).toBe(`${process.env.RN_API_BASE_URL}/api/auth/native-login`);
  });
});
