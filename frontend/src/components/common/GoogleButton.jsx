import { useEffect, useRef, useState } from 'react';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// onCredential(credential) được gọi khi người dùng chọn tài khoản Google xong
export default function GoogleButton({ onCredential, text = 'continue_with' }) {
  const ref = useRef(null);
  const cbRef = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    cbRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!CLIENT_ID) {
      setFailed(true);
      return undefined;
    }
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      if (window.google?.accounts?.id) {
        clearInterval(timer);
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (resp) => cbRef.current(resp.credential),
        });
        window.google.accounts.id.renderButton(ref.current, {
          theme: 'outline',
          size: 'large',
          text,
          shape: 'rectangular',
          width: ref.current.offsetWidth || 400,
        });
      } else if (tries > 50) {
        clearInterval(timer);
        setFailed(true);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [text]);

  if (failed) {
    return (
      <p className="rounded-lg border border-cream-dark bg-white py-3 text-center text-sm text-gray-500">
        Google sign-in is unavailable.
      </p>
    );
  }
  return <div ref={ref} className="flex w-full justify-center" />;
}