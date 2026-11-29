import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';

async function bootstrap() {
  await connectDatabase();

  app.listen(env.port, () => {
    console.log(`[Server] RepoMind API running on http://localhost:${env.port}`);
  });
}

bootstrap();
