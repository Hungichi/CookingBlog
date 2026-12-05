import { useState } from 'react';
import { LuX } from 'react-icons/lu';
import { MAX_TAGS, MAX_TAG_LENGTH, normalizeTags } from '../../../utils/postForm';
import { inputClass } from './FormControls';

export default function TagInput({ id, tags, onChange, error }) {
  const [draft, setDraft] = useState('');
  const full = tags.length >= MAX_TAGS;

  const commit = (parts) => {
    const next = normalizeTags([...tags, ...parts]);
    if (next.length !== tags.length) onChange(next);
  };

  const handleChange = (e) => {
    const value = e.target.value;
    if (!value.includes(',')) {
      setDraft(value);
      return;
    }
    const parts = value.split(',');
    setDraft(parts.pop());
    commit(parts);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit([draft]);
      setDraft('');
    } else if (e.key === 'Backspace' && !draft && tags.length) {
      onChange(tags.slice(0, -1));
    }
  };

  const handleBlur = () => {
    if (!draft.trim()) return;
    commit([draft]);
    setDraft('');
  };

  return (
    <div
      onClick={(e) => e.currentTarget.querySelector('input')?.focus()}
      className={inputClass(
        error,
        'flex flex-wrap items-center gap-1.5 px-3 lg:px-4 py-2 min-h-[42px] lg:min-h-[46px] cursor-text focus-within:ring-2 focus-within:ring-[#A94F36]/20 focus-within:border-[#A94F36]'
      )}
    >
      {tags.map((tag) => (
        <span
          key={tag}
          className="flex items-center gap-1 pl-2.5 pr-1.5 py-[3px] rounded-full bg-[#F0DDD8] text-[#A94F36] text-[11px] font-medium"
        >
          {tag}
          <button
            type="button"
            aria-label={`Remove tag ${tag}`}
            onClick={(e) => {
              e.stopPropagation();
              onChange(tags.filter((item) => item !== tag));
            }}
            className="rounded-full hover:bg-[#A94F36]/10"
          >
            <LuX className="w-2.5 h-2.5" />
          </button>
        </span>
      ))}
      <input
        id={id}
        type="text"
        value={draft}
        disabled={full}
        maxLength={MAX_TAG_LENGTH}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={full ? '' : tags.length ? 'Add tag' : 'Add tags (comma separated)'}
        aria-describedby={`${id}-hint`}
        className="flex-1 min-w-[96px] bg-transparent text-sm text-[#252525] placeholder:text-[#9B9490] outline-none disabled:hidden"
      />
      <span id={`${id}-hint`} className="sr-only">
        Press Enter or comma to add a tag. Up to {MAX_TAGS} tags.
      </span>
    </div>
  );
}
