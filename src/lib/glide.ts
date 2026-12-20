// Smooth scrolling, unless the person has asked their device for less motion.
export const glide = (): ScrollBehavior => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
