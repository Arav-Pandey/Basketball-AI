import { Link } from "react-router-dom";
import { sections } from "./Citations/Citations";
import type { Section } from "./Citations/Citations";

function SectionCard({ section }: { section: Section }) {
  return (
    <Link
      to={`/sections/${section.id}`}
      className=" cursor-pointer
        group
        relative
        overflow-hidden
        rounded-3xl
        border border-orange-500/20
        bg-linear-to-br from-zinc-900 via-neutral-900 to-black
        p-7
        text-left
        transition-all
        duration-300
        hover:-translate-y-2
        hover:border-orange-400
        hover:shadow-[0_0_35px_rgba(249,115,22,0.25)]
      "
    >
      <div className="absolute left-0 top-0 h-1 w-full bg-linear-to-r from-orange-500 via-amber-400 to-orange-600" />
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-orange-500/10 blur-3xl transition-all duration-300 group-hover:bg-orange-500/20" />
      <div className="relative z-10">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-wide text-white">
            {section.title}
          </h2>
          <div className="rounded-full bg-orange-500/15 p-2 text-orange-400 transition group-hover:scale-110">
            🏀
          </div>
        </div>
        <p className="leading-7 text-zinc-400">{section.description}</p>
        <div className="mt-6 flex items-center gap-2 text-orange-400 transition-all group-hover:translate-x-2">
          <span className="text-sm font-semibold uppercase tracking-widest">
            Learn More
          </span>
          <span className="text-lg">→</span>
        </div>
      </div>
    </Link>
  );
}

export default function Demo() {
  return (
    <div className="w-full min-h-screen overflow-hidden px-3 pb-20 pt-20 text-center sm:px-6 lg:px-10">
      <div className="relative flex min-h-screen flex-col items-center justify-start p-3 text-white sm:p-4 lg:p-6">
        <div className="w-full max-w-6xl">
          <div className="relative w-full rounded-3xl border border-orange-500/20 bg-linear-to-br from-zinc-900 via-neutral-900 to-black p-5 shadow-[0_0_30px_rgba(249,115,22,0.12)] sm:p-8 lg:p-10">
            <div className="relative z-10 text-center">
              <p className="text-sm uppercase tracking-[0.35em] text-orange-400">
                Basketball AI
              </p>

              <h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
                Our Focus
              </h1>

              <p className="mt-6 text-base leading-7 text-zinc-300 sm:mt-8 sm:text-lg sm:leading-8 lg:text-xl lg:leading-9">
                Basketball AI brings a premium basketball training experience
                directly to your browser. Using computer vision and
                biomechanical analysis, it evaluates your shooting form,
                identifies areas for improvement, and delivers personalized
                feedback to help you become a more consistent shooter.
              </p>
            </div>
          </div>
        </div>
        <div className="mt-12 w-full max-w-6xl sm:mt-16">
          <h2 className="mb-6 text-center text-2xl font-bold sm:text-3xl">
            How Basketball AI Works
          </h2>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="group rounded-3xl border border-orange-500/20 bg-linear-to-br from-zinc-900 via-neutral-900 to-black p-6 text-center transition hover:-translate-y-2 hover:border-orange-400 hover:shadow-[0_0_30px_rgba(249,115,22,0.2)] sm:p-7">
              <div className="mb-4 text-4xl">🎥</div>

              <p className="text-orange-400 uppercase tracking-[0.2em] text-sm">
                Step 1
              </p>

              <h3 className="mt-2 text-2xl font-bold text-white">
                Analyze Your Shot
              </h3>

              <p className="mt-4 leading-7 text-zinc-400">
                Upload or record your jump shot and Basketball AI detects your
                body joints frame by frame.
              </p>
            </div>

            <div className="group rounded-3xl border border-orange-500/20 bg-linear-to-br from-zinc-900 via-neutral-900 to-black p-7 transition hover:-translate-y-2 hover:border-orange-400 hover:shadow-[0_0_30px_rgba(249,115,22,0.2)]">
              <div className="mb-4 text-4xl">📊</div>

              <p className="text-orange-400 uppercase tracking-[0.2em] text-sm">
                Step 2
              </p>

              <h3 className="mt-2 text-2xl font-bold text-white">
                Receive Detailed Feedback
              </h3>

              <p className="mt-4 leading-7 text-zinc-400">
                Your mechanics are evaluated across multiple areas including
                foot placement, knee bend, elbow alignment, and more
              </p>
            </div>

            <div className="group rounded-3xl border border-orange-500/20 bg-linear-to-br from-zinc-900 via-neutral-900 to-black p-7 transition hover:-translate-y-2 hover:border-orange-400 hover:shadow-[0_0_30px_rgba(249,115,22,0.2)]">
              <div className="mb-4 text-4xl">🏀</div>

              <p className="text-orange-400 uppercase tracking-[0.2em] text-sm">
                Step 3
              </p>

              <h3 className="mt-2 text-2xl font-bold text-white">
                Compare to the Pros
              </h3>

              <p className="mt-4 leading-7 text-zinc-400">
                See how your shot compares to one of the best basketball shooter
                of all time, Stephen Curry
              </p>
            </div>
          </div>
        </div>
        <div className="w-full max-w-6xl">
          <h1 className="mt-12 mb-8 text-center text-2xl font-bold sm:mt-16 sm:text-3xl lg:text-4xl">
            Sources
          </h1>
          {/* Cards with previews  */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sections.map((section) => (
              <SectionCard key={section.id} section={section} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
