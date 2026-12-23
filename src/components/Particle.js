import React, { useEffect, useState } from "react";
import Particles from "react-tsparticles";

function Particle() {
  // Respect users who prefer reduced motion, and lighten the load on small screens.
  const [reducedMotion, setReducedMotion] = useState(false);
  const [particleCount, setParticleCount] = useState(160);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileQuery = window.matchMedia("(max-width: 767px)");

    const apply = () => {
      setReducedMotion(motionQuery.matches);
      setParticleCount(mobileQuery.matches ? 60 : 160);
    };

    apply();
    motionQuery.addEventListener("change", apply);
    mobileQuery.addEventListener("change", apply);
    return () => {
      motionQuery.removeEventListener("change", apply);
      mobileQuery.removeEventListener("change", apply);
    };
  }, []);

  // Users who prefer reduced motion get no animated background.
  if (reducedMotion) return null;

  return (
    <Particles
      id="tsparticles"
      params={{
        particles: {
          number: {
            value: particleCount,
            density: {
              enable: true,
              value_area: 1500,
            },
          },
          line_linked: {
            enable: false,
            opacity: 0.03,
          },
          move: {
            direction: "right",
            speed: 0.05,
          },
          size: {
            value: 1,
          },
          opacity: {
            anim: {
              enable: true,
              speed: 1,
              opacity_min: 0.05,
            },
          },
        },
        interactivity: {
          events: {
            onclick: {
              enable: true,
              mode: "push",
            },
          },
          modes: {
            push: {
              particles_nb: 1,
            },
          },
        },
        retina_detect: true,
      }}
    />
  );
}

export default Particle;
