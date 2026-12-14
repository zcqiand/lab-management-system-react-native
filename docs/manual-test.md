# 人工测试 SOP — lab-management-system-react-native

> 手测/冒烟起栈配方。自动化已穷尽的，人只看结果：Maestro 一键全绿即链路活。
> 指纹表=历批实测，红时按表逐条排，禁先改代码再定性。

## ① 后端链起活

登录链两跳：`lab aspnetcore(5204)`（native-login 代理）→ `saas nextjs(5101)`（IdP）。
PG 本机 `127.0.0.1:54321`（saas_dev/lab_dev），凭据 postgres/postgres。

```bash
# saas nextjs（IdP）
cd output/saas-identity-platform-nextjs
set -a; source .env.local; set +a
npm run dev

# lab aspnetcore（登录代理跳）
cd output/lab-management-system-aspnetcore
set -a; source .env.local; set +a
dotnet run --project src/Lab.AspNetCore.csproj
```

探活（两跳各 200 才算活）：

```bash
curl http://127.0.0.1:5204/health       # lab aspnetcore：裸路径 /health（无 /api 前缀，404 别疑死）
curl http://127.0.0.1:5101/api/health   # saas nextjs
```

- aspnetcore health 探活用**裸路径 `/health`**（`/api/health` 是 404——lab-android POC 指纹，nextjs 才是 `/api/health`）。
- 凭据=saas IdP dev 凭据 `alice / dev123456`（saas_dev seed）；登录 429 = saas lockout
  雪崩指纹，等冷却重试，禁连续撞。
- rules(5214) 本 flow 不触（M06 数据面后续切片直连），链路探活可顺带
  `curl http://127.0.0.1:5214/healthz`（rules 家族契约是 `/healthz`，`/api/health` 404 别疑死）。

## ② 模拟器与 APK

```bash
# 模拟器（xrtest AVD，开机至 sys.boot_completed=1）
D:/qiand-life/3-resources/8-ego/software/android-sdk/emulator/emulator.exe -avd xrtest -no-snapshot-save -no-boot-anim

ADB=D:/qiand-life/3-resources/8-ego/software/android-sdk/platform-tools/adb.exe
"$ADB" reverse tcp:8081 tcp:8081   # 让模拟器访问宿主 Metro
"$ADB" install -r android/app/build/outputs/apk/debug/app-debug.apk
```

APK 构建见 §③ 前——`cd android && GRADLE_USER_HOME=<D 盘 gradle-home> ./gradlew assembleDebug`
（JDK 17：RN gradle-plugin jvmToolchain(17) 钉版；机器级 init.d aliyun 镜像前置已装，
JVM 不认 HTTP_PROXY 环境变量——构建挂死先查 TCP Established 443，再疑镜像）。

## ③ Metro 带烘焙 env 起栈

```bash
cd output/lab-management-system-react-native
export RN_API_BASE_URL=http://10.0.2.2:5204
export RN_LAB_RULES_API_URL=http://10.0.2.2:5214
npx react-native start --port 8081 --reset-cache
```

- **env 烘焙靠 babel 插件（编译期）**，metro transform cache key 不含运行时 env——
  **`--reset-cache` 必带**，否则吃旧缓存（undefined 版 app-config → 打开即报
  「RN_API_BASE_URL 未设置」，指纹在册）。
- 烘焙门控按 **babel caller**（metro 才内联，jest/babel-jest 不内联）——shell 里的
  `NODE_ENV` 与烘焙无关（2026-12-15 修复：原按 NODE_ENV 键控，test 污染 shell 起
  metro 会静默漏烘焙）。
- 模拟器侧 app 经 `adb reverse` 走 `10.0.2.2:8081` 拉 bundle。

## ④ Maestro 一键

```bash
maestro test maestro/login-smoke.yaml
```

全绿 = 登录链（输入 → 5204 代理 → 5101 签发 → 会话）+ 登出回环全通。
红则按 §⑤ 指纹表逐条排，先键盘后超时，最后疑 app 侧。

## ⑤ 指纹表（历批实测）

| 症状 | 真因 | 处置 |
|---|---|---|
| 打开即「RN_API_BASE_URL 未设置」 | Metro 起栈没带 env 或没 `--reset-cache`（transform cache 不含 env key） | §③ 原样重起 |
| 首屏白屏超时 | RN debug 冷启动 + Metro 首载慢 | flow 已 `extendedWaitUntil 60000`；手动测等屏真出现 |
| 密码串进用户名（alice+dev123456 连体） | Gboard 悬浮工具条压住下一字段落点，焦点不迁移 | 每字段 `hideKeyboard` 后再点下一字段 |
| tap 登录无反应 | 同上浮条残留 | hideKeyboard 重试；Maestro 步骤已带 |
| 登录 429 | saas lockout 雪崩（连续撞） | 等冷却重试 |
| 构建挂死零 CPU | JVM 不认 HTTP_PROXY，includeBuild 直连境外 | init.d aliyun 前置已装；查 TCP Established 443 定性 |
| gradle 缓存挂死（buildLogic.lock） | 缓存拷贝带 `.lock` 文件 mtime 刷新=幽灵活锁 | 清 `*.lock` + registry.bin |
| `am start` Error type 3 | applicationId 与 Kotlin 包名分离 | 用 `io.xr.labmanagement.rn/com.rnsurfacegen.MainActivity` |
