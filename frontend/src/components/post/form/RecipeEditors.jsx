import { LuChevronDown, LuFlame, LuSignal, LuTimer, LuUsers } from 'react-icons/lu';
import { DIFFICULTY_OPTIONS, UNIT_OPTIONS, emptyIngredient, emptyStep } from '../../../utils/postForm';
import { AddButton, Field, FieldError, FormCard, NO_SPINNER, RemoveButton, inputClass } from './FormControls';

const MAX_ROWS = 50;

function SelectBox({ id, value, onChange, error, children, className = '', iconClass = '' }) {
  return (
    <div className={`relative ${className}`}>
      <select
        id={id}
        value={value}
        onChange={onChange}
        className={inputClass(error, `appearance-none pl-3 pr-8 py-2.5 ${value ? '' : 'text-[#9B9490]'}`)}
      >
        {children}
      </select>
      <LuChevronDown
        className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#9B9490] ${iconClass}`}
      />
    </div>
  );
}

export function IngredientsEditor({ items, onChange, error }) {
  const update = (key, field, value) =>
    onChange(items.map((item) => (item.key === key ? { ...item, [field]: value } : item)));

  return (
    <FormCard title="Ingredients" className="lg:p-7">
      <ul className="flex flex-col gap-3 lg:gap-5">
        {items.map((item, index) => (
          <li key={item.key} className="flex items-center gap-2 lg:gap-3">
            <input
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={item.quantity}
              onChange={(e) => {
                const v = e.target.value;
                if (v === '') { update(item.key, 'quantity', ''); return; }
                const n = parseFloat(v);
                if (!Number.isNaN(n) && n >= 0) update(item.key, 'quantity', n);
              }}
              placeholder="Qty"
              aria-label={`Ingredient ${index + 1} quantity`}
              className={inputClass(false, `w-16 lg:w-20 shrink-0 px-3 py-2 lg:py-2.5 ${NO_SPINNER}`)}
            />
            <SelectBox
              value={item.unit}
              onChange={(e) => update(item.key, 'unit', e.target.value)}
              className="w-20 lg:w-24 shrink-0"
            >
              {UNIT_OPTIONS.map((unit) => (
                <option key={unit || 'none'} value={unit}>
                  {unit || 'Unit'}
                </option>
              ))}
            </SelectBox>
            <input
              type="text"
              value={item.name}
              maxLength={100}
              onChange={(e) => update(item.key, 'name', e.target.value)}
              placeholder="Ingredient name"
              aria-label={`Ingredient ${index + 1} name`}
              className={inputClass(false, 'flex-1 min-w-0 px-3 py-2 lg:py-2.5')}
            />
            <RemoveButton
              label={`Remove ingredient ${index + 1}`}
              disabled={items.length === 1}
              onClick={() => onChange(items.filter((row) => row.key !== item.key))}
            />
          </li>
        ))}
      </ul>
      {error && <FieldError>{error}</FieldError>}
      <AddButton disabled={items.length >= MAX_ROWS} onClick={() => onChange([...items, emptyIngredient()])}>
        Add Ingredient
      </AddButton>
    </FormCard>
  );
}

export function StepsEditor({ steps, onChange, error }) {
  const update = (key, value) => onChange(steps.map((step) => (step.key === key ? { ...step, content: value } : step)));

  return (
    <FormCard title="Cooking Instructions" className="lg:p-7">
      <ol className="flex flex-col gap-3 lg:gap-5">
        {steps.map((step, index) => (
          <li key={step.key} className="flex items-start gap-2 lg:gap-3">
            <span className="w-6 h-6 lg:w-8 lg:h-8 shrink-0 rounded-full bg-[#A94F36] text-white text-[11px] lg:text-[13px] font-bold flex items-center justify-center">
              {index + 1}
            </span>
            <textarea
              value={step.content}
              maxLength={2000}
              rows={3}
              onChange={(e) => update(step.key, e.target.value)}
              placeholder={`Describe step ${index + 1}...`}
              aria-label={`Step ${index + 1}`}
              className={inputClass(false, 'flex-1 min-w-0 px-3 lg:px-4 py-2 lg:py-3 leading-[1.5] resize-y min-h-[60px] lg:min-h-[80px]')}
            />
            <RemoveButton
              label={`Remove step ${index + 1}`}
              disabled={steps.length === 1}
              className="mt-1 lg:mt-0"
              onClick={() => onChange(steps.filter((row) => row.key !== step.key))}
            />
          </li>
        ))}
      </ol>
      {error && <FieldError>{error}</FieldError>}
      <AddButton disabled={steps.length >= MAX_ROWS} onClick={() => onChange([...steps, emptyStep()])}>
        Add Step
      </AddButton>
    </FormCard>
  );
}

function NumberField({ id, label, icon: Icon, value, onChange, error, min, suffix, className }) {
  return (
    <Field label={label} htmlFor={id} error={error} className={className}>
      <div className="relative">
        <input
          id={id}
          type="number"
          min={min}
          step="1"
          inputMode="numeric"
          value={value}
          onChange={onChange}
          placeholder={suffix ? '15' : '4'}
          className={inputClass(error, `pl-3 ${suffix ? 'pr-10 lg:pr-16' : 'pr-3 lg:pr-9'} py-2.5 ${NO_SPINNER}`)}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2 text-[#9B9490]">
          {suffix && <span className="text-sm">{suffix}</span>}
          <Icon className="hidden lg:block w-4 h-4" />
        </span>
      </div>
    </Field>
  );
}

export function CookingDetails({ form, setField, errors }) {
  return (
    <FormCard title="Cooking Details" className="lg:p-6 lg:gap-4" titleClassName="hidden lg:block">
      <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 lg:gap-4">
        <Field label="Difficulty" htmlFor="difficulty" error={errors.difficulty} className="col-span-2 lg:col-span-1 lg:order-4">
          <div className="relative">
            <SelectBox
              id="difficulty"
              value={form.difficulty}
              error={errors.difficulty}
              onChange={(e) => setField('difficulty', e.target.value)}
              iconClass="lg:hidden"
            >
              <option value="">Select</option>
              {DIFFICULTY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </SelectBox>
            <LuSignal className="hidden lg:block pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9B9490]" />
          </div>
        </Field>
        <div className="col-span-2 lg:col-span-1 grid grid-cols-3 lg:grid-cols-1 gap-3 lg:gap-4">
          <NumberField
            id="prepTime"
            label="Prep Time"
            icon={LuTimer}
            min="0"
            suffix="min"
            value={form.prepTime}
            error={errors.prepTime}
            onChange={(e) => setField('prepTime', e.target.value)}
          />
          <NumberField
            id="cookTime"
            label="Cook Time"
            icon={LuFlame}
            min="0"
            suffix="min"
            value={form.cookTime}
            error={errors.cookTime}
            onChange={(e) => setField('cookTime', e.target.value)}
          />
          <NumberField
            id="servings"
            label="Servings"
            icon={LuUsers}
            min="1"
            value={form.servings}
            error={errors.servings}
            onChange={(e) => setField('servings', e.target.value)}
          />
        </div>
      </div>
    </FormCard>
  );
}
