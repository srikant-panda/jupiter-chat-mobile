let blockUntil = 0;

/**
 * Mark a short time window where a touch inside a horizontally scrollable
 * table/code/diagram or text input should own horizontal gestures instead of
 * opening the navigation drawer. Uses a bounded expiry so missed touchEnd
 * events on Android can never permanently lock drawer swipes.
 */
export function blockDrawerSwipe() {
  blockUntil = Date.now() + 600;
}

export function clearDrawerSwipeBlock() {
  blockUntil = Date.now() + 80;
}

export function isDrawerSwipeBlocked() {
  return Date.now() < blockUntil;
}
