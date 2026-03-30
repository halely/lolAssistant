# LoL 助手 - 任务清单

## 项目概述

基于 Electron + React + TypeScript 的英雄联盟辅助工具，通过 LCU API 和 Riot Games API 实现装备推荐、天赋推荐、对手战绩查询和 TFT 海克斯推荐。

---

## Phase 1：基础框架 + LCU 连接

### 1.1 项目初始化
- [ ] 初始化 Electron + React + TypeScript 项目（使用 electron-vite 模板）
- [ ] 配置 TypeScript 严格模式
- [ ] 配置 electron-builder 打包（Windows 目标）
- [ ] 配置 ESLint + Prettier
- [ ] 安装核心依赖：`electron`, `react`, `react-dom`, `typescript`, `electron-vite`, `electron-builder`

### 1.2 LCU 连接模块 `src/main/lcu/connector.ts`
- [ ] 自动检测 LoL 安装路径（注册表读取 + 常见路径扫描）
- [ ] 读取并解析 lockfile（端口、协议、auth token）
- [ ] 封装 LCU HTTP 客户端（处理自签名证书 `rejectUnauthorized: false`）
- [ ] 建立 LCU WebSocket 连接（监听客户端事件）
- [ ] 实现重连机制（客户端重启后自动重连）
- [ ] 暴露连接状态事件：`connected` / `disconnected`

### 1.3 游戏阶段检测 `src/main/lcu/gameflow.ts`
- [ ] 订阅 `/lol-gameflow/v1/gameflow-phase` 事件
- [ ] 定义阶段枚举：`None` → `Lobby` → `ChampSelect` → `InProgress` → `EndOfGame`
- [ ] 阶段变化时通过 IPC 通知渲染进程

### 1.4 基础 UI `src/renderer/`
- [ ] 系统托盘图标（最小化到托盘）
- [ ] 主窗口：连接状态指示器
- [ ] 设置页面：LoL 安装路径配置、Riot API Key 输入
- [ ] 配置持久化（electron-store）

---

## Phase 2：装备推荐 + 天赋推荐

### 2.1 静态数据管理 `src/main/data/dragon.ts`
- [ ] 从 Data Dragon CDN 获取最新版本号
- [ ] 下载并本地缓存：英雄数据、物品数据、符文数据
- [ ] 版本变更时自动更新缓存
- [ ] 支持中文（zh_CN）数据

### 2.2 统计数据采集 `src/main/data/stats.ts`
- [ ] 对接 lolalytics 数据接口（英雄出装率、胜率）
- [ ] 定义数据结构：`ChampionStats`, `ItemBuildPath`, `RunePage`
- [ ] 本地缓存（TTL 6 小时）
- [ ] 降级处理：数据源不可用时使用上次缓存

### 2.3 选人阶段数据读取 `src/main/lcu/champSelect.ts`
- [ ] 订阅 `/lol-champ-select/v1/session` 事件
- [ ] 解析己方英雄、位置、对手英雄阵容
- [ ] 解析当前玩家的 puuid

### 2.4 装备推荐引擎 `src/main/recommend/items.ts`
- [ ] 输入：己方英雄 ID、位置、对手阵容
- [ ] 输出：`{ starter: Item[], core: Item[], boots: Item[], situational: Item[] }`
- [ ] 根据对手 AP/AD 比例调整可选装推荐

### 2.5 天赋推荐引擎 `src/main/recommend/runes.ts`
- [ ] 输入：己方英雄 ID、对线对手英雄 ID、位置
- [ ] 输出：完整符文页配置（主系 + 副系 + 小符文）
- [ ] 通过 LCU API `PUT /lol-perks/v1/currentpage` 一键应用符文页

### 2.6 选人阶段 UI `src/renderer/pages/ChampSelect.tsx`
- [ ] 展示双方阵容（英雄头像 + 名称）
- [ ] 推荐天赋展示（符文图标 + 名称）+ 一键应用按钮
- [ ] 推荐出装路线展示（物品图标 + 购买顺序）
- [ ] 窗口自动弹出（检测到选人阶段时）

---

## Phase 3：对手战绩查询

