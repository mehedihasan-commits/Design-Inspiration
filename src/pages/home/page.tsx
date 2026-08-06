import { useState } from 'react';
import SearchBar from './components/SearchBar';
import VideoCard from './components/VideoCard';
import { useYouTubeSearch } from '@/hooks/useYouTubeSearch';

const categories = [
  'All Projects',
  'Brand Identity',
  'Typography',
  'Motion',
  '3D Art',
  'Architecture',
  'Color Theory',
];

const services = [
  {
    icon: 'ri-palette-line',
    title: 'Brand Identity',
    desc: 'Crafting distinctive visual identities that resonate with audiences and stand the test of time.',
  },
  {
    icon: 'ri-movie-line',
    title: 'Motion Design',
    desc: 'Bringing ideas to life through fluid animation, cinematic storytelling, and dynamic visual narratives.',
  },
  {
    icon: 'ri-smartphone-line',
    title: 'UI/UX Design',
    desc: 'Creating intuitive digital experiences that balance aesthetic beauty with seamless functionality.',
  },
  {
    icon: 'ri-shapes-line',
    title: 'Typography',
    desc: 'Exploring the art of letterforms — from custom typefaces to expressive typographic compositions.',
  },
];

export default function Home() {
  const { videos, loading, loadingMore, error, currentQuery, hasMore, totalResults, searchVideos, loadMore } = useYouTubeSearch();
  const [activeCategory, setActiveCategory] = useState('All Projects');

  const handleCategoryClick = (cat: string) => {
    setActiveCategory(cat);
    if (cat === 'All Projects') {
      searchVideos('');
    } else if (cat === 'Brand Identity') {
      searchVideos('branding design');
    } else if (cat === 'Motion') {
      searchVideos('motion design');
    } else if (cat === '3D Art') {
      searchVideos('3D design');
    } else {
      searchVideos(cat + ' design');
    }
  };

  return (
    <div className="min-h-screen bg-background-50">
      {/* ===== HERO ===== */}
      <section className="relative min-h-screen flex items-center">
        {/* Background ambient */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 -left-32 w-[500px] h-[500px] rounded-full opacity-[0.06] blur-3xl"
            style={{ background: 'oklch(var(--primary-500))' }} />
          <div className="absolute bottom-1/4 -right-32 w-[400px] h-[400px] rounded-full opacity-[0.05] blur-3xl"
            style={{ background: 'oklch(var(--accent-500))' }} />
        </div>

        <div className="relative w-full max-w-7xl mx-auto px-6 md:px-8 pt-20 md:pt-0">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-8 animate-fade-in">
              <span className="w-12 h-px bg-primary-500/60" />
              <span className="text-xs font-medium tracking-[0.2em] uppercase text-primary-500">Creative Design Studio</span>
            </div>

            <h1 className="text-4xl md:text-6xl lg:text-7xl font-heading font-bold text-foreground-900 leading-[1.08] mb-6 animate-fade-in"
              style={{ animationDelay: '0.1s' }}
            >
              We craft<br />
              <span className="italic text-primary-500">visual identities</span><br />
              that endure.
            </h1>

            <p className="text-base md:text-lg text-foreground-600 max-w-xl leading-relaxed mb-10 animate-fade-in"
              style={{ animationDelay: '0.2s' }}
            >
              An independent design studio based in Tokyo and Berlin, collaborating with forward-thinking brands to create work that blends artistry with purpose.
            </p>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 animate-fade-in"
              style={{ animationDelay: '0.3s' }}
            >
              <button
                onClick={() => {
                  const el = document.querySelector('#work');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-8 py-3.5 bg-foreground-900 text-background-50 text-sm font-medium tracking-wide hover:bg-foreground-800 transition-colors duration-300 cursor-pointer whitespace-nowrap"
              >
                View Selected Works
              </button>
              <button
                onClick={() => {
                  const el = document.querySelector('#studio');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-8 py-3.5 border border-foreground-300/50 text-foreground-700 text-sm font-medium tracking-wide hover:border-foreground-400 hover:text-foreground-900 transition-all duration-300 cursor-pointer whitespace-nowrap"
              >
                About the Studio
              </button>
            </div>
          </div>

          {/* Scroll indicator */}
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-fade-in"
            style={{ animationDelay: '0.6s' }}
          >
            <span className="text-[10px] tracking-[0.2em] uppercase text-foreground-500">Scroll</span>
            <div className="w-px h-8 bg-gradient-to-b from-foreground-400 to-transparent" />
          </div>
        </div>
      </section>

      {/* ===== SELECTED WORKS ===== */}
      <section id="work" className="py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className="w-8 h-px bg-primary-500/60" />
                <span className="text-xs font-medium tracking-[0.2em] uppercase text-primary-500">Selected Works</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground-900">
                Recent Projects
              </h2>
            </div>

            {/* Search — subtle filter */}
            <div className="flex items-center gap-3">
              {currentQuery && (
                <span className="text-xs text-foreground-500">
                  {totalResults > 0 ? `${totalResults.toLocaleString()} results` : 'No results'}
                </span>
              )}
              <SearchBar
                onSearch={searchVideos}
                loading={loading}
                currentQuery={currentQuery}
              />
            </div>
          </div>

          {/* Category filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-6 mb-10 -mx-1 px-1 scrollbar-hide">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategoryClick(cat)}
                className={`px-4 py-2 text-xs font-medium tracking-wide whitespace-nowrap transition-all duration-300 cursor-pointer ${
                  activeCategory === cat
                    ? 'text-primary-500 border-b border-primary-500'
                    : 'text-foreground-500 border-b border-transparent hover:text-foreground-700 hover:border-foreground-400/40'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 text-sm px-4 py-3 mb-8 border border-accent-500/20"
              style={{ background: 'oklch(var(--accent-500) / 0.06)', color: 'oklch(var(--accent-400))' }}
            >
              <i className="ri-information-line" />
              <span>{error}</span>
            </div>
          )}

          {/* Loading skeleton */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="editorial-card">
                  <div className="aspect-[4/3] bg-background-200 animate-pulse" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 bg-background-300 rounded w-1/4 animate-pulse" />
                    <div className="h-5 bg-background-300 rounded w-full animate-pulse" />
                    <div className="h-4 bg-background-300 rounded w-1/3 animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : videos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24">
              <span className="text-6xl font-heading italic text-foreground-300 mb-4">&ldquo;</span>
              <h3 className="text-base font-medium text-foreground-600 mb-1">No projects found</h3>
              <p className="text-sm text-foreground-500">Try adjusting your search or filters</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {videos.map((video, index) => (
                  <VideoCard
                    key={video.id + '-' + index}
                    video={video}
                    index={index}
                  />
                ))}
              </div>

              {/* Load More */}
              {hasMore && (
                <div className="flex justify-center mt-16">
                  <button
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="group flex items-center gap-3 px-8 py-3 border border-background-300/60 text-sm font-medium text-foreground-600 hover:text-foreground-900 hover:border-foreground-400/60 transition-all duration-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <span>{loadingMore ? 'Loading...' : 'Load More Projects'}</span>
                    {!loadingMore && (
                      <i className="ri-arrow-down-line text-sm group-hover:translate-y-0.5 transition-transform duration-200" />
                    )}
                    {loadingMore && (
                      <i className="ri-loader-4-line animate-spin text-sm text-primary-500" />
                    )}
                  </button>
                </div>
              )}

              {!hasMore && videos.length > 9 && (
                <div className="flex justify-center mt-16">
                  <p className="text-xs text-foreground-500 tracking-wide">
                    End of projects &mdash; {videos.length} works shown
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ===== STUDIO / ABOUT ===== */}
      <section id="studio" className="py-24 md:py-32 border-t border-background-200/60">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-center">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className="w-8 h-px bg-primary-500/60" />
                <span className="text-xs font-medium tracking-[0.2em] uppercase text-primary-500">The Studio</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground-900 mb-6">
                Design is not<br />
                <span className="italic">what we do</span>,<br />
                it's who we are.
              </h2>
              <div className="space-y-4 text-sm text-foreground-600 leading-relaxed max-w-lg">
                <p>
                  Founded in 2018, STUDIO NIX is an independent creative practice specializing in brand identity, motion design, and digital experiences. We believe great design emerges from deep curiosity and genuine collaboration.
                </p>
                <p>
                  Our approach is rooted in research, experimentation, and a relentless pursuit of clarity. Every project begins with understanding — the brand, the audience, the cultural context. From there, we craft visual systems that are both distinctive and enduring.
                </p>
                <p>
                  Based across Tokyo and Berlin, our team brings together diverse perspectives from graphic design, typography, animation, and technology — united by a shared obsession with craft.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-8 mt-10 pt-8 border-t border-background-200/60">
                <div>
                  <span className="text-2xl font-heading font-bold text-foreground-900">120+</span>
                  <p className="text-xs text-foreground-500 mt-1">Projects delivered</p>
                </div>
                <div>
                  <span className="text-2xl font-heading font-bold text-foreground-900">28</span>
                  <p className="text-xs text-foreground-500 mt-1">Global clients</p>
                </div>
                <div>
                  <span className="text-2xl font-heading font-bold text-foreground-900">6</span>
                  <p className="text-xs text-foreground-500 mt-1">Design awards</p>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="aspect-[3/4] bg-background-100 border border-background-200/60 overflow-hidden">
                <img
                  src="https://readdy.ai/api/search-image?query=Dark%20minimalist%20creative%20design%20studio%20interior%20with%20warm%20ambient%20lighting%2C%20architectural%20concrete%20walls%2C%20large%20abstract%20art%20piece%2C%20mid-century%20modern%20furniture%2C%20moody%20atmosphere%2C%20editorial%20photography%20style%2C%20high%20contrast%20shadows%2C%20sophisticated%20creative%20workspace%20aesthetic&width=800&height=1067&seq=studio-about-01&orientation=portrait"
                  alt="STUDIO NIX creative workspace"
                  title="STUDIO NIX creative design studio interior"
                  className="w-full h-full object-cover"
                />
              </div>
              {/* Offset accent block */}
              <div className="absolute -bottom-6 -left-6 w-32 h-32 border border-primary-500/30"
                style={{ background: 'oklch(var(--primary-500) / 0.06)' }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ===== SERVICES ===== */}
      <section id="services" className="py-24 md:py-32 border-t border-background-200/60">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="flex items-center gap-3 mb-4">
            <span className="w-8 h-px bg-primary-500/60" />
            <span className="text-xs font-medium tracking-[0.2em] uppercase text-primary-500">Capabilities</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground-900 mb-14">
            What We Offer
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {services.map((svc, i) => (
              <div
                key={svc.title}
                className="editorial-card p-8 flex gap-6 group cursor-default"
                style={{ animation: `fadeInUp 0.5s ease-out ${i * 80}ms both` }}
              >
                <div className="w-12 h-12 flex items-center justify-center shrink-0 rounded-full border border-background-300/50 group-hover:border-primary-500/40 transition-colors duration-300">
                  <i className={`${svc.icon} text-lg text-primary-500`} />
                </div>
                <div>
                  <h3 className="text-base font-heading font-semibold text-foreground-900 mb-2">{svc.title}</h3>
                  <p className="text-sm text-foreground-600 leading-relaxed">{svc.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CONTACT / FOOTER ===== */}
      <section id="contact" className="py-24 md:py-32 border-t border-background-200/60">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-8 h-px bg-primary-500/60" />
              <span className="text-xs font-medium tracking-[0.2em] uppercase text-primary-500">Get in Touch</span>
            </div>
            <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground-900 mb-6 leading-[1.15]">
              Let's create<br />
              <span className="italic text-primary-500">something remarkable</span><br />
              together.
            </h2>
            <p className="text-base text-foreground-600 mb-10 leading-relaxed max-w-lg">
              Whether you're launching a new brand, reimagining an existing one, or exploring creative possibilities — we'd love to hear from you.
            </p>
            <a
              href="mailto:hello@studionix.design"
              className="inline-flex items-center gap-3 px-8 py-3.5 bg-foreground-900 text-background-50 text-sm font-medium tracking-wide hover:bg-foreground-800 transition-colors duration-300 cursor-pointer whitespace-nowrap"
            >
              <i className="ri-mail-line text-base" />
              hello@studionix.design
            </a>
          </div>

          {/* Footer bar */}
          <div className="mt-24 pt-8 border-t border-background-200/60 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-xl font-heading font-bold tracking-wider text-foreground-800">
              STUDIO<span className="font-light italic text-primary-500">NIX</span>
            </span>
            <div className="flex items-center gap-6">
              <a href="#" className="text-xs text-foreground-500 hover:text-foreground-700 transition-colors duration-200 cursor-pointer tracking-wide">Instagram</a>
              <a href="#" className="text-xs text-foreground-500 hover:text-foreground-700 transition-colors duration-200 cursor-pointer tracking-wide">Behance</a>
              <a href="#" className="text-xs text-foreground-500 hover:text-foreground-700 transition-colors duration-200 cursor-pointer tracking-wide">Dribbble</a>
              <a href="#" className="text-xs text-foreground-500 hover:text-foreground-700 transition-colors duration-200 cursor-pointer tracking-wide">LinkedIn</a>
            </div>
            <p className="text-xs text-foreground-500">
              &copy; {new Date().getFullYear()} STUDIO NIX. All rights reserved.
            </p>
          </div>
        </div>
      </section>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        html {
          scroll-behavior: smooth;
        }
      `}</style>
    </div>
  );
}