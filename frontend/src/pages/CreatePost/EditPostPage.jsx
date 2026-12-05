import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams, useLocation } from 'react-router-dom';
import PostForm from '../../components/post/form/PostForm';
import { getPost } from '../../services/postService';
import { postToForm } from '../../utils/postForm';
import { getPostLink } from '../../utils/post';
import api from '../../services/api';

export default function EditPostPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [initialForm, setInitialForm] = useState(null);
  const [post, setPost] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Edit Post | The Daily Plate';
    getPost(id)
      .then((data) => {
        setPost(data);
        setInitialForm(postToForm(data));
      })
      .catch((err) => {
        const code = err.response?.status;
        if (code === 404) setError('Post not found.');
        else if (code === 403) setError('You do not have permission to edit this post.');
        else setError('Failed to load post.');
      });
  }, [id]);

  if (!localStorage.getItem('token')) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (error) {
    return (
      <div className="bg-[#F7F2E8] min-h-[70vh] flex items-center justify-center">
        <p className="text-gray-600">{error}</p>
      </div>
    );
  }

  if (!initialForm) {
    return (
      <div className="bg-[#F7F2E8] min-h-[70vh] flex items-center justify-center">
        <p className="text-gray-500">Loading post...</p>
      </div>
    );
  }

  const handleSubmit = async (payload, status) => {
    const { data } = await api.put(`/posts/${id}`, payload);
    navigate(getPostLink(data.data), { replace: true });
  };

  return (
    <PostForm
      initialForm={initialForm}
      onSubmit={handleSubmit}
      header={
        <>
          <h1 className="font-heading font-bold text-2xl lg:text-[32px] text-[#252525]">Edit Post</h1>
          <p className="text-sm lg:text-[15px] text-[#6B6560]">Update your {post?.type === 'story' ? 'food story' : 'recipe'}</p>
        </>
      }
    />
  );
}
