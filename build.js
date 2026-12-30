const fs = require('fs');
const SBDL = require('@turbowarp/sbdl');
const Packager = require('@turbowarp/packager');
const ID = '1323659127';

(async () => {
  const project = await SBDL.downloadProjectFromID(ID);
  const packager = new Packager.Packager();
  packager.project = await Packager.loadProject(project.arrayBuffer);
  packager.options.projectId = ID;
  packager.options.cloudVariables.mode = 'ws';
  packager.options.cloudVariables.cloudHost = 'wss://clouddata.turbowarp.org'; // 自作サーバーなら変更
  const result = await packager.package();
  fs.mkdirSync('public', { recursive: true });
  fs.writeFileSync('public/index.html', result.data);
})().catch((e) => { console.error(e); process.exit(1); });
