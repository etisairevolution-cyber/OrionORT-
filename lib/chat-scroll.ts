export const CHAT_AUTO_SCROLL_THRESHOLD_PX = 60;

export function isNearChatBottom(
  contentOffsetY: number,
  contentHeight: number,
  viewportHeight: number,
  threshold = CHAT_AUTO_SCROLL_THRESHOLD_PX,
): boolean {
  const distanceFromBottom = Math.max(0, contentHeight - (contentOffsetY + viewportHeight));
  return distanceFromBottom <= threshold;
}

/**
 * Offset da usare per portare in vista l'ultimo messaggio in una lista
 * cronologica NON invertita (il fondo del contenuto).
 */
export function getChatBottomScrollOffset(
  contentHeight: number,
  viewportHeight: number,
): number {
  return Math.max(0, contentHeight - viewportHeight);
}
