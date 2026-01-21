import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { ChevronDown, ChevronUp, Edit2, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface LogCardProps {
    id: number;
    content: string;
    date: string;
    category: string;
    onEdit?: (id: number, content: string, category: string) => void;
    onDelete?: (id: number) => void;
}

export default function LogCard({ id, content, date, category, onEdit, onDelete }: LogCardProps) {
    const [expanded, setExpanded] = useState(false);
    const isLongContent = content.length > 200;
    const displayContent = expanded || !isLongContent ? content : content.slice(0, 200) + '...';

    const categoryColors: Record<string, string> = {
        'General': 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
        '开发': 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
        '会议': 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
        '文档': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
        '学习': 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300',
        '其他': 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
    };

    const colorClass = categoryColors[category] || categoryColors['General'];

    return (
        <div className="group p-4 sm:p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-200">
            <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                {/* Date */}
                <div className="flex items-center gap-2 sm:min-w-[6rem] sm:pt-0.5">
                    <span className="font-mono text-sm text-slate-500 dark:text-slate-400">
                        {format(parseISO(date), 'MM-dd')}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                        {format(parseISO(date), 'EEE')}
                    </span>
                </div>

                {/* Content */}
                <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
                            {category}
                        </span>
                    </div>
                    <div className="prose prose-sm dark:prose-invert max-w-none text-slate-700 dark:text-slate-200 leading-relaxed break-words">
                        <ReactMarkdown>{displayContent}</ReactMarkdown>
                    </div>
                    {isLongContent && (
                        <button
                            onClick={() => setExpanded(!expanded)}
                            className="flex items-center gap-1 text-sm text-blue-600 dark:text-blue-400 hover:underline"
                        >
                            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            {expanded ? '收起' : '展开更多'}
                        </button>
                    )}
                </div>

                {/* Actions */}
                <div className="flex gap-2 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    {onEdit && (
                        <button
                            onClick={() => onEdit(id, content, category)}
                            className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition-colors"
                            title="编辑"
                        >
                            <Edit2 size={16} />
                        </button>
                    )}
                    {onDelete && (
                        <button
                            onClick={() => onDelete(id)}
                            className="p-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                            title="删除"
                        >
                            <Trash2 size={16} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
