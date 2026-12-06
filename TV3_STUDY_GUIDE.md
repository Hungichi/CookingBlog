# TV3 — Explore, Comments & Social: Complete Defense Study Guide

**Member:** Phan Lac Hung  
**Project:** The Daily Plate — Cooking Blog  
**Last Updated:** December 2026

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [API Endpoints](#2-api-endpoints)
3. [Database Models](#3-database-models)
4. [Frontend Pages](#4-frontend-pages)
5. [Components](#5-components)
6. [Key Logic Explained](#6-key-logic-explained)
7. [Defense Questions & Answers](#7-defense-questions--answers)

---

## 1. Architecture Overview

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite 6 |
| Styling | Tailwind CSS 3 |
| Routing | React Router DOM 6 |
| HTTP Client | Axios |
| Icons | react-icons (Feather Icons, Lucide) |
| Backend | Express 5 (Node.js) |
| Database | MongoDB + Mongoose ODM |
| Auth | JWT (JSON Web Tokens) with bcryptjs |
| Image Storage | Cloudinary |
| Security | helmet, cors |

### How Frontend & Backend Connect

```
Browser (React App)
    |
    | HTTP requests via Axios
    | (Authorization: Bearer <JWT token>)
    |
    v
Express Server (port 5000)
    |
    | Mongoose ODM
    |
    v
MongoDB Database
```

**API service layer** (`frontend/src/services/api.js`):
```js
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Automatically attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

**Key point:** The frontend stores the JWT token in `localStorage`. The Axios interceptor automatically attaches it as a `Bearer` token in the `Authorization` header for every API request.

### Authentication Middleware (`backend/src/middlewares/authMiddleware.js`)

Three middleware functions:

1. **`protect`** — Required authentication. Extracts JWT from `Authorization: Bearer <token>`, verifies it with `jwt.verify()`, loads the user from DB, checks `tokenVersion` matches (for logout invalidation), and checks user is not `suspended`. Sets `req.user`.

2. **`optionalAuth`** — Same as `protect` but doesn't reject unauthenticated requests. If token is valid, sets `req.user`; otherwise continues without it. Used for `GET /posts/:id` where view counting differs for owners.

3. **`onlySelf`** — Ensures `req.user._id` matches `req.params.id`. For user-only operations.

---

## 2. API Endpoints

### Post Listing & Filtering

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| `GET` | `/api/posts` | No | List published posts with filters |
| `GET` | `/api/posts/featured` | No | Get featured posts (limit 4) |
| `GET` | `/api/posts/:id` | Optional | Get single post, increments view count |
| `GET` | `/api/posts/saved` | Yes | List user's saved posts |

**`GET /api/posts` Query Parameters:**

| Param | Type | Description |
|-------|------|-------------|
| `type` | string | `recipe` or `story` |
| `sort` | string | `latest` (default), `popular`, `rating` |
| `featured` | string | `true` to filter featured |
| `limit` | number | Posts per page (default 12) |
| `page` | number | Page number (default 1) |
| `search` | string | Search in title, description AND author username |
| `categoryId` | ObjectId | Filter by category |
| `author` | ObjectId | Filter by author ID |
| `difficulty` | string | `easy`, `medium`, or `hard` |
| `maxTime` | number | Max total time (prepTime + cookTime) in minutes |
| `tag` | string | Filter by tag (lowercase match) |

**Response format:**
```json
{
  "success": true,
  "data": [{ post objects }],
  "pagination": {
    "page": 1,
    "limit": 12,
    "total": 45,
    "pages": 4
  }
}
```

### Comments

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| `POST` | `/api/posts/:postId/comments` | Yes | Create comment or reply |
| `GET` | `/api/posts/:postId/comments` | No | List top-level comments with replies |
| `PUT` | `/api/posts/comments/:commentId` | Yes | Update own comment |
| `DELETE` | `/api/posts/comments/:commentId` | Yes | Delete own comment + its replies |

**Create comment request body:**
```json
{
  "content": "This looks amazing!",
  "parentId": "optional_comment_id_for_replies"
}
```

**List comments response:** Returns top-level comments (parent: null) with `replies[]` nested inside each. Comments sorted newest-first, replies sorted oldest-first.

### Like / Unlike

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| `POST` | `/api/posts/:postId/like` | Yes | Toggle like (like if not liked, unlike if liked) |
| `GET` | `/api/posts/:postId/like` | Yes | Check if current user liked the post |

**Toggle response:**
```json
{ "success": true, "liked": true, "likesCount": 42 }
```

### Rating

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| `POST` | `/api/posts/:postId/rate` | Yes | Rate a post (1-5), or update existing rating |
| `GET` | `/api/posts/:postId/rate` | Yes | Get current user's rating for the post |

**Rate request body:**
```json
{ "value": 4 }
```

**Rate response:**
```json
{ "success": true, "ratingAvg": 4.3, "ratingCount": 15, "userRating": 4 }
```

### Save / Unsave

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| `POST` | `/api/posts/:postId/save` | Yes | Toggle save (save if not saved, unsave if saved) |
| `GET` | `/api/posts/:postId/save` | Yes | Check if current user saved the post |
| `GET` | `/api/posts/saved` | Yes | List all saved posts for current user |

### Categories

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| `GET` | `/api/categories` | No | List all categories with post counts |

**Response includes aggregated post count per category:**
```json
{
  "success": true,
  "data": [
    { "_id": "...", "name": "Italian", "description": "...", "imageUrl": "...", "count": 15 }
  ]
}
```

### Notifications

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| `GET` | `/api/notifications` | Yes | List user's notifications (paginated) |
| `GET` | `/api/notifications/unread-count` | Yes | Get unread notification count |
| `PUT` | `/api/notifications/:notificationId/read` | Yes | Mark single notification as read |
| `PUT` | `/api/notifications/read-all` | Yes | Mark all notifications as read |

**Notification types:** `post_liked`, `post_commented`, `comment_reply`, `new_follower`

**List response includes:** `data` (notifications array), `unreadCount`, `pagination`

### Reports

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| `POST` | `/api/reports` | Yes | Create a report on content |

**Request body:**
```json
{
  "targetType": "Comment",
  "targetId": "comment_object_id",
  "reason": "Spam content"
}
```

**Duplicate prevention:** Returns `409` if user already reported the same content (unique index on `reporter + targetType + targetId`).

---

## 3. Database Models

### Comment Model (`backend/src/models/Comment.js`)

```js
{
  post:    { ObjectId, ref: 'Post', required },      // Which post this comment belongs to
  author:  { ObjectId, ref: 'User', required },      // Who wrote it
  content: { String, required, max 1000 chars },     // Comment text
  parent:  { ObjectId, ref: 'Comment', default: null } // null = top-level, set = reply
}
// timestamps: true → createdAt, updatedAt
```

**Indexes:**
- `{ post: 1, createdAt: -1 }` — Fast listing of comments by post
- `{ parent: 1 }` — Fast lookup of replies

**Key design:** Comments are max 2 levels deep. Top-level comments have `parent: null`. Replies point to a top-level comment via `parent`. Replying to a reply still sets `parent` to the root comment.

### Category Model (`backend/src/models/Category.js`)

```js
{
  name:        { String, required, unique },
  description: { String, default: '' },
  imageUrl:    { String, default: '' }
}
```

**Note:** Category has no `count` field. The count is computed dynamically via MongoDB aggregation pipeline at query time.

### Notification Model (`backend/src/models/Notification.js`)

```js
{
  recipient: { ObjectId, ref: 'User', required },   // Who receives the notification
  sender:    { ObjectId, ref: 'User', required },   // Who triggered it
  type:      { String, enum: ['comment_reply', 'new_follower', 'post_liked', 'post_commented'] },
  post:      { ObjectId, ref: 'Post', default: null },    // Related post (null for follow)
  comment:   { ObjectId, ref: 'Comment', default: null },  // Related comment (for comment/reply notifs)
  read:      { Boolean, default: false }
}
```

**Indexes:**
- `{ recipient: 1, createdAt: -1 }` — List user's notifications efficiently
- `{ recipient: 1, read: 1 }` — Count unread notifications efficiently

### Report Model (`backend/src/models/Report.js`)

```js
{
  reporter:   { ObjectId, ref: 'User', required },
  targetType: { String, enum: ['Post', 'Comment', 'User'], required },
  targetId:   { ObjectId, refPath: 'targetType', required },  // Dynamic reference!
  reason:     { String, required, max 300 chars },
  status:     { String, enum: ['pending', 'resolved', 'dismissed'], default: 'pending' },
  adminNote:  { String, max 500, default: '' }
}
```

**Key features:**
- **`refPath: 'targetType'`** — Dynamic reference. When `targetType` is `'Comment'`, Mongoose populates from the Comment collection. This is called a "polymorphic reference."
- **Unique compound index:** `{ reporter: 1, targetType: 1, targetId: 1 }` — Prevents the same user from reporting the same content twice.

### Like Model (`backend/src/models/Like.js`)

```js
{
  user: { ObjectId, ref: 'User', required },
  post: { ObjectId, ref: 'Post', required }
}
```
**Unique index:** `{ user: 1, post: 1 }` — One like per user per post.

### Rating Model (`backend/src/models/Rating.js`)

```js
{
  user:  { ObjectId, ref: 'User', required },
  post:  { ObjectId, ref: 'Post', required },
  value: { Number, required, min: 1, max: 5 }
}
```
**Unique index:** `{ user: 1, post: 1 }` — One rating per user per post.

### SavedPost Model (`backend/src/models/SavedPost.js`)

```js
{
  user: { ObjectId, ref: 'User', required },
  post: { ObjectId, ref: 'Post', required }
}
```
**Indexes:**
- `{ user: 1, post: 1 }` unique — One save per user per post
- `{ user: 1, createdAt: -1 }` — List saved posts in reverse chronological order

### Post Model — Relevant Fields (`backend/src/models/Post.js`)

```js
{
  type:          { String, enum: ['recipe', 'story'] },
  title:         { String, required, min 3, max 150 },
  description:   { String, max 500 },
  content:       { String, required for stories },
  category:      { ObjectId, ref: 'Category', required },
  tags:          [{ String, lowercase }],
  coverImage:    { String, required },
  author:        { ObjectId, ref: 'User', required },
  featured:      { Boolean, default: false },
  difficulty:    { String, enum: ['easy', 'medium', 'hard'] },  // recipes only
  prepTime:      { Number },  // minutes, recipes only
  cookTime:      { Number },  // minutes, recipes only
  servings:      { Number },  // recipes only
  status:        { String, enum: ['draft', 'published', 'hidden'] },
  views:         { Number, default: 0 },
  likesCount:    { Number, default: 0 },
  commentsCount: { Number, default: 0 },
  ratingAvg:     { Number, default: 0, min: 0, max: 5 },
  ratingCount:   { Number, default: 0 }
}
```

**Virtual field:** `totalTime` = `prepTime + cookTime` (computed, not stored).

**Indexes:**
- `{ status: 1, type: 1, createdAt: -1 }` — Listing published posts
- `{ category: 1, status: 1 }` — Category filtering
- `{ author: 1, createdAt: -1 }` — Author's posts
- `{ title: 'text', description: 'text', tags: 'text' }` — Full-text search index

---

## 4. Frontend Pages

### HomePage (`frontend/src/pages/Home/HomePage.jsx`)

Composed of 7 sections:
1. **HeroSection** — Banner with tagline "Where Every Meal Tells a Story" and links to /explore and /create
2. **FeaturedSection** — Fetches `GET /posts?featured=true&limit=4`, shows 4 featured RecipeCards
3. **CategoriesSection** — Fetches `GET /categories`, renders circular CategoryCards
4. **CommunityFeedSection** — Fetches `GET /posts?sort=latest&limit=4`, shows latest posts
5. **CreatorsSection** — Featured creators display
6. **StoriesSection** — Food story posts
7. **CTASection** — Call-to-action

**All sections have placeholder data** that shows while the API loads or if the API fails.

### ExplorePage (`frontend/src/pages/Explore/ExplorePage.jsx`)

**Purpose:** Full recipe browsing with search, filters, sorting, and pagination.

**State management:**
- Uses `useSearchParams()` from React Router to store ALL filter state in the URL
- This means filters survive page refreshes and can be shared via URL

**URL parameters tracked:** `search`, `sort`, `category`, `tag`, `cuisine`, `maxTime`, `difficulty`, `page`

**Filter options (defined as constants):**
- `CUISINE_OPTIONS` — 12 cuisines (American, French, Greek, Indian, Italian, Japanese, Korean, Mediterranean, Mexican, Middle Eastern, Thai, Vietnamese)
- `TIME_OPTIONS` — Under 15/30/60/120 min
- `DIFFICULTY_OPTIONS` — Easy, Medium, Hard
- `SORT_OPTIONS` — Newest, Most Popular, Top Rated

**Custom FilterSelect component:** Dropdown that uses `useRef` + `useEffect` for click-outside-to-close, renders options in a rounded panel with shadow.

**API call in `fetchPosts()`:**
```js
const params = { page, limit: 12, sort };
if (search) params.search = search;
if (categoryId) params.categoryId = categoryId;
if (tag) params.tag = tag;
if (cuisine) params.tag = cuisine;  // cuisine maps to tag filter
if (maxTime) params.maxTime = maxTime;
if (difficulty) params.difficulty = difficulty;
await api.get('/posts', { params });
```

**Features:** Grid/list view toggle, pagination buttons, loading skeletons, empty state with "Clear filters" button.

### CategoriesPage (`frontend/src/pages/Categories/CategoriesPage.jsx`)

**Two views in one component** (decided by URL param):
- `/categories` → `CategoryList` — Grid of category cards with post counts
- `/categories/:id` → `CategoryDetail` — Header with category name + grid of posts in that category

**API calls:**
- CategoryList: `GET /categories`
- CategoryDetail: `Promise.all([GET /categories, GET /posts?categoryId=:id&limit=20])`

### Notifications (`frontend/src/pages/Notifications/Notifications.jsx`)

**State:** `notifications[]`, `loading`, `pagination`, `unreadCount`

**API calls:**
- Load: `GET /notifications?page=1&limit=20`
- Mark read: `PUT /notifications/:id/read`
- Mark all: `PUT /notifications/read-all`

**Navigation logic** (`getNotifLink()`):
```js
function getNotifLink(notif) {
  if (!notif.post) {
    // new_follower → go to sender's profile
    if (notif.type === 'new_follower' && notif.sender) return `/profile/${notif.sender._id}`;
    return null;
  }
  const prefix = notif.post.type === 'story' ? '/story' : '/recipe';
  const base = `${prefix}/${notif.post._id}`;
  // Comment notifications → append #comment-{id} hash
  if ((notif.type === 'post_commented' || notif.type === 'comment_reply') && notif.comment) {
    return `${base}#comment-${notif.comment._id}`;
  }
  return base;
}
```

**On click:** Marks notification as read (optimistic local update + API call), then navigates to the link.

**UI features:** Unread badge count, different icon colors per notification type, relative time display, skeleton loading, pagination.

### ProfilePosts — Saved Tab (`frontend/src/pages/Profile/ProfilePosts.jsx`)

**Purpose:** Shows user's recipes, stories, or saved posts depending on the `tab` prop.

**Key logic:**
```js
const res = tab === 'saved'
  ? await api.get('/posts/saved', { params: { page: p, limit: LIMIT } })
  : await api.get('/posts', { params: { author: authorId, ... } });
```

**Features:** Load more pagination, 2-column mobile / 4-column desktop grid.

---

## 5. Components

### RecipeCard (`frontend/src/components/common/RecipeCard.jsx`)

**Props:** `{ recipe }` — a post object

**Behavior:**
- If `recipe.type === 'story'`, renders `FoodStoryCard` instead
- Shows cover image, category badge, save bookmark button, title, time/servings/difficulty meta, rating stars, author
- **Save button:** Calls `toggleSave()` from postService. If not logged in, redirects to `/login`. Uses local `busy` state to prevent double-clicks.

### PostAuthor (`frontend/src/components/common/PostAuthor.jsx`)

**Props:** `{ author, avatarClassName }`

**Renders:** Avatar (image or colored initial) + username. The entire component is a clickable `<Link>` to `/profile/:id` with `e.stopPropagation()` to prevent triggering parent click handlers.

### CategoryCard (`frontend/src/components/common/CategoryCard.jsx`)

**Props:** `{ category }`

**Renders:** Circular image + category name. Links to `/categories/:id`.

### CommentItem (`frontend/src/components/post/comments/CommentItem.jsx`)

**Props:** `{ comment, rootId, currentUserId, onReply, onEdit, onDelete }`

**State modes:** `'reply'` | `'edit'` | `'confirm-delete'` | `'report'` | `null`

**Features:**
- Shows avatar, username, relative time, "edited" badge (if updated > 60s after creation)
- **Reply button** — Shows for everyone (when `onReply` is provided)
- **Edit/Delete** — Only shown for `isOwner` (comment author matches `currentUserId`)
- **Report button** — Only shown for non-owners who are logged in (`!isOwner && currentUserId`)
- **Report flow:** Shows inline text input → calls `POST /api/reports` → shows success/duplicate/error message
- **Recursive rendering:** Renders `comment.replies[]` as nested `<CommentItem>` components

### CommentForm (`frontend/src/components/post/comments/CommentForm.jsx`)

**Props:** `{ initialValue, placeholder, submitLabel, label, compact, autoFocus, onSubmit, onCancel }`

**Features:**
- Max 1000 characters (shows counter when < 100 remaining)
- Submit with Ctrl+Enter or button click
- Escape key calls `onCancel`
- Disables submit when content is empty, unchanged, or busy

### CommentsCard (`frontend/src/components/post/comments/CommentsCard.jsx`)

**Props:** `{ postId, initialCount, noun }`

**Uses:** `useComments` hook for all comment CRUD operations, `useAuth` for current user.

**Features:**
- Shows comment count in header
- If logged in: shows CommentForm; if not: shows "Log in to share your thoughts" link
- Renders all comments via CommentItem with CRUD callbacks
- "Load more comments" pagination button

### Layout Components

**Navbar (`frontend/src/components/layout/Navbar.jsx`):**
- Sticky top navigation bar
- Desktop: Home, Explore, Categories, About Us links + search/bookmark/bell/create/avatar
- Mobile: Hamburger menu that expands full navigation
- Avatar dropdown menu with profile, edit profile, admin dashboard (if admin), logout
- Uses `useAuth()` for user state and `useNavigate()` for logout redirect

**Footer (`frontend/src/components/layout/Footer.jsx`):**
- Brand section + 3 link columns (Explore, Community, Company)
- Links to key pages: Explore, Categories, Trending, Food Stories, Saved Posts, Notifications, About Us, Contact Us

**Layout (`frontend/src/components/layout/Layout.jsx`):**
- Wraps all public pages with Navbar on top + Footer at bottom
- Uses React Router `<Outlet />` for nested route content

---

## 6. Key Logic Explained

### Comment CRUD Flow

**Creating a comment:**
1. User types in CommentForm → calls `onSubmit(content)` → `add(content)` from `useComments` hook
2. `useComments.add()` calls `addComment(postId, content, parentId)` → `POST /api/posts/:postId/comments`
3. Backend creates Comment document, increments `Post.commentsCount` by 1
4. Backend creates Notification: `post_commented` to post author, or `comment_reply` to parent comment author
5. Frontend optimistically adds the new comment to the list (top for new comments, bottom of replies for replies)

**Editing a comment:**
1. User clicks Edit → mode switches to `'edit'` → CommentForm shows with existing content
2. On submit → `updateComment(commentId, content)` → `PUT /api/posts/comments/:commentId`
3. Backend verifies `comment.author === req.user._id` (only owner can edit)
4. Frontend updates the comment content and `updatedAt` in state

**Deleting a comment:**
1. User clicks Delete → mode switches to `'confirm-delete'` → shows confirmation
2. On confirm → `deleteComment(commentId)` → `DELETE /api/posts/comments/:commentId`
3. Backend finds and deletes all replies too, decrements `commentsCount` by (1 + replyCount)
4. Frontend removes the comment from state, adjusts count

**Reply threading:**
- Replies are max 1 level deep. Replying to a reply sets `parent` to the ROOT comment, not the reply
- Reply content auto-prefixes `@username` for the person being replied to
- Backend validates parent exists and belongs to the same post

### Like/Save Toggle Mechanism

Both use the **toggle pattern** — a single POST endpoint that checks if a record exists:

```
Like Toggle:
1. POST /api/posts/:postId/like
2. Backend checks: Does Like { user, post } exist?
   - YES → Delete it, decrement likesCount, return { liked: false }
   - NO → Create it, increment likesCount, return { liked: true }
3. If liking someone else's post → Create Notification { type: 'post_liked' }
```

**Frontend (usePostDetail hook):**
```js
const like = () => runOnce(async () => {
  const result = await toggleLike(post._id);
  setLiked(result.liked);
  setLikesCount(Math.max(0, result.likesCount));
});
```

The `runOnce()` wrapper prevents double-clicks:
- Checks `requireLogin()` — redirects to /login if no token
- Uses `busy` ref to prevent concurrent calls

**Save toggle** works identically but without notifications.

**Save on RecipeCard:** Each card has its own local `saved` state and `busy` flag. When clicked, it calls `toggleSave()` and updates the local bookmark icon.

### Rating System

```
1. POST /api/posts/:postId/rate  { value: 4 }
2. Backend checks: Does Rating { user, post } exist?
   - YES (update): 
     ratingSum = (ratingAvg * ratingCount) - oldValue + newValue
     ratingAvg = ratingSum / ratingCount  (count stays same)
   - NO (new):
     newCount = ratingCount + 1
     ratingSum = (ratingAvg * ratingCount) + newValue
     ratingAvg = ratingSum / newCount
3. Update Post { ratingAvg, ratingCount }
```

**Key point:** The rating average is computed incrementally, not by re-aggregating all ratings. This is efficient but can accumulate floating-point drift over many updates.

### Notification Navigation

**How clicking a notification brings you to the right comment:**

1. Backend populates `post` (with `title`, `coverImage`, `type`) and `comment` (with `_id`) when listing notifications
2. Frontend `getNotifLink()` builds the URL:
   - Like notification → `/recipe/:postId` or `/story/:postId`
   - Comment notification → `/recipe/:postId#comment-:commentId`
   - Follower notification → `/profile/:senderId`
3. On click, `navigate(link)` triggers React Router navigation
4. The URL hash `#comment-123` triggers scroll-to-comment in `usePostDetail`:

```js
useEffect(() => {
  if (status !== 'ready' || !location.hash) return;
  const tryScroll = (attempts = 0) => {
    const el = document.getElementById(location.hash.slice(1));
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('bg-primary/5');  // highlight effect
      setTimeout(() => el.classList.remove('bg-primary/5'), 3000);
    } else if (attempts < 10) {
      setTimeout(() => tryScroll(attempts + 1), 300);  // retry until comment loads
    }
  };
  tryScroll();
}, [status, location.hash]);
```

**Why retry up to 10 times?** Comments load asynchronously. The comment element might not exist in the DOM yet when the page first renders. The function retries every 300ms (up to 3 seconds) until it finds the element.

**CommentItem has `id={`comment-${comment._id}`}`** — This is what `document.getElementById()` finds.

### Explore Page Filter System

**URL-driven state:** All filters are stored in URL search params using `useSearchParams()`.

```
/explore?search=pasta&sort=popular&difficulty=easy&maxTime=30
```

**Frontend → Backend mapping:**
1. User clicks a FilterSelect option → `updateParams({ difficulty: 'easy' })` updates the URL
2. `useCallback` dependency array `[page, sort, search, categoryId, tag, cuisine, maxTime, difficulty]` triggers `fetchPosts()`
3. These params are sent to `GET /api/posts` as query parameters

**Backend filter construction** (`postController.js`):
```js
const filter = { status: 'published' };
if (difficulty) filter.difficulty = difficulty;
if (maxTime) {
  filter.$expr = {
    $lte: [
      { $add: [{ $ifNull: ['$prepTime', 0] }, { $ifNull: ['$cookTime', 0] }] },
      max
    ]
  };
}
```

**`$expr` with `$add` and `$ifNull`:** This is a MongoDB expression that:
- Takes `prepTime` (default to 0 if null) + `cookTime` (default to 0 if null)
- Checks if the sum is less than or equal to `maxTime`
- This runs at the database level, not in JavaScript

### Category Count Aggregation Pipeline

```js
const [categories, counts] = await Promise.all([
  Category.find().sort({ name: 1 }).lean(),
  Post.aggregate([
    { $match: { status: 'published' } },           // Only published posts
    { $group: { _id: '$category', count: { $sum: 1 } } },  // Group by category, count
  ]),
]);

// Build a lookup map: categoryId → count
const countMap = {};
for (const c of counts) {
  countMap[c._id.toString()] = c.count;
}

// Merge counts into category objects
const data = categories.map((cat) => ({
  ...cat,
  count: countMap[cat._id.toString()] || 0,
}));
```

**Why use aggregation?** The Category model has no `count` field. We compute it dynamically to always be accurate. `Promise.all` runs both queries in parallel for performance.

**Why not store count in the Category model?** It would require updating the count every time a post is created, deleted, or changes category. The aggregation approach is simpler and always accurate.

### Author Search

```js
if (search) {
  // Find users whose username matches the search term
  const matchingAuthors = await User.find(
    { username: { $regex: search, $options: 'i' } },
    '_id'
  ).lean();
  const authorIds = matchingAuthors.map((u) => u._id);

  // Search posts by title, description, OR matching author IDs
  filter.$or = [
    { title: { $regex: search, $options: 'i' } },
    { description: { $regex: search, $options: 'i' } },
    ...(authorIds.length > 0 ? [{ author: { $in: authorIds } }] : []),
  ];
}
```

**Two-step search:**
1. First, find all User IDs whose username matches the search text
2. Then, build a `$or` filter: match title OR description OR author ID in the found users
3. `$options: 'i'` makes the regex case-insensitive

### Report Comment Flow

1. User clicks "Report" button on a comment (only shown if logged in AND not the comment owner)
2. Inline form appears asking for a reason
3. User enters reason and clicks Submit → `POST /api/reports` with `{ targetType: 'Comment', targetId, reason }`
4. Backend validates targetType, targetId, and reason
5. If this user already reported this comment → returns `409` (duplicate key error from unique index)
6. Frontend handles: success message, duplicate warning, or error display

**When admin resolves a report (backend):**
- If targetType is `'Comment'`: deletes the comment + all replies, decrements `commentsCount`, auto-resolves other pending reports on the same comments
- If targetType is `'Post'`: deletes the post + all its comments, auto-resolves other pending reports

### useComments Hook (`frontend/src/hooks/useComments.js`)

This hook encapsulates ALL comment CRUD logic:

```js
const { comments, status, count, hasMore, loadingMore, loadMore, retry, add, edit, remove } = useComments(postId, initialCount);
```

**Features:**
- AbortController for cleanup on unmount
- Pagination with "Load more" (tracks `page` and `pages`)
- De-duplicates comments when loading more (using a Set)
- `mapComment()` helper recursively updates nested comments/replies by ID

### usePostDetail Hook (`frontend/src/hooks/usePostDetail.js`)

This hook manages the entire post detail page state:

```js
const { post, status, retry, requireLogin, liked, likesCount, saved, shareLabel, like, save, share } = usePostDetail(id);
```

**Features:**
- Fetches post data with AbortController
- Fetches like/save status after post loads (only if logged in)
- Share: uses native Web Share API if available, otherwise copies URL to clipboard
- `reloadKey` state for manual retry: incrementing it re-fetches everything
- Scroll-to-hash logic for notification deep links

---

## 7. Defense Questions & Answers

### Q1: How does the comment system work?

**Answer:** Comments use a two-level nesting system. Each comment belongs to a post via the `post` field and has an `author` field for the user who wrote it. Top-level comments have `parent: null`, while replies have `parent` set to the root comment's ID.

On the backend, creating a comment: (1) validates the post exists, (2) validates the parent comment exists if it's a reply, (3) creates the Comment document, (4) increments the post's `commentsCount`, and (5) creates a notification — either `post_commented` for the post author, or `comment_reply` for the parent comment's author.

On the frontend, the `useComments` hook manages the state. It fetches top-level comments paginated, with replies pre-fetched and nested inside each comment object. The `CommentsCard` component renders the form and list, while `CommentItem` recursively renders each comment and its replies with Reply, Edit, Delete, and Report buttons.

---

### Q2: Explain the like/save toggle mechanism.

**Answer:** Both use the same toggle pattern. When a user clicks Like, the frontend calls `POST /api/posts/:postId/like`. The backend checks if a Like document `{ user, post }` already exists in the database:
- If it exists → delete it, decrement `likesCount` on the Post, return `{ liked: false }`
- If it doesn't → create it, increment `likesCount`, return `{ liked: true }`

A unique compound index `{ user: 1, post: 1 }` on the Like model prevents duplicate likes at the database level. The same pattern applies to Save.

On the frontend, the `usePostDetail` hook uses a `busy` ref flag to prevent double-clicks — if a toggle is already in progress, subsequent clicks are ignored until the first completes.

---

### Q3: How do filters work on the Explore page?

**Answer:** The Explore page uses URL search parameters (`useSearchParams`) to store all filter state. When a user selects a filter (e.g., "Easy" difficulty), the `updateParams()` function updates the URL. This triggers a `useCallback` dependency change, which calls `fetchPosts()`.

The frontend sends filter values as query parameters to `GET /api/posts`. The backend controller constructs a MongoDB filter object, adding conditions for each parameter. For example, `difficulty=easy` adds `filter.difficulty = 'easy'`. For time filters, it uses MongoDB's `$expr` operator with `$add` and `$ifNull` to compute `prepTime + cookTime` and compare it to `maxTime`.

The sorting options (`latest`, `popular`, `rating`) map to different MongoDB sort objects: `{ createdAt: -1 }`, `{ likesCount: -1 }`, or `{ ratingAvg: -1 }`.

---

### Q4: How does the notification system bring users to the right comment?

**Answer:** When creating a notification, the backend stores both the `post` ID and the `comment` ID. When listing notifications, these are populated with their data via Mongoose's `.populate()`.

On the frontend, `getNotifLink()` builds a URL based on notification type. For comment notifications, it creates a URL like `/recipe/:postId#comment-:commentId`. The hash part (`#comment-123`) matches the `id` attribute on each CommentItem's `<article>` element.

In `usePostDetail`, there's a `useEffect` that watches for `location.hash`. When the post is loaded and there's a hash, it calls `tryScroll()` which uses `document.getElementById()` to find the comment element and scrolls it into view with a highlight animation. It retries up to 10 times with 300ms intervals because comments load asynchronously and might not be in the DOM yet.

---

### Q5: How do you prevent duplicate reports?

**Answer:** At the database level, the Report model has a unique compound index on `{ reporter: 1, targetType: 1, targetId: 1 }`. This means MongoDB will reject any insert where the same user tries to report the same content (same target type and ID) again.

In the backend controller, we catch the MongoDB duplicate key error (error code 11000) and return a `409 Conflict` with the message "You have already reported this content."

On the frontend, the CommentItem component checks the error response status code. If it's 409, it shows "You have already reported this comment" in amber text instead of a generic error.

---

### Q6: What happens when a report is resolved?

**Answer:** When an admin resolves a report (sets status to `resolved`), the backend not only updates the report status but also takes action on the content:

- For Comment reports: Finds the comment, collects all its reply IDs, deletes the comment and all replies using `deleteMany`, decrements the post's `commentsCount`, and auto-resolves any other pending reports on those same comments.
- For Post reports: Deletes the post and all its associated comments, and auto-resolves other pending reports on that post.

This is logged in the AdminLog for audit trail.

---

### Q7: How does authentication work in your API calls?

**Answer:** We use JWT (JSON Web Tokens) with a Bearer token scheme.

**Login:** User sends credentials → backend validates → generates JWT containing `{ id: user._id, tv: user.tokenVersion }` → returns token to frontend.

**Frontend:** Stores token in `localStorage`. An Axios request interceptor automatically adds `Authorization: Bearer <token>` to every API request.

**Backend middleware (`protect`):** Extracts token from the Authorization header, verifies it with `jwt.verify()` using the `JWT_SECRET`, loads the full user from the database, verifies `tokenVersion` matches (this allows invalidating all tokens on password change or logout), checks the user is not suspended, then sets `req.user` for downstream handlers.

**`optionalAuth`:** Same flow but doesn't reject if no token is present. Used for endpoints where behavior differs for authenticated users (e.g., view counting).

---

### Q8: What is the aggregation pipeline in the category endpoint?

**Answer:** The category endpoint uses MongoDB's aggregation framework to count how many published posts belong to each category.

```js
Post.aggregate([
  { $match: { status: 'published' } },
  { $group: { _id: '$category', count: { $sum: 1 } } },
])
```

Stage 1 (`$match`): Filters to only published posts.
Stage 2 (`$group`): Groups by the `category` field, counting documents in each group with `$sum: 1`.

The result is an array like `[{ _id: "categoryObjectId", count: 5 }, ...]`. We convert this to a lookup map and merge it with the category documents. Categories with no published posts get `count: 0`.

We run this in parallel with the Category.find() query using `Promise.all` for better performance.

---

### Q9: How does the search feature work?

**Answer:** The search feature is a two-step process in the backend:

Step 1: Search for users whose username matches the search term using case-insensitive regex: `User.find({ username: { $regex: search, $options: 'i' } })`.

Step 2: Build a MongoDB `$or` query that searches across three fields:
- Post title (regex match)
- Post description (regex match)  
- Post author (if any matching user IDs were found in step 1, using `$in`)

This allows searching by both post content AND author name in a single query. The `$options: 'i'` flag makes all regex matches case-insensitive.

---

### Q10: How is the Navbar implemented?

**Answer:** The Navbar is a sticky header component that uses `useAuth()` to determine login state. It has two distinct modes:

- **Desktop (md+):** Horizontal nav links + action icons (search, bookmark, bell, create post button) + avatar dropdown menu
- **Mobile:** Hamburger menu that expands to a full-width nav panel

The avatar dropdown uses `useRef` and click-outside detection (mousedown event listener) to close when clicking elsewhere. It uses `useEffect` cleanup to remove event listeners. The dropdown shows profile links, edit profile, admin dashboard (conditional on `user.role === 'admin'`), and logout.

---

### Q11: Explain the custom FilterSelect dropdown component.

**Answer:** FilterSelect is a custom dropdown built with React, not a native `<select>`. It has:

- A button that shows the current selection (or default label) with an icon and chevron
- A floating panel that appears on click, positioned absolutely below the button
- Click-outside-to-close using `useRef` + `useEffect` with a `mousedown` event listener
- An "All" option to reset the filter
- Active option highlighted with primary color background
- Max height of 280px with `overflow-y-auto` for scrollable long lists
- Rounded corners (`rounded-2xl`) and shadow for the dropdown panel

We built this custom component because native `<select>` dropdowns can't be styled consistently across browsers, and we needed the rounded panel design to match the UI.

---

### Q12: What are the differences between recipe and story post types?

**Answer:** The Post model supports two types: `recipe` and `story`.

Recipes require: `prepTime`, `cookTime`, `servings`, `difficulty`, `ingredients[]`, and `steps[]`. These fields have required validators that only trigger when `type === 'recipe'` (using the `isRecipe()` function).

Stories require: `content` (the story text). They don't have recipe-specific fields — a pre-validate hook sets all recipe fields to `undefined` when `type === 'story'`.

On the frontend, RecipeCard checks `recipe.type === 'story'` and renders a FoodStoryCard instead. URL routing also differs: recipes go to `/recipe/:id`, stories to `/story/:id`.

---

### Q13: How does the saved posts feature work end-to-end?

**Answer:**

**Saving:** User clicks bookmark icon on RecipeCard → `POST /api/posts/:postId/save` → backend toggles the SavedPost document (create or delete) → returns `{ saved: true/false }` → frontend updates the bookmark icon.

**Viewing saved posts:** Profile page's "Saved" tab calls `GET /api/posts/saved` → backend finds all SavedPost documents for the user, populates the referenced Post (with author), returns the post objects → frontend renders them as RecipeCards.

The SavedPost model has a unique index on `{ user, post }` to prevent duplicate saves, and a secondary index on `{ user, createdAt: -1 }` for efficient listing in reverse chronological order.

---

### Q14: How does the view count work?

**Answer:** In `postController.getById`, after finding the post, the view count is incremented ONLY if:
1. The post status is `'published'` (not draft/hidden)
2. The request user is NOT the post owner (via `optionalAuth` middleware)

This prevents authors from inflating their own view counts.

```js
if (post.status === 'published' && !isOwner(req.user, post)) {
  await Post.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
}
```

---

### Q15: What is `refPath` in the Report model and how does it work?

**Answer:** `refPath` is a Mongoose feature for polymorphic references. Instead of hardcoding which collection to populate from, it reads the collection name from another field in the same document.

```js
targetType: { type: String, enum: ['Post', 'Comment', 'User'] },
targetId:   { type: Schema.Types.ObjectId, refPath: 'targetType' }
```

When you call `.populate('targetId')`, Mongoose looks at `targetType` to decide which collection to query. If `targetType` is `'Comment'`, it populates from the Comment collection. If it's `'Post'`, from the Post collection. This allows a single `targetId` field to reference different collections.

---

### Q16: Why do you use `$ifNull` in the maxTime filter?

**Answer:** `$ifNull` provides a default value when a field is null or undefined. In our case:

```js
{ $add: [{ $ifNull: ['$prepTime', 0] }, { $ifNull: ['$cookTime', 0] }] }
```

Some recipes might have `prepTime` or `cookTime` as null/undefined (e.g., if a recipe was created before these fields were required). Without `$ifNull`, adding null to a number would produce null, and the comparison would fail. By defaulting null values to 0, we ensure the filter works correctly for all posts.

---

### Q17: How do you handle optimistic updates vs server responses?

**Answer:** We use a mix of approaches:

- **Comments (add):** Optimistic — add the comment to the local list immediately after the API succeeds, without re-fetching all comments. This is fast but could get out of sync.
- **Comments (edit/delete):** Also optimistic — update/remove locally after API success.
- **Like/Save:** Semi-optimistic — wait for the API response, then update state with the server's returned values (`liked`, `likesCount`, `saved`).
- **Notifications (mark read):** Optimistic — immediately update `read: true` locally and decrement `unreadCount` without waiting for API response.

---

### Q18: What security measures are in place for comment operations?

**Answer:**

1. **Authentication:** All write operations (create, edit, delete) require the `protect` middleware, which validates the JWT token.
2. **Authorization:** Edit and delete check `comment.author.toString() === req.user._id.toString()` — only the author can modify their own comments.
3. **Input validation:** Comment content has a max length of 1000 characters (enforced by both Mongoose schema and frontend `maxLength` on textarea).
4. **Parent validation:** When creating a reply, the backend verifies the parent comment exists and belongs to the same post.
5. **Cascade deletion:** When deleting a top-level comment, all its replies are also deleted, and `commentsCount` is accurately decremented.

---

### Q19: How does the Explore page persist filter state across page refreshes?

**Answer:** Instead of using React `useState` for filter values, the Explore page uses `useSearchParams()` from React Router DOM. This stores all filter values in the URL query string.

When a filter changes, `updateParams()` creates a new `URLSearchParams` object, sets/deletes the relevant keys, and calls `setSearchParams()`. This updates the URL without a page reload, and the filters are preserved if the user refreshes or shares the link.

The `fetchPosts()` function reads filter values from the URL params and passes them to the API call. This creates a single source of truth: the URL.

---

### Q20: Explain the token versioning mechanism.

**Answer:** Each user has a `tokenVersion` field (selected with `+tokenVersion` since it's excluded by default). When a JWT is created, the current `tokenVersion` is included as `tv` in the payload.

When `protect` middleware verifies a token, it checks `user.tokenVersion !== decoded.tv`. If they don't match, the token is rejected.

This allows server-side token invalidation: when a user changes their password or logs out, the `tokenVersion` is incremented. All previously issued tokens (which contain the old `tv`) become invalid, even though they haven't expired. This solves the problem of JWT statelessness — you can effectively "revoke" all existing tokens.

---

### Q21: How does the rating calculation work when updating an existing rating?

**Answer:** When a user updates their rating from, say, 3 to 5:

```js
const ratingSum = (post.ratingAvg * post.ratingCount) - oldValue + newValue;
const ratingAvg = ratingSum / post.ratingCount;
```

This is an incremental update:
1. Reverse-engineer the total sum from the average and count: `sum = avg * count`
2. Remove the old value: `sum - oldValue`
3. Add the new value: `sum + newValue`
4. Recalculate average: `newSum / count` (count doesn't change for updates)

This avoids re-querying all ratings to compute the new average, making it O(1) instead of O(n).

---

### Q22: What is `Promise.all` and why is it used frequently in the backend?

**Answer:** `Promise.all()` takes an array of promises and runs them concurrently, resolving when ALL promises complete. It's used when multiple independent database queries are needed.

For example, in the category controller:
```js
const [categories, counts] = await Promise.all([
  Category.find().sort({ name: 1 }).lean(),
  Post.aggregate([...]),
]);
```

Both queries run simultaneously instead of sequentially. If each takes 50ms, sequential would take 100ms, but `Promise.all` takes ~50ms. This is used in comments listing (comments + replies), notification listing (notifications + total + unread), post listing (posts + total count), etc.

---

### Q23: What does `.lean()` do in Mongoose queries?

**Answer:** `.lean()` tells Mongoose to return plain JavaScript objects instead of full Mongoose documents. Mongoose documents include change tracking, virtuals, getters/setters, and save/remove methods.

`.lean()` is significantly faster and uses less memory because it skips all that overhead. We use it whenever we only need to read data and won't be calling `.save()` or other document methods on the results. It's especially useful for API responses where the data is serialized to JSON anyway.

---

### Q24: How does the click-outside-to-close pattern work for dropdowns?

**Answer:** The pattern uses `useRef` and `useEffect`:

```js
const ref = useRef(null);

useEffect(() => {
  const handler = (e) => {
    if (ref.current && !ref.current.contains(e.target)) setOpen(false);
  };
  document.addEventListener('mousedown', handler);
  return () => document.removeEventListener('mousedown', handler);
}, []);
```

1. `ref` is attached to the dropdown's container element
2. A `mousedown` event listener is added to the entire document
3. When clicked anywhere, it checks: is the clicked element (`e.target`) inside the ref'd container?
4. If NOT inside → close the dropdown
5. The cleanup function removes the listener when the component unmounts

We use `mousedown` instead of `click` because `click` fires after `mouseup`, which can cause issues with button click handlers running before the outside-click handler.

---

### Q25: What would happen if the database goes down? How does the frontend handle API failures?

**Answer:** The frontend handles failures at multiple levels:

1. **Placeholder data:** Most sections (HomePage, ExplorePage, CategoriesPage) have hardcoded `PLACEHOLDER_POSTS` or `PLACEHOLDER_CATEGORIES` that display when the API fails. The `.catch()` handler in `useEffect` sets state to placeholders.

2. **Error states:** Components like CommentsCard show "Couldn't load comments. Try again" with a retry button. ProfilePosts shows an error message.

3. **Loading states:** All pages show skeleton animations during loading, so users see something immediately.

4. **Empty states:** When data loads successfully but is empty, we show helpful messages like "No recipes found" or "No notifications yet."

5. **Comment operations:** Individual CRUD errors are caught and shown inline (e.g., "Could not delete this comment").

This approach is called **graceful degradation** — the app remains usable even when parts of the backend are unavailable.
