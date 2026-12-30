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
  packager.options.cloudVariables.cloudHost = 'wss://clouddata.turbowarp.org';

  packager.options.autoplay = true;

  packager.options.custom.js = `
    let name;
    try { name = localStorage.getItem('shobon-username'); } catch (e) {}
    if (!name) {
      name = 'player' + String(Math.floor(Math.random() * 10000000)).padStart(7, '0');
      try { localStorage.setItem('shobon-username', name); } catch (e) {}
    }
    window.scaffolding.setUsername(name);
  `;

  const result = await packager.package();
  fs.mkdirSync('public', { recursive: true });
  fs.writeFileSync('public/index.html', result.data);
})().catch((e) => { console.error(e); process.exit(1); });
