type SegmentedFilterProps<T extends string> = {
  /** Null means the filter is off. */
  value: T | null;
  options: { value: T | null; label: string; title?: string }[];
  onChange: (value: T | null) => void;
};

/** Pick one of a few short options in the filter rail. */
export function SegmentedFilter<T extends string>({ value, options, onChange }: SegmentedFilterProps<T>) {
  return (
    <div className="my-1 ml-2 flex rounded-full bg-fill p-0.5">
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          title={option.title}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className="h-8 flex-auto rounded-full px-1.5 text-xs font-medium text-muted -outline-offset-2 transition-colors duration-200 hover:text-foreground aria-pressed:bg-raised aria-pressed:text-foreground aria-pressed:shadow-sm"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
