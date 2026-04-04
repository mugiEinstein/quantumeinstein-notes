# QuantumEinstein v2

个人知识站 2.0，基于 Next.js App Router，支持：

- Notes 多级目录与 Markdown 渲染
- Blog 与 Research 文章系统
- Research 资源下载中心
- Notebook Lab 多语言运行与 Python Session Kernel
- Notebook Lab 运行历史与最近结果对比
- Supabase 可选运行日志持久化
- Supabase 可选互动层（点赞）
- 全站搜索
- 评论系统（Giscus，可配置）
- 自动 SEO 路由（robots.txt + sitemap.xml）

## 1. 本地开发

在项目根目录执行：

```bash
npm run dev
```

打开 http://localhost:3000

## 2. 生产构建

```bash
npm run build
npm run start
```

上线前一键校验：

```bash
npm run check
```

## 3. 环境变量

创建 .env.local 并按需配置：

```bash
# 站点URL，用于 metadataBase、robots、sitemap
NEXT_PUBLIC_SITE_URL=https://notes.quantumeinstein.org

# Giscus 评论（可选，不配置则页面显示“未配置提示”）
NEXT_PUBLIC_GISCUS_REPO=your-org/your-repo
NEXT_PUBLIC_GISCUS_REPO_ID=R_kgDOxxxxxx
NEXT_PUBLIC_GISCUS_CATEGORY=Announcements
NEXT_PUBLIC_GISCUS_CATEGORY_ID=DIC_kwDOxxxxxx
NEXT_PUBLIC_GISCUS_LANG=zh-CN

# Supabase（可选，用于Lab运行日志持久化）
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

也可以先复制模板：

```bash
cp .env.example .env.local
```

## 4. 内容目录

```text
content/
  notes/
  blog/
  research/
    articles/
    datasets/
    code/
    figures/
```

## 5. 关键路由

- /notes
- /blog
- /research
- /research/packages
- /lab
- /search
- /sitemap.xml
- /robots.txt
- /api/health
- /api/lab-runs
- /api/reactions

## 6. Supabase 表结构（可选）

若要启用 Lab 运行日志持久化，请在 Supabase 执行：

```sql
create table if not exists public.lab_runs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  cell_id text not null,
  language text not null,
  engine text not null,
  exit_code integer,
  runtime_sec double precision,
  memory_bytes bigint,
  output_preview text
);

create table if not exists public.content_reactions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  target_type text not null,
  target_slug text not null,
  likes integer not null default 0,
  unique (target_type, target_slug)
);
```

## 7. 快速上线验收清单

- 执行 `npm run check` 成功
- 打开 `/api/health` 返回 `ok: true`
- 打开 `/robots.txt` 和 `/sitemap.xml` 返回 200
- 打开任意 Notes / Blog / Research 详情页，评论区可见
- 点赞按钮可累加（cloud 或 local）
- Lab 运行后，`/api/lab-runs` 可以读到新记录

线上自动化冒烟测试：

```bash
npm run smoke:site -- https://your-domain.com
```

深度模式（含写入读回验证）：

```bash
npm run smoke:site -- https://your-domain.com --deep
```

完整发布动作单见：`docs/deploy-checklist.md`

## 8. CI 自动校验

已内置 GitHub Actions 流程：

- 文件：`.github/workflows/ci.yml`
- 触发：push / pull request
- 校验项：typecheck + lint + build
