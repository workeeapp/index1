interface ParamHintProps {
  id: string;
  label: string;
  text: string;
}

interface ParamExamplesProps {
  id: string;
  label: string;
  examples: [string, string];
}

export function ParamHint({ id, label, text }: ParamHintProps) {
  return (
    <span className="param-hint">
      <button
        type="button"
        className="param-hint__button"
        aria-label={`More information about ${label}`}
        aria-describedby={id}
      >
        ?
      </button>
      <span id={id} role="tooltip" className="param-hint__tooltip">
        {text}
      </span>
    </span>
  );
}

export function ParamExamples({ id, label, examples }: ParamExamplesProps) {
  return (
    <span className="param-hint">
      <button
        type="button"
        className="param-hint__button"
        aria-label={`Example values for ${label}`}
        aria-describedby={id}
      >
        @
      </button>
      <span id={id} role="tooltip" className="param-hint__tooltip">
        <strong className="param-hint__tooltip-title">Examples</strong>
        <span>1. {examples[0]}</span>
        <span>2. {examples[1]}</span>
      </span>
    </span>
  );
}
