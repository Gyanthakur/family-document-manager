import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Palette } from 'lucide-react';
import { THEMES, useTheme } from '../../context/ThemeContext';

export default function ThemeToggle() {
  const { theme, changeTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = event => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = event => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <div className="theme-picker" ref={rootRef}>
      <button
        className="theme-toggle"
        type="button"
        onClick={() => setOpen(current => !current)}
        aria-label="Choose appearance theme"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <Palette size={18} />
        <span>{THEMES.find(option => option.value === theme)?.label || 'Theme'}</span>
        <ChevronDown className="theme-chevron" size={15} />
      </button>
      {open && (
        <div className="theme-menu" role="listbox" aria-label="Appearance themes">
          {THEMES.map(option => (
            <button
              className={`theme-option${theme === option.value ? ' selected' : ''}`}
              key={option.value}
              type="button"
              role="option"
              aria-selected={theme === option.value}
              onClick={() => {
                changeTheme(option.value);
                setOpen(false);
              }}
            >
              <span className={`theme-swatch ${option.value}`} />
              <span>{option.label}</span>
              {theme === option.value && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
