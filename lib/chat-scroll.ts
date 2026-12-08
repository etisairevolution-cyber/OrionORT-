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
