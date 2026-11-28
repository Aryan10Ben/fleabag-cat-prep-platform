export default function DashboardLoading() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center text-white overflow-hidden">
      {/* Fleabag painting background */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105"
        style={{ backgroundImage: "url('/fleabag-bg.jpg')" }}
      ></div>
      {/* Dark cinematic overlay */}
      <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"></div>
      {/* Subtle vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.5)_100%)]"></div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 space-y-8">

        {/* Slow spinning ring */}
        <div className="relative flex items-center justify-center h-24 w-24 mb-4 animate-fadeInUp">
          <div className="absolute inset-0 rounded-full border border-white/10"></div>
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-white/30 animate-spin-slow"></div>
          <div className="absolute inset-2 rounded-full border border-white/5"></div>
          <span className="text-xs font-light tracking-[0.25em] text-white/70 uppercase">
            Bored :)
          </span>
        </div>

        {/* Main text — two lines */}
        <div className="space-y-2 animate-fadeInUp-delay">
          <h2 className="font-playfair text-2xl md:text-3xl font-light tracking-wide text-white/70 leading-none">
            i Know
          </h2>
          <h2 className="font-playfair text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
            Keep doing it
          </h2>
        </div>

        {/* Decorative divider */}
        <div className="flex items-center justify-center gap-3 animate-fadeInUp-delay2">
          <div className="h-px w-16 bg-gradient-to-r from-transparent to-white/25"></div>
          <div className="h-1.5 w-1.5 rounded-full bg-white/30"></div>
          <div className="h-px w-16 bg-gradient-to-l from-transparent to-white/25"></div>
        </div>

        {/* Subtitle */}
        <p className="font-playfair text-lg md:text-xl italic font-light text-white/60 tracking-[0.15em] animate-fadeInUp-delay2">
          &ldquo;it will pass&rdquo;
        </p>
      </div>
    </div>
  );
}
