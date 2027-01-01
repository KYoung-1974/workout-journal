# Workout Journal

A static page for logging workouts, served by GitHub Pages. No workout data or tokens are stored in this repo.

- `plan.js`: the plans for the two people who use the journal. Edit this to change a workout.
- `app.js`: the page, plus syncing to a separate private repo with a token entered on each device.
- `sw.js`: lets the page open with no signal. Bump `VERSION` here whenever any file changes, or devices keep the old copy.
- `img/`: exercise pictures.
