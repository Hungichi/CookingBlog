import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import PostForm from '../../components/post/form/PostForm';
import PostPageStatus from '../../components/post/PostPageStatus';
import ConfirmDialog from '../../components/post/ConfirmDialog';
import EditHeader, { DeleteButton } from './components/EditHeader';
import EditActionsCard from './components/EditActionsCard';
import EditHistoryCard from './components/EditHistoryCard';
import { deletePost, getPost, updatePost } from '../../services/postService';
import { postToForm } from '../../utils/postForm';
import { getPostLink } from '../../utils/post';
import { useAuth } from '../../context/AuthContext';

function useEditablePost(id, userId) {
  const [post, setPost] = useState(null);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    getPost(id, { signal: controller.signal })
      .then((data) => {
        const authorId = data.author?._id || data.author;
        setPost(data);
        setStatus(String(authorId) === String(userId) ? 'ready' : 'forbidden');
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        const code = err.response?.status;
        setStatus(code === 404 || code === 400 ? 'not-found' : 'error');
      });
    return () => controller.abort();
  }, [id, userId, attempt]);

  return { post, status, retry: () => setAttempt((n) => n + 1) };
}

function EditPostForm({ post }) {
  const navigate = useNavigate();
  const initialForm = useMemo(() => postToForm(post), [post]);
  const [dialog, setDialog] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const closeDialog = useCallback(() => {
    setDialog(null);
    setDeleteError('');
  }, []);

  const handleSubmit = async (payload) => {
    const updated = await updatePost(post._id, payload);
    navigate(getPostLink(updated), { replace: true });
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await deletePost(post._id);
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Could not delete this post. Please try again.');
      setDeleting(false);
    }
  };

  const noun = post.type === 'story' ? 'story' : 'recipe';

  return (
    <>
      <PostForm
        initialForm={initialForm}
        onSubmit={handleSubmit}
        lockType
        header={<EditHeader post={post} onDelete={() => setDialog({ kind: 'delete' })} />}
        renderActions={({ type, submitting, dirty, submit, reset }) => (
          <EditActionsCard
            status={post.status}
            type={type}
            submitting={submitting}
            dirty={dirty}
            onSubmit={submit}
            onDiscard={() => setDialog({ kind: 'discard', reset })}
          />
        )}
        sidebarExtra={<EditHistoryCard post={post} />}
        footer={
          <DeleteButton
            onClick={() => setDialog({ kind: 'delete' })}
            className="w-full py-2.5 rounded-[10px] font-semibold"
          />
        }
      />

      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          danger
          title={`Delete this ${noun}?`}
          message={`"${post.title}" will be removed permanently. This can't be undone.`}
          confirmLabel="Delete"
          busyLabel="Deleting..."
          busy={deleting}
          error={deleteError}
          onConfirm={handleDelete}
          onCancel={closeDialog}
        />
      )}
      {dialog?.kind === 'discard' && (
        <ConfirmDialog
          title="Discard changes?"
          message="Your edits will be lost and the form will go back to the last saved version."
          confirmLabel="Discard"
          onConfirm={() => {
            dialog.reset();
            closeDialog();
          }}
          onCancel={closeDialog}
        />
      )}
    </>
  );
}

export default function EditPostPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user, isLoggedIn } = useAuth();
  const { post, status, retry } = useEditablePost(id, user?.id);

  useEffect(() => {
    document.title = 'Edit Post | The Daily Plate';
  }, []);

  if (!isLoggedIn || !localStorage.getItem('token')) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (status !== 'ready') {
    return (
      <PostPageStatus
        status={status}
        label={post?.type === 'story' ? 'story' : 'post'}
        onRetry={retry}
        backTo={post ? getPostLink(post) : undefined}
      />
    );
  }

  return <EditPostForm key={post._id} post={post} />;
}
