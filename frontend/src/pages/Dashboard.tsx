import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { logsApi, userApi, type WorkLog } from '../api';
import { format, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns';
import { FileText, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import Layout from '../components/Layout';
import LogCard from '../components/LogCard';
import LogInput from '../components/LogInput';
import ExportModal from '../components/ExportModal';



export default function Dashboard() {
    const [logs, setLogs] = useState<WorkLog[]>([]);
    const [viewDate, setViewDate] = useState(new Date());
    const [isLoading, setIsLoading] = useState(true);
    const [categories, setCategories] = useState<string[]>([]);
    const [showExportModal, setShowExportModal] = useState(false);

    // Filtering
    const [selectedCategory, setSelectedCategory] = useState<string>('all');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(50);

    const navigate = useNavigate();

    const fetchLogs = useCallback(async () => {
        const start = startOfMonth(viewDate).toISOString();
        const end = endOfMonth(viewDate).toISOString();
        setIsLoading(true);
        setCurrentPage(1); // Reset page on month switch
        try {
            const data = await logsApi.getAll(start, end);
            setLogs(data);
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    }, [viewDate]);

    useEffect(() => {
        const loadCategories = async () => {
            try {
                const settings = await userApi.getSettings();
                if (settings.categories && settings.categories.length > 0) {
                    setCategories(settings.categories);
                } else {
                    setCategories(['General', '开发', '会议', '文档', '学习', '其他']);
                }

                if (settings.itemsPerPage) {
                    setItemsPerPage(Number(settings.itemsPerPage));
                }
            } catch (e) {
                console.error('Failed to load categories', e);
            }
        };
        loadCategories();
    }, []);

    useEffect(() => {
        if (!localStorage.getItem('token')) {
            navigate('/login');
            return;
        }
        fetchLogs();
    }, [navigate, fetchLogs]);

    const handleAddLog = async (content: string, date: string, category: string) => {
        await logsApi.create(content, new Date(date).toISOString(), category);
        fetchLogs();
    };

    const handleDeleteLog = async (id: number) => {
        if (!confirm('确定删除这条记录吗？')) return;
        await logsApi.delete(id);
        fetchLogs();
    };

    const handleExport = async (year: number, month: number) => {
        return await logsApi.export(year, month);
    };



    const headerContent = (
        <div className="flex justify-end items-center w-full">
            <button
                onClick={() => setShowExportModal(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="导出"
            >
                <FileText size={18} />
                <span className="hidden sm:inline">导出</span>
            </button>
        </div>
    );

    // Pagination & Filtering Logic
    const filteredLogs = selectedCategory === 'all'
        ? logs
        : logs.filter(log => log.category === selectedCategory);

    const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
    const currentLogs = itemsPerPage === 9999 ? filteredLogs : filteredLogs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    return (
        <Layout header={headerContent}>
            <div className="space-y-8">
                {/* Input Card */}
                <section className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5 sm:p-6">
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">记录工作</h2>
                    <LogInput onSubmit={handleAddLog} categories={categories} />
                </section>

                {/* Month Navigation & Log List */}
                <section className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                            <button
                                onClick={() => setViewDate(subMonths(viewDate, 1))}
                                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                            >
                                <ChevronLeft size={20} />
                            </button>
                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 min-w-[8rem] text-center">
                                {format(viewDate, 'yyyy年 M月')}
                            </h3>
                            <button
                                onClick={() => setViewDate(addMonths(viewDate, 1))}
                                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                            >
                                <ChevronRight size={20} />
                            </button>

                            {/* Category Filter */}
                            <select
                                value={selectedCategory}
                                onChange={(e) => {
                                    setSelectedCategory(e.target.value);
                                    setCurrentPage(1); // Reset page on filter change
                                }}
                                className="ml-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-600 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                            >
                                <option value="all">全部分类 ({logs.length})</option>
                                {categories.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            显示 {filteredLogs.length} 条记录
                        </span>
                    </div>

                    {/* Log List */}
                    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-16">
                                <Loader2 className="animate-spin text-slate-400" size={32} />
                            </div>
                        ) : logs.length > 0 ? (
                            <div className="divide-y divide-slate-100 dark:divide-slate-700">
                                {currentLogs.map((log) => (
                                    <LogCard
                                        key={log.id}
                                        id={log.id}
                                        content={log.content}
                                        date={log.date}
                                        category={log.category || 'General'}
                                        onDelete={handleDeleteLog}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="py-16 text-center">
                                <p className="text-slate-400 dark:text-slate-500">暂无记录</p>
                                <p className="text-sm text-slate-400 dark:text-slate-600 mt-1">在上方添加今天的工作内容吧</p>
                            </div>
                        )}
                    </div>

                    {/* Pagination Controls */}
                    {itemsPerPage !== 9999 && totalPages > 1 && (
                        <div className="flex justify-center items-center gap-4 pt-4">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                            >
                                <ChevronLeft size={20} className="text-slate-600 dark:text-slate-300" />
                            </button>
                            <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                {currentPage} / {totalPages}
                            </span>
                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                            >
                                <ChevronRight size={20} className="text-slate-600 dark:text-slate-300" />
                            </button>
                        </div>
                    )}
                </section>
            </div>

            {/* Export Modal */}
            <ExportModal
                isOpen={showExportModal}
                onClose={() => setShowExportModal(false)}
                onExport={handleExport}
            />
        </Layout>
    );
}
