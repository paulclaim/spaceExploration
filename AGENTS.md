# Repository Guidelines

本文档为「小小宇航员太空探索舱（`space-exploration-kids`）」仓库的开发与协作指南，所有目录、命令与约束均基于当前源码与配置整理。

## 1. 项目概览

- **定位**：面向 5 岁儿童的双语太空交互启蒙单页应用（中文主讲 + 英语名词启蒙）。
- **核心模块**：包含「探索基地（`home`）」「发射大火箭（`rocket`）」「漫游太阳系（`solar`）」「穿越银河系（`galaxy`）」四个主视图、基于浏览器原生 `<dialog>` 的「太空徽章护照」弹窗（含四级头衔晋升与 28 枚徽章收集），以及底部固定的「太空领航员引导控制台（`SpaceGuideBar`）」（支持空格键 `Space` 步进游览与「自动连读」跨舱衔接）。
- **技术栈**：React 19、TypeScript 5.7（`strict: true`，ESM `"type": "module"`）、Vite 6、Vitest 3。

## 2. 项目结构（目录地图）

```text
.
├── index.html                        # 页面入口，加载 Google Fonts (Nunito) 与 /src/main.tsx
├── package.json                      # 依赖与 npm 脚本清单
├── tsconfig.json                     # TypeScript 编译与严格类型检查配置（include: ["src"]）
├── vite.config.ts                    # Vite 与 Vitest 配置（测试环境为 node）
├── .gitignore                        # 忽略 node_modules、dist、dist-ssr、*.local、.DS_Store
├── README.md                         # 项目简介与双语功能说明
└── src/
    ├── main.tsx                      # React 挂载入口（含全局样式导入顺序）
    ├── App.tsx                       # 顶栏导航、View Transition 切页、静音开关、护照弹窗、全局 Space 领航与自动连读调度
    ├── types/
    │   └── space.ts                  # 统一领域类型定义
    ├── utils/
    │   └── astronautRank.ts          # 四级小宇航员头衔计算与嘉奖词生成工具
    ├── styles/
    │   └── tokens.css                # 深空主题 CSS 变量、字体族、3 级字号、热区尺寸、[data-guide-active] 高亮角标与 scroll-padding 规则
    ├── services/
    │   ├── audioService.ts           # Web Speech API 朗读与 Web Audio API 合成音效单例服务
    │   └── progressService.ts        # localStorage 进度与徽章持久化单例服务
    ├── components/
    │   ├── MissionHome.tsx           # 探索基地首页视图（三舱门入口与头衔徽章栏）
    │   ├── BilingualCard.tsx         # 三步点读双语卡片与星星激励组件
    │   ├── InteractiveFactsList.tsx  # 可点击朗读小秘密的趣味小百科按钮列表
    │   ├── SpaceGuideBar.tsx         # 底部固定太空领航员引导控制台（「下一步 / 空格键 Space」与「自动连读」）
    │   ├── SpacePassportDialog.tsx   # 原生 <dialog> 28 枚太空徽章护照、头衔嘉奖、未解锁寻宝直达与两段式重置
    │   └── components.css            # 共享布局、基础组件与底部引导栏样式
    ├── projects/
    │   ├── rocket/                   # 发射大火箭探索模块
    │   │   ├── RocketExplorer.tsx    # 模块主控与数据/图标 re-export
    │   │   ├── RocketCanvas.tsx      # 航天发射与轨道探险 Canvas 2D 互动场景（含 3-2-1 倒计时起飞）
    │   │   ├── RocketStageBar.tsx    # 四步航天任务阶段切换条
    │   │   ├── RocketLabPanel.tsx    # 火箭航天装备导览、实验与寻宝问答面板
    │   │   ├── RocketEquipIcon.tsx   # 八大航天装备具象微缩 SVG 图标
    │   │   ├── rocketData.ts         # 航天装备、任务阶段与问答数据集
    │   │   └── rocket.css            # 火箭模块私有样式
    │   ├── solar/                    # 太阳系探索模块
    │   │   ├── SolarExplorer.tsx     # 模块主控与数据/图标 re-export
    │   │   ├── SolarCanvas.tsx       # 太阳系 Canvas 2D 互动星图
    │   │   ├── SolarLabPanel.tsx     # 太阳系详情、跳高实验与寻宝问答面板
    │   │   ├── solarData.ts          # 太阳系天体与问答数据集
    │   │   └── solar.css             # 太阳系模块私有样式
    │   └── galaxy/                   # 银河系探索模块
    │       ├── GalaxyExplorer.tsx    # 模块主控与数据/图标 re-export
    │       ├── GalaxyCanvas.tsx      # 银河系 Canvas 2D 互动星图与问答粒子庆祝
    │       ├── GalaxyPanel.tsx       # 银河系地标详情、实验与问答面板
    │       ├── GalaxyLandmarkIcon.tsx # 八大银河奇观具象微缩 SVG 图标
    │       ├── GalaxyScaleBar.tsx    # 四级宇宙尺度穿梭控制条
    │       ├── galaxyData.ts         # 银河地标、尺度层级与问答数据集
    │       └── galaxy.css            # 银河系模块私有样式
    └── __tests__/
        ├── spaceData.test.ts         # 太空数据完整性与文案约束单元测试
        └── progressAndRank.test.ts   # 进度存储与小宇航员头衔计算单元测试
```

