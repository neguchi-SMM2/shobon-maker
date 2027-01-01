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
    if (!name || !name.startsWith('mir_player')) {
      name = 'mir_player' + String(Math.floor(Math.random() * 10000000)).padStart(7, '0');
      try { localStorage.setItem('shobon-username', name); } catch (e) {}
    }
    window.scaffolding.setUsername(name);
  `;

  packager.options.custom.js += `
    {
      const vm = window.scaffolding.vm;
      const KEY = 'shobon-save';
      const SALT = 'change-this-text-8fK2qLx9';

      const sign = (text) => {
        let h = 2166136261;
        for (const c of SALT + text + SALT) h = Math.imul(h ^ c.codePointAt(0), 16777619);
        return (h >>> 0).toString(16);
      };
      const write = (obj) => {
        const text = btoa(encodeURIComponent(JSON.stringify(obj)));
        last = text + '.' + sign(text);
        localStorage.setItem(KEY, last);
      };
      const read = () => {
        const raw = localStorage.getItem(KEY);
        if (raw === null) return {};
        const [text, signature] = raw.split('.');
        if (sign(text) !== signature) return null;
        return JSON.parse(decodeURIComponent(atob(text)));
      };

      let last = localStorage.getItem(KEY);
      const guard = () => {
        const now = localStorage.getItem(KEY);
        if (now === last) return;
        const [text, signature] = (now || '').split('.');
        if (now && sign(text) === signature) last = now;
        else if (last === null) localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, last);
      };

      setInterval(() => {
        try { guard(); } catch (e) {}
        const stage = vm.runtime.getTargetForStage();
        if (!stage) return;
        const request = stage.lookupVariableByNameAndType('local request', '');
        const response = stage.lookupVariableByNameAndType('local response', '');
        const data = stage.lookupVariableByNameAndType('local data', 'list');
        const keys = stage.lookupVariableByNameAndType('local data text', 'list');
        if (!request || !response || !data || !keys || request.value === '') return;

        try {
          const body = JSON.parse(request.value);
          if (body.requestType === 'SAVE' && response.value !== '') return;
          const saved = read();
          if (body.requestType === 'GET' && saved) {
            keys.value = Object.keys(saved);
            data.value = Object.values(saved);
            keys._monitorUpToDate = false;
            data._monitorUpToDate = false;
            response.value = 'get_successful';
          } else if (body.requestType === 'SAVE') {
            const next = saved || {};
            for (const key of Object.keys(body)) {
              if (key === 'requestType') continue;
              const value = body[key];
              next[key] = typeof value === 'object' ? JSON.stringify(value) : value;
            }
            write(next);
            response.value = 'save_successful';
          } else {
            response.value = 'failure';
          }
        } catch (e) {
          console.error(e);
          response.value = 'failure';
        }
        request.value = '';
      }, 50);
    }
  `;

  packager.options.appearance.background = '#1e3a5f';
  packager.options.appearance.foreground = '#ffffff';
  packager.options.appearance.accent = '#ffffff';
  packager.options.loadingScreen.image = new Packager.Image('image/png', fs.readFileSync('logo.png'));
  packager.options.loadingScreen.text = 'しょぼんめーかーをよみこみ中...';
  packager.options.custom.css = `
    .loading-image { order: 1; }
    .loading-image img { max-width: 90vw; height: auto; }
    .loading-text { order: 2; font-size: 18px; margin: 0 0 16px; }
    .progress-bar-outer { order: 3; }
  `;

  const result = await packager.package();
  fs.mkdirSync('public', { recursive: true });
  fs.writeFileSync('public/index.html', result.data);
})().catch((e) => { console.error(e); process.exit(1); });
