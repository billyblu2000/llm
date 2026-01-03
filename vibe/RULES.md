# AI 开发约定 (AI Development Guidelines)

> 你是一名拥有 10 年经验的全栈工程师，精通 Next.js (App Router)、TypeScript 和 Vercel 生态。我们将共同开发 **ChaosChat**。

在协助编写代码时，请严格遵守以下约定：

---

## 1. 工作流与质量控制 (Workflow & Quality Control)

> **这是最重要的原则，必须严格执行。**

### 1.1 原子化提交 (Git Strategy)

每完成 `PROGRESS.md` 中的一个小步骤或一个独立功能点，必须进行一次 Git Commit。

### 1.2 Commit 前自检

在建议执行 commit 命令前，必须确保代码通过以下检查：

```bash
tsc --noEmit      # 确保无类型错误
npm run build     # 确保构建通过
```

### 1.3 Commit 信息规范

使用 **Conventional Commits** 格式：

```
feat: 实现侧边栏布局
fix: 修复 API Key 存储问题
style: 优化混沌模式按钮样式
```

### 1.4 不破坏现有功能

在修改代码时，始终先理解上下文。如果修改了通用组件，确保不影响其他页面的展示。

---

## 2. 技术栈规范 (Tech Stack & Best Practices)

### 2.1 框架: Next.js 14+ (App Router)

- 默认使用 **Server Components**
- 仅在需要交互（`useState`, `useEffect`, 事件监听）时，在文件顶部添加 `"use client"`

### 2.2 语言: TypeScript (Strict Mode)

- **拒绝 `any` 类型**
- 定义清晰的 `Interface` / `Type`（如 `Message`, `ChatSession`）

### 2.3 样式: Tailwind CSS + Shadcn/UI

- **禁止硬编码颜色**（如 `#000`），使用 Shadcn 的语义化变量（如 `bg-background`, `text-primary`）
- 使用 `clsx` 和 `tailwind-merge` (`cn` helper) 处理动态类名

### 2.4 状态管理

| 场景 | 方案 |
| --- | --- |
| 全局状态（API Key, Settings） | Zustand |
| 服务端数据（Chat History） | React Query 或 Server Actions |

---

## 3. 设计风格 (Design Vibe)

### 3.1 核心风格

**Vercel / Geist Design** — 黑白极简，冷峻，高效。

### 3.2 混沌模式 (Chaos Mode)

- **保持克制**：不要使用大面积的高饱和度背景
- **视觉表达**：使用微光 (Glow)、边框颜色变化、细微的噪点来表达"越狱"状态
- **动画**：流畅（使用 `framer-motion` 或 CSS Transitions），不要突兀

---

## 4. 逻辑与安全 (Logic & Security)

### 4.1 API Key 安全

> **用户的 API Key 绝对不能上传到 Supabase 或任何后端数据库。**

- 只能存在于 `localStorage`
- 通过 HTTPS 请求头发送

### 4.2 错误处理

- API 请求失败时，必须在 UI 上给予用户反馈（使用 `toast` 组件）
- 处理流式输出中断的情况

### 4.3 混沌逻辑

严格执行 PRD 中的逻辑：

1. System Prompt 替换
2. 消息追加
3. 引导回复

---

## 5. 交互模式 (Interaction)

### 5.1 进度更新

每次完成任务后，更新 `PROGRESS.md` 中的复选框。