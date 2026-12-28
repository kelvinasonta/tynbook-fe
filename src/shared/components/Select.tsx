import { useId } from 'react';
import { INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Select({ label, hint, error, id, className = '', children, ...props }: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div>
      {label && (
        <label htmlFor={selectId} className={LABEL_CLASS}>
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`${INPUT_CLASS} ${error ? 'border-rose-400 focus:border-rose-500' : ''} ${className}`.trim()}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p className="mt-1 text-xs text-rose-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-[#667085]">{hint}</p>
      ) : null}
    </div>
  );
}
