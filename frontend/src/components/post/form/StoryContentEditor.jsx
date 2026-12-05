import { useRef, useState } from 'react';
import { LuImagePlus } from 'react-icons/lu';
import { uploadPostImages } from '../../../services/postService';
import { FieldError, FormCard, inputClass } from './FormControls';

export default function StoryContentEditor({ value, onChange, error }) {
  const textareaRef = useRef(null);
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const insertImage = async (file) => {
    if (!file) return;
    setUploadError('');
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Each image must be 5MB or smaller.');
      return;
    }
    setUploading(true);
    try {
      const [url] = await uploadPostImages([file]);
      const textarea = textareaRef.current;
      const start = textarea ? textarea.selectionStart : value.length;
      const end = textarea ? textarea.selectionEnd : value.length;
      const before = value.slice(0, start).replace(/\s*$/, '');
      const after = value.slice(end).replace(/^\s*/, '');
      const block = `![](${url})`;
      onChange([before, block, after].filter(Boolean).join('\n\n'));
    } catch (err) {
      setUploadError(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <FormCard title="Story" className="lg:p-7">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-[#9B9490]">
            Leave an empty line between paragraphs. Add a caption inside <code>![caption](...)</code>.
          </p>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-[#A94F36] text-[#A94F36] text-xs lg:text-[13px] font-medium hover:bg-[#F0DDD8] disabled:opacity-50 transition-colors"
          >
            <LuImagePlus className="w-4 h-4" />
            {uploading ? 'Uploading...' : 'Insert Photo'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => insertImage(e.target.files?.[0])}
          />
        </div>
        <textarea
          id="content"
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={16}
          placeholder="Tell your food story..."
          aria-label="Story content"
          className={inputClass(error, 'px-3.5 lg:px-4 py-3 leading-[1.7] resize-y min-h-[240px]')}
        />
        {(uploadError || error) && <FieldError>{uploadError || error}</FieldError>}
      </div>
    </FormCard>
  );
}
