// The content script is run with world: "MAIN" for code that cannot run in the "ISOLATED" world

// for the isolated content script to run YouTube's setSize method
document.addEventListener("unhook-resize-player", () => {
  // We chain two requestAnimationFrames together to ensure one frame has been rendered since the change
  // With one or no requestAnimationFrames, there was a race condition where setSize was called before
  // the actual change occured
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const setSize = document.querySelector("#movie_player")?.setSize;
    if (typeof setSize !== "function") {
      console.warn("Could not find setSize method to resize the video player");
    } else {
      setSize();
    }
  }))
})

