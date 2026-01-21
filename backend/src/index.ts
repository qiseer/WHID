import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import authRoutes from './routes/auth.routes';
import logRoutes from './routes/log.routes';
import aiRoutes from './routes/ai.routes';
import userRoutes from './routes/user.routes';
import templateRoutes from './routes/template.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Log Configuration
const MAX_LOG_SIZE = 5 * 1024 * 1024; // 5MB

// Custom Log Stream
const logStream = {
    write: (message: string) => {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const day = now.getDate();

        // Ensure logs directory exists: backend/logs/YYYY/MM
        const logDir = path.join(__dirname, `../logs/${year}/${month}`);

        try {
            if (!fs.existsSync(logDir)) {
                fs.mkdirSync(logDir, { recursive: true });
            }

            // Find valid log file (day.log, day-1.log, ...)
            let logFile = path.join(logDir, `${day}.log`);
            let counter = 0;

            while (fs.existsSync(logFile) && fs.statSync(logFile).size >= MAX_LOG_SIZE) {
                counter++;
                logFile = path.join(logDir, `${day}-${counter}.log`);
            }

            fs.appendFileSync(logFile, message);
        } catch (err) {
            console.error('Failed to write log:', err);
        }
    }
};

// Filter: Skip GET and OPTIONS requests (only log actions like POST, DELETE, PUT)
const skipLog = (req: any, res: any) => {
    return req.method === 'GET' || req.method === 'OPTIONS';
};

app.use(morgan('combined', { stream: logStream, skip: skipLog }));
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/user', userRoutes);
app.use('/api/templates', templateRoutes);

app.get('/', (req, res) => {
    res.send('WhatIDone API is running');
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
