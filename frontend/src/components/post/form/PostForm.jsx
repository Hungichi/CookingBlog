import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LuChefHat, LuChevronDown, LuFileText, LuSave } from 'react-icons/lu';
import PhotoUploader from './PhotoUploader';
import StoryContentEditor from './StoryContentEditor';
import PostPreview from './PostPreview';
import TagInput from './TagInput';
import { CookingDetails, IngredientsEditor, StepsEditor } from './RecipeEditors';
import { Field, FormCard, inputClass } from './FormControls';
import { getCategories } from '../../../services/postService';
import { formToPayload, serverErrorsToForm, validateForm } from '../../../utils/postForm';

const TYPES = [
  { value: 'recipe', label: 'Recipe', icon: LuChefHat },
  { value: 'story', label: 'Food Story', icon: LuFileText },
];

function TypeTabs({ value, onChange, locked }) {
  const types = locked ? TYPES.filter((type) => type.value === value) : TYPES;
  return (
    <div role="tablist" aria-label="Post type" className={`grid ${locked ? 'grid-cols-1' : 'grid-cols-2'} lg:flex px-4 lg:px-0`}>
      {types.map(({ value: type, label, icon: Icon }) => {
        const active = value === type;
        return (
          <button
            key={type}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => !locked && onChange(type)}
            className={`flex items-center justify-center gap-1.5 lg:gap-2 py-2.5 lg:py-3.5 lg:px-7 rounded-t-[10px] lg:rounded-t-xl text-[13px] lg:text-sm transition-colors ${
              active
                ? 'bg-[#A94F36] text-white font-semibold'
                : 'bg-white text-[#6B6560] font-medium border border-[#E2DDD6] hover:text-[#A94F36]'
            }`}
          >
            <Icon className="hidden lg:block w-[18px] h-[18px]" />
            {label}
          </button>
        );
      })}
    </div>
  );
}

function ActionsCard({ type, submitting, onSubmit, onPreview }) {
  const noun = type === 'story' ? 'Story' : 'Recipe';
  return (
    <FormCard title="Publish" className="lg:p-6 lg:gap-3" titleClassName="hidden lg:block">
      <button
        type="button"
        disabled={!!submitting}
        onClick={() => onSubmit('published')}
        className="w-full py-3 rounded-[10px] bg-[#A94F36] text-white text-sm font-semibold hover:bg-[#8F4029] disabled:opacity-60 transition-colors"
      >
        {submitting === 'published' ? 'Publishing...' : `Publish ${noun}`}
      </button>
      <button
        type="button"
        onClick={onPreview}
        className="w-full py-3 rounded-[10px] border border-[#344B3B] text-[#344B3B] text-sm font-semibold hover:bg-[#344B3B]/5 transition-colors"
      >
        Preview
      </button>
      <button
        type="button"
        disabled={!!submitting}
        onClick={() => onSubmit('draft')}
        className="w-full py-3 rounded-[10px] border border-[#E2DDD6] text-[#6B6560] text-sm font-medium hover:border-[#6B6560] disabled:opacity-60 transition-colors"
      >
        {submitting === 'draft' ? 'Saving...' : 'Save as Draft'}
      </button>
    </FormCard>
  );
}

