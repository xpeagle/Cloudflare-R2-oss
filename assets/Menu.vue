<script setup>
defineProps({
  modelValue: Boolean,
  items: {
    type: Array,
    required: true,
  },
});

const emit = defineEmits(["update:modelValue", "click"]);
</script>

<template>
  <div class="menu">
    <Transition name="fade">
      <div
        v-show="modelValue"
        class="menu-modal"
        @click="emit('update:modelValue', false)"
      ></div>
    </Transition>
    <div v-show="modelValue" class="menu-content">
      <ul>
        <li
          v-for="(item, index) in items"
          :key="index"
          @click="
            emit('update:modelValue', false);
            emit('click', item.text);
          "
        >
          <span v-text="item.text"></span>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.menu-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.2);
  z-index: 1;
}

.menu-content {
  position: absolute;
  background-color: var(--surface); color: var(--text); border: 1px solid var(--border); box-shadow: var(--shadow);
  z-index: 2;
  border-radius: 12px; padding: 6px;
  right: 0;
  min-width: 128px;
}

.menu-content li {
  padding: 9px 12px; border-radius: 8px; font-size: 14px; white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.2s;
}

.menu-content li:hover {
  background-color: var(--hover);
}
</style>
