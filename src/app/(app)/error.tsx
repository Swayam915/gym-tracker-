"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="card mx-auto mt-16 max-w-md text-center">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="muted mt-1">Your data is safe. Try again, and if it keeps happening, reload the page.</p>
      <button onClick={reset} className="btn btn-primary mt-4">Try again</button>
    </div>
  );
}
