# SWJTU Web VPN Auto Redirect 扩展架构设计

## 1. 项目概述
Chrome浏览器扩展，用于在访问指定域名时自动重定向到西南交通大学Web VPN地址。

## 2. 技术选型
- **框架**: Plasmo (现代Chrome扩展开发框架)
- **语言**: TypeScript
- **构建工具**: Plasmo内置构建系统
- **包管理**: pnpm (推荐) 或 npm

## 3. 核心功能
1. **域名匹配**: 监听浏览器导航事件，匹配用户配置的域名列表
2. **URL重定向**: 将匹配的URL重定向到Web VPN格式
   - 原始URL: `http://example.com/path`
   - 重定向URL: `http://example-com-s.vpn.swjtu.edu.cn:8118/path`
3. **配置管理**: 允许用户添加、删除、启用/禁用域名规则

## 4. 技术架构
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Background    │    │   Content       │    │   Popup         │
│   Service       │◄──►│   Script        │◄──►│   UI            │
│   Worker        │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                     │                     │
         ▼                     ▼                     ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Web Navigation│    │   DOM           │    │   Storage       │
│   API           │    │   Manipulation  │    │   API           │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 4.1 Background Service Worker
- 监听`webNavigation.onBeforeNavigate`事件
- 检查URL是否匹配域名规则
- 执行重定向逻辑
- 管理扩展状态和配置

### 4.2 存储层
- 使用`chrome.storage.sync`存储域名规则
- 数据结构:
  ```typescript
  interface DomainRule {
    id: string;
    domain: string;
    enabled: boolean;
    createdAt: number;
  }
  ```

### 4.3 用户界面
- **Popup**: 快速开关和状态显示
- **Options页面**: 完整的规则管理界面

## 5. 重定向算法
```
function redirectUrl(originalUrl: string): string {
  const url = new URL(originalUrl);
  const domain = url.hostname;
  const path = url.pathname + url.search + url.hash;
  
  // 将域名中的点替换为连字符
  const vpnDomain = domain.replace(/\./g, '-');
  
  // 构建VPN URL
  return `http://${vpnDomain}-s.vpn.swjtu.edu.cn:8118${path}`;
}
```

## 6. 安全考虑
1. 仅处理HTTP/HTTPS协议
2. 排除本地地址(localhost, 127.0.0.1)
3. 用户可配置白名单/黑名单模式
4. 不收集用户浏览数据

## 7. 性能优化
1. 使用事件节流避免频繁触发
2. 缓存匹配结果
3. 异步处理重定向逻辑

## 8. 测试策略
1. 单元测试: 重定向逻辑、URL解析
2. 集成测试: 浏览器事件监听
3. E2E测试: 实际重定向流程

## 9. 部署和分发
1. 开发阶段: 使用Plasmo开发服务器
2. 生产构建: `pnpm build`
3. 分发: Chrome Web Store或企业内部分发

## 10. 后续扩展
1. 支持其他VPN服务
2. 批量导入/导出规则
3. 规则分组和标签
4. 访问统计和分析