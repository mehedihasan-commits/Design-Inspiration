import { useState, useRef, useEffect, type KeyboardEvent } from 'react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  loading: boolean;
  currentQuery: string;
}

export default function SearchBar({ onSearch, loading, currentQuery }: SearchBarProps) {
  const [inputValue, setInputValue] = useState(currentQuery);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputValue(currentQuery);
  }, [currentQuery]);

  useEffect(() => {
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSubmit = () => {
    if (inputValue.trim()) {
      onSearch(inputValue.trim());
    }
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  const handleClear = () => {
    setInputValue('');
    onSearch('');
    inputRef.current?.focus();
  };

  return (
    <div className="relative inline-flex items-center">
      <div className="relative flex items-center gap-2 border-b transition-all duration-300"
        style={{
          borderColor: isFocused
            ? 'oklch(var(--primary-500) / 0.5)'
            : 'oklch(var(--background-300) / 0.5)',
          width: isFocused ? '280px' : '180px',
        }}
      >
        <div className="w-4 h-4 flex items-center justify-center shrink-0">
          {loading ? (
            <i className="ri-loader-4-line text-primary-500 animate-spin text-sm" />
          ) : (
            <i className="ri-search-line text-foreground-500 text-sm" />
          )}
        </div>
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyPress}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="Search projects..."
          className="flex-1 bg-transparent border-none outline-none text-foreground-800 placeholder:text-foreground-500 text-sm py-1.5 font-sans"
          autoComplete="off"
          spellCheck={false}
        />
        {inputValue && (
          <button
            onClick={handleClear}
            className="w-5 h-5 flex items-center justify-center shrink-0 rounded-full hover:bg-background-300/50 transition-colors duration-200 cursor-pointer"
            aria-label="Clear search"
          >
            <i className="ri-close-line text-foreground-500 text-xs" />
          </button>
        )}
      </div>
    </div>
  );
}