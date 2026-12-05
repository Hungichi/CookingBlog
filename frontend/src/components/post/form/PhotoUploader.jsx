import { useRef, useState } from 'react';
import { LuUpload, LuX } from 'react-icons/lu';
import { uploadPostImages } from '../../../services/postService';
import { MAX_PHOTOS } from '../../../utils/postForm';
import { FieldError } from './FormControls';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE = 5 * 1024 * 1024;

export default function PhotoUploader({ images, onChange, error }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(null);
  const [uploadError, setUploadError] = useState('');

  const remaining = MAX_PHOTOS - images.length;
  const uploading = progress !== null;

  const handleFiles = async (fileList) => {
    setUploadError('');
    const files = Array.from(fileList || []);
    if (!files.length) return;

    if (files.some((file) => !ACCEPTED.includes(file.type))) {
      setUploadError('Only JPG, PNG, WEBP or GIF images are allowed.');
      return;
    }
    if (files.some((file) => file.size > MAX_SIZE)) {
      setUploadError('Each image must be 5MB or smaller.');
      return;
    }
    if (files.length > remaining) {
      setUploadError(`You can add ${remaining} more photo${remaining === 1 ? '' : 's'} (max ${MAX_PHOTOS}).`);
      return;
    }

    setProgress(0);
    try {
      const urls = await uploadPostImages(files, setProgress);
      onChange([...images, ...urls]);
    } catch (err) {
      setUploadError(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const remove = (url) => onChange(images.filter((item) => item !== url));
  const makeCover = (url) => onChange([url, ...images.filter((item) => item !== url)]);

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (!uploading && remaining > 0) handleFiles(event.dataTransfer.files);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-[#252525]">Photos *</span>

      {remaining > 0 && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          disabled={uploading}
          className={`h-[100px] lg:h-40 rounded-[10px] border lg:border-2 border-dashed flex flex-col items-center justify-center gap-2 lg:gap-3 transition-colors ${
            dragging ? 'border-[#A94F36] bg-[#F0DDD8]' : 'bg-white lg:bg-[#F7F2E8]'
          } ${error && !images.length ? 'border-[#C0392B]' : !dragging ? 'border-[#E2DDD6] hover:border-[#A94F36]' : ''}`}
        >
          <LuUpload className="w-6 h-6 lg:w-8 lg:h-8 text-[#9B9490]" />
          {uploading ? (
            <span className="text-[13px] lg:text-sm text-[#6B6560]">Uploading... {progress}%</span>
          ) : (
            <>
              <span className="text-[13px] lg:text-sm text-[#9B9490] lg:text-[#6B6560]">
                <span className="lg:hidden">Tap to add photos</span>
                <span className="hidden lg:inline">Drag &amp; drop photos here or click to browse</span>
              </span>
              <span className="hidden lg:block text-xs text-[#9B9490]">Supports JPG, PNG. Max 5MB per image.</span>
            </>
          )}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(',')}
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {images.length > 0 && (
        <ul className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2 lg:gap-3 mt-1">
          {images.map((url, index) => (
            <li key={url} className="relative group aspect-[4/3] rounded-[10px] overflow-hidden bg-[#F0EBE3]">
              <img src={url} alt={`Photo ${index + 1}`} className="w-full h-full object-cover" />
              {index === 0 ? (
                <span className="absolute left-1.5 bottom-1.5 bg-[#A94F36] text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  Cover
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => makeCover(url)}
                  className="absolute left-1.5 bottom-1.5 bg-white/90 text-[#252525] text-[10px] font-medium px-2 py-0.5 rounded-full opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 transition-opacity"
                >
                  Set as cover
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(url)}
                aria-label={`Remove photo ${index + 1}`}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 text-[#252525] hover:text-[#C0392B] flex items-center justify-center"
              >
                <LuX size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {(uploadError || error) && <FieldError>{uploadError || error}</FieldError>}
    </div>
  );
}
