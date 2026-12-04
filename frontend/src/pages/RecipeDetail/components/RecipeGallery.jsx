import { useState } from 'react';

export default function RecipeGallery({ images, title }) {
  const [active, setActive] = useState(0);
  const current = images[active] || images[0];

  return (
    <div className="flex flex-col gap-2">
      <div className="h-[280px] sm:h-[360px] lg:h-[440px] overflow-hidden lg:rounded-2xl bg-[#F0EBE3]">
        {current && <img src={current} alt={title} className="w-full h-full object-cover" />}
      </div>

      {images.length > 1 && (
        <div className="hidden lg:grid grid-cols-4 gap-2">
          {images.slice(0, 4).map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              className={`h-20 rounded-[10px] overflow-hidden transition-opacity ${
                i === active ? 'ring-2 ring-[#A94F36] ring-offset-2 ring-offset-[#F7F2E8]' : 'opacity-80 hover:opacity-100'
              }`}
            >
              <img src={src} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
