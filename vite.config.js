import { defineConfig } from 'vite';

// Jede fertige Version bekommt eine Kennung (Commit von GitHub oder die Uhrzeit beim Bauen).
// Sie steckt im Code (__BUILD__) und zusätzlich in version.json. Die App vergleicht beides,
// um zu merken, dass eine neue Version online ist (Knopf „Aktualisieren“, siehe src/update.js).
export default defineConfig(({ command }) => {
  const build = command === 'build'
    ? { id: (process.env.GITHUB_SHA || '').slice(0, 7) || Date.now().toString(36), time: new Date().toISOString() }
    : { id: 'dev', time: null };
  return {
    // base './': Alle Pfade sind relativ, damit das Spiel auch in einem Unterordner läuft
    // (GitHub Pages veröffentlicht unter https://NAME.github.io/kronental/).
    base: './',
    define: { __BUILD__: JSON.stringify(build) },
    plugins: [{
      name: 'version-file',
      apply: 'build',
      generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(build) }); },
    }],
  };
});
