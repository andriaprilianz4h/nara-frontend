<script setup lang="ts">
import { BookOpen } from '@lucide/vue'
import type { EducationContent } from '~/lib/education'

defineProps<{ item: EducationContent }>()
function date(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? '' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(parsed)
}
</script>

<template>
  <article class="education-card">
    <div class="education-cover" aria-hidden="true"><BookOpen :size="42" /></div>
    <div class="education-card-body">
      <span class="education-category">{{ item.category.label }}</span>
      <h3>{{ item.title }}</h3>
      <p>{{ item.summary || 'Baca materi ini untuk mengetahui lebih lanjut.' }}</p>
      <time v-if="date(item.published_at)" :datetime="item.published_at">{{ date(item.published_at) }}</time>
      <NuxtLink :to="'/belajar/' + item.public_id">Pelajari <AppIcon name="ChevronRight" :size="18" /></NuxtLink>
    </div>
  </article>
</template>

<style scoped>
.education-card { display:grid; min-width:0; overflow:hidden; border:1px solid #d8e9e7; border-radius:22px; background:#fff; box-shadow:0 8px 26px #0047460a }
.education-cover { display:grid; place-items:center; min-height:118px; color:var(--color-primary-dark); background:var(--color-sky) }
.education-card-body { display:grid; gap:9px; align-content:start; padding:18px }
.education-category { justify-self:start; padding:5px 10px; border-radius:12px; background:var(--color-mint); color:var(--color-primary-dark); font-size:12px; font-weight:900 }
.education-card h3 { font-size:21px; line-height:1.25; margin:0; overflow-wrap:anywhere }
.education-card p { font-size:14px; overflow-wrap:anywhere }
.education-card time { font-size:12px; color:var(--color-body) }
.education-card a { display:inline-flex; align-items:center; gap:5px; justify-self:start; color:var(--color-primary-dark); text-decoration:underline; text-underline-offset:4px }
</style>
