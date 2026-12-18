import 'dotenv/config';
import express from 'express';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createDatabase } from './database.js';

const currentDirectory = fileURLToPath(new URL('.', import.meta.url));
const projectDirectory = resolve(currentDirectory, '..');
const database = createDatabase();
const app = createApp({ db: database });

if (process.env.NODE_ENV === 'production') {
  const clientDirectory = resolve(projectDirectory, 'dist');
  app.use(express.static(clientDirectory, { index: false, maxAge: '1h' }));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(resolve(clientDirectory, 'index.html')));
}

const port = Number(process.env.PORT || 3001);
const server = app.listen(port, '0.0.0.0', () => {
  console.log(`API da barbearia disponível na porta ${port}`);
});

function closeGracefully() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}

process.on('SIGINT', closeGracefully);
process.on('SIGTERM', closeGracefully);
