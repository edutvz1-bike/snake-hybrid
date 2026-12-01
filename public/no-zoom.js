(() => {
  // Reduz zoom acidental por duplo toque e gestos de pinça no app.
  const preventZoomGesture = event => event.preventDefault();
  document.addEventListener("gesturestart", preventZoomGesture, { passive: false });
  document.addEventListener("gesturechange", preventZoomGesture, { passive: false });
  document.addEventListener("gestureend", preventZoomGesture, { passive: false });

  // Alguns navegadores ainda disparam dblclick mesmo com touch-action: manipulation.
  document.addEventListener("dblclick", event => {
    if (event.target.closest("button, a, canvas, [role='button'], .controls-area, .tetris-controls")) {
      event.preventDefault();
    }
  }, { passive: false });
})();