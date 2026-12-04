export default function InstructionsCard({ steps = [] }) {
  return (
    <section className="px-4 py-5 lg:p-7 lg:bg-white lg:rounded-2xl lg:shadow-[0_2px_8px_rgba(0,0,0,0.04)] flex flex-col gap-4 lg:gap-6">
      <h2 className="font-heading font-bold text-[22px] lg:text-2xl text-[#252525]">Instructions</h2>

      <ol className="flex flex-col gap-4 lg:gap-6">
        {steps.map((step, index) => (
          <li key={step.order || index} className="flex gap-3 lg:gap-4">
            <span className="w-7 h-7 lg:w-9 lg:h-9 shrink-0 rounded-full bg-[#A94F36] text-white text-xs lg:text-sm font-bold flex items-center justify-center">
              {step.order || index + 1}
            </span>
            <div className="flex-1 min-w-0 flex flex-col gap-3">
              <p className="text-sm leading-[1.6] lg:leading-[1.7] text-[#252525] whitespace-pre-line lg:pt-1.5">
                {step.content}
              </p>
              {step.image && (
                <img
                  src={step.image}
                  alt={`Step ${step.order || index + 1}`}
                  loading="lazy"
                  className="w-full max-w-md h-44 lg:h-56 rounded-[10px] object-cover"
                />
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
