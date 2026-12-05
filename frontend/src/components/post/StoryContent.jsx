function StoryBlock({ block }) {
  if (block.type === 'image') {
    return (
      <figure className="flex flex-col gap-4 lg:gap-6 my-0">
        <img
          src={block.src}
          alt={block.caption || ''}
          loading="lazy"
          className="w-full h-[220px] lg:h-[400px] object-cover rounded-[10px] lg:rounded-2xl"
        />
        {block.caption && (
          <figcaption className="text-xs lg:text-[13px] italic text-center text-[#9B9490]">{block.caption}</figcaption>
        )}
      </figure>
    );
  }

  return (
    <p className="text-[15px] lg:text-base leading-[1.75] lg:leading-[1.8] text-[#252525] whitespace-pre-line">
      {block.text}
    </p>
  );
}

export default function StoryContent({ blocks }) {
  return blocks.map((block, index) => <StoryBlock key={index} block={block} />);
}
