// The workout plans. Each one belongs to a person (p1 or p2); names are typed in the journal, never here.
// To change a workout, edit this file, then bump VERSION in sw.js.
// Lift ids are what link a lift to its last weight, so the same lift keeps one id everywhere.
(() => {
  const pic = (...names) => names.map((n) => `img/${n}${n === 'hs-a' ? '.svg' : '.webp'}`);
  const SE = (k) => pic(`${k}-s`, `${k}-f`);

  // ---- lifts: name, pictures, tip ----
  const L = {
    'back-squat': ['Back squat (barbell)', SE('sq'), 'Build the pattern before you build the load.'],
    'bench': ['Flat barbell bench press', SE('bp'), 'Weeks 1–4: 3-1-3-1 tempo. No bounce off the chest.'],
    'row': ['Bent-over row (barbell or DB)', SE('row'), 'Flat back, pull to the lower ribs.'],
    'ohp': ['Standing overhead press (barbell or DB)', SE('ohp'), 'Weeks 1–4: 3-1-3-1 tempo. Brace the core, press in a straight line over the ear.'],
    'pull-up': ['Pull-ups, or lat pulldown', SE('pu'), 'Or as many strict reps as you can. Machine only if pull-ups aren’t there yet.'],
    'lateral-raise': ['DB lateral raise', SE('ra'), 'Light weight.'],
    'face-pull': ['Face pulls (band or cable)', SE('fp'), 'Elbows high, squeeze the shoulder blades.'],
    'deadlift': ['Conventional deadlift (barbell)', SE('hi'), 'Reset your setup every rep. No touch-and-go yet.'],
    'lunge': ['DB walking lunges', SE('lu'), 'Short controlled step, knee tracks over toes.'],
    'db-row': ['Single-arm DB row', SE('row'), 'Bench-supported, full stretch at the bottom.'],
    'split-squat': ['Bulgarian split squat (DB)', SE('lu'), 'Rear foot elevated, torso mostly upright.'],
    'chin-up': ['Chin-ups, or assisted pull-up machine', SE('pu'), 'Underhand grip.'],
    'kb-swing': ['Kettlebell swings', SE('kb'), 'Hip-hinge power.'],
    'incline-db': ['Incline DB bench press', SE('bp'), 'Weeks 1–4: 3-1-3-1 tempo. 30–45° incline, full stretch at the bottom.'],
    'push-press': ['Push press (barbell)', pic('pp-s', 'ohp-f'), 'Light to moderate load. Drive with the legs.'],
    'pull-up-wide': ['Pull-ups (wide grip)', SE('pu'), 'Wider grip than Day 1.'],
    'dip': ['Dips, or close-grip bench press', SE('dip'), 'Weeks 1–4: 3-1-3-1 tempo. Stop at a comfortable depth.'],
    'front-lateral': ['DB front raise + lateral raise', SE('ra'), 'Light weight throughout.'],
    'rdl': ['Romanian deadlift (barbell or DB)', SE('hi'), 'Push the hips back, bar or DBs stay close to the legs.'],
    'pull-apart': ['Band pull-aparts + external rotations', SE('fp'), 'Light band, controlled tempo.'],
    'carry': ['Farmer’s carry (DB or KB)', SE('c'), 'Heavy-ish, tall posture, tight grip.'],
  };
  Object.assign(L, {
    'leg-press': ['Leg press (machine)', SE('w-lp'), 'Controlled tempo. Stop just short of locking the knees at the top.'],
    'chest-press': ['Seated chest press (machine), or supported floor press', SE('w-cp'), 'Stop short of locking the elbows at the top of the press.'],
    'glute-bridge': ['Glute bridge, floor', SE('w-gb'), 'Bodyweight first, then a light dumbbell across the hips.'],
    'cable-row': ['Seated cable row, or seated band row', SE('w-cr'), 'Squeeze the shoulder blades together at the end of the pull. Don’t yank.'],
    'dead-bug': ['Dead bug, floor', SE('w-db'), 'Slow and controlled. Low back stays flat against the floor the whole time.'],
    'hip-hinge': ['Hip hinge to a bench tap', SE('w-hh'), 'Bodyweight first, then light dumbbells. Soft knees the whole way. Tap a bench behind you as the depth cue.'],
    'lat-pulldown': ['Lat pulldown (machine)', SE('w-pd'), 'Pull to the collarbone, not behind the neck. Control the weight back up.'],
    'step-up': ['Supported step-up, low box', SE('w-su'), 'Start this from week 3. Hand on a rail or machine frame, low box, slow and controlled.'],
    'seated-press': ['Seated shoulder press (machine or light dumbbells)', SE('w-sp'), 'Stop short of locking the elbows at the top.'],
    'bird-dog': ['Bird dog, floor', SE('w-bd'), 'Hips stay level. Move slowly enough that they don’t rock.'],
    'goblet-squat': ['Goblet squat, box-assisted', SE('w-gs'), 'Light dumbbell at the chest, box behind you as the depth cue. Knees track over toes, never locked at the top.'],
    'supported-row': ['Chest-supported row, incline bench', SE('w-sr'), 'Lie face-down on the bench and let it hold you up.'],
    'hip-thrust': ['Hip thrust, back on a bench', SE('w-ht'), 'Bodyweight first, then a light dumbbell. Upper back stays on the bench the whole set.'],
    'incline-push-up': ['Incline push-up, hands on a bench', SE('w-ip'), 'Steeper is easier. Pick an angle where the last couple of reps feel like real effort. Don’t lock the elbows hard.'],
    'suitcase-carry': ['Suitcase carry, one dumbbell', pic('w-sc'), 'Start this from week 3. Short distance, tall posture, steady breathing. Not a grind to failure.'],
    'plank': ['Plank, knees down as needed', pic('w-pl'), 'Short holds done well beat long holds with a sagging low back.'],
  });
  // lift(id, number of set rows, target shown, extras)
  const lift = (id, sets, target, x = {}) => ({ id, name: L[id][0], pics: L[id][1], tip: L[id][2], sets, target, unit: 'Reps', ...x });
  const solo = (rest, l) => ({ rest, lifts: [l] });
  const pair = (title, rest, a, b) => ({ title, rest: `${rest} after the pair`, lifts: [a, b] });
  const w = (name, detail, pics = [], optional = false) => ({ name, detail, pics, optional });

  // ---- warmup pieces ----
  const cardio = w('Easy cardio', '3 min bike, row, or brisk walk');
  const sauna = w('Sauna', 'If available: 5–8 min, before everything else. Hydrate well.', [], true);
  const recovery = w('Red light + hydromassage', 'If available: 10–15 min each', [], true);
  const hips = w('Hip circles', '10 each way', pic('circ-hip'));
  const shoulders = w('Shoulder circles', 'Light plate or empty bar, 10 each way, slow and full range', pic('circ-s'));
  const shouldersPvc = w('Shoulder circles', 'Light plate or PVC, 10 each way', pic('circ-s'));
  const dislocates = w('Band shoulder dislocates', '× 10, full range and controlled');
  const wgs = w('World’s Greatest Stretch', '5 per side. Lunge, back hand to the floor inside the front foot, rotate the other arm to the ceiling.', pic('wgs'));
  const pullAparts = w('Band pull-aparts', '× 15');
  const catCow = w('Cat-Cow', '× 8 through the full spine', pic('cat', 'cow'));
  const bridge = w('Glute bridge', '× 15', SE('gb'));
  const swings = w('Leg swings', '10 per side, front-back and side-side', SE('ls'));
  const scap = w('Scapular push-ups', '× 12', SE('scap'));
  const tspine = w('Thoracic rotations', '× 8 per side', pic('tr-a', 'tr-b'));
  const hip90 = w('90/90 hip switches', '× 6 per side', pic('hs-a', 'hs-b'));
  // ---- cool-down pieces ----
  const doorway = w('Doorway chest/shoulder stretch', '45 sec per side', pic('door-s'));
  const hipFlexor = (s) => w('Kneeling hip flexor stretch', `${s} sec per side`, pic('hip-s'));

  const squatDay = (three) => ({
    id: 'day1', name: 'Day 1 · Squat day',
    warmupTime: '8 min',
    warmups: [...(three ? [sauna] : []), cardio, shoulders, hips, wgs, pullAparts,
      w('Bodyweight squat', '× 10'), w('Empty-bar squat', '× 10'), w('Empty-bar press', '× 10')],
    blocks: [
      solo('2–3 min', lift('back-squat', 4, '5')),
      pair('Superset 1', '90 sec', lift('bench', 3, '6–8'), lift('row', 3, '8–10')),
      pair('Superset 2', '90 sec', lift('ohp', 3, '6–8'), lift('pull-up', 3, '6–8')),
      pair('Superset 3', '60 sec', lift('lateral-raise', 3, '12–15'), lift('face-pull', 3, '15')),
    ],
    finisher: w('AMRAP 8:00', '10 push-ups (knees if needed) · 15 air squats · 20-second plank hold. As many rounds as possible.'),
    cooldownTime: '5 min',
    cooldown: [doorway, w('Standing quad stretch', '30 sec per side', pic('quad-s')), w('Couch stretch', '45 sec per side', pic('couch-s')), ...(three ? [recovery] : [])],
  });

  const deadliftDay = (three) => ({
    id: 'day2', name: 'Day 2 · Deadlift day',
    warmupTime: '8 min',
    warmups: [...(three ? [sauna] : []), cardio, hips, catCow, bridge, swings, ...(three ? [hip90] : []), w('Empty-bar Romanian deadlift', '× 10 to groove the hinge')],
    blocks: [
      solo('2–3 min', lift('deadlift', 4, '5')),
      pair('Superset 1', '90 sec', lift('lunge', 3, '10', { per: '/ leg' }), lift('db-row', 3, '10', { per: '/ side' })),
      pair('Superset 2', '90 sec', lift('split-squat', 3, '8', { per: '/ leg' }), lift('chin-up', 3, 'AMRAP')),
      pair('Superset 3', '90 sec', lift('kb-swing', 3, '15'), lift('face-pull', 3, '15')),
    ],
    finisher: w('Intervals, 8–10 min', '6 × 30 sec hard on the rower or bike, 90 sec easy between. No cardio equipment? 6 × 20 burpees on the same clock.'),
    cooldownTime: '5 min',
    cooldown: [w('Seated hamstring stretch', '45 sec per side', pic('ham-s')), hipFlexor(45), w('Lat stretch', 'Off a rack or door frame, 30 sec per side', pic('lat-s')), ...(three ? [recovery] : [])],
  });

  const carry = solo('90 sec', lift('carry', 3, '40', { unit: 'Meters', per: 'm' }));

  const pressDay = (three) => ({
    id: 'day3', name: 'Day 3 · Press day',
    warmupTime: three ? '8–10 min' : '8 min',
    warmups: [...(three ? [sauna] : []), cardio, shouldersPvc, dislocates, scap, ...(three ? [tspine] : []), pullAparts, w('Empty-bar push press', '× 8 to groove the leg drive')],
    blocks: [
      solo('2 min', lift('incline-db', 4, '8–10')),
      pair('Superset 1', '2 min', lift('push-press', 3, '5'), lift('pull-up-wide', 3, 'AMRAP')),
      pair('Superset 2', '90 sec', lift('dip', 3, '8–10'), lift('row', 3, '8–10')),
      three ? carry : pair('Superset 3', '60 sec',
        lift('front-lateral', 3, '12', { per: 'each', setsText: '2–3' }), lift('face-pull', 3, '15', { setsText: '2–3' })),
    ],
    finisher: w('EMOM 8:00', 'Odd minutes: 8 push-ups · Even minutes: 15 air squats or step-ups'),
    cooldownTime: '5 min',
    cooldown: [doorway, w('Overhead triceps stretch', '30 sec per side', pic('tri-s')), hipFlexor(30), ...(three ? [recovery] : [])],
  });

  const hingeDay = {
    id: 'day4', name: 'Day 4 · Hinge day',
    warmupTime: '8 min',
    warmups: [cardio, hips, tspine, hip90, w('Band pull-apart to overhead reach', '× 10')],
    blocks: [
      solo('2 min', lift('rdl', 3, '8')),
      pair('Superset 1', '90 sec', lift('lunge', 3, '10', { per: '/ leg' }), lift('chin-up', 3, 'AMRAP')),
      pair('Superset 2', '60 sec', lift('lateral-raise', 2, '15'), lift('pull-apart', 2, '15', { per: 'each' })),
      carry,
    ],
    finisher: w('Mobility flow, 10 min', '90/90 hip switches · thoracic rotations · slow, large shoulder circles · hamstring floss. 2 slow rounds, breathing through each position.'),
    cooldownTime: '5–8 min',
    cooldown: [w('Full-body static stretch', 'Whatever felt tightest today gets the extra time')],
  };

  // ---- Groundwork ----
  const circuit = (...lifts) => lifts.map((l) => solo('60–90 sec, seated', l));
  const bike = w('Recumbent bike or rower', 'Easy pace, 3 min, seated the whole time', pic('w-bike'));
  const march = w('Seated marching', 'Alternating knee raises, 30 sec, controlled', pic('w-march'));
  const sitStand = w('Slow sit-to-stand', '× 3, pausing a few seconds at each position', SE('w-sit'));
  const easyCooldown = [
    w('Slow breathing', 'Seated or lying, for a minute before moving again'),
    w('Gentle range of motion', 'Stop at the first sense of resistance. No deep stretching.'),
    w('Stand up slowly', 'In stages, with water ready'),
  ];
  const groundDay = (id, name, warmups, blocks) => ({ id, name, warmupTime: '5 min', warmups: [bike, ...warmups, sitStand], blocks, cooldownTime: '3–5 min', cooldown: easyCooldown });
  const groundwork = {
    id: 'groundwork', name: 'Groundwork', who: 'p2',
    progress: [
      ['Weeks 1–3', '2 × 12–15. Easy, effort 4–5 out of 10. All focus on control and pacing.'],
      ['Weeks 4–6', '2–3 × 10–12. Effort 5–6. Add light dumbbells where the lift starts as bodyweight.'],
      ['Weeks 7–9', '3 × 10–12. Effort 6–7. Add a third set, and more weight where form stays clean.'],
      ['Weeks 10–12 and on', '3 × 8–12. Effort 7–8. The last couple of reps should feel challenging. Never lock out a joint or hold your breath.'],
    ],
    days: [
      groundDay('day1', 'Day 1 · Squat & Press',
        [march, w('Seated shoulder rolls + arm circles', 'Slow, well short of end range, 30 sec', pic('w-shoulder'))],
        circuit(lift('leg-press', 2, '12–15'), lift('chest-press', 2, '12–15'), lift('glute-bridge', 2, '12–15'), lift('cable-row', 2, '12–15'), lift('dead-bug', 2, '8', { per: '/ side' }))),
      groundDay('day2', 'Day 2 · Hinge & Pull',
        [w('Cat-Cow', 'Hands and knees, slow and controlled, 6–8 reps', pic('w-cat', 'w-cow')), w('Seated hip circles', 'Small and controlled, 30 sec each direction', SE('w-hip'))],
        circuit(lift('hip-hinge', 2, '10–12'), lift('lat-pulldown', 2, '12–15'), lift('step-up', 2, '6–8', { per: '/ leg' }), lift('seated-press', 2, '10–12'), lift('bird-dog', 2, '8', { per: '/ side' }))),
      groundDay('day3', 'Day 3 · Full Body & Carry',
        [march, w('Seated ankle circles', '30 sec each direction', pic('w-ankle'))],
        circuit(lift('goblet-squat', 2, '10–12'), lift('supported-row', 2, '12–15'), lift('hip-thrust', 2, '10–12'), lift('incline-push-up', 2, '8–12'),
          lift('suitcase-carry', 2, '20–30', { unit: 'Seconds', per: 'sec / side' }), lift('plank', 2, '15–20', { unit: 'Seconds', per: 'sec' }))),
    ],
  };

  window.PLANS = [
    { id: '3day', name: '3-day', who: 'p1', days: [squatDay(true), deadliftDay(true), pressDay(true)] },
    { id: '4day', name: '4-day', who: 'p1', days: [squatDay(false), deadliftDay(false), pressDay(false), hingeDay] },
    groundwork,
  ];
})();
