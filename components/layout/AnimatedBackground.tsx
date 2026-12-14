export function AnimatedBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
    >
      {/* Static Architectural Spotlight */}
      <div
        className="absolute inset-0 opacity-[0.14] dark:opacity-[0.22] transition-opacity duration-300"
        style={{
          background: `
            radial-gradient(ellipse 70% 45% at 15% 20%, color-mix(in srgb, var(--blob-primary) 28%, transparent), transparent),
            radial-gradient(ellipse 55% 40% at 85% 75%, color-mix(in srgb, var(--blob-secondary) 20%, transparent), transparent)
          `,
        }}
      />

      {/* Precision Blueprint Grid Overlay */}
      <div className="absolute inset-0 grid-pattern opacity-[0.35] dark:opacity-[0.45] transition-opacity duration-300" />
    </div>
  );
}
