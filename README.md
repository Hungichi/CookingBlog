# The Daily Plate - Cooking Blog

A food blog platform that allows users to share recipes, food stories, explore dishes, and interact with the community.

## Project Structure

```
backend/src/
  config/         # Database & environment config
  controllers/    # API logic handlers
  middlewares/    # Auth, error handling
  models/         # Mongoose models (MongoDB)
  routes/         # API route definitions
  utils/          # Helper functions

frontend/src/
  assets/         # Images, fonts
  components/
    layout/       # Navbar, Footer, Mobile Nav
    common/       # Card, Button, Input, ...
  hooks/          # Custom React hooks
  pages/          # Pages following the design
  services/       # API call functions
```

## Team Assignment (4 Members)

> Each member is responsible for a complete feature: UI -> API -> Database.
> Each member has at least one full CRUD feature (Create - Update - Delete).

---

### Duong Thi Dieu Linh — Post & Recipe Management

**Main CRUD:** Posts / Recipes (Create, Update, Delete)

| Desktop | Mobile |
|---------|--------|
| Create Post Page | Mobile Create Post |
| Edit Post Page | Mobile Edit Post |
| Recipe Detail Page | Mobile Recipe Detail |
| Food Story Detail Page | Mobile Food Story Detail |

**Components:** Recipe Card, Food Story Card

**API:**
- `POST /api/posts` — Create a post
- `GET /api/posts/:id` — View post details
- `PUT /api/posts/:id` — Update a post
- `DELETE /api/posts/:id` — Delete a post

**Database:** posts, post_images, recipes, ingredients, instructions, nutrition, tags, post_tags

---

### Dang Duc Viet — User & Authentication

**Main CRUD:** User Accounts (Register, Update Profile, Delete Account)

| Desktop | Mobile |
|---------|--------|
| Login Page | Mobile Login |
| Register Page | Mobile Register |
| Forgot Password Page | Mobile Forgot Password |
| User Profile Page | Mobile User Profile |

**Components:** Creator Card

**API:**
- `POST /api/auth/register` — Register
- `POST /api/auth/login` — Login
- `POST /api/auth/forgot-password` — Forgot password
- `GET /api/users/:id` — View profile
- `PUT /api/users/:id` — Update profile
- `DELETE /api/users/:id` — Delete account
- `POST /api/users/:id/follow` — Follow a user
- `DELETE /api/users/:id/follow` — Unfollow a user

**Database:** users, password_resets, sessions, follows

---

### Phan Lac Hung — Explore, Comments & Social

**Main CRUD:** Comments (Create, Update, Delete)

| Desktop | Mobile |
|---------|--------|
| Homepage | Mobile Homepage |
| Explore Page | Mobile Explore |
| Categories Page | Mobile Categories |
| Saved Posts Page | Mobile Saved Posts |
| Notifications Page | Mobile Notifications |

**Components:** Category Card, Desktop Navbar, Footer, Mobile Bottom Nav, Mobile Header

**API:**
- `GET /api/posts` — List posts (home, explore, filter)
- `GET /api/categories` — List categories
- `POST/PUT/DELETE /api/comments` — Comment CRUD
- `POST/DELETE /api/posts/:id/like` — Like / Unlike
- `POST /api/posts/:id/rate` — Rate a post
- `POST/DELETE /api/saved-posts` — Save / Unsave
- `POST/PUT/DELETE /api/collections` — Collection CRUD
- `GET /api/notifications` — Notifications

**Database:** comments, likes, ratings, saved_posts, collections, categories, notifications

---

### Tran Bao Linh — Admin Panel

**Main CRUD:** Reports (Create, Resolve, Delete) + Manage users/posts/comments

| Desktop | Mobile |
|---------|--------|
| Admin Dashboard | — |
| Admin User Management | — |
| Admin Post Management | — |
| Admin Comment Moderation | — |
| Admin Report Management | — |
| About Us Page | Mobile About Us |
| Contact Us Page | Mobile Contact Us |

**Components:** Empty State, Loading State, Error State

**API:**
- `GET /api/admin/dashboard` — Dashboard overview
- `GET/PUT/DELETE /api/admin/users` — User management
- `GET/PUT/DELETE /api/admin/posts` — Post management
- `GET/PUT/DELETE /api/admin/comments` — Comment moderation
- `POST/GET/PUT/DELETE /api/admin/reports` — Report management
- `POST /api/contact` — Submit contact form

**Database:** reports, contact_messages, admin_logs, site_content

---

## Summary

| Member | Feature | Full CRUD | Screens | Components |
|--------|---------|-----------|---------|------------|
| Duong Thi Dieu Linh | Post & Recipe Management | Posts (Create/Update/Delete) | 8 | 2 |
| Dang Duc Viet | User & Authentication | Accounts (Register/Update/Delete) | 8 | 1 |
| Phan Lac Hung | Explore, Comments & Social | Comments (Create/Update/Delete) | 10 | 5 |
| Tran Bao Linh | Admin Panel | Reports (Create/Resolve/Delete) | 9 | 3 |

## Branch & Commit Conventions

```
feature/DieuLinh-post-management
feature/DucViet-user-auth
feature/LacHung-explore-social
feature/BaoLinh-admin-panel
```

```
feat(post): add create post form with ingredients
feat(auth): implement login with JWT
feat(comment): add comment CRUD on recipe detail
feat(admin): build dashboard with metrics
```
