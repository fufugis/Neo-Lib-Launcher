import { controllerInventory } from '../input/controller-model.mjs';
import { advanceControllerNavigation, controllerCommands, createControllerNavigationState } from '../input/controller-navigation.mjs';

// Explicit-lifecycle adapter for a future opt-in controller-navigation hook.
// Importing it performs no polling and captures no input. The caller owns
// start/stop and decides how semantic commands move focus inside one surface.
export function createControllerNavigator({
  navigatorRef = globalThis.navigator,
  windowRef = globalThis.window,
  now = () => Date.now(),
  onCommand = () => {},
  onButtonPress = () => false,
  getContext = () => ({}),
  getPreferredFingerprint = () => '',
  strictPreferred = false,
} = {}) {
  let running = false;
  let frameId = null;
  let navigationState = createControllerNavigationState();
  let selectedDevice = '';
  let waitForNeutral = true;
  let buttonsWereDown = false;

  let retryId = null;
  let devices = [];
  let cachedPreference;
  let selectedIndex;

  // Browser pad objects may be replaced or mutated between reads. Cache only
  // the descriptors used for selection, never the live buttons or axes.
  function updateSelection(gamepads, preference) {
    if (cachedPreference === preference && devices.length === gamepads.length
      && devices.every((d, i) => {
        const pad = gamepads[i];
        return d.index === pad?.index && d.id === pad?.id && d.mapping === pad?.mapping
          && d.connected === pad?.connected && d.buttons === pad?.buttons?.length && d.axes === pad?.axes?.length;
      })) return;
    devices = gamepads.map(pad => ({
      index: pad?.index, id: pad?.id, mapping: pad?.mapping, connected: pad?.connected,
      buttons: pad?.buttons?.length, axes: pad?.axes?.length,
    }));
    cachedPreference = preference;
    const { controllers } = controllerInventory(gamepads, preference);
    const preferred = controllers.find(pad => pad.fingerprint === preference && pad.mapping === 'standard');
    const fallback = strictPreferred && preference ? null : controllers.find(pad => pad.mapping === 'standard');
    selectedIndex = (preferred || fallback)?.index;
  }

  function requestFrame() {
    if (running && frameId == null) frameId = windowRef.requestAnimationFrame(frame);
  }

  function onDeviceChange() {
    if (retryId != null) windowRef.clearTimeout(retryId);
    retryId = null;
    requestFrame();
  }

  const frame = () => {
    frameId = null;
    if (!running) return;
    const gamepads = Array.from(navigatorRef?.getGamepads?.() || []);
    updateSelection(gamepads, getPreferredFingerprint());
    const selected = selectedIndex == null ? null : gamepads.find((pad) => pad?.index === selectedIndex);
    const device = selected ? `${selectedIndex}:${selected.id}:${selected.mapping}` : '';
    if (device !== selectedDevice) {
      selectedDevice = device;
      waitForNeutral = true;
      navigationState = createControllerNavigationState(now());
      buttonsWereDown = true;
    }
    if (!selected) {
      // Connection events usually wake us immediately. Retain a slow retry for
      // drivers that expose a device only after the first button press.
      if (windowRef.setTimeout && windowRef.clearTimeout) {
        retryId = windowRef.setTimeout(onDeviceChange, 1000);
      } else requestFrame();
      return;
    }
    const buttonsDown = Boolean(selected?.buttons?.some(button => button?.pressed || button?.value > 0.5));
    const freshButtonPress = buttonsDown && !buttonsWereDown;
    buttonsWereDown = buttonsDown;
    if (!waitForNeutral && freshButtonPress && onButtonPress() === true) {
      waitForNeutral = true;
      requestFrame();
      return;
    }
    if (waitForNeutral) {
      if (selected && !buttonsDown && controllerCommands(selected).length === 0) waitForNeutral = false;
      requestFrame();
      return;
    }
    // Poll cheap gamepad state every frame, not the DOM. Reading modal geometry
    // while the pad is neutral forces layout during unrelated mouse animation.
    if (controllerCommands(selected).length === 0) {
      navigationState = createControllerNavigationState(now());
      requestFrame();
      return;
    }
    const currentContext = getContext() || {};
    const context = { ...currentContext, textEntry: Boolean(currentContext.textEntry) };
    const result = advanceControllerNavigation(navigationState, selected, context, now());
    navigationState = result.state;
    for (const command of result.commands) {
      if (onCommand(command, { controllerIndex: selectedIndex }) === true) {
        // A dismiss-only input must be released before touching the panel below.
        waitForNeutral = true;
        break;
      }
    }
    requestFrame();
  };

  const start = () => {
    if (running || typeof windowRef?.requestAnimationFrame !== 'function') return false;
    running = true;
    navigationState = createControllerNavigationState(now());
    selectedDevice = '';
    waitForNeutral = true;
    windowRef.addEventListener?.('gamepadconnected', onDeviceChange);
    windowRef.addEventListener?.('gamepaddisconnected', onDeviceChange);
    requestFrame();
    return true;
  };

  const stop = () => {
    if (!running) return false;
    running = false;
    windowRef.removeEventListener?.('gamepadconnected', onDeviceChange);
    windowRef.removeEventListener?.('gamepaddisconnected', onDeviceChange);
    if (retryId != null) windowRef.clearTimeout(retryId);
    retryId = null;
    if (frameId != null) windowRef?.cancelAnimationFrame?.(frameId);
    frameId = null;
    navigationState = createControllerNavigationState(now());
    selectedDevice = '';
    waitForNeutral = true;
    return true;
  };

  return Object.freeze({ start, stop, isRunning: () => running });
}
