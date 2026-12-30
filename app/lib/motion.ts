import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export function animateSections(root: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger)
  const media = gsap.matchMedia()
  let disposed = false
  const context = gsap.context(() => {
    media.add('(prefers-reduced-motion: no-preference)', () => {
      if (window.scrollY < 50 && !location.hash) {
        gsap.timeline({ defaults: { ease: 'power3.out' } })
          .from('.intro > *', {
            y: 17, opacity: 0.55, duration: 0.7,
            stagger: 0.085, clearProps: 'transform,opacity',
          })
          .from('.heroFoot', { y: 8, opacity: 0.5, duration: 0.36, clearProps: 'transform,opacity' }, 0.28)
      }
      gsap.fromTo('.portrait img', { scale: 1.06 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: '.portrait', start: 'top bottom', end: 'center center', scrub: 0.45 },
      })
      for (const selector of ['.case', '.mobileProject', '.profileGrid', '.skillsGrid']) {
        const section = root.querySelector(selector)
        if (!section || section.getBoundingClientRect().top < window.innerHeight * 0.8) continue
        gsap.from(section.children, {
          y: 34, opacity: 0.28, duration: 0.82, ease: 'power3.out', stagger: 0.09,
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: section, start: 'top 93%', once: true },
        })
      }
    }, root)
  }, root)
  const refresh = () => { if (!disposed) ScrollTrigger.refresh() }
  document.fonts?.ready.then(refresh)
  root.addEventListener('toggle', refresh, true)
  return () => {
    disposed = true
    root.removeEventListener('toggle', refresh, true)
    media.revert()
    context.revert()
  }
}
