import express from 'express';
import { serverConfig } from './config/index.js';
import apiRoutes from './routes/index.js';

const app = express();

const {PORT} = serverConfig;


app.use('/api', apiRoutes);

app.listen(PORT, () => {
    console.log(`Server is running on  http://localhost:${PORT}`);
});