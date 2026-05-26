<template>
  <div :id="`lazy-episode-${index}`" class="w-full h-full flex items-center px-2 cursor-pointer select-none" @click="$emit('toggle-collapse', seasonNumber)">
    <span class="material-symbols text-xl mr-2 text-gray-400 transition-transform" :class="isCollapsed ? '' : 'rotate-90'" aria-hidden="true">chevron_right</span>
    <div class="flex items-center grow min-w-0">
      <p class="font-semibold text-base truncate">{{ displayName }}</p>
      <div class="inline-flex bg-white/5 px-1.5 mx-2 rounded-md text-sm text-gray-100 shrink-0">
        {{ episodeCount }}
      </div>
    </div>
  </div>
</template>

<script>
export default {
  props: {
    index: {
      type: Number,
      required: true
    },
    seasonNumber: {
      type: String,
      required: true
    },
    seasonName: {
      type: String,
      default: null
    },
    episodeCount: {
      type: Number,
      default: 0
    },
    isCollapsed: {
      type: Boolean,
      default: false
    }
  },
  computed: {
    displayName() {
      if (this.seasonName) return this.seasonName
      if (!this.seasonNumber) return this.$strings.LabelUnknownSeason || 'Unknown Season'
      return this.$getString('LabelSeasonNumber', [this.seasonNumber])
    }
  }
}
</script>
