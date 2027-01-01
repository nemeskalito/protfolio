<script setup lang="ts">
import { onMounted, onBeforeUnmount, useTemplateRef } from 'vue'
import './assets/site.css'
import { links, skills } from './lib/content'
import IconSprite from './components/IconSprite.vue'
import SiteIcon from './components/SiteIcon.vue'
import HeroScene from './components/HeroScene.vue'
import ProjectGallery from './components/ProjectGallery.vue'
import WorkPlaylist from './components/WorkPlaylist.vue'
import MobileProject from './components/MobileProject.vue'

const portfolio = useTemplateRef<HTMLElement>('portfolio')
let stopMotion: (() => void) | undefined
onMounted(async () => {
  const { animateSections } = await import('./lib/motion')
  if (portfolio.value) stopMotion = animateSections(portfolio.value)
})
onBeforeUnmount(() => stopMotion?.())
</script>

<template>
  <div ref="portfolio">
    <IconSprite />
    <a class="skip" href="#work">Skip to work</a>
    <main>
      <HeroScene />
      <section id="work" class="work" aria-labelledby="project">
        <div class="wrap section">
          <div class="case">
            <div class="story">
              <p class="label"><SiteIcon name="spark" />Featured work</p>
              <h2 id="project">ZarGates</h2>
              <p class="lead">A gaming platform where players can also become game creators.</p>
              <p>I built responsive Vue components from Figma designs and worked on the screens players use to join events and collect rewards. I also connected forms to REST APIs and handled validation across languages.</p>
              <a class="button outline" :href="links.platform" target="_blank" rel="noopener noreferrer"><SiteIcon name="link" />Visit ZarGates</a>
            </div>
            <ProjectGallery />
          </div>
          <MobileProject />
        </div>
      </section>
      <section id="about" aria-labelledby="aboutTitle">
        <div class="wrap section profileGrid">
          <div class="portrait"><img src="/media/igor.jpg" width="955" height="1280" loading="lazy" alt="Igor Borisenko"></div>
          <div class="bio">
            <h2 id="aboutTitle">About me</h2>
            <p class="lead">I build interfaces for players and game creators.</p>
            <p>I’ve spent over a year working with Vue, Nuxt and TypeScript. I like solving the small problems that show up when a design meets real data, like keeping a reward screen readable when a translated label doubles in length.</p>
            <p>Beyond frontend development, I’m learning to make short videos with generative AI. I’m exploring how framing, camera movement and editing shape a story. You can follow my creative work on <a class="textLink" :href="links.x" target="_blank" rel="noopener noreferrer">X @nemescalito</a>.</p>
            <p>I’m looking for a mid-level frontend role. I can work remotely and I’m open to relocating.</p>
            <a class="button outline" href="#contact"><SiteIcon name="mail" />Get in touch</a>
          </div>
        </div>
      </section>
      <section id="skills" aria-labelledby="skillsTitle">
        <div class="wrap section skillsGrid">
          <h2 id="skillsTitle">Skills</h2>
          <div class="skillsList">
            <details v-for="(skill, index) in skills" :key="skill.name" :open="index === 0">
              <summary><SiteIcon :name="skill.icon" />{{ skill.name }}</summary>
              <p>{{ skill.description }}</p>
            </details>
          </div>
        </div>
      </section>
      <WorkPlaylist />
    </main>
    <footer id="contact">
      <img class="echo" src="/media/shore.webp" width="1672" height="941" alt="" loading="lazy">
      <div class="wrap">
        <div class="closing">
          <h2>Let’s talk</h2>
          <p>Have a frontend role or a creative project in mind?</p>
          <div class="actions">
            <a class="button primary" :href="links.telegram" target="_blank" rel="noopener noreferrer"><SiteIcon name="telegram" />@nemeskalito</a>
            <a class="button outline" :href="links.linkedin" target="_blank" rel="noopener noreferrer"><SiteIcon name="linkedin" />LinkedIn</a>
            <a class="button outline" :href="links.github" target="_blank" rel="noopener noreferrer"><SiteIcon name="github" />GitHub</a>
            <a class="button outline" :href="links.x" target="_blank" rel="noopener noreferrer" aria-label="X @nemescalito"><SiteIcon name="social-x" />@nemescalito</a>
          </div>
        </div>
        <div class="base"><span>© Igor Borisenko</span></div>
      </div>
    </footer>
  </div>
</template>
