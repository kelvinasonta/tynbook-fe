import { Search } from 'lucide-react';
import { INPUT_CLASS } from '@shared/components/uiStyles';

export interface FilterTabOption<T extends string> {
  value: T;
  label: string;
}

interface FilterTabsProps<T extends string> {
  options: Array<FilterTabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function FilterTabs<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: FilterTabsProps<T>) {
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`.trim()}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
              active
                ? 'bg-[#0F1F17] text-white'
                : 'border border-[#E5EAE7] bg-white text-[#52635A] hover:bg-[#F8FAF9]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel?: string;
  id?: string;
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  id,
  className = 'w-full sm:w-64',
}: SearchInputProps) {
  return (
    <search className={`relative ${className}`.trim()}>
      <Search className="pointer-events-none absolute top-3 left-3 h-3.5 w-3.5 text-[#98A2B3]" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className={`${INPUT_CLASS} pl-9`}
      />
    </search>
  );
}
