import { reactive } from 'vue';

const state = reactive({
  visible: false,
  device: null,
  x: 0,
  y: 0
});

let hideTimer = null;

function isTouchEvent(e) {
  return e?.pointerType === 'touch';
}

export function useDeviceHover() {
  function show(device, roomContext, event) {
    if (!device || isTouchEvent(event)) return;
    clearTimeout(hideTimer);

    // Merge optional room context when room table rows don't carry joined room_name/area
    state.device = roomContext
      ? {
          ...device,
          room_name: device.room_name || roomContext.name || '',
          room_area: device.room_area || roomContext.area || '',
          room_floor: device.room_floor || roomContext.floor || '',
          room_type: device.room_type || roomContext.type || '',
          room_status: device.room_status || roomContext.status || ''
        }
      : device;

    if (event) {
      state.x = event.clientX;
      state.y = event.clientY;
    }
    state.visible = true;
  }

  function move(event) {
    if (!state.visible || !event) return;
    state.x = event.clientX;
    state.y = event.clientY;
  }

  function hide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      state.visible = false;
      state.device = null;
    }, 60);
  }

  function hideNow() {
    clearTimeout(hideTimer);
    state.visible = false;
    state.device = null;
  }

  return {
    state,
    show,
    move,
    hide,
    hideNow
  };
}
