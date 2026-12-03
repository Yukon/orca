import { isKnownHarnessInjectedUserTurnText } from '../../../agent-session/journal/harness-injected-user-turns'
import { isTextBlock, type NativeChatMessage } from '../../native-chat-types'
import { isNativeChatOrcaCard } from '../../native-chat-orca-card'
import { isNativeChatProviderTurnStart } from '../turns/native-chat-provider-turn-start'
import { nativeChatNoticeLook } from '../notices/native-chat-notice'

function messageText(message: NativeChatMessage): string {
  return message.blocks
    .filter(isTextBlock)
    .map((block) => block.text)
    .join('')
    .trim()
}

function isApprovedAutomaticReview(message: NativeChatMessage): boolean {
  if (message.role !== 'system' || message.blocks.length === 0) {
    return false
  }
  return message.blocks.every((block) => {
    if (block.type !== 'text' || block.tone === 'error' || block.tone === 'failure') {
      return false
    }
    const look = nativeChatNoticeLook(block)
    return look.kind === 'settled-permission' && look.decision === 'approved'
  })
}

/** Hide harness envelopes and successful automatic reviews while retaining their stored events. */
export function isNoiseMessage(message: NativeChatMessage): boolean {
  if (isNativeChatOrcaCard(message) || isNativeChatProviderTurnStart(message)) {
    return false
  }
  if (message.role !== 'user' && message.role !== 'system') {
    return false
  }
  if (message.blocks.some((block) => block.type === 'tool-call' || block.type === 'tool-result')) {
    return false
  }
  if (isApprovedAutomaticReview(message)) {
    return true
  }
  return isKnownHarnessInjectedUserTurnText(messageText(message))
}

export function stripNoiseMessages(messages: readonly NativeChatMessage[]): NativeChatMessage[] {
  return messages.filter((message) => !isNoiseMessage(message))
}
