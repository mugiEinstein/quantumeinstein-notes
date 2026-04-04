import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex flex-col mt-12">
      <h1 className="text-3xl font-bold mb-6 tracking-tight">欢迎来到 QuantumEinstein Notes 👋</h1>
      <p className="text-zinc-600 dark:text-zinc-400 mb-8 max-w-2xl leading-relaxed">
        这里记录我在 研究 / 学习 / 写作 中的沉淀。
        目前的 2.0 升级版本基于 Next.js 构建，包含基础知识库展示以及未来的虚拟实验室。
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
        {[
          { title: 'Search', desc: '一次检索 Notes / Blog / Research 的全部内容', link: '/search' },
          { title: 'Notes', desc: '我的知识库主目录（涵盖 408 / 数据结构 等硬核笔记）', link: '/notes' },
          { title: 'Research', desc: '科研相关记录（论文 / 实验 / 计算模型 / 构想）', link: '/research' },
          { title: 'Ideas', desc: '灵感碎片 & 未来规划', link: '/ideas' },
          { title: 'Blog', desc: '更完整的长篇文章与生活沉淀', link: '/blog' }
        ].map((item) => (
          <Link href={item.link} key={item.title}>
            <div className="p-5 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer group">
              <h2 className="text-xl font-semibold mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {item.title} &rarr;
              </h2>
              <p className="text-sm text-zinc-500">{item.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}