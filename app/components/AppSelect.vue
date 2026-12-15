
<script setup lang="ts">
import type { FieldProps, FieldEvents, Option } from '~/lib/fields'
import { fieldEvents } from '~/lib/fields'
import {
  ChevronDown,
  Search,
  Check
} from '@lucide/vue'

const props = defineProps<FieldProps & {
  options: Option[]
  searchable?: boolean
}>()

const model = defineModel<string>()
const emit = defineEmits<FieldEvents>()
const events = fieldEvents(emit)

const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const searchInput = ref<HTMLInputElement>()
const optionList = ref<HTMLElement>()

const opened = ref(false)
const query = ref('')
const activeIndex = ref(-1)
const placement = ref<'bottom' | 'top'>('bottom')
const listId = useId()

const selectedOption = computed(() =>
  props.options.find(item => item.value === model.value)
)

const filteredOptions = computed(() => {
  const keyword = query.value.trim().toLocaleLowerCase('id-ID')

  if (!keyword) return props.options

  return props.options.filter(item =>
    item.label.toLocaleLowerCase('id-ID').includes(keyword)
  )
})

const activeOptionId = computed(() =>
  activeIndex.value >= 0
    ? `${listId}-${activeIndex.value}`
    : undefined
)

function updatePlacement() {
  if (!trigger.value) return

  const rect = trigger.value.getBoundingClientRect()
  const below = window.innerHeight - rect.bottom
  const above = rect.top

  placement.value =
    below < 320 && above > below ? 'top' : 'bottom'
}

async function scrollToActive() {
  await nextTick()

  optionList.value
    ?.querySelector<HTMLElement>(
      `[data-index="${activeIndex.value}"]`
    )
    ?.scrollIntoView({ block: 'nearest' })
}

async function openDropdown() {
  if (props.disabled || props.readonly || opened.value) return

  query.value = ''
  updatePlacement()
  opened.value = true

  const selectedIndex = filteredOptions.value.findIndex(
    item => item.value === model.value && !item.disabled
  )

  activeIndex.value = selectedIndex >= 0
    ? selectedIndex
    : filteredOptions.value.findIndex(item => !item.disabled)

  await nextTick()
  searchInput.value?.focus()
  await scrollToActive()
}

function closeDropdown(restoreFocus = false) {
  opened.value = false
  query.value = ''
  activeIndex.value = -1

  if (restoreFocus) {
    nextTick(() => trigger.value?.focus())
  }
}

function toggleDropdown() {
  if (opened.value) closeDropdown(true)
  else void openDropdown()
}

function selectOption(option: Option) {
  if (option.disabled || props.disabled || props.readonly) return

  model.value = option.value
  closeDropdown(true)
}

function moveActive(direction: number) {
  const items = filteredOptions.value

  if (!items.length) return

  let index = activeIndex.value

  for (let i = 0; i < items.length; i++) {
    index = (index + direction + items.length) % items.length

    const item = items[index]

    if (item && !item.disabled) {
      activeIndex.value = index
      void scrollToActive()
      return
    }
  }
}

function onKeydown(event: KeyboardEvent) {
  if (props.disabled || props.readonly) return

  if (event.key === 'Escape' && opened.value) {
    event.preventDefault()
    event.stopPropagation()
    closeDropdown(true)
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()

    if (!opened.value) void openDropdown()
    else moveActive(1)
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()

    if (!opened.value) void openDropdown()
    else moveActive(-1)
  }

  if (event.key === 'Enter' && opened.value) {
    event.preventDefault()

    const item = filteredOptions.value[activeIndex.value]

    if (item) selectOption(item)
  }

  if (event.key === 'Tab' && opened.value) {
    closeDropdown()
  }
}

function onOutsideClick(event: PointerEvent) {
  if (
    opened.value &&
    event.target instanceof Node &&
    !root.value?.contains(event.target)
  ) {
    closeDropdown()
  }
}

function onFocusOut(event: FocusEvent) {
  if (
    opened.value &&
    event.relatedTarget instanceof Node &&
    !root.value?.contains(event.relatedTarget)
  ) {
    closeDropdown()
  }
}

watch(query, () => {
  if (opened.value) {
    activeIndex.value = filteredOptions.value.findIndex(
      item => !item.disabled
    )
  }
})

watch(
  () => [props.disabled, props.readonly],
  ([disabled, readonly]) => {
    if (disabled || readonly) closeDropdown()
  }
)

onMounted(() => {
  document.addEventListener('pointerdown', onOutsideClick)
  window.addEventListener('resize', updatePlacement)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onOutsideClick)
  window.removeEventListener('resize', updatePlacement)
})
</script>

