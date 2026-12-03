import { useEffect, useState } from 'react';
import { FiSearch, FiShare2, FiUsers } from 'react-icons/fi';
import { LuFlame } from 'react-icons/lu';
import { getAbout } from '../../services/siteService';

// Noi dung mac dinh (dung khi DB chua co site_content cho trang about)
const DEFAULT_MISSION = {
  title: 'Bringing People Together Through Food',
  text:
    'The Daily Plate was born from a simple belief: food is more than just sustenance — it’s a universal language that connects cultures, families, and friends. We created this platform to give everyone a space to share their culinary journey, whether you’re a seasoned chef or just starting to explore the kitchen.',
  image:
    'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=900&h=600&fit=crop',
};

const DEFAULT_STATS = [
  { value: '12,000+', label: 'Recipes Shared' },
  { value: '8,000+', label: 'Community Members' },
  { value: '50,000+', label: 'Monthly Visitors' },
  { value: '4.8/5', label: 'Average Rating' },
];

const VALUES = [
  { icon: FiSearch, title: 'Discover', text: 'Explore a world of flavors and find recipes that inspire your next meal.' },
  { icon: LuFlame, title: 'Cook', text: 'Turn inspiration into reality with easy-to-follow recipes from real people.' },
  { icon: FiShare2, title: 'Share', text: 'Share your culinary creations and food stories with a supportive community.' },
  { icon: FiUsers, title: 'Connect', text: 'Build relationships with fellow food enthusiasts who share your passion.' },
];

export default function AboutUsPage() {
  const [mission, setMission] = useState(DEFAULT_MISSION);
  const [stats, setStats] = useState(DEFAULT_STATS);

  // Lay noi dung tu GET /api/about; loi hoac rong thi giu noi dung mac dinh
  useEffect(() => {
    getAbout()
      .then((res) => {
        const data = res?.data || {};
        if (data.mission) setMission({ ...DEFAULT_MISSION, ...data.mission });
        if (Array.isArray(data.stats) && data.stats.length) setStats(data.stats);
      })
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-secondary py-16 md:py-24">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h1 className="font-heading text-3xl font-bold text-white md:text-5xl">
            About The Daily Plate
          </h1>
          <p className="mt-4 text-sm text-gray-300 md:text-base">
            A community where food lovers come together to discover, cook, share, and connect.
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="bg-cream py-12 md:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 md:grid-cols-2 md:gap-14 lg:px-8">
          <img
            src={mission.image}
            alt="People cooking together"
            className="h-56 w-full rounded-2xl object-cover shadow-sm md:h-80"
            loading="lazy"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Our Mission</p>
            <h2 className="mt-3 font-heading text-2xl font-bold text-secondary md:text-3xl">
              {mission.title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-gray-600 md:text-base">{mission.text}</p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-white py-12 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="md:text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Our Values</p>
            <h2 className="mt-3 font-heading text-2xl font-bold text-secondary md:text-3xl">
              What Drives Us
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 md:mt-12 lg:grid-cols-4 lg:gap-6">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-xl bg-cream p-5 text-center md:p-6">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon size={20} />
                </div>
                <h3 className="mt-4 font-heading text-base font-bold text-secondary">{title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-gray-600 md:text-sm">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-cream py-10 md:py-14">
        <div className="mx-auto grid max-w-6xl grid-cols-4 gap-2 px-4 text-center sm:px-6 lg:px-8">
          {stats.map((s) => (
            <div key={s.label}>
              <p className="font-heading text-lg font-bold text-primary sm:text-2xl md:text-4xl">{s.value}</p>
              <p className="mt-1 text-[10px] text-gray-500 sm:text-xs md:text-sm">{s.label}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}