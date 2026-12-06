export const UNIT_OPTIONS = ['', 'g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'pcs', 'slice', 'clove', 'pinch', 'to taste'];
export const DIFFICULTY_OPTIONS = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];
export const MAX_PHOTOS = 10;
export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 30;

let uid = 0;
const nextKey = () => `k${Date.now().toString(36)}${(uid += 1)}`;

export const emptyIngredient = () => ({ key: nextKey(), quantity: '', unit: '', name: '' });
export const emptyStep = () => ({ key: nextKey(), content: '', image: '' });

export function createEmptyForm(type = 'recipe') {
  return {
    type,
    title: '',
    description: '',
    category: '',
    tags: [],
    images: [],
    content: '',
    prepTime: '',
    cookTime: '',
    servings: '',
    difficulty: '',
    ingredients: [emptyIngredient(), emptyIngredient(), emptyIngredient()],
    steps: [emptyStep(), emptyStep(), emptyStep()],
  };
}

export function postToForm(post) {
  const form = createEmptyForm(post.type);
  const images = [...new Set([post.coverImage, ...(post.images || [])].filter(Boolean))];
  return {
    ...form,
    title: post.title || '',
    description: post.description || '',
    category: post.category?._id || post.category || '',
    tags: normalizeTags(post.tags || []),
    images,
    content: post.content || '',
    prepTime: post.prepTime ?? '',
    cookTime: post.cookTime ?? '',
    servings: post.servings ?? '',
    difficulty: post.difficulty || '',
    ingredients: post.ingredients?.length
      ? post.ingredients.map((item) => ({
          key: nextKey(),
          quantity: item.quantity ?? '',
          unit: item.unit || '',
          name: item.name || '',
        }))
      : form.ingredients,
    steps: post.steps?.length
      ? post.steps.map((step) => ({ key: nextKey(), content: step.content || '', image: step.image || '' }))
      : form.steps,
  };
}

const toNumber = (value) => {
  if (value === '' || value === null || value === undefined) return undefined;
  const n = Number(value);
  return Number.isNaN(n) ? undefined : n;
};

export function normalizeTags(list) {
  const tags = list.map((tag) => tag.trim().toLowerCase().slice(0, MAX_TAG_LENGTH)).filter(Boolean);
  return [...new Set(tags)].slice(0, MAX_TAGS);
}

export function formToPayload(form, status) {
  const [coverImage, ...images] = form.images;
  const payload = {
    type: form.type,
    title: form.title.trim(),
    description: form.description.trim(),
    category: form.category,
    tags: normalizeTags(form.tags),
    coverImage,
    images,
    status,
  };

  if (form.type === 'story') {
    payload.content = form.content.trim();
    return payload;
  }

  return {
    ...payload,
    prepTime: toNumber(form.prepTime),
    cookTime: toNumber(form.cookTime),
    servings: toNumber(form.servings),
    difficulty: form.difficulty,
    ingredients: form.ingredients
      .filter((item) => item.name.trim())
      .map((item) => ({ name: item.name.trim(), quantity: toNumber(item.quantity), unit: item.unit })),
    steps: form.steps
      .filter((step) => step.content.trim())
      .map((step) => ({ content: step.content.trim(), ...(step.image ? { image: step.image } : {}) })),
  };
}

export function validateForm(form) {
  const errors = {};
  const title = form.title.trim();
  if (!title) errors.title = 'Title is required';
  else if (title.length < 3) errors.title = 'Title must be at least 3 characters';
  if (!form.description.trim()) errors.description = 'Description is required';
  if (!form.category) errors.category = 'Please select a category';
  if (!form.images.length) errors.images = 'Please add at least one photo';

  if (form.type === 'story') {
    if (!form.content.trim()) errors.content = 'Story content is required';
    return errors;
  }

  const isWhole = (v, min) => v !== '' && Number.isInteger(Number(v)) && Number(v) >= min;
  if (!isWhole(form.prepTime, 0)) errors.prepTime = 'Enter prep time in minutes';
  if (!isWhole(form.cookTime, 0)) errors.cookTime = 'Enter cook time in minutes';
  if (!isWhole(form.servings, 1)) errors.servings = 'Servings must be at least 1';
  if (!form.difficulty) errors.difficulty = 'Select a difficulty';

  const ingredients = form.ingredients.filter((item) => item.name.trim());
  if (!ingredients.length) errors.ingredients = 'Add at least one ingredient';
  else if (form.ingredients.some((item) => item.name.trim() && item.quantity !== '' && Number(item.quantity) < 0)) {
    errors.ingredients = 'Quantity cannot be negative';
  }
  if (!form.steps.some((step) => step.content.trim())) errors.steps = 'Add at least one step';

  return errors;
}

export function serverErrorsToForm(err) {
  const data = err.response?.data;
  const status = err.response?.status;
  if (status === 413 || (status === 500 && /too large/i.test(data?.message || ''))) {
    return { form: 'Your post is too long to send. Please shorten the content and try again.' };
  }
  if (data?.errors) {
    const mapped = {};
    Object.entries(data.errors).forEach(([path, message]) => {
      const root = path.split('.')[0];
      if (!mapped[root]) mapped[root] = message;
    });
    if (mapped.coverImage) mapped.images = mapped.coverImage;
    return { ...mapped, form: data.message || 'Please check the highlighted fields.' };
  }
  if (status === 401) return { form: 'Your session has expired. Please log in again.' };
  return { form: data?.message || 'Something went wrong. Please try again.' };
}
