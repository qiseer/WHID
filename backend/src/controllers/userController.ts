import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const updateSettings = async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;
    const { settings } = req.body;

    if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    try {
        const user = await prisma.user.update({
            where: { id: userId },
            data: { settings },
        });

        // Don't return password
        const { password, ...userWithoutPassword } = user;
        res.json(userWithoutPassword);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update settings' });
    }
};

export const getSettings = async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;

    if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { settings: true }
        });

        res.json(user?.settings || {});
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch settings' });
    }
};
