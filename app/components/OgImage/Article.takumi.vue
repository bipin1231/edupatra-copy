<script setup lang="ts">
import { articleThumbArt } from '~/utils/articleThumbArt'

const { title = 'Edupatra' } = defineProps<{
  title?: string
}>()

const bgSrc = computed(() => `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(articleThumbArt)}`)
</script>

<template>
  <div style="position:relative;width:1200px;height:628px;overflow:hidden;display:flex;">
    <!-- Background SVG graphics (corner curve, Edupatra logo) -->
    <img
      :src="bgSrc"
      style="position:absolute;top:0;left:0;width:1200px;height:628px;"
    >

    <!-- Real HTML title: Takumi shapes Devanagari with Noto Sans Devanagari -->
    <div
      style="position:absolute;left:360px;top:0;width:780px;height:628px;display:flex;flex-direction:column;justify-content:center;"
    >
      <div
        style="color:#2c6494;font-size:34px;line-height:1.4;font-weight:400;font-family:'Noto Sans Devanagari',sans-serif;"
      >
        {{ title }}
      </div>
    </div>
  </div>
</template>