### 样式与入口加载顺序

- `index.html` 在 `<head>` 预连接并引入 `Nunito` 字体，在 `<body>` 挂载 `#root` 后以 `<script type="module" src="/src/main.tsx">` 启动应用。
- `src/main.tsx` **必须先导入 `./styles/tokens.css`，再导入 `./components/components.css`**，确保 CSS 变量与基础重置样式优先于组件样式生效。
- 各子模块私有样式（`./rocket.css`、`./solar.css` 与 `./galaxy.css`）分别由 `RocketExplorer.tsx`、`SolarExplorer.tsx` 和 `GalaxyExplorer.tsx` 自行导入，请勿提前散落到全局入口。

## 3. 开发、测试与构建命令

以下仅列出 `package.json` 中真实定义的脚本：

- `npm install`：安装项目依赖。
- `npm run dev`：启动 Vite 本地开发服务器。
- `npm test`：执行 `vitest run`，运行 `src/**/*.test.ts` 与 `src/**/*.test.tsx`。
- `npm run build`：执行 `tsc --noEmit && vite build`，先做全量 TypeScript 类型检查再构建生产产物至 `dist/`。
- `npm run preview`：使用 Vite 本地预览 `dist/` 构建产物。

> **工具链现状说明**：仓库当前**未配置** ESLint、Prettier、Stylelint 等代码检查或格式化脚本，也**未配置**自动化 UI / E2E 测试脚本（`devDependencies` 中包含 `playwright`，但目前仓库内无 E2E 测试文件或对应 npm script）。

## 4. 架构模式与编码约定

### TypeScript 与代码风格

- 严格遵守 `tsconfig.json` 配置：`strict: true`、`noFallthroughCasesInSwitch: true`、`isolatedModules: true`、`jsx: "react-jsx"`（无需在每个组件顶部冗余编写运行时 `React` 导入，除非引用 `React.JSX.Element` 等类型）。
- 缩进统一为 **2 个空格**，使用**单引号**并保留**分号**。
- 组件采用具名函数导出（如 `export function App(): React.JSX.Element`），Props 接口统一命名为 `<ComponentName>Props`。
- 面向儿童的界面文案与业务注释统一使用**简体中文**，领域数据与接口类型集中维护在 `src/types/space.ts`（包含 `ProjectId`、`SpaceModuleId`、`BilingualTerm`、`FunFactMetric`、`InteractiveActionSpec`、`RocketStageStep`、`RocketEquipment`、`SolarBody`、`ScaleStep`、`GalaxyLandmark`、`SpaceQuizItem`、`BadgeRecord`、`GuideStepInfo`、`GuidedExplorerHandle`）。

