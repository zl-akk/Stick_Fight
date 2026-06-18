# CLAUDE.md

## 项目概述

Stick Fight — 手机端在线多人平台格斗游戏，支持 2-4 人对战。像素风格火柴人角色，触屏虚拟摇杆操控，WebSocket 实时联网，HTML5 Canvas 全屏渲染。

## 快速启动

```bash
npm install
npm run build    # 构建服务端 + 客户端
npm run dev      # 启动服务器 http://localhost:3000
```

用手机浏览器访问服务器地址，或在 Chrome DevTools 中开启手机模拟模式测试。

## 技术栈

- TypeScript (strict mode, ES2020)
- Node.js + ws (WebSocket 服务器)
- HTML5 Canvas 2D (客户端渲染，全屏自适应)
- esbuild (打包工具)
- 无框架依赖，纯原生实现
- 移动端优先 (触屏控制 + 键盘 fallback)

## 架构要点

| 模式 | 说明 |
|------|------|
| 服务器权威 | 服务端运行物理模拟 @ 60 tick/s，客户端只发送输入 |
| 房间制 | 4位字母房间码，房主可开始游戏 |
| 状态同步 | 服务端每帧广播完整 GameState 给所有客户端 |
| 触屏输入 | 左侧虚拟摇杆 + 右侧攻击按钮，支持多点触控 |

## 目录结构

```
src/
├── shared/          # 客户端与服务端共享
│   ├── types.ts     # 所有接口、枚举、消息协议
│   ├── constants.ts # 物理参数、游戏配置常量
│   ├── physics.ts   # 重力、AABB碰撞、攻击判定
│   └── maps.ts      # 3张地图定义
├── server/
│   ├── index.ts     # HTTP + WebSocket 入口 (端口 3000)
│   ├── Room.ts      # 房间管理、广播
│   ├── GameLoop.ts  # 权威游戏循环
│   └── Player.ts    # 服务端玩家状态
└── client/
    ├── index.html   # 移动端全屏入口页面 + 大厅 UI
    ├── main.ts      # 客户端入口 (含画布自适应缩放)
    ├── Input.ts     # 触屏虚拟摇杆 + 按钮 + 键盘 fallback
    ├── Network.ts   # WebSocket 客户端
    └── Renderer.ts  # Canvas 像素风渲染器 + 触控 UI 叠加绘制
```

## 触屏操控

- **左侧虚拟摇杆**: 触摸左半屏任意位置激活，拖动控制方向
- **跳跃按钮 (J)**: 左侧上方绿色按钮
- **拳击按钮 (P)**: 右侧红色
- **踢击按钮 (K)**: 右侧橙色
- **下砸按钮 (S)**: 右侧上方紫色
- **冲刺按钮 (D)**: 右侧下方青色
- 支持多点触控 (同时移动 + 攻击)
- 键盘 fallback: WASD + JKL + Shift (调试用)

## 游戏机制

- **移动**: 虚拟摇杆左右拖动，跳跃按钮触发，支持二段跳
- **攻击**: 拳击(快速), 踢击(击退), 下砸(空中)
- **冲刺**: 面朝方向快速位移，有冷却
- **生命**: 100 HP，掉出屏幕即死
- **胜负**: 三局两胜，每局存活到最后者获胜
- **地图**: Classic Arena / Sky Towers / Moving Madness (每局轮换)

## 关键设计约定

- 游戏逻辑分辨率固定 1280x720，Canvas 通过 CSS 缩放适配屏幕
- 触摸坐标通过 `getBoundingClientRect()` 换算为逻辑坐标
- 玩家坐标以底部中心为原点
- 单次触发输入 (jump/attack/dash) 在服务端处理后重置
- 平台使用 AABB 矩形碰撞检测
- 玩家颜色按加入顺序分配: 红/蓝/绿/橙
- 消息协议定义在 `shared/types.ts` 的 `MessageType` 枚举
- HTML 设置 `touch-action: none` 阻止浏览器手势干扰

## 构建输出

- `dist/server.js` — 服务端 bundle (Node 环境, ws 作为 external)
- `dist/client.js` — 客户端 bundle
- `dist/index.html` — 移动端入口 HTML

## 常用命令

```bash
npm run build         # 完整构建
npm run build:server  # 仅构建服务端
npm run build:client  # 仅构建客户端
npm run dev           # 构建并启动
npx tsc --noEmit      # 类型检查
```
