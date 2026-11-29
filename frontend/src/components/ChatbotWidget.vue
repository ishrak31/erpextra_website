<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, MessageSquare, Send, X } from 'lucide-vue-next'
import BrandLogo from '@/components/BrandLogo.vue'

const isOpen = ref(false)
const draft = ref('')
const input = ref(null)
const messageList = ref(null)
const isTyping = ref(false)
const messages = ref([
  {
    id: 1,
    role: 'assistant',
    text: 'Hi. I can help you navigate ERPExtra modules, industry workflows, or schedule a demo.',
  },
])

let nextMessageId = 2

const suggestions = [
  'What does ERPExtra cover?',
  'Explore modules',
  'Request a demo',
]

function getReply(question) {
  const text = question.toLowerCase()

  if (text.includes('demo') || text.includes('price') || text.includes('pricing')) {
    return {
      text: 'Our implementation team can run a live walkthrough and prepare pricing tailored to your module scope.',
      link: { label: 'Request a demo', url: '/request-a-demo' },
    }
  }

  if (text.includes('module') || text.includes('feature')) {
    return {
      text: 'ERPExtra unifies finance, HR, payroll, sales, procurement, inventory, and manufacturing in one database.',
      link: { label: 'Explore modules', url: '/modules' },
    }
  }

  if (text.includes('industr') || text.includes('business') || text.includes('erp')) {
    return {
      text: 'We maintain pre-configured workflows for manufacturing, retail, healthcare, distribution, and services.',
      link: { label: 'Explore industries', url: '/industries' },
    }
  }

  if (text.includes('support') || text.includes('contact') || text.includes('help')) {
    return {
      text: 'Reach our architects directly for technical questions or support inquiries.',
      link: { label: 'Contact team', url: '/request-a-demo' },
    }
  }

  return {
    text: 'I can point you to the right module documentation, industry page, or demo request form.',
    link: { label: 'Contact the team', url: 'mailto:info@erpextra.com' },
  }
}

async function sendMessage(text = draft.value) {
  const question = text.trim()
  if (!question) return

  messages.value.push({
    id: nextMessageId++,
    role: 'user',
    text: question,
  })
  draft.value = ''

  isTyping.value = true
  await new Promise((resolve) => window.setTimeout(resolve, 360))

  const reply = getReply(question)
  isTyping.value = false
  messages.value.push({
    id: nextMessageId++,
    role: 'assistant',
    ...reply,
  })

  await nextTick()
  if (messageList.value) {
    messageList.value.scrollTop = messageList.value.scrollHeight
  }
}

async function openChat() {
  isOpen.value = true
  await nextTick()
  input.value?.focus()
}

async function toggleChat() {
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    await nextTick()
    input.value?.focus()
  }
}

function handleKeydown(event) {
  if (event.key === 'Escape') isOpen.value = false
}

watch(messages, async () => {
  await nextTick()
  if (messageList.value) {
    messageList.value.scrollTop = messageList.value.scrollHeight
  }
})

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('erpextra-open-chat', openChat)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('erpextra-open-chat', openChat)
})
</script>

<template>
  <div class="erp-chat">
    <Transition name="erp-chat-panel">
      <div
        v-if="isOpen"
        id="erp-chat-panel"
        class="erp-chat__panel"
        role="dialog"
        aria-label="ERPExtra Assistant"
        aria-modal="false"
      >
        <header class="erp-chat__header">
          <div class="erp-chat__identity">
            <BrandLogo :show-wordmark="false" badge size="sm" :interactive="false" />
            <div>
              <strong>ERPExtra Assistant</strong>
              <small><span class="erp-chat__status-dot" aria-hidden="true"></span> Available</small>
            </div>
          </div>

          <button
            class="erp-chat__close"
            type="button"
            aria-label="Close assistant"
            @click="isOpen = false"
          >
            <X :size="18" aria-hidden="true" />
          </button>
        </header>

        <div ref="messageList" class="erp-chat__messages" role="log" aria-live="polite">
          <div
            v-for="message in messages"
            :key="message.id"
            class="erp-chat__message"
            :class="`erp-chat__message--${message.role}`"
          >
            <p>{{ message.text }}</p>
            <RouterLink
              v-if="message.link && message.link.url.startsWith('/')"
              :to="message.link.url"
              class="erp-chat__message-link"
              @click="isOpen = false"
            >
              <span>{{ message.link.label }}</span>
              <ArrowRight :size="14" aria-hidden="true" />
            </RouterLink>
            <a
              v-else-if="message.link"
              :href="message.link.url"
              class="erp-chat__message-link"
            >
              <span>{{ message.link.label }}</span>
              <ArrowRight :size="14" aria-hidden="true" />
            </a>
          </div>

          <div v-if="isTyping" class="erp-chat__typing" aria-label="Assistant is typing">
            <span></span><span></span><span></span>
          </div>

          <div v-if="messages.length === 1" class="erp-chat__suggestions">
            <button
              v-for="suggestion in suggestions"
              :key="suggestion"
              type="button"
              @click="sendMessage(suggestion)"
            >
              {{ suggestion }}
            </button>
          </div>
        </div>

        <form class="erp-chat__composer" @submit.prevent="sendMessage()">
          <label class="sr-only" for="erp-chat-input">Your message</label>
          <input
            id="erp-chat-input"
            ref="input"
            v-model="draft"
            type="text"
            autocomplete="off"
            maxlength="500"
            placeholder="Ask about modules, industries, demo..."
          />
          <button type="submit" aria-label="Send message" :disabled="!draft.trim()">
            <Send :size="16" aria-hidden="true" />
          </button>
        </form>
        <p class="erp-chat__note">Automated guide · Inquiries go directly to our team</p>
      </div>
    </Transition>

    <button
      class="erp-chat__launcher"
      type="button"
      :aria-expanded="isOpen ? 'true' : 'false'"
      aria-controls="erp-chat-panel"
      :aria-label="isOpen ? 'Close ERPExtra assistant' : 'Open ERPExtra assistant'"
      @click="toggleChat"
    >
      <span v-if="!isOpen" class="erp-chat__launcher-inner" aria-hidden="true">
        <span class="erp-chat__launcher-dot"></span>
        <MessageSquare :size="20" />
      </span>
      <X v-else :size="20" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.erp-chat {
  position: fixed;
  z-index: 190;
  right: max(16px, env(safe-area-inset-right));
  bottom: max(16px, env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-3);
  color: var(--erp-text);
  font-family: var(--erp-font-body);
}

