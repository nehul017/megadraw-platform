import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center px-5 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-accent">404</p>
      <h1 className="font-display mt-4 text-3xl tracking-tight">This table is empty</h1>
      <p className="mt-3 text-mist">The page you requested has moved or doesn’t exist.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">Home</ButtonLink>
        <ButtonLink href="/tables" variant="secondary">
          Explore tables
        </ButtonLink>
      </div>
    </main>
  );
}
