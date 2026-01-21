# What Have I Done (WHID)

极简工作日志助手 - 专注于提升个人工作效率的日志记录工具。

## 简介

WHID 是一个现代化的工作日志管理应用，帮助你轻松记录每天的工作内容，并利用 AI 自动生成高质量的月度总结报告。

## 功能特性

*   ✨ **现代化界面**: 极简设计，支持亮色/暗色模式切换。
*   📝 **便捷记录**: 随时随地记录工作内容，支持 Markdown。
*   📊 **多维管理**: 支持日志分类、日期筛选。
*   📄 **分页显示**: 支持自定义每页显示条数（10/20/50/全部）。
*   🤖 **AI 辅助**: 集成讯飞星火/DeepSeek AI，一键生成智能月报。
*   📤 **导出报告**: 支持自定义模板，一键导出 Markdown 格式报告。
*   🗑️ **数据管理**: 支持按月或按年批量清理数据。
*   📈 **日志监控**: 只记录关键操作 (POST/DELETE)，文件按日归档并支持自动分卷 (5MB/file)。

## 技术栈

*   **Frontend**: React, TypeScript, Tailwind CSS, Vite
*   **Backend**: Node.js, Express, Prisma, SQLite/PostgreSQL
*   **AI**: Spark API (讯飞星火), DeepSeek API

## 快速开始

### 后端

```bash
cd backend
npm install
npx prisma migrate dev
npm run dev
```

### 前端

```bash
cd frontend
npm install
npm run dev
```

## 数据库配置

项目默认使用 PostgreSQL 数据库。

1.  **安装 PostgreSQL**: 确保本地已安装 PostgreSQL。
2.  **创建数据库**:
    *   **Username**: `postgres`
    *   **Password**: `postgres`
    *   **Database Name**: `whid_db` (或其他名称，需在 `.env` 中配置)
3.  **配置环境变量**:
    在 `backend` 目录下创建 `.env` 文件:
    ```env
    DATABASE_URL="postgresql://postgres:postgres@localhost:5432/whid_db?schema=public"
    JWT_SECRET="your_jwt_secret_key"
    ```

---

**Author**: qiseer  
**Email**: qiseer@126.com