### 3.1 Riot API 客户端 `src/main/api/riot.ts`
- [ ] 封装 Riot Games API 基础请求（支持各大区 endpoint）
- [ ] 实现令牌桶 Rate Limiter（20 req/1s, 100 req/2min）
- [ ] API Key 从配置读取（不硬编码）
- [ ] 错误处理：429 自动等待重试、403 提示 Key 失效

### 3.2 战绩查询服务 `src/main/services/matchHistory.ts`
- [ ] `getPlayerByPuuid(puuid)` — 获取召唤师信息
- [ ] `getRecentMatches(puuid, count=10)` — 获取最近 N 场战绩
- [ ] 计算统计摘要：胜率、平均 KDA、最常用英雄 Top3、近期连胜/连败
- [ ] 结果缓存（TTL 5 分钟，避免重复请求）

### 3.3 游戏内对手信息读取 `src/main/lcu/inGame.ts`
- [ ] 通过 Game Client API（端口 2999）`GET /liveclientdata/playerlist` 获取所有玩家
- [ ] 识别对方队伍玩家的 puuid
- [ ] 触发战绩查询并通知渲染进程

### 3.4 对手信息 UI `src/renderer/pages/OpponentInfo.tsx`
- [ ] 对手列表：头像 + 召唤师名 + 段位
- [ ] 每个对手的战绩摘要卡片（胜率、KDA、常用英雄）
- [ ] 高威胁标记（近期高胜率 / 高段位）
- [ ] 游戏开始后自动展示

---

## Phase 4：TFT 海克斯推荐

### 4.1 TFT 数据模块 `src/main/data/tft.ts`
- [ ] 从 Data Dragon 获取 TFT 版本数据（英雄、羁绊、海克斯增强列表）
- [ ] 从统计源获取海克斯增强数据（平均名次、选取率、推荐场景）
- [ ] 定义数据结构：`TftAugment`, `TftTrait`, `TftChampion`

### 4.2 TFT 游戏状态检测 `src/main/tft/detector.ts`
- [ ] 方案 A（优先）：通过 LCU API 检测 TFT 游戏阶段和当前阵容
- [ ] 方案 B（备选）：屏幕截图 + Tesseract.js OCR 识别海克斯选择界面
- [ ] 检测到海克斯选择时触发推荐事件

### 4.3 海克斯推荐引擎 `src/main/recommend/augments.ts`
- [ ] 输入：当前阵容（英雄列表）、当前羁绊激活情况、游戏阶段（2-1/3-2/4-2）
- [ ] 输出：3 个海克斯选项的推荐评分 + 推荐理由
- [ ] 考虑阶段差异（不同阶段推荐策略不同）

### 4.4 TFT Overlay UI `src/renderer/pages/TftOverlay.tsx`
- [ ] 透明置顶窗口（`alwaysOnTop: true`, `transparent: true`）
- [ ] 海克斯出现时自动弹出，选择后自动隐藏
- [ ] 展示 3 个海克斯的评分、推荐理由、适配羁绊
- [ ] 可拖动位置，不遮挡游戏关键区域

---

## 技术风险与注意事项

### Riot ToS 合规
- ✅ 允许：LCU API、Game Client API、Riot Games API、屏幕 OCR
- ❌ 禁止：内存读取/注入、修改游戏文件、自动化游戏操作
- ⚠️ 所有功能仅读取数据，不执行游戏内自动操作

### API Key 管理
- Development Key：24 小时过期，仅用于开发测试
- Production Key：需向 Riot 申请，审批 2-4 周
- Key 存储在本地配置文件，不提交到 git（`.gitignore` 排除）

### 版本更新
- LoL 每两周更新，需自动检测版本并刷新 Data Dragon 缓存
- 大版本更新可能导致 API 结构变化，需关注 Riot 开发者公告

---

## 开发优先级

```
Phase 1 → Phase 2 → Phase 3 → Phase 4
（MVP 目标：Phase 1 + Phase 2）
```

---

## 参考资源

- [Riot Developer Portal](https://developer.riotgames.com/)
- [LCU API 文档（非官方）](https://www.mingweisamuel.com/lcu-schema/tool/)
- [Game Client API 文档](https://developer.riotgames.com/docs/lol#game-client-api)
- [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon)
- [Riot Third Party Policy](https://developer.riotgames.com/policies/general)