<template>
  <AppFormField v-bind="props" v-slot="{ control }">

    <!-- Native select untuk kompatibilitas existing -->
    <select
      v-if="!searchable"
      v-bind="control"
      v-model="model"
      class="nf-control"
      :disabled="control.disabled || readonly"
      v-on="events"
    >
      <option
        v-if="!options.some(item => item.value === '')"
        value=""
        disabled
      >
        {{ placeholder ?? 'Pilih salah satu' }}
      </option>

      <option
        v-for="option in options"
        :key="option.value"
        :value="option.value"
        :disabled="option.disabled"
      >
        {{ option.label }}
      </option>
    </select>

    <!-- Custom searchable select -->
    <div
      v-else
      ref="root"
      class="nara-select"
      @keydown="onKeydown"
      @focusout="onFocusOut"
    >

      <button
        ref="trigger"
        v-bind="control"
        type="button"
        class="nara-select-trigger"
        :class="{
          'is-open': opened,
          'has-error': error
        }"
        :disabled="control.disabled || readonly"
        :aria-expanded="opened"
        :aria-controls="opened ? listId : undefined"
        aria-haspopup="listbox"
        v-on="events"
        @click="toggleDropdown"
      >
        <span :class="{ 'is-placeholder': !selectedOption }">
          {{ selectedOption?.label ?? placeholder ?? 'Pilih salah satu' }}
        </span>

        <ChevronDown
          :size="18"
          class="select-chevron"
          :class="{ rotated: opened }"
          aria-hidden="true"
        />
      </button>

      <Transition name="select-dropdown">
        <div
          v-if="opened"
          class="nara-select-dropdown"
          :class="placement"
        >

          <div class="select-search">
            <Search :size="18" aria-hidden="true" />

            <input
              ref="searchInput"
              v-model="query"
              type="text"
              role="combobox"
              aria-label="Cari pilihan"
              aria-autocomplete="list"
              :aria-expanded="opened"
              :aria-controls="listId"
              :aria-activedescendant="activeOptionId"
              placeholder="Cari pilihan..."
              autocomplete="off"
            />
          </div>

          <div
            :id="listId"
            ref="optionList"
            class="select-options"
            role="listbox"
            :aria-label="label"
          >

            <div
              v-for="(option, index) in filteredOptions"
              :id="`${listId}-${index}`"
              :key="option.value"
              :data-index="index"
              class="select-option"
              :class="{
                selected: model === option.value,
                highlighted: activeIndex === index,
                disabled: option.disabled
              }"
              role="option"
              :aria-selected="model === option.value"
              :aria-disabled="option.disabled || undefined"
              @pointermove="!option.disabled && (activeIndex = index)"
              @mousedown.prevent
              @click="selectOption(option)"
            >
              <span>{{ option.label }}</span>

              <Check
                v-if="model === option.value"
                :size="18"
                aria-hidden="true"
              />
            </div>

            <div
              v-if="!filteredOptions.length"
              class="select-empty"
              role="status"
            >
              Pilihan tidak ditemukan.
            </div>

          </div>
        </div>
      </Transition>

      <input
        type="hidden"
        :name="name"
        :value="model ?? ''"
        :disabled="control.disabled"
      />

    </div>
  </AppFormField>
</template>

<style scoped>
.nara-select {
  position: relative;
  width: 100%;
}

.nara-select-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 48px;
  padding: 12px 14px;
  background: white;
  border: 1px solid var(--field-line, #dce9e4);
  border-radius: var(--field-radius, 14px);
  color: var(--color-primary-dark, #083f42);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color .15s, box-shadow .15s;
}

.nara-select-trigger:hover:not(:disabled) {
  border-color: var(--color-primary, #007a76);
}

.nara-select-trigger.is-open {
  border-color: var(--color-primary, #007a76);
  box-shadow: 0 0 0 3px #007a7612;
}

.nara-select-trigger.has-error {
  border-color: var(--field-error, #b42318);
}

.nara-select-trigger:disabled {
  background: var(--field-muted, #f2f5f3);
  cursor: not-allowed;
}

.is-placeholder {
  color: #557473;
}

.select-chevron {
  flex-shrink: 0;
  color: var(--color-primary, #007a76);
  transition: transform .18s ease;
}

.select-chevron.rotated {
  transform: rotate(180deg);
}

.nara-select-dropdown {
  position: absolute;
  left: 0;
  right: 0;
  z-index: 30;
  padding: 8px;
  background: white;
  border: 1px solid var(--field-line, #dce9e4);
  border-radius: 18px;
  box-shadow: 0 12px 32px #083f421a;
}

.nara-select-dropdown.bottom {
  top: calc(100% + 7px);
}

.nara-select-dropdown.top {
  bottom: calc(100% + 7px);
}

.select-search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  margin-bottom: 8px;
  border-radius: 12px;
  background: #f1f7f4;
  color: #69857f;
}

.select-search input {
  flex: 1;
  width: 100%;
  min-width: 0;
  padding: 0;
  border: none;
  background: transparent;
  color: #083f42;
  font: inherit;
  font-size: 14px;
  outline: none;
}

.select-search:focus-within {
  box-shadow: inset 0 0 0 1px #a2c7bd;
}

.select-options {
  display: grid;
  gap: 3px;
  max-height: 260px;
  padding-right: 3px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #a2c7bd transparent;
}

.select-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 44px;
  padding: 10px 12px;
  border-radius: 10px;
  color: #083f42;
  font-size: 14px;
  cursor: pointer;
}

.select-option.highlighted:not(.disabled) {
  background: #f0f7f3;
}

.select-option.selected {
  background: var(--color-mint, #d3f3e8);
  color: #007a76;
  font-weight: 800;
}

.select-option.selected.highlighted {
  background: var(--color-mint, #d3f3e8);
}

.select-option.disabled {
  opacity: .45;
  cursor: not-allowed;
}

.select-option svg {
  flex-shrink: 0;
}

.select-empty {
  padding: 20px 10px;
  text-align: center;
  color: #69857f;
  font-size: 14px;
}

.select-options::-webkit-scrollbar {
  width: 5px;
}

.select-options::-webkit-scrollbar-track {
  background: transparent;
}

.select-options::-webkit-scrollbar-thumb {
  background: #a2c7bd;
  border-radius: 20px;
}

.select-options::-webkit-scrollbar-button {
  display: none;
}

.select-dropdown-enter-active,
.select-dropdown-leave-active {
  transition: opacity .15s ease, transform .15s ease;
}

.select-dropdown-enter-from,
.select-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .select-dropdown-enter-active,
  .select-dropdown-leave-active,
  .select-chevron {
    transition: none;
  }
}
</style>
