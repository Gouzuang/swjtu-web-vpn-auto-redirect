# 2026-06-12 切换到纯 Chrome MV3 扩展

## 任务描述
放弃 Plasmo 框架，改用纯 Chrome MV3 扩展结构。

## 决策原因
- Plasmo CLI 与 Node 22 不兼容（`clearLine` 缺失）
- Popup 自动构建失败（`@plasmo-static-common/react` 缺失）
- 项目足够简单，Plasmo 增加了不必要的复杂度

## 完成工作
1. 清理所有 Plasmo 依赖和构建产物
2. 创建纯 Chrome MV3 结构：manifest.json + background.js + popup.html/js
3. 生成多尺寸图标（16/32/48/128）
4. 无需 npm install，无需构建步骤

## 项目结构
```
chrome-extension/
├── manifest.json      # MV3 清单
├── background.js      # Service Worker（重定向逻辑）
├── popup.html/js      # 弹窗管理界面
└── icons/             # 多尺寸图标
```

## 测试方法
Chrome → chrome://extensions → 开发者模式 → 加载已解压的扩展 → 选择 chrome-extension/ 目录
