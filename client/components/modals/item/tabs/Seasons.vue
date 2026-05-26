<template>
  <div class="w-full h-full overflow-y-auto overflow-x-hidden px-4 py-6">
    <div class="flex items-center justify-between mb-4">
      <p class="text-lg font-semibold">{{ $strings.HeaderSeasons }}</p>
      <div class="flex items-center gap-2">
        <ui-btn small @click="autoGenerate" :loading="autoGenerating">{{ $strings.ButtonAutoGenerateSeasons }}</ui-btn>
        <ui-btn small @click="showAddForm = !showAddForm">{{ $strings.ButtonAddSeason }}</ui-btn>
      </div>
    </div>

    <div v-if="showAddForm" class="flex items-end gap-2 mb-4 p-3 bg-primary rounded-lg">
      <ui-text-input-with-label v-model="newSeasonNumber" :label="$strings.LabelSeason" class="w-24" @keyup.enter.native="addSeason" />
      <ui-text-input-with-label v-model="newSeasonName" :label="$strings.LabelSeasonName" class="grow" @keyup.enter.native="addSeason" />
      <ui-btn small @click="addSeason" :loading="addingSeason">{{ $strings.ButtonAdd }}</ui-btn>
      <ui-btn small color="bg-error/20" @click="showAddForm = false">{{ $strings.ButtonCancel }}</ui-btn>
    </div>

    <div v-if="!seasons.length && !loading" class="flex my-4 text-center justify-center text-xl text-gray-400">
      {{ $strings.MessageNoSeasons }}
    </div>

    <div v-if="loading" class="flex justify-center py-8">
      <ui-loading-indicator />
    </div>

    <table v-else-if="seasons.length" class="w-full text-sm">
      <thead>
        <tr class="text-gray-400 border-b border-white/10">
          <th class="text-left py-2 w-24">{{ $strings.LabelSeason }}</th>
          <th class="text-left py-2">{{ $strings.LabelSeasonName }}</th>
          <th class="text-center py-2 w-20">{{ $strings.LabelEpisode }}</th>
          <th class="w-10" />
        </tr>
      </thead>
      <tbody>
        <tr v-for="season in seasons" :key="season.id" class="border-b border-white/5 hover:bg-white/5">
          <td class="py-2 px-1 font-mono text-center">{{ season.seasonNumber }}</td>
          <td class="py-2 px-1">
            <template v-if="editingSeasonId === season.id">
              <input
                ref="editInput"
                v-model="editingName"
                class="w-full bg-white/5 border border-white/20 rounded px-2 py-1 text-sm focus:outline-none focus:border-white/40"
                @keyup.enter="saveEdit(season)"
                @keyup.escape="cancelEdit"
                @blur="saveEdit(season)"
              />
            </template>
            <span v-else class="cursor-pointer hover:text-white transition-colors" @click="startEdit(season)">
              {{ season.name || $strings.LabelUnknownSeason }}
            </span>
          </td>
          <td class="py-2 px-1 text-center text-gray-400">{{ season.episodeCount }}</td>
          <td class="py-2 px-1 text-right">
            <ui-icon-btn icon="delete" borderless @click="confirmDelete(season)" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script>
export default {
  props: {
    libraryItem: {
      type: Object,
      required: true
    }
  },
  data() {
    return {
      seasons: [],
      loading: false,
      autoGenerating: false,
      addingseason: false,
      showAddForm: false,
      newSeasonNumber: '',
      newSeasonName: '',
      editingSeasonId: null,
      editingName: ''
    }
  },
  computed: {
    podcastId() {
      return this.libraryItem.id
    }
  },
  methods: {
    async fetchSeasons() {
      this.loading = true
      try {
        const data = await this.$axios.$get(`/api/podcasts/${this.podcastId}/seasons`)
        this.seasons = data.seasons || []
      } catch (err) {
        console.error('Failed to fetch seasons', err)
      } finally {
        this.loading = false
      }
    },
    async autoGenerate() {
      this.autoGenerating = true
      try {
        const data = await this.$axios.$post(`/api/podcasts/${this.podcastId}/seasons`, { autoGenerate: true })
        this.seasons = data.seasons || []
        this.$toast.success(this.$strings.ToastSeasonCreated)
      } catch (err) {
        console.error('Failed to auto-generate seasons', err)
        this.$toast.error(this.$strings.ToastSeasonCreateFailed)
      } finally {
        this.autoGenerating = false
      }
    },
    async addSeason() {
      if (!this.newSeasonNumber?.trim()) return
      this.addingseason = true
      try {
        const season = await this.$axios.$post(`/api/podcasts/${this.podcastId}/seasons`, {
          seasonNumber: this.newSeasonNumber.trim(),
          name: this.newSeasonName.trim() || null
        })
        this.seasons.push({ ...season, episodeCount: 0 })
        this.seasons.sort((a, b) => a.seasonNumber.localeCompare(b.seasonNumber, undefined, { numeric: true }))
        this.newSeasonNumber = ''
        this.newSeasonName = ''
        this.showAddForm = false
        this.$toast.success(this.$strings.ToastSeasonCreated)
      } catch (err) {
        if (err.response?.status === 409) {
          this.$toast.error('A season with that number already exists')
        } else {
          this.$toast.error(this.$strings.ToastSeasonCreateFailed)
        }
        console.error('Failed to add season', err)
      } finally {
        this.addingseason = false
      }
    },
    startEdit(season) {
      this.editingSeasonId = season.id
      this.editingName = season.name || ''
      this.$nextTick(() => {
        this.$refs.editInput?.[0]?.focus()
      })
    },
    cancelEdit() {
      this.editingSeasonId = null
      this.editingName = ''
    },
    async saveEdit(season) {
      if (this.editingSeasonId !== season.id) return
      const newName = this.editingName.trim() || null
      this.editingSeasonId = null

      if (newName === (season.name || null)) return

      try {
        const updated = await this.$axios.$patch(`/api/podcasts/${this.podcastId}/seasons/${season.id}`, { name: newName })
        const idx = this.seasons.findIndex((s) => s.id === season.id)
        if (idx >= 0) this.$set(this.seasons, idx, { ...this.seasons[idx], name: updated.name })
        this.$toast.success(this.$strings.ToastSeasonUpdated)
      } catch (err) {
        console.error('Failed to update season', err)
        this.$toast.error(this.$strings.ToastSeasonUpdateFailed)
      }
    },
    confirmDelete(season) {
      const payload = {
        message: this.$strings.MessageConfirmDeleteSeason,
        callback: (confirmed) => {
          if (confirmed) this.deleteSeason(season)
        },
        type: 'yesNo'
      }
      this.$store.commit('globals/setConfirmPrompt', payload)
    },
    async deleteSeason(season) {
      try {
        await this.$axios.$delete(`/api/podcasts/${this.podcastId}/seasons/${season.id}`)
        this.seasons = this.seasons.filter((s) => s.id !== season.id)
        this.$toast.success(this.$strings.ToastSeasonDeleted)
      } catch (err) {
        console.error('Failed to delete season', err)
        this.$toast.error(this.$strings.ToastSeasonDeleteFailed)
      }
    }
  },
  mounted() {
    this.fetchSeasons()
  }
}
</script>
