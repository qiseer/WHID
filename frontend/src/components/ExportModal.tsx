import { useState, useEffect } from 'react';
import { X, Download, FileText, Copy, Check, Sparkles, Loader2, Save, ChevronDown, Trash2 } from 'lucide-react';
import { Listbox, Transition } from '@headlessui/react';

import { format } from 'date-fns';
import { type ExportResponse, aiApi, userApi, templateApi, type Template } from '../api';

interface ExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    onExport: (year: number, month: number) => Promise<ExportResponse>;
}

// "simple" and "report" are built-in types. Custom templates will use "custom" or IDs.
type TemplateType = 'simple' | 'report' | 'custom';

export default function ExportModal({ isOpen, onClose, onExport }: ExportModalProps) {
    const now = new Date();
    const [year, setYear] = useState(now.getFullYear());
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [templateType, setTemplateType] = useState<TemplateType | string>('simple');
    const [exportData, setExportData] = useState<ExportResponse | null>(null);
    const [generatedContent, setGeneratedContent] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // AI & Settings State
    const [isGeneratingAI, setIsGeneratingAI] = useState(false);
    const [copied, setCopied] = useState(false);
    // const [showSettings, setShowSettings] = useState(false); // Removed
    const [aiModel, setAiModel] = useState('4.0Ultra');

    // Custom Templates State
    const [templates, setTemplates] = useState<Template[]>([]);
    const [isSavingTemplate, setIsSavingTemplate] = useState(false);
    const [newTemplateName, setNewTemplateName] = useState('');
    const [showSaveTemplate, setShowSaveTemplate] = useState(false);

    // Initial Load
    useEffect(() => {
        if (isOpen) {
            loadTemplates();
        } else {
            // Reset states on close
            setGeneratedContent('');
            setExportData(null);
            setShowSaveTemplate(false);
        }
    }, [isOpen]);

    const loadTemplates = async () => {
        try {
            const data = await templateApi.getAll();
            setTemplates(data);
        } catch (e) {
            console.error('Failed to load templates', e);
        }
    };

    const handleExport = async () => {
        setIsLoading(true);
        try {
            const data = await onExport(year, month);
            setExportData(data);
            generateContent(data, templateType);
        } catch (e) {
            alert('导出失败');
        } finally {
            setIsLoading(false);
        }
    };

    const generateContent = (data: ExportResponse, type: string) => {
        if (type === 'simple') {
            let md = `# ${data.year}年${data.month}月工作日志\n\n`;
            for (const [category, logs] of Object.entries(data.logs)) {
                md += `## ${category}\n\n`;
                for (const log of logs) {
                    md += `- **${format(new Date(log.date), 'MM-dd')}**: ${log.content}\n`;
                }
                md += '\n';
            }
            setGeneratedContent(md);
        } else if (type === 'report') {
            // Report template placeholder logic
            let md = `**${data.month}月工作总结报告**\n\n`;
            md += `**一、本月工作概述**\n    *   简述本月工作目标和总体完成情况。\n\n`;
            md += `**二、主要工作内容与成果**\n`;

            for (const [category, logs] of Object.entries(data.logs)) {
                md += `    *   **${category}**：\n`;
                logs.forEach(log => {
                    const day = new Date(log.date).getDate();
                    md += `        *   ${log.content} [${day}]\n`;
                });
            }
            md += '\n';
            md += `**三、存在问题与分析**\n    *   **问题1**：XXX，原因分析 [1]。\n\n`;
            md += `**四、改进措施与经验**\n    *   针对问题1，建议/已采取XXX [1]。\n\n`;
            md += `**五、下月工作计划**\n    *   **目标**：重点完成XXX。\n    *   **行动**：XXX。\n\n`;
            md += `**六、自我评价**\n    *   对本月工作表现的简要总结。\n`;

            setGeneratedContent(md);
        } else {
            // Check if it's a custom template ID
            const template = templates.find(t => t.id.toString() === type);
            if (template) {
                // Determine if custom template has placeholders or is static
                // For now, we just set the content. 
                // Advanced: Replace placeholders like {{logs}}?
                // Let's assume the user wants to start with the template content.
                setGeneratedContent(template.content);
            }
        }
    };

    const handleAiGenerate = async () => {
        if (!exportData) return;

        // Fetch keys from settings
        let password = '';
        try {
            const settings = await userApi.getSettings();
            const isDeepseek = aiModel.startsWith('deepseek');
            password = isDeepseek ? settings.deepseekKey : settings.sparkPassword;
        } catch (e) { console.error('Failed to load keys'); }

        if (!password) {
            if (confirm(`未检测到 API Key，请先去 [设置] 页面配置。\n\n点击"确定"跳转到设置页面。`)) {
                window.location.href = '/settings';
            }
            return;
        }

        setIsGeneratingAI(true);
        setGeneratedContent(''); // Clear previous content

        try {
            const allLogs = Object.values(exportData.logs).flat();

            let accumulatedContent = '';

            await aiApi.generateSummaryStream(allLogs, password, aiModel, (chunk) => {
                // Parse SSE format
                const lines = chunk.split('\n');
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const dataStr = line.slice(6);
                        if (dataStr === '[DONE]') continue;

                        try {
                            const data = JSON.parse(dataStr);
                            const content = data.choices[0]?.delta?.content || '';
                            if (content) {
                                accumulatedContent += content;
                                setGeneratedContent(accumulatedContent);
                            }
                        } catch (e) {
                            console.error('Error parsing SSE json:', e);
                        }
                    }
                }
            });

        } catch (e: any) {
            console.error(e);
            alert('AI 生成失败: ' + (e.message || '请检查配置'));
        } finally {
            setIsGeneratingAI(false);
        }
    };

    const handleSaveTemplate = async () => {
        if (!newTemplateName) return;
        try {
            setIsSavingTemplate(true);
            const newTpl = await templateApi.create(newTemplateName, generatedContent);
            setTemplates([newTpl, ...templates]);
            setTemplateType(newTpl.id.toString());
            setShowSaveTemplate(false);
            setNewTemplateName('');
        } catch (e) {
            alert('保存模板失败');
        } finally {
            setIsSavingTemplate(false);
        }
    };

    const handleDeleteTemplate = async (id: number) => {
        if (!confirm('确定删除此模板?')) return;
        try {
            await templateApi.delete(id);
            setTemplates(templates.filter(t => t.id !== id));
            if (templateType === id.toString()) {
                setTemplateType('simple');
            }
        } catch (e) {
            alert('删除失败');
        }
    };

    // Auto-regenerate content when template type changes (if not custom loading)
    useEffect(() => {
        if (exportData && !isGeneratingAI) {
            generateContent(exportData, templateType);
        }
    }, [templateType, exportData]);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(generatedContent);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const downloadFile = () => {
        const blob = new Blob([generatedContent], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `WHID_${year}_${month}.md`;
        a.click();
        URL.revokeObjectURL(url);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div
                className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-700 shrink-0">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <FileText size={20} className="text-blue-600 dark:text-blue-400" />
                        <span>导出月报</span>
                    </h2>
                    <div className="flex items-center gap-2">
                        <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                            <X size={20} className="text-slate-500" />
                        </button>
                    </div>
                </div>

                {/* Settings Moved to /settings */}

                {/* Main Body */}
                <div className="flex flex-col md:flex-row h-full overflow-hidden">
                    {/* Sidebar / Controls */}
                    <div className="w-full md:w-64 p-5 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 overflow-y-auto shrink-0">
                        <div className="space-y-6">
                            {/* Date Selection */}
                            <div className="space-y-3">
                                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">周期选择</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <Listbox value={year} onChange={(y) => { setYear(y); setExportData(null); }}>
                                        <div className="relative">
                                            <Listbox.Button className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200">
                                                <span>{year}年</span>
                                                <ChevronDown size={14} className="text-slate-400" />
                                            </Listbox.Button>
                                            <Transition as="div" className="relative z-50">
                                                <Listbox.Options className="absolute mt-1 max-h-48 w-full overflow-auto rounded-lg bg-white dark:bg-slate-800 py-1 text-xs shadow-lg border border-slate-100 dark:border-slate-700 ring-1 ring-black/5 focus:outline-none">
                                                    {Array.from({ length: 5 }, (_, i) => now.getFullYear() - i).map((y) => (
                                                        <Listbox.Option key={y} value={y} className={({ active }) => `cursor-pointer select-none py-1.5 px-3 ${active ? 'bg-blue-50 dark:bg-slate-700 text-blue-600' : 'text-slate-700 dark:text-slate-300'}`}>
                                                            {y}年
                                                        </Listbox.Option>
                                                    ))}
                                                </Listbox.Options>
                                            </Transition>
                                        </div>
                                    </Listbox>

                                    <Listbox value={month} onChange={(m) => { setMonth(m); setExportData(null); }}>
                                        <div className="relative">
                                            <Listbox.Button className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200">
                                                <span>{month}月</span>
                                                <ChevronDown size={14} className="text-slate-400" />
                                            </Listbox.Button>
                                            <Transition as="div" className="relative z-50">
                                                <Listbox.Options className="absolute mt-1 max-h-48 w-full overflow-auto rounded-lg bg-white dark:bg-slate-800 py-1 text-xs shadow-lg border border-slate-100 dark:border-slate-700 ring-1 ring-black/5 focus:outline-none">
                                                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                                                        <Listbox.Option key={m} value={m} className={({ active }) => `cursor-pointer select-none py-1.5 px-3 ${active ? 'bg-blue-50 dark:bg-slate-700 text-blue-600' : 'text-slate-700 dark:text-slate-300'}`}>
                                                            {m}月
                                                        </Listbox.Option>
                                                    ))}
                                                </Listbox.Options>
                                            </Transition>
                                        </div>
                                    </Listbox>
                                </div>
                            </div>

                            {/* Batch Delete moved to Settings */}

                            {/* Template Selection */}
                            <div className="space-y-3">
                                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">模板选择</label>
                                <div className="space-y-1">
                                    <button
                                        onClick={() => setTemplateType('simple')}
                                        className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 ${templateType === 'simple' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' : 'hover:bg-slate-100 text-slate-700'}`}
                                    >
                                        <FileText size={16} /> 简单列表
                                    </button>
                                    <button
                                        onClick={() => setTemplateType('report')}
                                        className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 ${templateType === 'report' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' : 'hover:bg-slate-100 text-slate-700'}`}
                                    >
                                        <Sparkles size={16} /> AI 总结报告
                                    </button>

                                    {/* Custom Templates */}
                                    {templates.map(t => (
                                        <div key={t.id} className="group flex items-center">
                                            <button
                                                onClick={() => setTemplateType(t.id.toString())}
                                                className={`flex-1 text-left px-3 py-2 rounded-l-lg text-sm flex items-center gap-2 truncate ${templateType === t.id.toString() ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' : 'hover:bg-slate-100 text-slate-700'}`}
                                            >
                                                <FileText size={16} className="text-slate-400" />
                                                <span className="truncate">{t.name}</span>
                                            </button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleDeleteTemplate(t.id); }}
                                                className="p-2 hover:bg-red-100 text-slate-400 hover:text-red-500 rounded-r-lg"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* AI Options (Specific to report) */}
                            {templateType === 'report' && (
                                <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">AI 模型</label>
                                    <Listbox value={aiModel} onChange={setAiModel}>
                                        <div className="relative">
                                            <Listbox.Button className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200">
                                                <span className="truncate">
                                                    {aiModel === '4.0Ultra' && 'Spark 4.0 Ultra'}
                                                    {aiModel === 'generalv3.5' && 'Spark Max (v3.5)'}
                                                    {aiModel === 'max-32k' && 'Spark Max-32K'}
                                                    {aiModel === 'deepseek-chat' && 'Deepseek Chat'}
                                                </span>
                                                <ChevronDown size={14} className="text-slate-400" />
                                            </Listbox.Button>
                                            <Transition
                                                as="div"
                                                leave="transition ease-in duration-100"
                                                leaveFrom="opacity-100"
                                                leaveTo="opacity-0"
                                                className="relative z-50"
                                            >
                                                <Listbox.Options className="absolute mt-1 max-h-48 w-full overflow-auto rounded-lg bg-white dark:bg-slate-800 py-1 text-xs shadow-lg border border-slate-100 dark:border-slate-700 ring-1 ring-black/5 focus:outline-none">
                                                    {[
                                                        { value: '4.0Ultra', label: 'Spark 4.0 Ultra' },
                                                        { value: 'generalv3.5', label: 'Spark Max (v3.5)' },
                                                        { value: 'max-32k', label: 'Spark Max-32K' },
                                                        { value: 'deepseek-chat', label: 'Deepseek Chat' }
                                                    ].map((option) => (
                                                        <Listbox.Option
                                                            key={option.value}
                                                            value={option.value}
                                                            className={({ active }) =>
                                                                `cursor-pointer select-none py-1.5 px-3 ${active ? 'bg-blue-50 dark:bg-slate-700 text-blue-600 dark:text-blue-300' : 'text-slate-700 dark:text-slate-300'
                                                                }`
                                                            }
                                                        >
                                                            {option.label}
                                                        </Listbox.Option>
                                                    ))}
                                                </Listbox.Options>
                                            </Transition>
                                        </div>
                                    </Listbox>
                                    <button
                                        onClick={handleAiGenerate}
                                        disabled={isGeneratingAI || !exportData}
                                        className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
                                    >
                                        {isGeneratingAI ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                        生成内容
                                    </button>
                                </div>
                            )}

                            {/* Generate Data Button */}
                            {!exportData && (
                                <button
                                    onClick={handleExport}
                                    disabled={isLoading}
                                    className="w-full py-3 mt-4 bg-slate-800 text-white rounded-xl shadow-lg flex items-center justify-center gap-2"
                                >
                                    {isLoading ? <Loader2 className="animate-spin" /> : <FileText size={18} />}
                                    获取数据
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Preview Area */}
                    <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-900">
                        <div className="flex-1 p-0 relative">
                            <textarea
                                value={generatedContent}
                                onChange={(e) => setGeneratedContent(e.target.value)}
                                className="w-full h-full p-6 bg-transparent border-0 outline-none resize-none font-mono text-sm leading-relaxed text-slate-800 dark:text-slate-200"
                                placeholder="等待生成..."
                            />
                            {/* Save Template Overlay/UI */}
                            {showSaveTemplate && (
                                <div className="absolute top-4 right-4 p-3 bg-white dark:bg-slate-800 shadow-xl border border-slate-200 dark:border-slate-700 rounded-xl flex flex-col gap-2 w-64 animate-in fade-in zoom-in-95">
                                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400">保存为新模板</h4>
                                    <input
                                        type="text"
                                        value={newTemplateName}
                                        onChange={e => setNewTemplateName(e.target.value)}
                                        placeholder="模板名称 (e.g., 月报 V2)"
                                        className="text-sm border border-slate-200 dark:border-slate-700 p-1.5 rounded bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                    />
                                    <div className="flex gap-2 justify-end">
                                        <button onClick={() => setShowSaveTemplate(false)} className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">取消</button>
                                        <button onClick={handleSaveTemplate} disabled={!newTemplateName || isSavingTemplate} className="text-xs bg-blue-600 dark:bg-blue-600 text-white px-2.5 py-1.5 rounded hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors disabled:opacity-50">确认保存</button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer Actions */}
                        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-400">
                                    {generatedContent.length} 字
                                </span>
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowSaveTemplate(true)}
                                    disabled={!generatedContent || templateType === 'simple' || isGeneratingAI}
                                    className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
                                >
                                    <Save size={16} /> 保存为模板
                                </button>
                                <button
                                    onClick={copyToClipboard}
                                    className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors flex items-center gap-2"
                                >
                                    {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />} 复制
                                </button>
                                <button
                                    onClick={downloadFile}
                                    className="px-4 py-2 text-sm font-medium text-white bg-slate-800 hover:bg-slate-900 rounded-lg transition-colors flex items-center gap-2"
                                >
                                    <Download size={16} /> 下载
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
