import type { ValidationReport } from '../engine';

export function ValidationScreen({ report }: { report: ValidationReport }) {
  return (
    <div className="validation">
      <h1>Content has {report.errors.length} error{report.errors.length === 1 ? '' : 's'}</h1>
      <p>Fix these in the content files and save; the page reloads by itself.</p>
      <ul>
        {report.errors.map((e, i) => <li key={i}><b>{e.where}</b>: {e.message}</li>)}
      </ul>
      {report.warnings.length > 0 && (
        <>
          <h2>Warnings</h2>
          <ul className="quiet">{report.warnings.map((e, i) => <li key={i}><b>{e.where}</b>: {e.message}</li>)}</ul>
        </>
      )}
    </div>
  );
}