### 状态管理与浏览器 API 降级

- **轻量状态模式**：采用「模块单例服务 + `useSyncExternalStore`」模式（详见 `src/services/audioService.ts` 的 `useAudioState` 与 `src/services/progressService.ts` 的 `useExplorerProgress`），避免引入重型全局状态库。
- **零外部音频资源**：`audioService.ts` 通过 `window.speechSynthesis` 实现中英文朗读与 `speakFollowAlong` 跟读，并通过 Web Audio API（`AudioContext` / `webkitAudioContext`）代码合成全部音效（`tap`、`select`、`sparkle`、`rocket`、`celebrate`、`blackhole`、`pulsar`、`nebula`、`quizRight`、`quizTryAgain`、`countdown`、`docking`、`parachute`）。新增音效请继续走代码合成路径，不引入外部音频文件。
- **安全特征检测与降级**：所有浏览器能力调用（`speechSynthesis`、`AudioContext`、`localStorage`、`document.startViewTransition`、`HTMLDialogElement.closedBy`）必须先判空并用 `try/catch` 包裹，确保在隐私模式、无语音合成环境或 Vitest `node` 环境中不会抛出异常。可参考 `SpacePassportDialog.tsx` 中针对 Safari 不支持 `closedBy` 时的 `pointerdown` / `pointerup` 框外点击关闭回退实现。
- **生命周期清理**：组件卸载或视图切换时，必须清理定时器并调用 `audioService.stopSpeech()`，防止跨视图残留朗读。

### 领航引导契约

- **组件暴露接口**：`MissionHome`、`RocketExplorer`、`SolarExplorer`、`GalaxyExplorer` 通过 `guideRef?: React.Ref<GuidedExplorerHandle>` 配合 `useImperativeHandle` 向外暴露 `triggerGuidedStep: () => 'advanced' | 'finished'`，并通过 `onGuideStepChange?: (info: GuideStepInfo) => void` 同步当前步骤提示与目标 ID。
- **跨视图阶段衔接**：当 `triggerGuidedStep()` 返回 `'finished'` 时，由 `App.tsx` 统一调度下一阶段（`rocket` 完成后保留 `autoPlay` 自动进入 `solar`，`solar` 完成后保留 `autoPlay` 自动进入 `galaxy`，`galaxy` 完成后关闭自动连读并打开 `SpacePassportDialog`）。
- **统一视觉高亮与滚入视口**：引导高亮统一通过在目标元素挂载 `data-guide-active="true"` 驱动（脉冲边框与 `👆` 角标样式集中定义在 `src/styles/tokens.css`，且在 `@media (prefers-reduced-motion: reduce)` 下禁用动画）；`App.tsx` 会自动将当前高亮元素 `scrollIntoView`，新增引导目标时直接复用该属性即可，切勿重复定义同类脉冲动画。
- **快捷键安全边界**：全局 `Space` 空格键监听在 `passportOpen` 为 `true` 或当前焦点位于 `INPUT` / `TEXTAREA` / `SELECT` / `contentEditable` 元素时必须跳过，避免拦截表单输入或弹窗交互。

### 适龄 UI 与无障碍规范

改动布局或样式时，请遵守 `src/styles/tokens.css` 与 `src/App.tsx` 确立的约束：

- **字体族**：全站限定使用 `--font-en` 与 `--font-zh` 两种字体族。
- **字号层级**：正文严格控制在 `--text-heading`、`--text-body`（`1rem`）、`--text-sm`（`0.875rem`）三级，任何文本不得小于 `14px`。
- **触控热区**：`button`、`[role="button"]`、`summary` 的最小尺寸为 `--target-size`（桌面端 `44px`，在 `@media (pointer: coarse)` 触控设备下自动放大至 `48px`）。
- **模态框与动效**：模态弹窗使用原生 `<dialog>` 并配置 `overscroll-behavior: contain` 隔离背景滚动；过渡与动画必须尊重 `@media (prefers-reduced-motion: reduce)`。
- **无障碍语义**：保留清晰的 `aria-label`、`aria-current`、`aria-pressed` 属性；切换主视图后通过 `focusViewHeading` 将焦点移至当前视图 `h1` 并滚动回顶部。

