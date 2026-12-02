import { useState } from 'react';
import { FiMail, FiMapPin, FiPhone, FiCheckCircle } from 'react-icons/fi';
import { sendContact } from '../../services/siteService';

const SUBJECTS = ['General question', 'Recipe feedback', 'Report a problem', 'Partnership', 'Other'];

const CONTACT_INFO = [
  { icon: FiMail, label: 'Email', value: 'hello@thedailyplate.com' },
  { icon: FiMapPin, label: 'Location', value: 'New York, NY, United States' },
  { icon: FiPhone, label: 'Phone', value: '+1 (555) 123-4567' },
];

const FAQS = [
  { q: 'How do I create an account?', a: "Click 'Create Post' and you'll be prompted to sign up." },
  { q: 'Can I edit a published recipe?', a: 'Yes, you can edit your recipes anytime from your profile.' },
  { q: 'How do ratings work?', a: 'Users can rate recipes 1–5 stars. Each user rates once.' },
];

const EMPTY_FORM = { name: '', email: '', subject: '', message: '' };
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

// Kiem tra form, tra ve object loi theo tung o (rong = hop le)
const validate = (f) => {
  const errors = {};
  if (!f.name.trim()) errors.name = 'Vui lòng nhập họ tên';
  if (!f.email.trim()) errors.email = 'Vui lòng nhập email';
  else if (!EMAIL_REGEX.test(f.email.trim())) errors.email = 'Email không hợp lệ';
  if (!f.subject) errors.subject = 'Vui lòng chọn chủ đề';
  if (f.message.trim().length < 10) errors.message = 'Nội dung tối thiểu 10 ký tự';
  else if (f.message.length > 2000) errors.message = 'Nội dung tối đa 2000 ký tự';
  return errors;
};

const inputClass = (hasError) =>
  `w-full rounded-lg border bg-cream px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-gray-400 focus:bg-white ${
    hasError ? 'border-red-400 focus:border-red-500' : 'border-cream-dark focus:border-primary'
  }`;

export default function ContactUsPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null); // { type: 'success' | 'error', message }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Sua o nao thi xoa loi o do
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResult(null);

    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSending(true);
    try {
      const res = await sendContact({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject,
        message: form.message.trim(),
      });
      setResult({ type: 'success', message: res.message || 'Đã gửi liên hệ, chúng tôi sẽ phản hồi sớm!' });
      setForm(EMPTY_FORM);
    } catch (err) {
      setResult({
        type: 'error',
        message: err?.response?.data?.message || 'Không gửi được tin nhắn. Vui lòng thử lại sau.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-cream">
      {/* Tieu de */}
      <section className="px-4 pb-6 pt-10 text-center md:pb-10 md:pt-16">
        <h1 className="font-heading text-3xl font-bold text-secondary md:text-4xl">Contact Us</h1>
        <p className="mt-2 text-sm text-gray-500">
          Have a question or feedback? We&apos;d love to hear from you.
        </p>
      </section>

      <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-14 sm:px-6 lg:grid-cols-3 lg:gap-6 lg:px-8 lg:pb-20">
        {/* Thong tin lien he: mobile nam tren cung, desktop nam cot phai */}
        <div className="order-1 space-y-3 lg:order-none lg:col-start-3 lg:row-start-1">
          {CONTACT_INFO.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon size={18} />
              </div>
              <div>
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-sm font-semibold text-secondary">{value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Form: desktop chiem 2 cot ben trai */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="order-2 rounded-xl bg-white p-5 shadow-sm md:p-7 lg:order-none lg:col-span-2 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start"
        >
          <h2 className="font-heading text-xl font-bold text-secondary md:text-2xl">Send us a Message</h2>

          {result && (
            <div
              role={result.type === 'error' ? 'alert' : 'status'}
              className={`mt-4 flex items-start gap-2 rounded-lg px-4 py-3 text-sm ${
                result.type === 'success'
                  ? 'bg-green-50 text-green-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {result.type === 'success' && <FiCheckCircle className="mt-0.5 shrink-0" />}
              <span>{result.message}</span>
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="mb-1 block text-xs font-medium text-secondary">Full Name</label>
              <input id="name" name="name" value={form.name} onChange={handleChange}
                placeholder="Your name" className={inputClass(errors.name)} />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="email" className="mb-1 block text-xs font-medium text-secondary">Email</label>
              <input id="email" name="email" type="email" value={form.email} onChange={handleChange}
                placeholder="your@email.com" className={inputClass(errors.email)} />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="subject" className="mb-1 block text-xs font-medium text-secondary">Subject</label>
            <select id="subject" name="subject" value={form.subject} onChange={handleChange}
              className={`${inputClass(errors.subject)} ${form.subject ? '' : 'text-gray-400'}`}>
              <option value="" disabled>Select a subject</option>
              {SUBJECTS.map((s) => (
                <option key={s} value={s} className="text-gray-800">{s}</option>
              ))}
            </select>
            {errors.subject && <p className="mt-1 text-xs text-red-600">{errors.subject}</p>}
          </div>

          <div className="mt-4">
            <label htmlFor="message" className="mb-1 block text-xs font-medium text-secondary">Message</label>
            <textarea id="message" name="message" rows={5} value={form.message} onChange={handleChange}
              placeholder="Type your message here..." className={`${inputClass(errors.message)} resize-y`} />
            {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message}</p>}
          </div>

          <button type="submit" disabled={sending}
            className="mt-5 w-full rounded-lg bg-primary py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60">
            {sending ? 'Đang gửi...' : 'Send Message'}
          </button>
        </form>

        {/* FAQ: mobile nam duoi form, desktop nam cot phai duoi thong tin lien he */}
        <div className="order-3 rounded-xl bg-white p-5 shadow-sm lg:order-none lg:col-start-3 lg:row-start-2 lg:self-start">
          <h2 className="font-heading text-lg font-bold text-secondary">Frequently Asked</h2>
          <ul className="mt-3 divide-y divide-cream-dark">
            {FAQS.map((f) => (
              <li key={f.q} className="py-3">
                <p className="text-sm font-semibold text-secondary">{f.q}</p>
                <p className="mt-1 text-xs text-gray-500">{f.a}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}