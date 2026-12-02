import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { COUNCIL_JDS } from "../../data/councilJds";
import {
  Briefcase,
  Search,
  Users,
  CheckCircle2,
  X,
  ArrowRight,
  FileText,
  Sparkles,
} from "lucide-react";

const CATEGORIES = [
  "All",
  "Governance & Operations",
  "Academics & Skills",
  "Wellness & Campus Life",
  "Career & Innovation",
];

export default function CouncilJdsSection() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeJd, setActiveJd] = useState(null);

  const filteredJds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COUNCIL_JDS.filter((jd) => {
      if (selectedCategory !== "All" && jd.category !== selectedCategory) return false;
      if (!q) return true;
      const respText = jd.responsibilities
        .map((r) => `${r.heading} ${r.items.join(" ")}`)
        .join(" ")
        .toLowerCase();
      return (
        jd.title.toLowerCase().includes(q) ||
        jd.aboutRole.toLowerCase().includes(q) ||
        jd.category.toLowerCase().includes(q) ||
        respText.includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  return (
    <section
      id="council-jds"
      className="max-w-7xl mx-auto px-6 py-14 border-t border-slate-200/80 w-full"
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-[11px] font-bold uppercase tracking-wider mb-2">
            <Briefcase size={13} />
            <span>Open Campus Council Directory &amp; JDs</span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Council Roles &amp; Job Descriptions (JD)
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-2xl">
            Har student bina login ke sabhi 12 campus council posts ki zimmedariyan, open positions aur requirements yahan dekh sakta hai.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search council post or JD..."
            className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-7">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              selectedCategory === cat
                ? "bg-indigo-600 text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Cards Grid */}
      {filteredJds.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
          No council posts matched &ldquo;{searchQuery}&rdquo;. Try another keyword or reset the filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredJds.map((jd) => (
            <div
              key={jd.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md hover:border-indigo-200 transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {jd.category}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    <Users size={11} />
                    {jd.openPositions}
                  </span>
                </div>

                <h4 className="text-base font-bold text-slate-900 leading-snug">
                  {jd.title}
                </h4>

                <p className="mt-2 text-xs text-slate-600 leading-relaxed line-clamp-3">
                  {jd.aboutRole}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Key Highlights
                  </p>
                  {jd.responsibilities.slice(0, 2).map((r, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-xs text-slate-700">
                      <CheckCircle2 size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                      <span className="line-clamp-1">{r.heading.replace(/^\d+\.\s*/, "")}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveJd(jd)}
                className="mt-5 w-full inline-flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition"
              >
                <span className="inline-flex items-center gap-1.5">
                  <FileText size={14} />
                  View Full JD
                </span>
                <ArrowRight size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Full JD Modal */}
      {activeJd && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveJd(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-indigo-950 to-indigo-800 text-white flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/15 text-indigo-100">
                    {activeJd.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400/20 text-emerald-200">
                    Open Positions: {activeJd.openPositions}
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold">{activeJd.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveJd(null)}
                className="p-1.5 rounded-lg text-indigo-200 hover:text-white hover:bg-white/10 transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs sm:text-sm text-slate-700">
              {/* About the Role */}
              <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-900 mb-1.5">
                  About the Role
                </h4>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {activeJd.aboutRole}
                </p>
              </div>

              {/* Key Responsibilities */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Key Responsibilities
                </h4>
                <div className="space-y-3">
                  {activeJd.responsibilities.map((sec, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5"
                    >
                      <h5 className="text-xs font-bold text-slate-900">{sec.heading}</h5>
                      <ul className="space-y-1 text-xs text-slate-600 list-disc list-inside">
                        {sec.items.map((item, j) => (
                          <li key={j} className="leading-relaxed">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Most Important Tasks (if any) */}
              {activeJd.mostImportantTasks && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                    <Sparkles size={13} />
                    Most Important Tasks
                  </h4>
                  <ul className="space-y-1 text-xs text-amber-950 list-disc list-inside">
                    {activeJd.mostImportantTasks.map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Requirements */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Requirements
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {activeJd.requirements.map((req, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
              <Link
                to="/feedback"
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Have feedback for this council? Submit here &rarr;
              </Link>
              <button
                type="button"
                onClick={() => setActiveJd(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
