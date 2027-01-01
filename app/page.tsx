import SitePage from "@/components/SitePage";

export default function Home() {
  return (
    <SitePage
      opening={
        <section className="flex min-h-svh flex-col items-center px-5 pt-[max(7rem,19svh)] text-center sm:px-10">
          <h1 className="type-hero max-w-[66rem] text-[2.75rem] sm:text-6xl lg:text-[5.5rem]">
            See exactly how much your ETFs actually overlap.
          </h1>
          <p className="mt-6 max-w-[40rem] text-balance text-lg leading-relaxed text-on-night md:text-xl">
            Compare two ETFs to uncover shared holdings, industry differences, and
            diversification risk, backed by real fund data.
          </p>
          <a
            href="#compare"
            className="mt-8 rounded-full bg-white px-8 py-4 text-lg font-semibold text-ink transition-colors duration-200 hover:bg-[#dfe6fa]"
          >
            Compare two ETFs
          </a>
        </section>
      }
    />
  );
}
