<template>
  <div class="app-loading" aria-hidden="true">
    <div class="app-loading__container">
      <svg class="app-loading__logo" viewBox="0 0 80 80" fill="none" focusable="false">
        <defs>
          <linearGradient id="agile-loading-gradient" gradientUnits="userSpaceOnUse" x2="80" y2="80">
            <stop stop-color="#667eea" />
            <stop offset="1" stop-color="#764ba2" />
          </linearGradient>
        </defs>
        <circle
          class="app-loading__ring"
          cx="40"
          cy="40"
          r="36"
          stroke="url(#agile-loading-gradient)"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-dasharray="180 226"
        />
        <circle
          class="app-loading__ring app-loading__ring--inner"
          cx="40"
          cy="40"
          r="24"
          stroke="url(#agile-loading-gradient)"
          stroke-width="1.5"
          stroke-dasharray="100 151"
          opacity=".5"
        />
        <path
          class="app-loading__icon"
          d="M32 34L26 40L32 46M48 34L54 40L48 46M43 30L37 50"
          pathLength="1"
          stroke="url(#agile-loading-gradient)"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <div class="app-loading__text">AGILE TEAM</div>
      <div class="app-loading__dots"><span /><span /><span /></div>
    </div>
  </div>
</template>

<style scoped>
.app-loading {
  --loading-delay: 380ms;
  --loading-fade: 220ms;
  --loading-gradient: linear-gradient(135deg, #667eea, #764ba2);
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  pointer-events: none;
  background: var(--vp-c-bg);
  /* The first paint can reveal the document even if client hydration fails. */
  animation: loading-dismiss var(--loading-fade) ease-out var(--loading-delay) both;
}

.app-loading__container {
  display: grid;
  justify-items: center;
  gap: 20px;
  animation: loading-content-dismiss var(--loading-fade) ease-out var(--loading-delay) both;
}

.app-loading__logo {
  width: 80px;
  height: 80px;
}

.app-loading__ring {
  transform-origin: center;
  animation: loading-rotate 630ms cubic-bezier(.22, .61, .36, 1) both;
}

.app-loading__ring--inner {
  animation-direction: reverse;
  animation-duration: 760ms;
}

.app-loading__icon {
  stroke-dasharray: 1;
  animation: loading-draw 350ms ease-out 45ms both;
}

.app-loading__text {
  background: var(--loading-gradient);
  background-clip: text;
  color: transparent;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 3px;
}

.app-loading__dots {
  display: flex;
  gap: 6px;
}

.app-loading__dots span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--loading-gradient);
  animation: loading-pulse 440ms ease-in-out both;
}

.app-loading__dots span:nth-child(2) { animation-delay: 75ms; }
.app-loading__dots span:nth-child(3) { animation-delay: 150ms; }

@keyframes loading-dismiss {
  from { opacity: 1; }
  to { opacity: 0; visibility: hidden; }
}

@keyframes loading-content-dismiss {
  to { filter: blur(5px); transform: scale(.96); }
}

@keyframes loading-rotate {
  from { transform: rotate(-45deg); }
  to { transform: rotate(135deg); }
}

@keyframes loading-draw {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
}

@keyframes loading-pulse {
  0%, 100% { opacity: .4; }
  50% { opacity: 1; transform: translateY(-3px); }
}

@media (prefers-reduced-motion: reduce) {
  .app-loading { display: none; }
}
</style>
