import {afterEach, describe, expect, it} from '@jest/globals';
import {apiBaseUrl, rulesApiBaseUrl} from '../src/config/app-config';

const KEY = 'RN_API_BASE_URL';
const RULES_KEY = 'RN_LAB_RULES_API_URL';

describe('apiBaseUrl', () => {
  afterEach(() => {
    delete process.env[KEY];
  });

  it('returns the configured base url', () => {
    process.env[KEY] = 'http://localhost:5104';
    expect(apiBaseUrl()).toBe('http://localhost:5104');
  });

  it('throws when RN_API_BASE_URL is missing（fail-fast，禁默认值兜底）', () => {
    delete process.env[KEY];
    expect(() => apiBaseUrl()).toThrow(/RN_API_BASE_URL/);
  });
});

describe('rulesApiBaseUrl', () => {
  afterEach(() => {
    delete process.env[RULES_KEY];
  });

  it('returns the configured rules base url', () => {
    process.env[RULES_KEY] = 'http://127.0.0.1:5214';
    expect(rulesApiBaseUrl()).toBe('http://127.0.0.1:5214');
  });

  it('throws when RN_LAB_RULES_API_URL is missing（fail-fast，禁默认值兜底）', () => {
    delete process.env[RULES_KEY];
    expect(() => rulesApiBaseUrl()).toThrow(/RN_LAB_RULES_API_URL/);
  });
});