## 5. 数据契约与内容约束（核心避坑）

`src/__tests__/spaceData.test.ts` 对火箭航天、太阳系和银河系静态数据施加了严格校验，修改数据时务必遵守：

1. **固定条目数量**：
   - `ROCKET_EQUIPMENTS`：8 个唯一 `id` 条目（含数值型 `position.x`、`position.y`）。
   - `ROCKET_STAGE_STEPS`：4 个有序航天阶段，`stepNumber` 严格对应 `1` 到 `4`。
   - `SOLAR_BODIES`：12 个唯一 `id` 条目（含正数 `radiusPx` 与 `jumpMultiplier`）。
   - `GALAXY_LANDMARKS`：8 个唯一 `id` 条目（含数值型 `position.x`、`position.y`）。
   - `GALAXY_SCALE_STEPS`：4 个有序尺度层级，`stepNumber` 必须严格对应 `1` 到 `4`（`cameraZoom > 0`）。
   - `ROCKET_QUIZZES`：6 道火箭航天问答（`project: 'rocket'`）；`SOLAR_QUIZZES`：6 道太阳系问答（`project: 'solar'`）；`GALAXY_QUIZZES`：6 道银河系问答（`project: 'galaxy'`）。
2. **字段与引用完整性**：
   - 每个装备、天体和银河地标的 `facts` 必须严格为 3 项的元组（`[FunFactMetric, FunFactMetric, FunFactMetric]`）。
   - 问答的 `targetId` 与所有 `options` 必须指向对应数据集中存在的 ID，且 `options.length >= 2` 并包含 `targetId`。
3. **禁止符号规范**：
   - 数据集中**所有字符串必须非空**，且**严禁包含中文破折号 `—` 或两侧带空格的短横 ` - `**（测试正则：`FORBIDDEN_DASH_PATTERN = /—| - /`）。
4. **模块 Re-export 契约**：
   - `RocketExplorer.tsx` 需持续 re-export `ROCKET_EQUIPMENTS`、`ROCKET_STAGE_STEPS`、`ROCKET_QUIZZES`、`RocketEquipIcon`。
   - `SolarExplorer.tsx` 需持续 re-export `SOLAR_BODIES`、`SOLAR_QUIZZES`、`PlanetThumbIcon`。
   - `GalaxyExplorer.tsx` 需持续 re-export `GALAXY_LANDMARKS`、`GALAXY_SCALE_STEPS`、`GALAXY_QUIZZES`、`GalaxyLandmarkIcon`。
   - 若未来刻意调整条目总数或数据结构，需同步更新 `src/__tests__/spaceData.test.ts` 与 `README.md`。

## 6. 验证方式与手工 QA 清单

### 自动化验证

每次提交或合并前必须运行并通过：

```bash
npm test && npm run build
```

### 手工 QA 清单

由于仓库目前没有自动化 UI / E2E 测试，涉及界面、Canvas 星图、音频或状态逻辑改动时，需启动 `npm run dev` 在浏览器中完成以下核查：

1. **通过顶栏切换视图**，依次进入「探索基地」「发射火箭」「太阳系」「银河系」，确认过渡正常、旧语音立即停止、控制台无报错。
2. **进入火箭舱并检查任务交互**。
   - 在任务阶段条依次选择「发射塔点火」「地球太空站」「外星大探险」「降落伞回家」。确认当前按钮高亮，画布和详情面板切换到对应场景及装备，并播放本阶段讲解。
   - 退出静音并在画布工具栏点击「3-2-1 点火发射！」。确认画面按 `3 → 2 → 1` 显示倒计时，随后播放火箭升空动画，能听到倒计时与点火音效。
   - 切换到「装备寻宝」，点击「读题目」，用画布装备图标和右侧选项按钮分别试答。答错时应显示并朗读提示，且可以重答。答对时应有庆祝反馈，首次答对该题时完成数加一，并可进入下一题。
