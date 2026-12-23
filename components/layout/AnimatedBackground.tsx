export function AnimatedBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
    >
      {/* Subtle Neutral Top Radial Vignette */}
      <div
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.035]"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% 0%, var(--foreground), transparent 70%)',
        }}
      />
    </div>
  );
}
