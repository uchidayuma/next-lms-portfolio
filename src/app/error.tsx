'use client';

export default function RootError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <section className="py-10 space-y-3">
      <h1 className="text-2xl font-bold">問題が発生しました</h1>
      <p className="text-foreground/80 text-sm">{error.message}</p>
      <button className="inline-flex items-center justify-center rounded-md bg-foreground text-background h-10 px-4 text-sm" onClick={() => reset()}>
        再試行する
      </button>
    </section>
  );
}
