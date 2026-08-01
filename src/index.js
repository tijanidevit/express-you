import express from 'express';
import { serverConfig } from './config/index.js';
import apiRoutes from './routes/index.js';
import './workers/email.worker.js';

const app = express();
app.use(express.json());

const { PORT } = serverConfig;

app.use('/api', apiRoutes);

app.listen(PORT, () => {
    console.log(`Server is running on  http://localhost:${PORT}`);
});