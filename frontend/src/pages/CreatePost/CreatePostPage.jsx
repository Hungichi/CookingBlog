import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LuCircleCheck } from 'react-icons/lu';
import PostForm from '../../components/post/form/PostForm';
import { createPost } from '../../services/postService';
import { createEmptyForm } from '../../utils/postForm';
import { getPostLink } from '../../utils/post';

// A draft has no public page yet, so confirm the save here instead of opening it.
function DraftSaved({ post, onCreateAnother }) {
  const noun = post.type === 'story' ? 'story' : 'recipe';
  return (
    <div className="bg-[#F7F2E8] min-h-[70vh] font-['DM_Sans',sans-serif]">
      <div role="status" className="max-w-md mx-auto px-4 py-24 flex flex-col items-center gap-3 text-center">
        <LuCircleCheck className="w-10 h-10 text-[#388E3C]" />
        <h1 className="font-heading font-bold text-2xl text-[#252525]">Draft saved</h1>
        <p className="text-sm text-[#6B6560]">
          Your {noun} &ldquo;{post.title}&rdquo; was saved as a draft. Only you can see it until you publish it.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onCreateAnother}
            className="bg-[#A94F36] text-white text-sm font-semibold px-5 py-2.5 rounded-full hover:bg-[#8F4029] transition-colors"
          >
            Create another post
          </button>
          <Link
            to="/"
            className="border border-[#E2DDD6] text-[#6B6560] text-sm font-medium px-5 py-2.5 rounded-full hover:border-[#A94F36] hover:text-[#A94F36] transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CreatePostPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [initialForm, setInitialForm] = useState(() =>
    createEmptyForm(location.state?.type === 'story' ? 'story' : 'recipe')
  );
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    document.title = 'Create Post | The Daily Plate';
  }, []);

  if (!localStorage.getItem('token')) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const AUTOSAVE_KEY = 'tdp_draft_autosave';

  const handleSubmit = async (payload, status) => {
    const post = await createPost(payload);
    localStorage.removeItem(AUTOSAVE_KEY);
    if (status === 'draft') {
      setDraft(post);
      window.scrollTo({ top: 0 });
      return;
    }
    navigate(getPostLink(post), { replace: true });
  };

  if (draft) {
    return (
      <DraftSaved
        post={draft}
        onCreateAnother={() => {
          localStorage.removeItem(AUTOSAVE_KEY);
          setInitialForm(createEmptyForm(draft.type));
          setDraft(null);
        }}
      />
    );
  }

  return (
    <PostForm
      initialForm={initialForm}
      onSubmit={handleSubmit}
      autoSaveKey={AUTOSAVE_KEY}
      header={
        <>
          <h1 className="font-heading font-bold text-2xl lg:text-[32px] text-[#252525]">Create New Post</h1>
          <p className="text-sm lg:text-[15px] text-[#6B6560]">Share your recipe or food story with the community</p>
        </>
      }
    />
  );
}
