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

export function getEditLink(post) {
  return `/edit/${getPostId(post)}`;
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

export function formatShortDuration(minutes) {
  if (!minutes || minutes <= 0) return '0m';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export function scaleQuantity(quantity, baseServings, servings) {
  if (typeof quantity !== 'number') return null;
  if (!baseServings || baseServings === servings) return quantity;
  return (quantity * servings) / baseServings;
}

export function formatQuantity(quantity, unit = '') {
  const cleanUnit = unit.trim();
  if (quantity === null || quantity === undefined) return cleanUnit;
  const value = Number.isInteger(quantity) ? quantity : Number(quantity.toFixed(2));
  if (!cleanUnit) return String(value);
  return cleanUnit.length <= 2 ? `${value}${cleanUnit}` : `${value} ${cleanUnit}`;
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

export function formatDateTime(date) {
  if (!date) return '';
  const value = new Date(date);
  const day = value.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const time = value.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${day} at ${time}`;
}

const RELATIVE_UNITS = [
  ['year', 365 * 24 * 60],
  ['month', 30 * 24 * 60],
  ['week', 7 * 24 * 60],
  ['day', 24 * 60],
  ['hour', 60],
  ['minute', 1],
];

export function formatRelativeTime(date, now = Date.now()) {
  if (!date) return '';
  const minutes = Math.floor((now - new Date(date).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  const [unit, size] = RELATIVE_UNITS.find(([, length]) => minutes >= length);
  const count = Math.floor(minutes / size);
  return `${count} ${unit}${count > 1 ? 's' : ''} ago`;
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
