# 人工测试 SOP — lab-management-system-react-native

> 手测/冒烟起栈配方。自动化已穷尽的，人只看结果：Maestro 一键全绿即链路活。
> 指纹表=历批实测，红时按表逐条排，禁先改代码再定性。

## ① 后端链起活

登录链两跳：`lab aspnetcore(5204)`（native-login 代理）→ `saas nextjs(5101)`（IdP）。
PG 本机 `127.0.0.1:54321`（saas_dev/lab_dev），凭据 postgres/postgres。

```bash
# saas nextjs（IdP）——next dev 自读 .env.local，shell source 仅为习惯
cd output/saas-identity-platform-nextjs
npm run dev

# lab aspnetcore（登录代理跳）——逐行导出并保持引号（见下指纹：DATABASE_URL 值含分号，
# `set -a; source .env.local` 会把值在分号处拆成多条赋值，Port=54321 丢失 → Npgsql 落
# 缺省 5432 → 列表类接口全 500「transient failure」）
cd output/lab-management-system-aspnetcore
while IFS= read -r line; do case "$line" in ''|\#*) continue;; esac; export "${line?}"; done < .env.local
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
- **后端在 app 内运行时选**（2026-12-15 批 T1-T3，env 烘焙退役）：首次打开（或清数据后）
  进配置屏，点选栈行（`ASP.NET Core · http://10.0.2.2:5204`）→ `保存` → 登录屏。
  选择落 AsyncStorage 持久化，后续启动直达登录屏；登入屏可经
  「重新配置/切换后端」改选（android BackendSelector 同构）。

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
**新增原生依赖（如 @react-native-async-storage/async-storage）必须重编 APK**——
JS 从 Metro 热拉，原生层烘在 APK 里；只改 JS 不必重编。

## ③ Metro 起栈（无 env）

```bash
cd output/lab-management-system-react-native
npx react-native start --port 8081 --reset-cache
```

- **env 烘焙已退役**（2026-12-15 批 T1）：后端地址改为运行时配置屏选择 +
  AsyncStorage 持久化，Metro **不需要也不允许**带 `RN_API_BASE_URL`/`RN_LAB_RULES_API_URL`
  exports——配置屏 `!__DEV__` 分支只决定 dev/prod 域名表，与 shell env 无关。
- `--reset-cache` 保留：transform cache 陈旧副本是历史假红常客，清了不亏。
- 模拟器侧 app 经 `adb reverse` 走 `10.0.2.2:8081` 拉 bundle。

## ④ Maestro 一键

```bash
maestro test maestro/login-smoke.yaml     # 配置屏 → 登录链 → 工作台 → 登出回环
maestro test maestro/feature-smoke.yaml   # 四功能入口逐屏进入/返回 → 登出回环
```

全绿 = 配置屏（运行时选后端）+ 登录链（输入 → 5204 代理 → 5101 签发 → 会话）+
四屏回环 + 登出回环全通。红则按 §⑤ 指纹表逐条排，先键盘后超时，最后疑 app 侧。

## ⑤ 指纹表（历批实测）

| 症状 | 真因 | 处置 |
| --- | --- | --- |
| 打开即「后端未配置」（配置屏） | **正常态非故障**：clearState/首启无 AsyncStorage 记录 → 强制配置屏（android NeedsSetup 同构） | 选栈 → 保存 继续 |
| Maestro 报 `id back-button not found`，但截图里按钮明明在 | 状态条窗口遮盖：edge-to-edge（Android 15 targetSdk 35）下 RN 内建 SafeAreaView 不生效，顶栏渲染进状态条底下 → 节点 visibleToUser=false，Maestro 整节点弃掉（uiautomator dump 却可见——判生死看露出于状态条下沿：露几像素幸存，全盖即弃，2026-12-15 T8 实付） | App 根 SafeAreaView 加 `paddingTop: StatusBar.currentHeight`（App.tsx 已修）；新屏顶栏节点 Maestro 找不到先查这条 |
| Maestro 工作台只剩 接样列表/任务分配 两格，报告审核/批准 tap 报 not found（截图明明四格都在） | App 根 `alignItems:'center'` 把 flex:1 屏根压成内容宽窄柱，入口卡挤到单字一行，第二行单元 a11y bounds 反转（top>bottom，uiautomator dump 可见负高度）→ Maestro 弃节点 | App 根去 alignItems:'center'（App.tsx 已修，屏根通栏拉伸）；新增屏布局异常先查 App 根遗留 centering |
| 打开即红屏 `IllegalAccessException` | APK 未重编，原生层缺 AsyncStorage（新依赖烘在 APK 不在 Metro） | 重编 APK（§②），禁只改 JS 绕过 |
| 列表类接口全 500「transient failure」，aspnetcore 日志 `Failed to connect to 127.0.0.1:5432` | `set -a; source .env.local` 遇值内分号拆条：DATABASE_URL 只剩 `Host=127.0.0.1`，Npgsql 落缺省端口 5432（PG 真端口 54321） | 逐行 `export "${line}"` 带引号导出后重起（§①） |
| 首屏白屏超时 | RN debug 冷启动 + Metro 首载慢 | flow 已 `extendedWaitUntil 60000`；手动测等屏真出现 |
| 密码串进用户名（alice+dev123456 连体） | Gboard 悬浮工具条压住下一字段落点，焦点不迁移 | 每字段 `hideKeyboard` 后再点下一字段 |
| tap 登录无反应 | 同上浮条残留 | hideKeyboard 重试；Maestro 步骤已带 |
| 登录 429 | saas lockout 雪崩（连续撞） | 等冷却重试 |
| 配置屏保存后仍回配置屏 | 保存未生效（未选中行保存按钮禁用） | 先 tap 栈行（行首出现 ✓）再保存 |
| 构建挂死零 CPU | JVM 不认 HTTP_PROXY，includeBuild 直连境外 | init.d aliyun 前置已装；查 TCP Established 443 定性 |
| gradle 缓存挂死（buildLogic.lock） | 缓存拷贝带 `.lock` 文件 mtime 刷新=幽灵活锁 | 清 `*.lock` + registry.bin |
| `am start` Error type 3 | applicationId 与 Kotlin 包名分离 | 用 `io.xr.labmanagement.rn/com.rnsurfacegen.MainActivity` |
