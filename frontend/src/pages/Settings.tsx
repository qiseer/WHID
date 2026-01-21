import { useState, useEffect } from 'react';
import { userApi, logsApi } from '../api';
import Layout from '../components/Layout';
import { Save, Trash2, Plus, Cpu, Database, LayoutGrid, Loader2, AlertTriangle, List } from 'lucide-react';

export default function Settings() {
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    // AI Settings
    const [aiSettings, setAiSettings] = useState({
        sparkPassword: '',
        deepseekKey: ''
    });

    // Category Settings
    const [categories, setCategories] = useState<string[]>([]);
    const [newCategory, setNewCategory] = useState('');

    // Data Management
    const [deleteYear, setDeleteYear] = useState(new Date().getFullYear());
    const [deleteMonth, setDeleteMonth] = useState(new Date().getMonth() + 1);

    // View Settings
    const [itemsPerPage, setItemsPerPage] = useState(50);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const data = await userApi.getSettings();
            setAiSettings({
                sparkPassword: data.sparkPassword || '',
                deepseekKey: data.deepseekKey || ''
            });
            // Default categories if none exist
            const defaultCats = ['General', '开发', '会议', '文档', '学习', '其他'];
            setCategories(Array.isArray(data.categories) && data.categories.length > 0 ? data.categories : defaultCats);

            // Items Per Page
            if (data.itemsPerPage) {
                setItemsPerPage(Number(data.itemsPerPage));
            }
        } catch (e) {
            console.error('Failed to load settings', e);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSaveAiSettings = async () => {
        setIsSaving(true);
        try {
            // Merge with existing categories to avoid overwriting them
            await userApi.updateSettings({ ...aiSettings, categories, itemsPerPage });
            alert('配置已保存');
        } catch (e) {
            alert('保存失败');
        } finally {
            setIsSaving(false);
        }
    };

    const handleSaveDisplaySettings = async () => {
        setIsSaving(true);
        try {
            await userApi.updateSettings({ ...aiSettings, categories, itemsPerPage });
            alert('显示设置已保存');
        } catch (e) {
            alert('保存失败');
        } finally {
            setIsSaving(false);
        }
    };

    const handleAddCategory = async () => {
        if (!newCategory.trim()) return;
        if (categories.includes(newCategory.trim())) {
            alert('分类已存在');
            return;
        }
        const updatedCats = [...categories, newCategory.trim()];
        setCategories(updatedCats);
        setNewCategory('');

        // Auto-save categories
        try {
            await userApi.updateSettings({ ...aiSettings, categories: updatedCats });
        } catch (e) {
            console.error('Failed to save category', e);
        }
    };

    const handleDeleteCategory = async (cat: string) => {
        if (!confirm(`确定删除分类 "${cat}" 吗？`)) return;
        const updatedCats = categories.filter(c => c !== cat);
        setCategories(updatedCats);

        // Auto-save categories
        try {
            await userApi.updateSettings({ ...aiSettings, categories: updatedCats, itemsPerPage });
        } catch (e) {
            console.error('Failed to save category', e);
        }
    };

    const handleBatchDelete = async (type: 'month' | 'year') => {
        if (type === 'month') {
            const confirmMsg = `⚠️ 警告 ⚠️\n\n确定要永久删除 [${deleteYear}年${deleteMonth}月] 的所有记录吗？\n此操作不可恢复！`;
            if (confirm(confirmMsg)) {
                try {
                    await logsApi.deleteBatch(deleteYear, deleteMonth);
                    alert('删除成功');
                } catch (e) {
                    alert('删除失败');
                }
            }
        } else {
            const confirmMsg = `⚠️ 严重警告 ⚠️\n\n确定要永久删除 [${deleteYear}年] 全年的所有记录吗？\n此操作极度危险且不可恢复！`;
            if (confirm(confirmMsg)) {
                const doubleCheck = prompt('请输入年份 "' + deleteYear + '" 以确认删除全年数据:');
                if (doubleCheck === String(deleteYear)) {
                    try {
                        await logsApi.deleteBatch(deleteYear);
                        alert('全年数据已删除');
                    } catch (e) {
                        alert('删除失败');
                    }
                }
            }
        }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="animate-spin text-blue-500" size={32} />
            </div>
        );
    }

    return (
        <Layout>
            <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 p-4 sm:p-8 bg-slate-50 dark:bg-transparent min-h-screen">
                <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <SettingsIcon size={28} className="text-slate-400" />
                    设置
                </h1>

                {/* 0. Display Settings */}
                <section className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700">
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                        <List size={20} className="text-emerald-500" />
                        显示设置
                    </h2>
                    <div className="flex items-center gap-4">
                        <label className="text-sm text-slate-600 dark:text-slate-300">每页显示记录数:</label>
                        <select
                            value={itemsPerPage}
                            onChange={(e) => setItemsPerPage(Number(e.target.value))}
                            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                        >
                            <option value={10}>10 条</option>
                            <option value={20}>20 条</option>
                            <option value={50}>50 条</option>
                            <option value={100}>100 条</option>
                            <option value={9999}>不分页 (全部)</option>
                        </select>
                        <button
                            onClick={handleSaveDisplaySettings}
                            disabled={isSaving}
                            className="ml-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm flex items-center gap-2 transition-colors disabled:opacity-50"
                        >
                            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                            保存
                        </button>
                    </div>
                </section>

                {/* 1. Category Management */}
                <section className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700">
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                        <LayoutGrid size={20} className="text-blue-500" />
                        分类管理
                    </h2>
                    <div className="space-y-4">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={newCategory}
                                onChange={(e) => setNewCategory(e.target.value)}
                                placeholder="输入新分类名称..."
                                className="flex-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
                            />
                            <button
                                onClick={handleAddCategory}
                                disabled={!newCategory.trim()}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center gap-2 disabled:opacity-50 transition-colors"
                            >
                                <Plus size={18} /> 添加
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {categories.map(cat => (
                                <div key={cat} className="group relative px-3 py-1.5 bg-slate-100 dark:bg-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-200 border border-transparent hover:border-blue-200 dark:hover:border-blue-500/30 transition-all">
                                    {cat}
                                    <button
                                        onClick={() => handleDeleteCategory(cat)}
                                        className="ml-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 2. AI Configuration */}
                <section className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700">
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                        <Cpu size={20} className="text-purple-500" />
                        AI 模型配置
                    </h2>
                    <div className="space-y-4 max-w-xl">
                        <div>
                            <label className="block text-sm text-slate-500 dark:text-slate-400 mb-1">讯飞星火 API Password</label>
                            <input
                                type="password"
                                value={aiSettings.sparkPassword}
                                onChange={(e) => setAiSettings({ ...aiSettings, sparkPassword: e.target.value })}
                                className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                            />
                        </div>
                        <div>
                            <label className="block text-sm text-slate-500 dark:text-slate-400 mb-1">Deepseek API Key</label>
                            <input
                                type="password"
                                value={aiSettings.deepseekKey}
                                onChange={(e) => setAiSettings({ ...aiSettings, deepseekKey: e.target.value })}
                                className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                            />
                        </div>
                        <div className="pt-2">
                            <button
                                onClick={handleSaveAiSettings}
                                disabled={isSaving}
                                className="px-6 py-2 bg-slate-800 dark:bg-slate-700 text-white rounded-xl hover:bg-slate-900 dark:hover:bg-slate-600 flex items-center gap-2 transition-colors"
                            >
                                {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                                保存配置
                            </button>
                        </div>
                    </div>
                </section>

                {/* 3. Data Management */}
                <section className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-red-100 dark:border-red-900/30">
                    <h2 className="text-lg font-semibold text-red-600 dark:text-red-400 mb-4 flex items-center gap-2">
                        <Database size={20} />
                        数据管理 (危险区域)
                    </h2>

                    <div className="flex flex-wrap items-end gap-4 p-4 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/30">
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">选择周期</label>
                            <div className="flex gap-2">
                                <select
                                    value={deleteYear}
                                    onChange={(e) => setDeleteYear(Number(e.target.value))}
                                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                                >
                                    {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => (
                                        <option key={y} value={y}>{y}年</option>
                                    ))}
                                </select>
                                <select
                                    value={deleteMonth}
                                    onChange={(e) => setDeleteMonth(Number(e.target.value))}
                                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                                >
                                    {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                                        <option key={m} value={m}>{m}月</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => handleBatchDelete('month')}
                                className="px-4 py-2 bg-white dark:bg-slate-800 text-red-500 border border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm flex items-center gap-2 transition-colors"
                            >
                                <Trash2 size={16} />
                                清空 {deleteMonth} 月数据
                            </button>
                            <button
                                onClick={() => handleBatchDelete('year')}
                                className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-sm flex items-center gap-2 transition-colors"
                            >
                                <AlertTriangle size={16} />
                                清空 {deleteYear} 全年数据
                            </button>
                        </div>
                    </div>
                </section>
            </div>
        </Layout>
    );
}

// Icon wrapper to avoid collision
function SettingsIcon({ size, className }: { size: number, className?: string }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.47a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></svg>
    )
}