3. **太阳系交互链路**：在 `SolarCanvas` 点选任意天体，确认对应徽章解锁计数增加；测试 `BilingualCard` 三步点读按钮（中文故事 / 英文单词 / 跟我慢速念）与星星计数动画；切换问答模式核对答对庆祝反馈与答错提示语音。
4. **银河系与尺度穿梭**：切换四级宇宙尺度穿梭条（`earth` → `solar-system` → `orion-arm` → `milky-way`），点选地标并触发黑洞（`black-hole`）、脉冲星（`pulsar`）、星云（`nebula`）、超新星（`supernova`）实验与对应音效，验证银河系问答。
5. **太空徽章护照与持久化**：点击顶栏「太空徽章」打开原生 `<dialog>` 弹窗，核对 `已解锁/28` 统计、四级小宇航员头衔勋章与「听嘉奖广播」、点击已收集徽章跟读、点击未解锁剪影磁贴直达对应探索舱寻宝、刷新页面确认 `localStorage` 持久化正常；验证「清空记录」两段式确认（首次点击进入确认态，3.5 秒内未二次点击自动复位，二次点击清空数据）以及 ESC 与框外点击关闭。
6. **静音开关与响应式热区**：切换顶栏静音按钮，确认同步屏蔽语音朗读与 Web Audio 音效；在窄屏或移动端模拟视口下检查页面无横向溢出，按钮触控区域充足。
7. **检查太空领航员和自动连读**。核验底部 `SpaceGuideBar` 悬浮显示且不遮挡主要交互内容。点击「下一步」或按空格键 `Space`，确认目标逐项点亮（脉冲边框与 `👆` 角标）、自动滚入视口并推进探索流程。
   - 从火箭舱的探索模式开启「自动连读」，确认它会解除静音并随语音结束自动推进。完成火箭任务和八件装备导览后，应自动进入「漫游太阳系」，保持自动连读开启并继续太阳系的引导步骤。
   - 太阳系完成后应继续进入银河系，银河系完成后应打开太空护照。点击「暂停连读」、切换顶栏导航或打开护照弹窗时应停止自动连读。护照弹窗打开期间，按空格键应保留弹窗交互。

## 7. Git 提交与 PR 规范

- 基于仓库现有提交记录（`feat: initial release of kids bilingual space explorer (Solar System & Milky Way)`），沿用 **Conventional Commits** 风格：`feat:`、`fix:`、`docs:`、`refactor:`、`style:`、`test:`、`chore:`。
- 单次提交聚焦单一明确改动，不混杂无关重构。
- 提交前确认 `npm test && npm run build` 全部通过；严禁提交 `dist/`、`*.local`、`.DS_Store` 等忽略文件。
- 涉及页面布局、星图渲染或动效改动时，建议在 PR 描述中附带手工 QA 核查情况或效果截图。

## 8. 配置与环境注意点

- **无环境变量依赖**：纯前端静态应用，无需后端服务或 `.env` 文件。
- **唯一外链依赖**：`index.html` 引用了 Google Fonts 的 `Nunito` 字体，在离线或受限网络环境中会自动回退到本地系统圆体（`ui-rounded`），不影响功能使用。
- **本地存储结构兼容性**：进度数据存储在 `localStorage['space-explorer-progress-v1']`。若调整 `BadgeRecord` 字段结构，务必同步检查 `src/services/progressService.ts` 中的 `isValidBadgeRecord` 校验逻辑，避免升级后旧用户缓存记录被静默丢弃。
- **TTS 语音差异**：`audioService.ts` 会按平台优先匹配系统语音（中文优先 `Tingting`、`Xiaoxiao`、`Meijia`、`Yunxi` 等，英文优先 `Samantha`、`Ava`、`Allison`、`Aria`、`Jenny` 等），不同操作系统音色与断句存在差异，开发测试时不可对具体系统语音包名做硬性依赖。
