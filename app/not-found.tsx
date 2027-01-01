import Link from "next/link";

export default function NotFound() {
  return (
    <main className="on-night light-field flex flex-1 flex-col items-center justify-center px-5 py-24 text-center text-white">
      <h1 className="type-hero max-w-[18ch] text-4xl sm:text-6xl">This page doesn&apos;t exist.</h1>
      <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-on-night">
        A comparison&apos;s address ends with two tickers, such as /compare/voo-vti.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-full bg-white px-8 py-4 text-lg font-semibold text-ink transition-colors duration-200 hover:bg-[#dfe6fa]"
      >
        Compare two ETFs
      </Link>
    </main>
  );
}
