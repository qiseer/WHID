import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import prisma from '../prisma';

export const createLog = async (req: AuthRequest, res: Response): Promise<void> => {
    const { content, date, category } = req.body;
    const userId = req.user?.userId;
    if (!userId) {
        res.sendStatus(401);
        return;
    }

    try {
        const log = await prisma.workLog.create({
            data: {
                content,
                userId,
                date: date ? new Date(date) : new Date(),
                category: category || 'General',
            },
        });
        res.json(log);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create log' });
    }
};

export const getLogs = async (req: AuthRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    if (!userId) {
        res.sendStatus(401);
        return;
    }

    const { start, end } = req.query;

    try {
        const logs = await prisma.workLog.findMany({
            where: {
                userId,
                date: {
                    gte: start ? new Date(String(start)) : undefined,
                    lte: end ? new Date(String(end)) : undefined,
                },
            },
            orderBy: { date: 'desc' },
        });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch logs' });
    }
};

export const updateLog = async (req: AuthRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const { content, date, category } = req.body;
    const userId = req.user?.userId;
    if (!userId) {
        res.sendStatus(401);
        return;
    }

    try {
        const logId = parseInt(String(id));
        const existing = await prisma.workLog.findUnique({ where: { id: logId } });
        if (!existing || existing.userId !== userId) {
            res.status(404).json({ error: 'Log not found' });
            return;
        }

        const log = await prisma.workLog.update({
            where: { id: logId },
            data: {
                content,
                date: date ? new Date(date) : undefined,
                category: category || undefined,
            }
        });
        res.json(log);
    } catch (e) {
        res.status(500).json({ error: 'Update failed' });
    }
};

export const deleteLog = async (req: AuthRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user?.userId;
    if (!userId) {
        res.sendStatus(401);
        return;
    }

    try {
        const logId = parseInt(String(id));
        const existing = await prisma.workLog.findUnique({ where: { id: logId } });
        if (!existing || existing.userId !== userId) {
            res.status(404).json({ error: 'Log not found' });
            return;
        }

        await prisma.workLog.delete({ where: { id: logId } });
        res.json({ message: 'Deleted' });
    } catch (e) {
        res.status(500).json({ error: 'Delete failed' });
    }
};

export const exportLogs = async (req: AuthRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    if (!userId) {
        res.sendStatus(401);
        return;
    }

    const { year, month } = req.query;
    if (!year || !month) {
        res.status(400).json({ error: 'Year and month are required' });
        return;
    }

    try {
        const y = parseInt(String(year));
        const m = parseInt(String(month)) - 1; // JS months are 0-indexed
        const startDate = new Date(y, m, 1);
        const endDate = new Date(y, m + 1, 0, 23, 59, 59, 999);

        const logs = await prisma.workLog.findMany({
            where: {
                userId,
                date: {
                    gte: startDate,
                    lte: endDate,
                },
            },
            orderBy: [{ date: 'asc' }, { category: 'asc' }],
        });

        // Group by category
        const grouped: Record<string, typeof logs> = {};
        for (const log of logs) {
            const cat = log.category || 'General';
            if (!grouped[cat]) grouped[cat] = [];
            grouped[cat].push(log);
        }

        res.json({ year: y, month: m + 1, logs: grouped });
    } catch (error) {
        res.status(500).json({ error: 'Failed to export logs' });
    }
};

export const batchDeleteLogs = async (req: AuthRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    if (!userId) {
        res.sendStatus(401);
        return;
    }

    const { year, month } = req.body;
    if (!year) {
        res.status(400).json({ error: 'Year is required' });
        return;
    }

    try {
        const y = parseInt(String(year));
        let startDate: Date;
        let endDate: Date;

        if (month) {
            const m = parseInt(String(month)) - 1;
            startDate = new Date(y, m, 1);
            endDate = new Date(y, m + 1, 0, 23, 59, 59, 999);
        } else {
            startDate = new Date(y, 0, 1);
            endDate = new Date(y, 11, 31, 23, 59, 59, 999);
        }

        const result = await prisma.workLog.deleteMany({
            where: {
                userId,
                date: {
                    gte: startDate,
                    lte: endDate,
                },
            },
        });

        res.json({ message: 'Deleted', count: result.count });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete logs' });
    }
};
