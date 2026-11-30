import { createApp } from './app.js';
import { config } from './config/env.js';
import { getStore } from './services/storage/index.js';

async function bootstrap() {
  const store = await getStore();
  const app = createApp();

  app.listen(config.port, () => {
    console.log(
      `[SikshaVoice AI API] listening on http://localhost:${config.port} | storage=${store.driverName} | gemini=${config.geminiApiKey ? config.geminiModel : 'unconfigured'}`,
    );
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start SikshaVoice AI backend:', error);
  process.exit(1);
});
