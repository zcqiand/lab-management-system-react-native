/**
 * rules 域直连前缀判定（REQ-2026-044 批③）。
 *
 * 前缀清单转录自 react 仓 e625725 终态（批② 全集）；用例覆盖 13 条 rules 域
 * 代表路径命中 + 本栈自留域（auth/receipts/contracts）不命中。Task 2 的
 * mutator 消费 resolveRulesBase 分流 baseURL。
 */
import {afterEach, describe, expect, it} from '@jest/globals';

import {
  RULES_DOMAIN_PREFIXES,
  isRulesDomain,
  resolveRulesBase,
} from '../../src/api/rules-dispatch';

if (!process.env.RN_LAB_RULES_API_URL) {
  process.env.RN_LAB_RULES_API_URL = 'http://127.0.0.1:5214';
}

const RULES_KEY = 'RN_LAB_RULES_API_URL';

const RULES_DOMAIN_PATHS = [
  '/api/inspection/specialties',
  '/api/inspection/objects',
  '/api/inspection/parameters',
  '/api/inspection/standards',
  '/api/inspection/links/object-parameter',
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
  it('matches every declared rules-domain prefix', () => {
    for (const prefix of RULES_DOMAIN_PREFIXES) {
      expect(isRulesDomain(prefix)).toBe(true);
    }
  });
});