export default function PostForm({
  initialForm,
  onSubmit,
  lockType = false,
  header,
  renderActions,
  sidebarExtra,
  footer,
  autoSaveKey,
}) {
  const [form, setForm] = useState(() => {
    if (autoSaveKey) {
      try {
        const saved = localStorage.getItem(autoSaveKey);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.title !== undefined) return parsed;
        }
      } catch { /* ignore corrupt data */ }
    }
    return initialForm;
  });
  const [errors, setErrors] = useState({});
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState(false);
  const [submitting, setSubmitting] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState('');
  const autoSaveTimer = useRef(null);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => setCategoryError(true));
  }, []);

  useEffect(() => {
    if (!autoSaveKey || !dirty) return undefined;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      try {
        const toSave = { ...form, images: [] };
        localStorage.setItem(autoSaveKey, JSON.stringify(toSave));
        setAutoSaveStatus('Draft auto-saved');
        setTimeout(() => setAutoSaveStatus(''), 2000);
      } catch { /* storage full */ }
    }, 3000);
    return () => clearTimeout(autoSaveTimer.current);
  }, [form, dirty, autoSaveKey]);

  useEffect(() => {
    if (!dirty || submitting) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, submitting]);

  const setField = useCallback((field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] || prev.form ? { ...prev, [field]: undefined, form: undefined } : prev));
    setDirty(true);
  }, []);

  const reset = useCallback(() => {
    setForm(initialForm);
    setErrors({});
    setDirty(false);
    if (autoSaveKey) localStorage.removeItem(autoSaveKey);
  }, [initialForm, autoSaveKey]);

  const isStory = form.type === 'story';
  const noun = isStory ? 'story' : 'recipe';

  const previewPost = useMemo(() => {
    if (!previewing) return null;
    const payload = formToPayload(form, 'draft');
    const category = categories.find((c) => c._id === form.category);
    return {
      ...payload,
      category: category ? { _id: category._id, name: category.name } : undefined,
      author: { username: 'You' },
      createdAt: new Date().toISOString(),
      ratingAvg: 0,
      ratingCount: 0,
    };
  }, [previewing, form, categories]);

  const handleSubmit = async (status) => {
    const found = validateForm(form);
    if (Object.keys(found).length) {
      setErrors({ ...found, form: 'Please fix the highlighted fields.' });
      const first = document.querySelector('[aria-invalid="true"], [role="alert"]');
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSubmitting(status);
    setErrors({});
    try {
      await onSubmit(formToPayload(form, status), status);
      setDirty(false);
      if (autoSaveKey) localStorage.removeItem(autoSaveKey);
    } catch (err) {
      setErrors(serverErrorsToForm(err));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="bg-[#F7F2E8] font-['DM_Sans',sans-serif] pb-10 lg:pb-12">
      <div className="max-w-[1440px] mx-auto">
        <header className="px-4 lg:px-12 pt-5 pb-4 lg:pt-8 lg:pb-8 flex flex-col gap-1 lg:gap-2">
          {header}
          {autoSaveStatus && (
            <p className="flex items-center gap-1.5 text-xs text-green-600">
              <LuSave className="w-3.5 h-3.5" /> {autoSaveStatus}
            </p>
          )}
        </header>

        <div className="lg:px-12">
          <TypeTabs value={form.type} onChange={(type) => setField('type', type)} locked={lockType} />
        </div>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit('published');
          }}
          className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-4 lg:gap-8 px-4 pt-4 lg:pt-0 lg:px-12"
        >
          {errors.form && (
            <div role="alert" className="lg:col-span-2 lg:mt-6 rounded-[10px] border border-[#C0392B]/30 bg-[#FDF0EE] px-4 py-3 text-sm text-[#C0392B]">
              {errors.form}
            </div>
          )}

          <div className="contents lg:flex lg:flex-col lg:gap-6 lg:min-w-0">
            <FormCard
              title="Basic Information"
              className="order-1 lg:order-none lg:p-7 lg:rounded-tl-none"
              titleClassName="hidden lg:block"
            >
              <Field label={isStory ? 'Story Title *' : 'Recipe Title *'} htmlFor="title" error={errors.title}>
                <input
                  id="title"
                  type="text"
                  value={form.title}
                  maxLength={150}
                  aria-invalid={!!errors.title}
                  onChange={(e) => setField('title', e.target.value)}
                  placeholder={isStory ? "e.g. A Weekend at the Local Farmer's Market" : 'e.g. Homemade Pasta Carbonara'}
                  className={inputClass(errors.title, 'px-3.5 lg:px-4 py-2.5 lg:py-3')}
                />
              </Field>

              <Field label="Description *" htmlFor="description" error={errors.description}>
                <textarea
                  id="description"
                  value={form.description}
                  maxLength={500}
                  rows={3}
                  aria-invalid={!!errors.description}
                  onChange={(e) => setField('description', e.target.value)}
                  placeholder={`Briefly describe your ${noun}...`}
                  className={inputClass(errors.description, 'px-3.5 lg:px-4 py-2.5 lg:py-3 min-h-[80px] lg:min-h-[100px] resize-y')}
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4">
                <Field
                  label="Category *"
                  htmlFor="category"
                  error={errors.category || (categoryError ? 'Could not load categories' : '')}
                >
                  <div className="relative">
                    <select
                      id="category"
                      value={form.category}
                      aria-invalid={!!errors.category}
                      onChange={(e) => setField('category', e.target.value)}
                      className={inputClass(
                        errors.category,
                        `appearance-none pl-3.5 lg:pl-4 pr-10 py-2.5 lg:py-3 ${form.category ? '' : 'text-[#9B9490]'}`
                      )}
                    >
                      <option value="">Select category</option>
                      {categories.map((category) => (
                        <option key={category._id} value={category._id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                    <LuChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9B9490]" />
                  </div>
                </Field>

                <Field label="Tags" htmlFor="tags" error={errors.tags}>
                  <TagInput id="tags" tags={form.tags} error={errors.tags} onChange={(tags) => setField('tags', tags)} />
                </Field>
              </div>

              <PhotoUploader images={form.images} error={errors.images} onChange={(images) => setField('images', images)} />
            </FormCard>

            {isStory ? (
              <div className="order-3 lg:order-none">
                <StoryContentEditor value={form.content} error={errors.content} onChange={(value) => setField('content', value)} />
              </div>
            ) : (
              <>
                <div className="order-3 lg:order-none">
                  <IngredientsEditor
                    items={form.ingredients}
                    error={errors.ingredients}
                    onChange={(items) => setField('ingredients', items)}
                  />
                </div>
                <div className="order-4 lg:order-none">
                  <StepsEditor steps={form.steps} error={errors.steps} onChange={(steps) => setField('steps', steps)} />
                </div>
              </>
            )}
          </div>

          <aside className="contents lg:flex lg:flex-col lg:gap-6 lg:sticky lg:top-24 lg:self-start">
            {!isStory && (
              <div className="order-2 lg:order-none">
                <CookingDetails form={form} setField={setField} errors={errors} />
              </div>
            )}
            <div className="order-5 lg:order-none pt-2 lg:pt-0">
              {renderActions ? (
                renderActions({ type: form.type, submitting, dirty, submit: handleSubmit, reset })
              ) : (
                <ActionsCard
                  type={form.type}
                  submitting={submitting}
                  onSubmit={handleSubmit}
                  onPreview={() => setPreviewing(true)}
                />
              )}
            </div>
            {sidebarExtra}
          </aside>
          {footer && <div className="order-6 lg:hidden">{footer}</div>}
        </form>
      </div>

      {previewPost && <PostPreview post={previewPost} onClose={() => setPreviewing(false)} />}
    </div>
  );
}
