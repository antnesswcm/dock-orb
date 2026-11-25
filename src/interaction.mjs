// Pure interaction state: no DOM, clocks, effects, or business actions.
export function createInteractionState() {
  return {
    hover: false,
    pinned: false,
    panel: false,
    focused: false,
    dragging: false,
    hidden: false,
  };
}
export function expansionReasons(state) {
  return state.hidden || state.dragging
    ? []
    : ['hover', 'pinned', 'panel'].filter((key) => state[key]);
}
export function reduceInteraction(state, event) {
  const next = { ...state };
  switch (event.type) {
    case 'hover':
      if (!next.hidden && !next.dragging) next.hover = Boolean(event.value);
      break;
    case 'pin':
      if (!next.hidden && !next.dragging) next.pinned = true;
      break;
    case 'focus':
      next.focused = Boolean(event.value);
      break;
    case 'panel':
      if (!event.value || (!next.hidden && !next.dragging)) next.panel = Boolean(event.value);
      break;
    case 'clear':
      next.hover = next.pinned = next.panel = false;
      break;
    case 'drag':
      next.dragging = Boolean(event.value);
      if (next.dragging) next.hover = next.pinned = next.panel = false;
      break;
    case 'hide':
      next.hidden = Boolean(event.value);
      if (next.hidden) next.hover = next.pinned = next.panel = false;
      break;
    default:
      throw new TypeError('Unknown interaction event: ' + event.type);
  }
  return next;
}
