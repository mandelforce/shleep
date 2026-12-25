import { createRoot } from 'react-dom/client';
import { bundled } from './engine/content/bundled';
import { createEngine, LocalStorageSaveStore, validateContent, formatReport, type SaveFile } from './engine';
import { EngineProvider } from './presentation/EngineContext';
import { App } from './presentation/App';
import { ValidationScreen } from './presentation/ValidationScreen';
import './presentation/styles.css';

const GAME_ID = 'shleep';
const root = createRoot(document.getElementById('root')!);
const dev = import.meta.env.DEV || new URLSearchParams(location.search).has('dev');

const report = validateContent(bundled.content, bundled.sources);
if (report.warnings.length || report.errors.length) console.info(formatReport(report));

if (!report.ok) {
  root.render(<ValidationScreen report={report} />);
} else {
  const saves = new LocalStorageSaveStore(GAME_ID);
  let save: SaveFile | null = null;
  try {
    save = saves.load('auto');
  } catch (e) {
    console.warn('Could not load the save, starting fresh:', (e as Error).message);
  }
  const engine = createEngine(bundled.content, { save, saveStore: saves, compiledInk: report.compiledInk, onWarning: (m) => console.warn(m) });
  const reset = () => {
    saves.delete('auto');
    location.reload();
  };
  if (dev) Object.assign(window, { shleep: engine });
  root.render(
    <EngineProvider engine={engine}>
      <App dev={dev} onReset={reset} />
    </EngineProvider>,
  );
}
