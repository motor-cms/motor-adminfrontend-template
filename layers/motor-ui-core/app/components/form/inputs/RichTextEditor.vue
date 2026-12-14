<!-- app/components/form/inputs/RichTextEditor.vue -->
<!-- Lightweight rich text editor with link modal support for use in forms -->
<script setup lang="ts">
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Underline from '@tiptap/extension-underline'
import { LINK_TARGET } from '../../../types/link-target'
import { convertTextBullets } from '../../../utils/pasted-text-bullets'

const props = defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const linkEditorOpen = ref(false)
const linkEditorProps = ref<{
  linkType: string
  url: string
  target: string
  anchor: string
  navigation: number | null
  nofollow: boolean
}>({
  linkType: 'url',
  url: '',
  target: LINK_TARGET.Self,
  anchor: '',
  navigation: null,
  nofollow: false
})

const editor = useEditor({
  content: props.modelValue,
  extensions: [
    StarterKit.configure({
      link: false,
      underline: false
    }),
    Link.configure({
      openOnClick: false,
      HTMLAttributes: { class: 'text-primary underline', rel: 'noopener noreferrer' },
      protocols: [
        { scheme: 'tel', optionalSlashes: true },
        'mailto'
      ]
    }),
    Underline
  ],
  editorProps: {
    attributes: {
      class: 'outline-none min-h-[160px] px-3 py-2 prose prose-sm max-w-none focus:outline-none'
    },
    // Fonts, colours and classes of pasted text drop out by the schema; typed bullets become a list (EN-2491).
    transformPastedHTML: convertTextBullets
  },
  onUpdate: ({ editor: ed }) => {
    if (!ed.isDestroyed) {
      emit('update:modelValue', ed.getHTML())
    }
  }
})

watch(() => props.modelValue, (val) => {
  if (editor.value && !editor.value.isDestroyed && val !== editor.value.getHTML()) {
    editor.value.commands.setContent(val ?? '', { emitUpdate: false })
  }
})

onBeforeUnmount(() => {
  editor.value?.destroy()
})

function toggleLink() {
  const ed = editor.value
  if (!ed) return
  const attrs = ed.getAttributes('link')
  const href = attrs.href ?? ''
  const target = attrs.target ?? LINK_TARGET.Self
  const rel = attrs.rel ?? ''

  if (href) {
    linkEditorProps.value = { ...parseLinkProps(href, target), nofollow: rel.includes('nofollow') }
  } else {
    linkEditorProps.value = {
      linkType: 'url',
      url: '',
      target: LINK_TARGET.Self,
      anchor: '',
      navigation: null,
      nofollow: false
    }
  }
  linkEditorOpen.value = true
}

function handleLinkApply(data: { link_type: string, url: string, target: string, anchor: string, navigation: number | null, href: string, rel: string }) {
  const ed = editor.value
  if (!ed) return
  ed.chain().focus().extendMarkRange('link').setLink({ href: data.href, target: data.target, rel: data.rel }).run()
}

function handleLinkRemove() {
  const ed = editor.value
  if (!ed) return
  ed.chain().focus().extendMarkRange('link').unsetLink().run()
}
</script>

<template>
  <div class="rounded-[var(--ui-radius)] ring ring-inset ring-[var(--ui-border-accented)] focus-within:ring-2 focus-within:ring-[var(--ui-border-inverted)]">
    <!-- Toolbar -->
    <div
      v-if="editor"
      class="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-[var(--ui-border-muted)]"
    >
      <UButton
        icon="i-lucide-bold"
        :variant="editor.isActive('bold') ? 'soft' : 'ghost'"
        size="xs"
        @click="editor.chain().focus().toggleBold().run()"
      />
      <UButton
        icon="i-lucide-italic"
        :variant="editor.isActive('italic') ? 'soft' : 'ghost'"
        size="xs"
        @click="editor.chain().focus().toggleItalic().run()"
      />
      <UButton
        icon="i-lucide-underline"
        :variant="editor.isActive('underline') ? 'soft' : 'ghost'"
        size="xs"
        @click="editor.chain().focus().toggleUnderline().run()"
      />
      <USeparator
        orientation="vertical"
        class="h-5 mx-0.5"
      />
      <UButton
        icon="i-lucide-heading-2"
        :variant="editor.isActive('heading', { level: 2 }) ? 'soft' : 'ghost'"
        size="xs"
        @click="editor.chain().focus().toggleHeading({ level: 2 }).run()"
      />
      <UButton
        icon="i-lucide-heading-3"
        :variant="editor.isActive('heading', { level: 3 }) ? 'soft' : 'ghost'"
        size="xs"
        @click="editor.chain().focus().toggleHeading({ level: 3 }).run()"
      />
      <USeparator
        orientation="vertical"
        class="h-5 mx-0.5"
      />
      <UButton
        icon="i-lucide-list"
        :variant="editor.isActive('bulletList') ? 'soft' : 'ghost'"
        size="xs"
        @click="editor.chain().focus().toggleBulletList().run()"
      />
      <UButton
        icon="i-lucide-list-ordered"
        :variant="editor.isActive('orderedList') ? 'soft' : 'ghost'"
        size="xs"
        @click="editor.chain().focus().toggleOrderedList().run()"
      />
      <USeparator
        orientation="vertical"
        class="h-5 mx-0.5"
      />
      <UButton
        icon="i-lucide-link"
        :variant="editor.isActive('link') ? 'soft' : 'ghost'"
        size="xs"
        @click="toggleLink"
      />
      <USeparator
        orientation="vertical"
        class="h-5 mx-0.5"
      />
      <UButton
        icon="i-lucide-text-quote"
        :variant="editor.isActive('blockquote') ? 'soft' : 'ghost'"
        size="xs"
        @click="editor.chain().focus().toggleBlockquote().run()"
      />
    </div>

    <!-- Editor content -->
    <EditorContent :editor="editor" />
  </div>

  <BuilderLinkEditorModal
    :open="linkEditorOpen"
    :link-type="linkEditorProps.linkType"
    :url="linkEditorProps.url"
    :target="linkEditorProps.target"
    :anchor="linkEditorProps.anchor"
    :navigation="linkEditorProps.navigation"
    :nofollow="linkEditorProps.nofollow"
    @update:open="linkEditorOpen = $event"
    @apply="handleLinkApply"
    @remove="handleLinkRemove"
  />
</template>

<style scoped>
:deep(.tiptap) {
  min-height: 160px;
}

/* `prose` needs Tailwind Typography, which the admin does not load: the list and
   heading buttons changed the HTML but showed nothing (EN-2491, like ZRMDEV-193). */
:deep(.tiptap ul) {
  list-style: disc;
  padding-left: 1.5rem;
  margin: 0 0 0.75rem;
}

:deep(.tiptap ol) {
  list-style: decimal;
  padding-left: 1.5rem;
  margin: 0 0 0.75rem;
}

:deep(.tiptap li) {
  display: list-item;
}

:deep(.tiptap h2),
:deep(.tiptap h3) {
  font-weight: 600;
  line-height: 1.25;
  margin: 0 0 0.5rem;
}

:deep(.tiptap h2) { font-size: 1.35em; }
:deep(.tiptap h3) { font-size: 1.15em; }

:deep(.tiptap blockquote) {
  border-left: 3px solid var(--ui-border);
  padding-left: 1rem;
  margin: 0 0 0.75rem;
}

:deep(.tiptap p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  pointer-events: none;
  color: var(--ui-text-dimmed);
}
</style>
