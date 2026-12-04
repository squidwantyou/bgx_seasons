const path = require('node:path');
const { createRequire } = require('node:module');
const { pathToFileURL } = require('node:url');

(async () => {
  const host = path.resolve(process.argv[2]);
  const plugin = path.resolve(__dirname, '..');
  const requireWeb = createRequire(path.join(host, 'apps/web/package.json'));
  const { createServer } = await import(pathToFileURL(requireWeb.resolve('vite')).href);
  const server = await createServer({
    root: path.join(host, 'apps/web'),
    configFile: path.join(host, 'apps/web/vite.config.ts'),
    server: { host: '127.0.0.1', port: Number(process.argv[3]), strictPort: true,
      fs: { allow: [host, plugin] } },
  });
  await server.listen();
})().catch((error) => { console.error(error); process.exitCode = 1; });
