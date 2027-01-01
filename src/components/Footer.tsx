export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#e4ddd0] bg-[#f7f3eb]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-[#5c564c] sm:flex-row sm:items-center sm:justify-between">
        <p>
          Built by{" "}
          <a className="font-medium text-[#1d4f4c] underline-offset-2 hover:underline" href="https://yostoo.github.io/my-portfolio/">
            Shervin Wilkinson
          </a>
        </p>
        <p className="flex gap-4">
          <a className="hover:underline" href="https://yostoo.github.io/my-portfolio/">
            Portfolio
          </a>
          <a className="hover:underline" href="https://github.com/YoStoo">
            GitHub
          </a>
        </p>
      </div>
    </footer>
  );
}
