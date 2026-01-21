import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const getTemplates = async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;
    try {
        const templates = await prisma.template.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        });
        res.json(templates);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch templates' });
    }
};

export const createTemplate = async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;
    const { name, content } = req.body;

    try {
        const template = await prisma.template.create({
            data: {
                name,
                content,
                userId,
            },
        });
        res.json(template);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create template' });
    }
};

export const updateTemplate = async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;
    const { id } = req.params;
    const { name, content } = req.body;

    try {
        const template = await prisma.template.updateMany({
            where: { id: Number(id), userId },
            data: { name, content },
        });
        res.json(template);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update template' });
    }
};

export const deleteTemplate = async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;
    const { id } = req.params;

    try {
        await prisma.template.deleteMany({
            where: { id: Number(id), userId },
        });
        res.json({ message: 'Template deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete template' });
    }
};
