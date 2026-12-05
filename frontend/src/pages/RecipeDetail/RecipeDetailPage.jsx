import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { LuChevronRight, LuPencil } from 'react-icons/lu';
import { useAuth } from '../../context/AuthContext';
import RecipeGallery from './components/RecipeGallery';
import RecipeInfo from './components/RecipeInfo';
import IngredientsCard from './components/IngredientsCard';
import InstructionsCard from './components/InstructionsCard';
import RecipeSidebar from './components/RecipeSidebar';
import PostPageStatus from '../../components/post/PostPageStatus';
import CommentsCard from '../../components/post/comments/CommentsCard';
import usePostDetail from '../../hooks/usePostDetail';
import useRating from '../../hooks/useRating';
import { getRelatedRecipes } from '../../services/postService';

function collectImages(post) {
  const images = [post.coverImage, ...(post.images || []), ...(post.steps || []).map((step) => step.image)];
  return [...new Set(images.filter(Boolean))];
}

function Breadcrumb({ post }) {
  const items = [
    { label: 'Home', to: '/' },
    { label: 'Recipes', to: '/explore' },
  ];
  if (post.category?.name) items.push({ label: post.category.name, to: `/categories/${post.category._id}` });

  return (
    <nav aria-label="Breadcrumb" className="hidden lg:flex items-center gap-2 py-4 text-[13px] text-[#9B9490]">
      {items.map((item) => (
        <span key={item.to} className="flex items-center gap-2">
          <Link to={item.to} className="hover:text-[#A94F36] transition-colors">
            {item.label}
          </Link>
          <LuChevronRight size={14} />
        </span>
      ))}
      <span className="font-medium text-[#252525] truncate max-w-xs">{post.title}</span>
    </nav>
  );
}

export default function RecipeDetailPage() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const { post, status, retry, requireLogin, liked, likesCount, saved, shareLabel, like, save, share } =
    usePostDetail(id);
  const rating = useRating(status === 'ready' ? post : null, requireLogin);
  const [related, setRelated] = useState([]);

  useEffect(() => {
    setRelated([]);
    if (status !== 'ready' || post?.type !== 'recipe') return undefined;
    const controller = new AbortController();
    getRelatedRecipes(post, 3, { signal: controller.signal })
      .then(setRelated)
      .catch(() => {});
    return () => controller.abort();
  }, [status, post]);

  if (status !== 'ready') return <PostPageStatus status={status} label="recipe" onRetry={retry} />;
  if (post.type === 'story') return <Navigate to={`/story/${post._id}`} replace />;

  const authorId = post.author?._id || post.author;
  const isOwner = me && String(me.id) === String(authorId);

  return (
    <div className="bg-[#F7F2E8] font-['DM_Sans',sans-serif] pb-12">
      <div className="max-w-[1440px] mx-auto lg:px-12">
        <div className="flex items-center justify-between">
          <Breadcrumb post={post} />
          {isOwner && (
            <Link
              to={`/edit/${post._id}`}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E2DDD6] text-sm font-medium text-[#6B6560] hover:border-[#A94F36] hover:text-[#A94F36] transition-colors"
            >
              <LuPencil size={15} /> Edit
            </Link>
          )}
        </div>

        <div className="grid lg:grid-cols-[minmax(0,680fr)_minmax(0,632fr)] lg:gap-8 lg:pb-8">
          <RecipeGallery key={post._id} images={collectImages(post)} title={post.title} />
          <RecipeInfo
            post={post}
            rating={rating}
            liked={liked}
            likesCount={likesCount}
            saved={saved}
            shareLabel={shareLabel}
            onLike={like}
            onSave={save}
            onShare={share}
          />
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-2 lg:gap-8 items-start">
          <div className="flex flex-col lg:gap-8 min-w-0">
            <IngredientsCard key={post._id} ingredients={post.ingredients} baseServings={post.servings} />
            <InstructionsCard steps={post.steps} />
            <CommentsCard key={`comments-${post._id}`} postId={post._id} initialCount={post.commentsCount || 0} />
          </div>
          <RecipeSidebar tags={post.tags} related={related} />
        </div>
      </div>
    </div>
  );
}
