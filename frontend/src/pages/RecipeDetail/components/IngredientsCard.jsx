import { useState } from 'react';
import { LuCheck, LuMinus, LuPlus } from 'react-icons/lu';
import { formatQuantity, scaleQuantity } from '../../../utils/post';

const MAX_SERVINGS = 99;

function StepperButton({ icon: Icon, onClick, disabled, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="w-8 h-8 rounded-full border border-[#E2DDD6] flex items-center justify-center text-[#6B6560] hover:border-[#A94F36] hover:text-[#A94F36] disabled:opacity-40 disabled:pointer-events-none transition-colors"
    >
      <Icon size={14} />
    </button>
  );
}

export default function IngredientsCard({ ingredients = [], baseServings = 1 }) {
  const [servings, setServings] = useState(baseServings || 1);
  const [checked, setChecked] = useState(() => new Set());

  const toggle = (index) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <section className="px-4 py-5 lg:p-7 lg:bg-white lg:rounded-2xl lg:shadow-[0_2px_8px_rgba(0,0,0,0.04)] flex flex-col gap-3 lg:gap-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-heading font-bold text-[22px] lg:text-2xl text-[#252525]">Ingredients</h2>
        <div className="flex items-center gap-2">
          <StepperButton
            icon={LuMinus}
            label="Decrease servings"
            disabled={servings <= 1}
            onClick={() => setServings((s) => Math.max(1, s - 1))}
          />
          <span className="text-sm font-semibold text-[#252525] min-w-[71px] text-center">
            {servings} {servings === 1 ? 'serving' : 'servings'}
          </span>
          <StepperButton
            icon={LuPlus}
            label="Increase servings"
            disabled={servings >= MAX_SERVINGS}
            onClick={() => setServings((s) => Math.min(MAX_SERVINGS, s + 1))}
          />
        </div>
      </div>

      <ul className="flex flex-col gap-0 lg:gap-5">
        {ingredients.map((item, index) => {
          const isChecked = checked.has(index);
          const qty = formatQuantity(scaleQuantity(item.quantity, baseServings, servings), item.unit);
          return (
            <li
              key={`${item.name}-${index}`}
              className="py-2 lg:py-0 lg:pb-3 lg:border-b lg:border-[#EDE8E1] lg:last:border-0 lg:last:pb-0"
            >
              <label className="flex items-center gap-2.5 lg:gap-3 cursor-pointer select-none">
                <input type="checkbox" className="sr-only peer" checked={isChecked} onChange={() => toggle(index)} />
                <span
                  className={`w-[18px] h-[18px] lg:w-[22px] lg:h-[22px] shrink-0 rounded-[5px] lg:rounded-md border-[1.5px] flex items-center justify-center peer-focus-visible:ring-2 peer-focus-visible:ring-[#A94F36]/40 transition-colors ${
                    isChecked ? 'bg-[#A94F36] border-[#A94F36] text-white' : 'border-[#E2DDD6] text-transparent'
                  }`}
                >
                  <LuCheck size={14} strokeWidth={3} />
                </span>
                <span className={`flex items-baseline gap-1 lg:gap-3 text-sm ${isChecked ? 'line-through opacity-60' : ''}`}>
                  {qty && <span className="lg:w-20 lg:shrink-0 lg:font-semibold lg:text-[#A94F36] text-[#252525]">{qty}</span>}
                  <span className="text-[#252525]">{item.name}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