.erp-chat__launcher {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  padding: 0;
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-md);
  color: var(--erp-accent);
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    background-color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-chat__launcher:hover {
  border-color: var(--erp-accent-2);
  background: var(--erp-surface-2);
}

.erp-chat__launcher-inner {
  position: relative;
  display: grid;
  place-items: center;
}

.erp-chat__launcher-dot {
  position: absolute;
  top: -4px;
  right: -4px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 2px solid var(--erp-surface);
  background: #00e5a0;
}

.erp-chat__panel {
  display: flex;
  width: min(368px, calc(100vw - 32px));
  height: min(512px, calc(100dvh - 104px));
  min-height: 340px;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-lg);
  background: var(--erp-surface);
  box-shadow: var(--erp-shadow-md);
}

.erp-chat__header {
  display: flex;
  min-height: 64px;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
}

.erp-chat__identity {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.erp-chat__identity strong {
  display: block;
  color: var(--erp-text);
  font-size: var(--text-sm);
  font-weight: 600;
}

.erp-chat__identity small {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: 2px;
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
}

.erp-chat__status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--erp-success);
}

.erp-chat__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin-right: -8px;
  border: 1px solid transparent;
  border-radius: var(--erp-radius-sm);
  background: transparent;
  color: var(--erp-text-soft);
  cursor: pointer;
}

.erp-chat__close:hover {
  background: var(--erp-surface-2);
  color: var(--erp-text);
}

.erp-chat__messages {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--erp-bg);
}

.erp-chat__message {
  max-width: 86%;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--erp-radius-md);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  text-align: left;
}

.erp-chat__message p {
  margin: 0;
}

.erp-chat__message--assistant {
  align-self: flex-start;
  border: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
  color: var(--erp-text);
}

.erp-chat__message--user {
  align-self: flex-end;
  background: var(--erp-accent);
  color: var(--erp-on-accent);
}

.erp-chat__message-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  margin-top: var(--space-2);
  color: var(--erp-accent-2);
  font-size: var(--text-xs);
  font-weight: 600;
  text-decoration: none;
}

.erp-chat__message-link:hover {
  text-decoration: underline;
}

.erp-chat__typing {
  align-self: flex-start;
  display: inline-flex;
  gap: var(--space-1);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--erp-border);
  border-radius: var(--erp-radius-md);
  background: var(--erp-bg-alt);
}

.erp-chat__typing span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--erp-text-faint);
  animation: erp-chat-bounce 1s infinite ease-in-out;
}

.erp-chat__typing span:nth-child(2) { animation-delay: 0.15s; }
.erp-chat__typing span:nth-child(3) { animation-delay: 0.3s; }

@keyframes erp-chat-bounce {
  0%, 80%, 100% { opacity: 0.35; }
  40% { opacity: 1; }
}

.erp-chat__suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-2);
}

.erp-chat__suggestions button {
  min-height: 44px;
  padding: 0 var(--space-3);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text-soft);
  font-size: var(--text-xs);
  font-weight: 500;
  cursor: pointer;
  transition:
    border-color var(--erp-dur-fast) var(--erp-ease-out),
    color var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-chat__suggestions button:hover {
  border-color: var(--erp-accent-2);
  color: var(--erp-text);
}

.erp-chat__composer {
  display: flex;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border-top: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
}

.erp-chat__composer input {
  flex: 1;
  min-width: 0;
  min-height: 44px;
  padding: 0 var(--space-3);
  border: 1px solid var(--erp-border-2);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-surface);
  color: var(--erp-text);
  font-size: var(--text-sm);
}

.erp-chat__composer input:focus {
  outline: none;
  border-color: var(--erp-accent-2);
}

.erp-chat__composer button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border: 1px solid var(--erp-accent);
  border-radius: var(--erp-radius-sm);
  background: var(--erp-accent);
  color: var(--erp-on-accent);
  cursor: pointer;
}

.erp-chat__composer button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.erp-chat__note {
  margin: 0;
  padding: var(--space-2) var(--space-4);
  border-top: 1px solid var(--erp-border);
  background: var(--erp-bg-alt);
  color: var(--erp-text-faint);
  font-size: var(--text-xs);
  text-align: left;
}

.erp-chat-panel-enter-active,
.erp-chat-panel-leave-active {
  transition:
    opacity var(--erp-dur-fast) var(--erp-ease-out),
    transform var(--erp-dur-fast) var(--erp-ease-out);
}

.erp-chat-panel-enter-from,
.erp-chat-panel-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (prefers-reduced-motion: reduce) {
  .erp-chat-panel-enter-active,
  .erp-chat-panel-leave-active,
  .erp-chat__launcher {
    transition: none;
  }

  .erp-chat__typing span {
    animation: none;
  }
}
</style>
