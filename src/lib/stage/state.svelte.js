// Shared UI state between the persistent 3D stage and route pages.
export const stage = $state({
	/** loading | intro | turn | over | flying | object | idle */
	phase: 'loading',
	ready: false,
	/** the loader curtain is up (or still fading out) */
	curtain: true,
	webgl: true,
	/** 0..1 darkening over the scene for text-heavy pages */
	dim: 0,
	/** user is exploring the map with the free camera */
	explore: false,
	/** 0..1 home scroll story: dawn → day → sunset → night */
	day: 0,
	/** 0..1 how much a story interlude covers the screen (map labels step back) */
	inter: 0,
	/** home page scrolled past the story into the info sheet: map UI steps away */
	sheet: false,
	/** a film scene is playing (sunrise, walk): map labels and site chrome step away */
	cine: false,
	/** a page covers the whole stage (journal, scroll story): no loader curtain, 3D paused once it is ready */
	cover: false,
	/** flying to an object: a title veil hides the coarse map and the relief/buildings popping in */
	veil: false
});

/** Imperative handle to the scene API (set by <Stage>). */
export const sceneRef = { api: null };

/** Pages that cover the whole stage (journal, scroll stories): stop rendering the 3D while they are open. Returns the undo.
 *  Pausing waits for the scene to finish loading — a paused ticker never reports ready (the loader would hang). */
export function holdStage() {
	stage.cover = true;
	const t = setInterval(() => {
		if (sceneRef.api && stage.ready && !stage.curtain) {
			sceneRef.api.setPaused(true);
			clearInterval(t);
		}
	}, 400);
	return () => {
		clearInterval(t);
		stage.cover = false;
		sceneRef.api?.setPaused(false);
	};
}
