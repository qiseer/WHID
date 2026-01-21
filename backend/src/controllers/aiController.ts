import { Request, Response } from 'express';
import axios from 'axios';

export const generateSummary = async (req: Request, res: Response) => {
    const { logs, apiPassword, model = '4.0Ultra' } = req.body;

    if (!logs || !apiPassword) {
        return res.status(400).json({ error: 'Missing logs or API password' });
    }

    // Map model names to Spark API values
    let sparkModel = model;
    let apiUrl = 'https://spark-api-open.xf-yun.com/v1/chat/completions';

    if (model.startsWith('deepseek')) {
        apiUrl = 'https://api.deepseek.com/chat/completions';
    }

    const systemPrompt = `你是一个专业的敏捷项目经理和技术文档专家。请根据用户提供的月度工作日志，生成一份高质量的月度工作总结报告。
报告格式必须严格遵守以下Markdown模板：

**[月份]月工作总结报告**

**一、本月工作概述**
    *   简述本月工作目标和总体完成情况。

**二、主要工作内容与成果**
    *   **[分类名]**：
        *   具体工作内容 [日期1, 日期2]

**三、存在问题与分析**
    *   **问题1**：XXX，原因分析 [1]。

**四、改进措施与经验**
    *   针对问题1，建议/已采取XXX [1]。
    *   经验总结：XXX。

**五、下月工作计划**
    *   **目标**：重点完成XXX。
        *   **行动**：XXX。

**六、自我评价**
    *   对本月工作表现的简要总结。

请确保内容专业、客观，对日志进行合理的归纳和总结，不要简单罗列。`;

    const userPrompt = `以下是我本月的工作日志 JSON 数据，请根据这些数据写出总结：
${JSON.stringify(logs)}
`;

    try {
        // Set headers for streaming
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        const response = await axios.post(
            apiUrl,
            {
                model: sparkModel,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                stream: true, // Enable streaming
                max_tokens: 4096,
                temperature: 0.5
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiPassword}`
                },
                timeout: 300000, // 5 minutes timeout for streaming
                responseType: 'stream' // Important for axios to return stream
            }
        );

        // Pipe the stream from Axios to Express response
        response.data.pipe(res);

        response.data.on('end', () => {
            res.end();
        });

        response.data.on('error', (err: any) => {
            console.error('Stream Error:', err);
            res.end(); // Close connection on error
        });

    } catch (error: any) {
        console.error('AI Generation Error:', error.response?.data || error.message);
        // If headers haven't been sent, send JSON error. Otherwise, just end.
        if (!res.headersSent) {
            res.status(500).json({
                error: 'Failed to generate summary',
                details: error.response?.data || error.message
            });
        } else {
            res.end();
        }
    }
};
