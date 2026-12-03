export const DIFFICULTY_LABELS = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export function getPostId(post) {
  return post._id || post.id;
}

export function getPostLink(post) {
  const prefix = post.type === 'story' ? '/story' : '/recipe';
  return `${prefix}/${getPostId(post)}`;
}

export function getTotalTime(post) {
  if (typeof post.totalTime === 'number') return post.totalTime;
  return (Number(post.prepTime) || 0) + (Number(post.cookTime) || 0);
}

export function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return '';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} hr ${rest} min` : `${hours} hr`;
}

export function formatRating(post) {
  if (!post.ratingCount) return '';
  return Number(post.ratingAvg || 0).toFixed(1);
}

export function formatPostDate(date, month = 'short') {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', {
    month,
    day: 'numeric',
    year: 'numeric',
  });
}

export function estimateReadingTime(text = '') {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (!words) return '';
  return `${Math.max(1, Math.round(words / 200))} min read`;
}

const IMAGE_BLOCK = /^!\[([^\]]*)\]\(((?:https?:\/\/|\/)[^\s)]+)\)$/;

export function parseStoryContent(content = '') {
  return content
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const image = block.match(IMAGE_BLOCK);
      if (image) return { type: 'image', caption: image[1].trim(), src: image[2] };
      return { type: 'paragraph', text: block };
    });
}
