import { Github, Twitter, Coffee } from 'lucide-react';
import Layout from '../components/Layout';

export default function About() {
    return (
        <Layout>
            <div className="max-w-2xl mx-auto space-y-8">
                <div className="text-center space-y-4">
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                        WHID
                    </h1>
                    <p className="text-xl text-slate-600 dark:text-slate-300">
                        What I Done - 极简工作日志助手
                    </p>
                </div>

                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 sm:p-8 space-y-6">
                    <section className="space-y-4">
                        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">关于项目</h2>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                            WHID (What I Done) 是一款专注于提升个人工作效率的日志记录工具。
                            我们致力于通过极简的设计和强大的 AI 辅助功能，帮助您轻松记录每一天的工作成果，
                            自动生成高质量的月度总结报告。
                        </p>
                    </section>

                    <section className="space-y-4">
                        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">主要功能</h2>
                        <ul className="list-disc list-inside space-y-2 text-slate-600 dark:text-slate-300">
                            <li>✨ 现代化极简界面，支持亮色/暗色模式</li>
                            <li>📱 完美适配移动端与桌面端</li>
                            <li>📝 支持 Markdown 语法的富文本记录</li>
                            <li>🏷️ 多维度的日志分类管理</li>
                            <li>🤖 集成 Deepseek & 讯飞星火 AI，一键生成月报</li>
                            <li>📤 支持自定义模板导出 Markdown 报告</li>
                        </ul>
                    </section>

                    <div className="pt-6 border-t border-slate-100 dark:border-slate-700">
                        <div className="flex flex-col items-center gap-4">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Developed & Designed by
                            </p>
                            <div className="flex items-center gap-2">
                                <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                                    qiseer
                                </span>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                                    Owner
                                </span>
                            </div>
                            <div className="flex gap-4">
                                <a href="#" className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
                                    <Github size={20} />
                                </a>
                                <a href="#" className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
                                    <Twitter size={20} />
                                </a>
                                <a href="#" className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
                                    <Coffee size={20} />
                                </a>
                            </div>
                            <div className="text-xs text-slate-400 mt-2">
                                © 2026 WHID. All rights reserved.
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
