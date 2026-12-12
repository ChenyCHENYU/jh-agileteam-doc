<script setup lang="ts">
import { withBase } from "vitepress";
import { catalogGroups, moreLinks } from "./data";
</script>

<template>
  <div class="project-home">
    <section class="home-hero" aria-labelledby="home-title">
      <div class="home-container hero-intro">
        <p class="hero-badge"><span lang="en">NEXT GENERATION</span> · AI工程体系</p>
        <h1 id="home-title" lang="en">AGILE <span>TEAM</span></h1>
        <p class="hero-subtitle">金恒研发文档与工程生态</p>
        <p class="hero-summary">查阅项目架构与开发规范，复用团队的组件和工具，让 AI 基于项目上下文稳定协作。</p>
        <div class="hero-actions">
          <a class="home-button home-button--primary" href="#doc-catalog">
            浏览文档 <span class="vpi-arrow-right" aria-hidden="true" />
          </a>
          <a class="home-button home-button--secondary" :href="withBase('/views/ecosystem/')">
            查看工程生态
          </a>
        </div>
      </div>
    </section>

    <section class="home-container home-catalog" aria-labelledby="doc-catalog">
      <div class="catalog-heading">
        <h2 id="doc-catalog">文档总览</h2>
        <a :href="withBase('/views/guide/')" class="home-text-link">
          快速上手 <span class="vpi-arrow-right" aria-hidden="true" />
        </a>
      </div>
      <div class="catalog-grid">
        <section
          v-for="group in catalogGroups"
          :key="group.id"
          class="catalog-card"
          :class="{ 'catalog-card--featured': group.featured }"
          :aria-labelledby="group.id"
        >
          <header class="catalog-card-header">
            <span class="catalog-icon" aria-hidden="true"><span :class="group.icon" /></span>
            <div>
              <h3 :id="group.id">{{ group.title }}</h3>
              <p>{{ group.description }}</p>
            </div>
          </header>
          <ul class="catalog-links">
            <li v-for="link in group.links" :key="link.href">
              <a :href="withBase(link.href)">
                <span>
                  <span class="catalog-link-label">{{ link.label }}</span>
                  <span v-if="link.detail" class="catalog-link-detail">{{ link.detail }}</span>
                </span>
                <span class="vpi-arrow-right" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </section>
      </div>
      <nav class="catalog-footer" aria-label="更多站内资料">
        <ul>
          <li v-for="link in moreLinks" :key="link.href">
            <a :href="withBase(link.href)" class="home-text-link">
              {{ link.label }} <span class="vpi-arrow-right" aria-hidden="true" />
            </a>
          </li>
        </ul>
      </nav>
    </section>
  </div>
</template>

<style scoped lang="scss">
@use "./index.scss";
</style>
