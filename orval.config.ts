import {basename, resolve} from 'node:path';
import {defineConfig} from 'orval';

// orval config（react-native 仓）——从家族 shared 仓的 OpenAPI.yaml 生成 TS api client。
//
// 与家族 react/vue/nextjs 仓同配方（tags-split + clean + model/ 集中），差异两处：
//   - client: "fetch" + mutator（RN 无 react-query 接线需求，fetch RN 原生可用；
//     mutator=src/api/mutator.ts 统一注入基址，见该文件头注）
//   - input 路径运行时推导：本仓名 -react-native 后缀换 -shared（家族内唯一分叉点，
//     saas/lab 双家族共用本文件零改）
const root = process.cwd();
const repoName = basename(root);
const sharedDirName = repoName.replace(/-react-native$/, '-shared');

if (sharedDirName === repoName) {
  throw new Error(
    `[orval] 仓名须以 -react-native 结尾（家族 shared 仓推导失败）: ${repoName}`,
  );
}

export default defineConfig({
  api: {
    input: resolve(root, '..', sharedDirName, 'generated/openapi/openapi.yaml'),
    output: {
      mode: 'tags-split',
      target: './src/api/endpoints',
      schemas: './src/api/endpoints/model',
      // clean：生成前清空目标目录（react 仓 2026-09-17 SSOT 清理同款）——tags-split
      // 不会删除已从契约移除的 tag 旧目录/旧模型。整个 endpoints/ 目录必须保持
      // orval-owned：手写层只有 src/api/mutator.ts，不得混进本目录。
      clean: ['./src/api/endpoints'],
      client: 'fetch',
      override: {
        useDates: false,
        mutator: {path: './src/api/mutator.ts', name: 'customFetch'},
      },
    },
  },
  // REQ-2026-044 批②③（ADR-0061 2026-12-13 人裁）：M06/M04 域 SSOT 迁 rules 仓，
  // 生成源切换双 entry——本 entry 后跑（clean 只挂 api entry，本 entry 追加写），
  // 产出 8 个 M06/M04 tag 目录（inspection-dictionary/inspection-catalog/
  // technical-requirements/calculation-methods/report-names/param-interfaces/
  // report-name-interfaces/calc），tag/operationId 与旧 shared 生成物同形状，
  // 业务 import 零改动。两 entry 唯一 schema 名碰撞 ErrorResponse 字节全等（已验）。
  // rules 仓名直接字面量（非 -react-native 后缀推导——先例如此）；filters 照 react 仓
  // 先例防御性排除 frontend-bind-meta（rules yaml 现仅 8 tag，实为 no-op）。
  labRules: {
    input: {
      target: resolve(
        root,
        '..',
        'lab-management-system-rules',
        'generated/openapi/openapi.yaml',
      ),
      filters: {
        mode: 'exclude',
        tags: ['frontend-bind-meta'],
      },
    },
    output: {
      mode: 'tags-split',
      target: './src/api/endpoints',
      schemas: './src/api/endpoints/model',
      client: 'fetch',
      override: {
        useDates: false,
        mutator: {path: './src/api/mutator.ts', name: 'customFetch'},
      },
    },
  },
});
