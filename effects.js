let cleanup = () => {};
export function initEffects() {
  cleanup();
  const hero = document.querySelector(".hero-art");
  let raf = 0;
  function move(e) {
    if (!hero || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = hero.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(
      () =>
        (hero.style.transform = `perspective(1000px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`),
    );
  }
  if (hero) hero.addEventListener("pointermove", move);
  const cards = [...document.querySelectorAll(".tilt")];
  const handlers = cards.map((card) => {
    const fn = (e) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const r = card.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(950px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-3px)`;
    };
    const out = () => (card.style.transform = "");
    card.addEventListener("pointermove", fn);
    card.addEventListener("pointerleave", out);
    return [card, fn, out];
  });
  if (window.gsap && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    gsap.fromTo(
      ".reveal",
      { opacity: 0, y: 16 },
      {
        opacity: 1,
        y: 0,
        duration: 0.6,
        stagger: 0.055,
        ease: "power2.out",
        clearProps: "all",
      },
    );
  cleanup = () => {
    cancelAnimationFrame(raf);
    if (hero) {
      hero.removeEventListener("pointermove", move);
      hero.style.transform = "";
    }
    handlers.forEach(([c, f, o]) => {
      c.removeEventListener("pointermove", f);
      c.removeEventListener("pointerleave", o);
    });
  };
}
