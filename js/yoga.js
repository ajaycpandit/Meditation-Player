/* =================== YOGA ===================
   Guided yoga sessions: a drawn figure for each pose, spoken cues (phone voice in English or Hindi, or your own
   recordings), holds counted in breaths, both sides done automatically, a soft bowl between poses.
   Sessions: Surya Namaskar (12 positions with their mantras), a gentle morning stretch, an evening wind-down,
   chair yoga, and sequences you build yourself. */

/* ---------- poses ----------
   Each figure is a few joints in a 120 × 112 box (ground at y = 94): H head, N shoulders, P hips, then far/near
   arm (elbow, hand) and far/near leg (knee, foot). Far limbs are drawn lighter. Optional: C bends the spine
   (a curve through it), prop: 'chair' | 'chairF' (chair from the front) | 'wall'. Side-view poses face right;
   the left side is drawn mirrored. */
const POSES = {
  tadasana: { en: 'Mountain', sa: 'Tadasana', dev: 'ताड़ासन', f: { H: [60, 12], N: [60, 23], P: [60, 50], fa: [[61, 37], [62, 50]], na: [[59, 37], [58, 50]], fl: [[61, 72], [61, 94]], nl: [[59, 72], [59, 94]] },
    cue: 'Stand tall, feet hip-width apart. Feel the ground under your feet, lengthen through the crown of your head, shoulders soft.' },
  pranamasana: { en: 'Prayer pose', sa: 'Pranamasana', dev: 'प्रणामासन', f: { H: [60, 12], N: [60, 23], P: [60, 50], fa: [[68, 38], [65, 30]], na: [[66, 38], [64, 31]], fl: [[61, 72], [61, 94]], nl: [[59, 72], [59, 94]] },
    cue: 'Stand tall and bring your palms together in front of your chest. Breathe out.' },
  urdhva: { en: 'Raised arms', sa: 'Hasta Uttanasana', dev: 'हस्त उत्तानासन', f: { H: [57, 12], N: [59, 23], P: [61, 50], fa: [[55, 9], [52, -5]], na: [[57, 9], [54, -4]], fl: [[61, 72], [61, 94]], nl: [[59, 72], [59, 94]] },
    cue: 'Breathe in and sweep the arms up overhead, lifting the chest. Only a gentle arch back.', mod: 'Keep the arms shoulder-width and skip the arch.' },
  uttanasana: { en: 'Standing forward bend', sa: 'Padahastasana', dev: 'पादहस्तासन', f: { H: [72, 77], N: [71, 66], P: [54, 46], fa: [[74, 79], [74, 93]], na: [[72, 79], [72, 93]], fl: [[56, 70], [57, 94]], nl: [[55, 70], [56, 94]] },
    cue: 'Breathe out and fold forward from the hips. Let the head hang heavy and bring the hands toward the floor.', mod: 'Bend the knees as much as you like; hands can rest on the shins.' },
  lunge: { en: 'Equestrian pose', sa: 'Ashwa Sanchalanasana', dev: 'अश्व संचालनासन', sided: true, f: { H: [79, 51], N: [71, 58], P: [50, 76], fa: [[75, 73], [77, 89]], na: [[73, 73], [75, 89]], fl: [[32, 90], [12, 92]], nl: [[71, 73], [72, 94]] },
    cue: 'Step one leg far back and lower that knee. The front knee stays over the ankle; hands beside the front foot; look ahead.', mod: 'Put a folded blanket under the back knee.' },
  lowlunge: { en: 'Low lunge', sa: 'Anjaneyasana', dev: 'अंजनेयासन', sided: true, f: { H: [55, 33], N: [54, 44], P: [52, 72], fa: [[56, 30], [58, 16]], na: [[54, 30], [56, 16]], fl: [[34, 88], [14, 92]], nl: [[72, 70], [73, 94]] },
    cue: 'From a lunge with the back knee down, lift the chest and raise the arms. Let the hips sink gently forward.', mod: 'Keep the hands on the front thigh.' },
  plank: { en: 'Plank', sa: 'Dandasana', dev: 'दण्डासन', f: { H: [93, 65], N: [84, 69], P: [56, 78], fa: [[85, 81], [85, 93]], na: [[83, 81], [83, 93]], fl: [[36, 85], [15, 92]], nl: [[35, 85], [14, 92]] },
    cue: 'Step back into a straight line from head to heels. Hands under the shoulders, belly lightly drawn in.', mod: 'Lower the knees to the floor.', strong: true },
  ashtanga: { en: 'Eight-point salute', sa: 'Ashtanga Namaskara', dev: 'अष्टांग नमस्कार', f: { H: [83, 89], N: [74, 89], P: [50, 79], fa: [[68, 79], [75, 93]], na: [[66, 80], [73, 93]], fl: [[34, 92], [14, 92]], nl: [[33, 92], [13, 92]] },
    cue: 'Lower the knees, then the chest and chin, keeping the hips slightly raised. Toes, knees, chest, hands and chin touch the floor.', mod: 'Lower all the way down onto the belly.' },
  cobra: { en: 'Cobra', sa: 'Bhujangasana', dev: 'भुजंगासन', f: { H: [81, 62], N: [74, 72], P: [52, 91], fa: [[71, 84], [77, 93]], na: [[69, 84], [75, 93]], fl: [[32, 93], [12, 93]], nl: [[32, 92], [12, 92]] },
    cue: 'Slide forward and lift the chest, elbows close to the body. Shoulders away from the ears; the lower body stays on the floor.', mod: 'Low cobra: lift only a little, the elbows stay bent.' },
  downdog: { en: 'Downward dog', sa: 'Parvatasana', dev: 'पर्वतासन', f: { H: [81, 78], N: [77, 69], P: [57, 43], fa: [[84, 82], [90, 93]], na: [[82, 82], [88, 93]], fl: [[47, 68], [37, 93]], nl: [[46, 68], [35, 93]] },
    cue: 'Lift the hips up and back into an upside-down V. Press the hands down, let the heels reach toward the floor.', mod: 'Keep the knees bent and the heels lifted.' },
  tree: { en: 'Tree', sa: 'Vrikshasana', dev: 'वृक्षासन', sided: true, front: true, f: { H: [60, 12], N: [60, 23], P: [60, 50], fa: [[51, 9], [60, -4]], na: [[69, 9], [60, -4]], fl: [[44, 66], [59, 70]], nl: [[61, 72], [61, 94]] },
    cue: 'Stand on one leg and place the other foot on the inner calf or thigh, never on the knee. Palms together, eyes on one still point.', mod: 'Rest the foot on the ankle with toes on the floor, or keep one hand on a wall.' },
  triangle: { en: 'Triangle', sa: 'Trikonasana', dev: 'त्रिकोणासन', sided: true, front: true, f: { H: [90, 32], N: [82, 40], P: [58, 54], fa: [[80, 24], [78, 8]], na: [[86, 57], [88, 73]], fl: [[42, 74], [26, 94]], nl: [[76, 74], [92, 94]] },
    cue: 'Feet wide, front toes turned out. Reach forward, then tip the upper body over the front leg; one hand to the shin, the other to the sky.', mod: 'Rest the lower hand on the thigh or a block.' },
  warrior2: { en: 'Warrior II', sa: 'Virabhadrasana II', dev: 'वीरभद्रासन', sided: true, front: true, f: { H: [58, 20], N: [58, 31], P: [58, 58], fa: [[42, 31], [26, 31]], na: [[74, 31], [90, 31]], fl: [[40, 76], [22, 94]], nl: [[79, 63], [81, 94]] },
    cue: 'Feet wide, bend the front knee over the ankle. Arms reach out long at shoulder height; look past the front hand.', mod: 'Bend the front knee less.' },
  chairpose: { en: 'Chair pose', sa: 'Utkatasana', dev: 'उत्कटासन', strong: true, f: { H: [68, 29], N: [63, 39], P: [48, 63], fa: [[70, 26], [78, 13]], na: [[68, 27], [76, 14]], fl: [[70, 72], [65, 94]], nl: [[69, 73], [63, 94]] },
    cue: 'Feet together, bend the knees and sit back as if into a chair. Arms up beside the ears, weight in the heels.', mod: 'Bend the knees only a little and keep the hands on the hips.' },
  child: { en: 'Child\'s pose', sa: 'Balasana', dev: 'बालासन', f: { H: [66, 89], N: [58, 86], P: [32, 83], fa: [[73, 92], [88, 93]], na: [[72, 91], [87, 92]], fl: [[53, 92], [29, 93]], nl: [[52, 91], [28, 92]] },
    cue: 'Kneel, sit back on the heels and fold forward. Forehead down, arms long in front or resting beside you. Breathe into the back.', mod: 'Widen the knees, or put a cushion under the forehead.' },
  catcow: { en: 'Cat–Cow', sa: 'Marjaryasana–Bitilasana', dev: 'मार्जरी–बिटिलासन', frames: true,
    f: { H: [80, 62], N: [71, 71], P: [41, 70], C: [56, 78], fa: [[71, 82], [71, 93]], na: [[70, 82], [70, 93]], fl: [[41, 92], [20, 93]], nl: [[40, 92], [19, 92]] },
    f2: { H: [76, 79], N: [71, 71], P: [41, 70], C: [56, 58], fa: [[71, 82], [71, 93]], na: [[70, 82], [70, 93]], fl: [[41, 92], [20, 93]], nl: [[40, 92], [19, 92]] },
    cue: 'On hands and knees. Breathing in, let the belly sink and look up. Breathing out, round the back and tuck the chin. Move with the breath.' },
  sphinx: { en: 'Sphinx', sa: 'Salamba Bhujangasana', dev: 'सालम्ब भुजंगासन', f: { H: [84, 67], N: [76, 76], P: [52, 91], fa: [[77, 92], [93, 93]], na: [[75, 92], [91, 92]], fl: [[32, 93], [12, 93]], nl: [[32, 92], [12, 92]] },
    cue: 'Lying on the belly, rest on the forearms with elbows under the shoulders. Let the lower back soften; breathe slowly.' },
  bridge: { en: 'Bridge', sa: 'Setu Bandhasana', dev: 'सेतुबंधासन', f: { H: [18, 87], N: [29, 90], P: [56, 70], fa: [[44, 93], [58, 93]], na: [[43, 92], [57, 92]], fl: [[75, 67], [79, 93]], nl: [[74, 68], [78, 92]] },
    cue: 'Lie on your back, knees bent, feet flat. Press into the feet and lift the hips slowly; keep the neck relaxed.', mod: 'Lift the hips only a little, or rest a cushion under the sacrum.' },
  twist: { en: 'Lying twist', sa: 'Supta Matsyendrasana', dev: 'सुप्त मत्स्येन्द्रासन', sided: true, f: { H: [16, 85], N: [28, 88], P: [58, 88], fa: [[22, 76], [14, 66]], na: [[40, 92], [50, 93]], fl: [[78, 89], [98, 89]], nl: [[70, 75], [57, 80]] },
    cue: 'Lying on your back, draw one knee up and let it fall across the body. Arms open wide; turn the head the other way if it feels good.', mod: 'Put a cushion under the bent knee.' },
  seatfold: { en: 'Seated forward bend', sa: 'Paschimottanasana', dev: 'पश्चिमोत्तानासन', f: { H: [70, 78], N: [61, 75], P: [34, 89], fa: [[71, 83], [81, 88]], na: [[70, 84], [80, 89]], fl: [[58, 91], [82, 90]], nl: [[57, 90], [81, 89]] },
    cue: 'Sit with the legs long. Breathe in to grow tall, breathing out fold forward from the hips, hands toward the feet.', mod: 'Bend the knees, or sit on a folded blanket.' },
  easy: { en: 'Easy seated pose', sa: 'Sukhasana', dev: 'सुखासन', front: true, f: { H: [60, 39], N: [60, 50], P: [60, 78], fa: [[45, 65], [40, 82]], na: [[75, 65], [80, 82]], fl: [[38, 88], [66, 92]], nl: [[82, 88], [54, 92]] },
    cue: 'Sit cross-legged, hands on the knees. Spine tall, shoulders soft. Notice the breath without changing it.', mod: 'Sit on a cushion or a chair.' },
  sidebend: { en: 'Seated side bend', sa: 'Parsva Sukhasana', dev: 'पार्श्व सुखासन', sided: true, front: true, f: { H: [76, 42], N: [70, 52], P: [60, 78], fa: [[57, 40], [73, 26]], na: [[80, 70], [87, 86]], fl: [[38, 88], [66, 92]], nl: [[82, 88], [54, 92]] },
    cue: 'Seated, place one hand on the floor and sweep the other arm up and over. Feel the long stretch along the side.' },
  neck: { en: 'Neck release', sa: 'Greeva Sanchalana', dev: 'ग्रीवा संचालन', sided: true, front: true, f: { H: [66, 40], N: [60, 50], P: [60, 78], fa: [[45, 65], [40, 82]], na: [[75, 65], [80, 82]], fl: [[38, 88], [66, 92]], nl: [[82, 88], [54, 92]] },
    cue: 'Seated tall, let one ear drop toward the shoulder. Keep the shoulders heavy and breathe into the side of the neck.' },
  knees: { en: 'Knees to chest', sa: 'Apanasana', dev: 'अपानासन', f: { H: [18, 86], N: [30, 89], P: [58, 88], fa: [[41, 77], [49, 66]], na: [[40, 78], [48, 67]], fl: [[47, 68], [65, 65]], nl: [[46, 67], [64, 64]] },
    cue: 'On your back, hug both knees into the chest. Rock gently side to side if it feels good.' },
  butterfly: { en: 'Reclined butterfly', sa: 'Supta Baddha Konasana', dev: 'सुप्त बद्धकोणासन', f: { H: [18, 86], N: [30, 89], P: [58, 88], fa: [[44, 92], [56, 92]], na: [[43, 93], [55, 93]], fl: [[78, 76], [66, 91]], nl: [[77, 74], [65, 90]] },
    cue: 'On your back, bring the soles of the feet together and let the knees fall open. Hands on the belly or by your sides.', mod: 'Put cushions under the knees.' },
  legswall: { en: 'Legs up the wall', sa: 'Viparita Karani', dev: 'विपरीत करणी', prop: 'wall', f: { H: [28, 87], N: [40, 90], P: [72, 90], fa: [[52, 93], [63, 93]], na: [[51, 92], [62, 92]], fl: [[76, 67], [77, 44]], nl: [[75, 67], [76, 44]] },
    cue: 'Lie on your back with the hips close to a wall and rest the legs up the wall. Let everything become heavy.', mod: 'Bend the knees, or rest the calves on a chair instead.' },
  shavasana: { en: 'Relaxation', sa: 'Shavasana', dev: 'शवासन', f: { H: [14, 86], N: [26, 89], P: [56, 89], fa: [[40, 92], [54, 93]], na: [[39, 91], [53, 92]], fl: [[78, 91], [100, 90]], nl: [[78, 89], [100, 87]] },
    cue: 'Lie on your back, feet falling open, palms up. Let the whole body be heavy and the breath come by itself.' },
  // chair yoga (seated on a chair, side view unless noted)
  c_mountain: { en: 'Seated mountain', sa: 'Upavishta Tadasana', dev: 'उपविष्ट ताड़ासन', prop: 'chair', f: { H: [47, 24], N: [46, 35], P: [46, 62], fa: [[52, 49], [63, 58]], na: [[50, 49], [61, 58]], fl: [[68, 62], [69, 94]], nl: [[67, 63], [67, 94]] },
    cue: 'Sit towards the front of the chair, feet flat and hip-width apart. Grow tall, hands on the thighs.' },
  c_armsup: { en: 'Seated raised arms', sa: 'Upavishta Hasta Uttanasana', dev: 'उपविष्ट हस्त उत्तानासन', prop: 'chair', f: { H: [47, 24], N: [46, 35], P: [46, 62], fa: [[49, 20], [52, 6]], na: [[47, 20], [50, 6]], fl: [[68, 62], [69, 94]], nl: [[67, 63], [67, 94]] },
    cue: 'Breathing in, raise the arms overhead. Breathing out, lower them slowly. Move with the breath.' },
  c_catcow: { en: 'Seated cat–cow', sa: 'Upavishta Marjaryasana', dev: 'उपविष्ट मार्जरी', prop: 'chair', frames: true,
    f: { H: [51, 24], N: [48, 35], P: [46, 62], C: [52, 50], fa: [[56, 46], [65, 58]], na: [[54, 46], [63, 58]], fl: [[68, 62], [69, 94]], nl: [[67, 63], [67, 94]] },
    f2: { H: [56, 34], N: [52, 38], P: [46, 62], C: [42, 48], fa: [[58, 49], [65, 58]], na: [[56, 49], [63, 58]], fl: [[68, 62], [69, 94]], nl: [[67, 63], [67, 94]] },
    cue: 'Hands on the knees. Breathing in, lift the chest and look up. Breathing out, round the back and drop the chin.' },
  c_sidebend: { en: 'Seated side bend', sa: 'Upavishta Parsvakonasana', dev: 'उपविष्ट पार्श्वकोणासन', prop: 'chairF', sided: true, front: true, f: { H: [72, 26], N: [67, 36], P: [60, 62], fa: [[52, 26], [64, 12]], na: [[78, 52], [80, 68]], fl: [[50, 66], [50, 94]], nl: [[70, 66], [70, 94]] },
    cue: 'Seated tall, reach one arm up and over, letting the other hand hang toward the floor. Keep both hips heavy on the chair.' },
  c_twist: { en: 'Seated twist', sa: 'Upavishta Matsyendrasana', dev: 'उपविष्ट मत्स्येन्द्रासन', prop: 'chair', sided: true, f: { H: [44, 24], N: [46, 35], P: [46, 62], fa: [[37, 45], [31, 58]], na: [[56, 46], [66, 57]], fl: [[68, 62], [69, 94]], nl: [[67, 63], [67, 94]] },
    cue: 'Breathe in to grow tall; breathing out, turn the chest towards one side, one hand on the opposite knee, the other on the chair back.', mod: 'Turn only as far as is easy; move the spine, not the neck.' },
  c_leg: { en: 'Seated leg lift', sa: 'Upavishta Padotthanasana', dev: 'उपविष्ट पादोत्तानासन', prop: 'chair', sided: true, f: { H: [47, 24], N: [46, 35], P: [46, 62], fa: [[51, 49], [57, 63]], na: [[50, 49], [56, 63]], fl: [[68, 62], [69, 94]], nl: [[68, 61], [90, 59]] },
    cue: 'Straighten one leg out in front, flex the foot and hold. Lower it slowly, then circle the ankle a few times.', mod: 'Keep the heel on the floor and just flex the foot.' },
  c_fold: { en: 'Seated forward fold', sa: 'Upavishta Uttanasana', dev: 'उपविष्ट उत्तानासन', prop: 'chair', f: { H: [70, 84], N: [66, 74], P: [46, 62], fa: [[67, 86], [65, 94]], na: [[66, 86], [64, 94]], fl: [[68, 62], [69, 94]], nl: [[67, 63], [67, 94]] },
    cue: 'Feet wide, fold forward over the thighs and let the head and arms hang. Come up slowly, head last.' },
  c_neck: { en: 'Seated neck release', sa: 'Greeva Sanchalana', dev: 'ग्रीवा संचालन', prop: 'chairF', sided: true, front: true, f: { H: [66, 24], N: [60, 34], P: [60, 62], fa: [[46, 48], [50, 62]], na: [[74, 48], [70, 62]], fl: [[50, 66], [50, 94]], nl: [[70, 66], [70, 94]] },
    cue: 'Seated tall, let one ear drop toward the shoulder. Keep the opposite shoulder heavy and breathe.' },
};

/* ---------- Surya Namaskar: 12 positions, each with its mantra and its breath ---------- */
const SURYA = [
  ['pranamasana', 'Om Mitraya Namah', 'ॐ मित्राय नमः', 'out'], ['urdhva', 'Om Ravaye Namah', 'ॐ रवये नमः', 'in'],
  ['uttanasana', 'Om Suryaya Namah', 'ॐ सूर्याय नमः', 'out'], ['lunge', 'Om Bhanave Namah', 'ॐ भानवे नमः', 'in'],
  ['plank', 'Om Khagaya Namah', 'ॐ खगाय नमः', 'hold'], ['ashtanga', 'Om Pushne Namah', 'ॐ पूष्णे नमः', 'out'],
  ['cobra', 'Om Hiranyagarbhaya Namah', 'ॐ हिरण्यगर्भाय नमः', 'in'], ['downdog', 'Om Marichaye Namah', 'ॐ मरीचये नमः', 'out'],
  ['lunge', 'Om Adityaya Namah', 'ॐ आदित्याय नमः', 'in'], ['uttanasana', 'Om Savitre Namah', 'ॐ सवित्रे नमः', 'out'],
  ['urdhva', 'Om Arkaya Namah', 'ॐ अर्काय नमः', 'in'], ['pranamasana', 'Om Bhaskaraya Namah', 'ॐ भास्कराय नमः', 'out']];
const YI = { prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M19 5l-10 7 10 7z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M5 5l10 7-10 7z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>' };
const BREATH_WORD = { in: ['Breathe in', 'सांस लें', 'श्वास घ्या'], out: ['Breathe out', 'सांस छोड़ें', 'श्वास सोडा'], hold: ['Hold the breath', 'सांस रोकें', 'श्वास रोखा'] };

/* ---------- the sessions: [pose, breaths]; sided poses are done right, then left ---------- */
const YOGA = {
  surya: { name: 'Surya Namaskar', dev: 'सूर्य नमस्कार', sub: 'Sun Salutation · 12 positions with their mantras', icon: '☀', surya: true },
  morning: { name: 'Gentle morning stretch', dev: 'प्रातः योग', sub: 'Wake the body up · standing and floor', icon: '🌅',
    steps: [['easy', 6], ['neck', 4], ['catcow', 8], ['child', 5], ['downdog', 5], ['lowlunge', 5], ['uttanasana', 5], ['tadasana', 4], ['urdhva', 3], ['chairpose', 4], ['tree', 5], ['warrior2', 5], ['triangle', 5], ['tadasana', 4]] },
  evening: { name: 'Evening wind-down', dev: 'संध्या योग', sub: 'Slow floor poses · ready for sleep', icon: '🌙',
    steps: [['child', 8], ['catcow', 8], ['sphinx', 8], ['seatfold', 8], ['twist', 8], ['knees', 6], ['bridge', 5], ['butterfly', 10], ['legswall', 15], ['shavasana', 30]] },
  chair: { name: 'Chair yoga', dev: 'कुर्सी योग', sub: 'All seated · no need to get down to the floor', icon: '🪑',
    steps: [['c_mountain', 5], ['c_armsup', 6], ['c_catcow', 8], ['c_sidebend', 5], ['c_twist', 5], ['c_leg', 5], ['c_fold', 6], ['c_neck', 4], ['c_mountain', 8]] },
};
const yOpt = (k, d) => store.get(prefKey('yoga_' + k)) ?? d;
const ySetOpt = (k, v) => store.set(prefKey('yoga_' + k), v == null ? null : String(v));
const yGentle = () => yOpt('level', 'gentle') === 'gentle';
const yBreath = () => Math.min(10, Math.max(3, Number(yOpt('breath', '5')) || 5));
const yCustom = p => p.yoga?.custom || [];
function ySession(key, p = curProfile()){
  if (YOGA[key]) return YOGA[key];
  const c = yCustom(p).find(x => 'c:' + x.id === key); return c && { name: c.name, sub: 'Your sequence', icon: '🧘', steps: c.steps, custom: true };
}
// the steps a session plays, with sides expanded, the level applied, and Surya's rounds
function yPlan(key){
  const S0 = ySession(key); if (!S0) return [];
  if (S0.surya){
    const rounds = Math.max(1, Math.min(24, Number(yOpt('rounds', '4')) || 4)), per = Number(yOpt('pace', '1')) || 1, out = [];
    for (let r = 0; r < rounds; r++){ const lead = r % 2 ? 'L' : 'R';   // each round leads with the other leg
      const other = lead === 'R' ? 'L' : 'R';   // position 4: the leading leg steps back; position 9: the other leg steps back
      SURYA.forEach(([pose, m, md, br], i) => out.push({ pose, breaths: per, side: pose === 'lunge' ? (i < 6 ? lead : other) : null, mantra: m, mdev: md, br, round: r + 1, rounds, pos: i + 1 })); }
    return out;
  }
  const strong = !yGentle(), out = [];
  for (const [pose, b0] of S0.steps){ const P0 = POSES[pose]; if (!P0) continue;
    if (P0.strong && !strong && !S0.custom) continue;                        // gentle: leave out the stronger poses
    const breaths = Math.round(b0 * (strong ? 1.4 : 1));
    if (P0.sided){ out.push({ pose, breaths, side: 'R' }, { pose, breaths, side: 'L' }); } else out.push({ pose, breaths, side: null }); }
  return out;
}
const yPlanSecs = key => yPlan(key).reduce((a, s) => a + s.breaths * yBreath() + (ySession(key)?.surya ? 0 : 4), 0);

/* ---------- the guided session ---------- */
function yogaStart(key){
  const plan = yPlan(key), S0 = ySession(key); if (!plan.length) return toast('That sequence has no poses yet');
  focusStart('yoga'); speakUnlock(); ac();
  S.yo = { key, S0, plan, i: -1, t0: Date.now(), paused: false, left: 0, voice: yOpt('voice', 'phone'), hi: yOpt('voice', 'phone') === 'phone-hi', mr: yOpt('voice', 'phone') === 'phone-mr' };
  let el = $('#yos'); if (!el){ el = document.createElement('div'); el.id = 'yos'; document.body.appendChild(el); }
  el.innerHTML = `<div class="yos-top"><button class="iconbtn" data-act="yoend" aria-label="End">✕</button><div class="yos-title"><b>${esc(S0.name)}</b><span id="yos-step"></span></div><span class="yos-tm" id="yos-tm"></span></div>
    <div class="yos-bar"><i id="yos-prog"></i></div>
    <div class="yos-main"><div class="yos-fig" id="yos-fig"></div>
      <div class="yos-names"><h2 id="yos-en"></h2><div class="yos-sa" id="yos-sa"></div><span class="yos-side" id="yos-side" hidden></span></div>
      <div class="yos-mantra" id="yos-mantra" hidden></div>
      <p class="yos-cue" id="yos-cue"></p><p class="yos-mod" id="yos-mod" hidden></p>
      <div class="yos-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" class="bg"/><circle cx="50" cy="50" r="44" class="fg" id="yos-arc"/></svg><div><b id="yos-left"></b><span id="yos-bw"></span></div></div></div>
    <div class="yos-ctl"><button class="iconbtn" data-act="yoprev" aria-label="Previous pose">${YI.prev}</button><button class="iconbtn big" data-act="yopause" id="yos-pause" aria-label="Pause">${YI.pause}</button><button class="iconbtn" data-act="yonext" aria-label="Next pose">${YI.next}</button></div>
    <div class="yos-done" id="yos-done" hidden></div>`;
  el.hidden = false; document.body.classList.add('noscroll'); wakeOn(); medBowlLoad();
  const bg = yOpt('bg', ''); if (bg && !S.music){ startMusic(bg, true); S.yo.music = true; }
  bowl(220, 0.2); yogaGo(0); cancelAnimationFrame(S.yo.raf); yogaFigLoop();
  clearInterval(S.yoT); S.yoT = setInterval(yogaTick, 200);
}
function yogaGo(i){
  const y = S.yo; if (!y) return; if (i >= y.plan.length) return yogaEnd(true); i = Math.max(0, i);
  const st = y.plan[i], P0 = POSES[st.pose], prev = y.plan[y.i]; y.i = i; y.left = st.breaths * yBreath() * 1000; y.total = y.left; y.stepT = Date.now(); y.frame = 0;
  const sameView = prev && !!POSES[prev.pose].front === !!P0.front && (POSES[prev.pose].prop || '') === (P0.prop || '');   // a glide only makes sense seen from the same angle
  y.anim = y.lastJ && sameView && !yCalm() ? { from: y.lastJ, t0: performance.now() } : null; y.figDirty = true; if (!y.lastJ) $('#yos-fig').innerHTML = poseSVG(st.pose, { side: st.side, cls: 'big', id: 'yos' });
  $('#yos-en').textContent = P0.en; $('#yos-sa').textContent = `${P0.sa} · ${P0.dev}`;
  const sd = $('#yos-side'); sd.hidden = !st.side; sd.textContent = y.S0.surya ? (st.side === 'L' ? 'Left leg back' : 'Right leg back') : st.side === 'L' ? 'Left side' : 'Right side';
  const mt = $('#yos-mantra'); mt.hidden = !st.mantra || yOpt('mantra', 'say') === 'off';
  if (st.mantra) mt.innerHTML = `<b lang="sa">${st.mdev}</b><span>${esc(st.mantra)}</span><em>${BREATH_WORD[st.br][0]}</em>`;
  $('#yos-cue').textContent = y.S0.surya ? `${st.pos} of 12 · round ${st.round} of ${st.rounds}` : P0.cue;
  const md = $('#yos-mod'); md.hidden = !(P0.mod && yGentle() && !y.S0.surya); md.textContent = 'Gentler: ' + (P0.mod || '');
  $('#yos-step').textContent = y.S0.surya ? `Round ${st.round} of ${st.rounds}` : `Pose ${i + 1} of ${y.plan.length}`;
  if (prev && (prev.pose !== st.pose || prev.side !== st.side) && !y.S0.surya) bowl(st.side === 'L' && prev.pose === st.pose ? 262 : 220, 0.14, 5);
  if (y.S0.surya && st.pos === 1 && st.round > 1) bowl(196, 0.16, 6);
  yogaSay(st); y.lastTick = Date.now(); yogaTick();   // show the count straight away
}
function yogaSay(st){
  const y = S.yo, P0 = POSES[st.pose]; if (y.voice === 'off') return;
  if (y.voice === 'own'){ const id = 'yoga_' + st.pose; if (S.medRecs.has(id)){ idbGet('meta', 'medrec_' + id).then(async r => { if (!r?.blob || S.yo !== y) return; const a = S.yoAudio ||= new Audio(); a.src = await voiceUrl('med_' + id + '_' + (r.at || 0), r.blob); if (S.yo === y && !y.paused) a.play().catch(() => {}); }); return; } }
  if (!('speechSynthesis' in window)) return;
  // spoken in English, हिन्दी or मराठी (short cues for the two Indian languages); each falls back to English when
  // neither the phone nor Settings → Voices has a voice for it
  const hiV = pickVoice(/^hi/i), mrV = pickVoice(/^mr/i), hi = y.hi && (hiV || vxHas('hi')), mr = y.mr && (mrV || vxHas('mr')), li = hi ? 1 : mr ? 2 : 0, dv = hi || mr;
  const side = st.side ? [['Left side. ', 'Right side. '], ['बाईं ओर। ', 'दाईं ओर। '], ['डावीकडे. ', 'उजवीकडे. ']][li][st.side === 'L' ? 0 : 1] : '';
  let text;
  if (y.S0.surya){ const m = yOpt('mantra', 'say') === 'say' ? (dv ? st.mdev : st.mantra) + '. ' : ''; text = m + (dv ? P0.dev : P0.sa) + '. ' + BREATH_WORD[st.br][li] + '.'; }
  else text = hi ? `${P0.dev}। ${side}${st.breaths} साँस तक रुकिए।` : mr ? `${P0.dev}. ${side}${st.breaths} श्वास थांबा.` : yOpt('cues', 'full') === 'short' ? `${P0.en}. ${side}Hold for ${st.breaths} breaths.` : `${P0.en}. ${side}${P0.cue}${yGentle() && P0.mod ? ' Or, gentler: ' + P0.mod : ''}`;
  const u = new SpeechSynthesisUtterance(text), v = hi ? hiV : mr ? mrV : pickVoice(/^en-(IN|GB)/i) || pickVoice(/^en/i);
  if (v){ u.voice = v; u.lang = v.lang; } else if (dv) u.lang = hi ? 'hi-IN' : 'mr-IN'; u.rate = y.S0.surya ? 0.92 : 0.86; u.pitch = 0.95; u.volume = 0.9;
  speakNow(u);
}
function yogaTick(){
  const y = S.yo; if (!y || y.done) return; const now = Date.now(), dt = now - (y.lastTick || now); y.lastTick = now;
  if (y.paused) return;
  y.left -= dt; const st = y.plan[y.i], bl = yBreath() * 1000;
  const bLeft = Math.max(0, Math.ceil(y.left / bl)), within = ((y.total - y.left) % bl) / bl;
  $('#yos-left').textContent = bLeft; $('#yos-bw').textContent = bLeft === 1 ? 'breath' : 'breaths';
  $('#yos-arc').style.strokeDashoffset = String(276.5 * (1 - Math.max(0, y.left) / y.total));
  // the figure itself is drawn by yogaFigLoop
  const done = y.plan.slice(0, y.i).reduce((a, s) => a + s.breaths, 0) * bl + (y.total - y.left), all = y.plan.reduce((a, s) => a + s.breaths, 0) * bl;
  $('#yos-prog').style.width = Math.min(100, 100 * done / all) + '%';
  const rem = Math.max(0, Math.round((all - done) / 1000)); $('#yos-tm').textContent = `${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}`;
  if (y.left <= 0) yogaGo(y.i + 1);
}
function yogaEnd(completed){
  const y = S.yo; if (!y || y.done) return; y.done = true; cancelAnimationFrame(y.raf); if (y.music) stopMusic(); clearInterval(S.yoT); focusEnd(); S.yoAudio?.pause(); try { speechSynthesis.cancel(); } catch {}
  const secs = Math.round((Date.now() - y.t0) / 1000);
  if (secs >= 30){ const e = { id: uid(), at: new Date(y.t0).toISOString(), ref: 'breath:yoga-' + y.key, title: 'Yoga · ' + y.S0.name, num: null, heard: secs, dur: secs, done: completed };
    const key = pendKey(); store.set(key, JSON.stringify([...readPending(key), e].slice(-500))); scheduleHistFlush(); noteRunEntry(e); }
  if (completed){ bowl(196, 0.22); setTimeout(() => bowl(196, 0.16), 2600); }
  wakeOff();
  if (!completed && secs < 30) return yogaClose();
  const d = $('#yos-done'); $('.yos-main').hidden = true; $('.yos-ctl').hidden = true;
  d.innerHTML = `<div class="yos-fig">${poseSVG(completed ? 'shavasana' : 'easy', { cls: 'big' })}</div><h2>${completed ? 'Well done 🙏' : 'Session ended'}</h2>
    <p class="mute">${esc(y.S0.name)} · ${Math.max(1, Math.round(secs / 60))} min${y.S0.surya ? ` · ${new Set(y.plan.slice(0, y.i + 1).map(s => s.round)).size} round${y.i >= 12 ? 's' : ''}` : ` · ${y.i + 1} of ${y.plan.length} poses`}</p>
    <div class="row" style="justify-content:center"><button class="btn pri" data-act="yoclose">Close</button><button class="btn" data-act="yojournal">Write in journal</button></div>`;
  d.hidden = false;
}
function yogaClose(){ clearInterval(S.yoT); const y = S.yo; if (y) cancelAnimationFrame(y.raf); if (y?.music) stopMusic(); if (y && !y.done){ y.done = true; focusEnd(); wakeOff(); try { speechSynthesis.cancel(); } catch {} } S.yoAudio?.pause(); S.yo = null; const el = $('#yos'); if (el) el.hidden = true; document.body.classList.remove('noscroll'); if (S.tab === 'breathe') render(); }

/* ---------- the Yoga card ---------- */
function viewYoga(p){
  if (!S.medScanned){ S.medScanned = true; medRecScan().then(() => { if (S.tab === 'breathe') render(); }); }
  medBowlLoad();
  const open = S.yoOpen, voice = yOpt('voice', 'phone'), ed = S.yoEd;
  const sel = (id, list, cur) => `<select id="${id}">${list.map(([k, l]) => `<option value="${k}" ${String(cur) === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const mins = k => Math.max(1, Math.round(yPlanSecs(k) / 60));
  const sessions = [...Object.keys(YOGA), ...yCustom(p).map(c => 'c:' + c.id)];
  const card = k => { const s = ySession(k, p), steps = s.surya ? SURYA.map(x => x[0]) : [...new Set(yPlan(k).map(x => x.pose))];
    const hue = { surya: 'ysun', morning: 'ymorn', evening: 'yeve', chair: 'ychair' }[k] || 'yown';
    return `<div class="ycard ${hue} ${open === k ? 'open' : ''}"><button class="ygo" data-act="yostart" data-k="${esc(k)}" aria-label="Start ${esc(s.name)}, ${mins(k)} minutes">▶</button><button class="yhead" data-act="yoopen" data-k="${esc(k)}" aria-expanded="${open === k}"><span class="yic" aria-hidden="true">${s.icon}</span><span class="t"><b>${esc(s.name)}</b><span class="mute">${esc(s.sub)} · ${mins(k)} min</span></span></button>
      <div class="ystrip" aria-hidden="true">${steps.slice(0, open === k ? 14 : 7).map(ps => `<span title="${esc(POSES[ps].en)}">${poseSVG(ps)}</span>`).join('')}</div>
      ${open === k ? `
        ${s.surya ? `<div class="yopts"><label>Rounds ${sel('yrounds', [2, 4, 6, 8, 12, 16, 24].map(n => [String(n), String(n)]), yOpt('rounds', '4'))}</label>
          <label>Pace ${sel('ypace', [['1', 'Flowing · 1 breath a pose'], ['2', 'Steady · 2 breaths'], ['3', 'Slow · 3 breaths']], yOpt('pace', '1'))}</label>
          <label>Mantras ${sel('ymantra', [['say', 'Spoken and shown'], ['show', 'Shown only'], ['off', 'Off']], yOpt('mantra', 'say'))}</label></div>
          <p class="mute" style="font-size:.8rem">Each round is the 12 positions; rounds alternate which leg steps back first. Start with fewer rounds and add more as it feels easy.</p>` : ''}
        <div class="row"><button class="btn pri" data-act="yostart" data-k="${esc(k)}">▶ Start · ${mins(k)} min</button>${s.custom ? `<button class="btn sm" data-act="yoedit" data-k="${esc(k.slice(2))}">Edit</button>` : ''}</div>
        ${voice === 'own' ? `<details class="yrecs"><summary>Your recordings for these poses (${steps.filter(ps => S.medRecs.has('yoga_' + ps)).length} of ${new Set(steps).size})</summary><ul class="list medrecs">${[...new Set(steps)].map(ps => { const id = 'yoga_' + ps, has = S.medRecs.has(id), rec = S.medRecording?.id === id;
          return `<li><span class="t">${esc(POSES[ps].en)} <span class="mute">${has ? '· recorded' : ''}</span></span>${rec ? `<button class="btn sm danger" data-act="medrecstop">■ Stop</button>` : `<button class="btn sm" data-act="medrecstart" data-id="${id}">🎙 ${has ? 'Again' : 'Record'}</button>`}${has ? `<button class="btn sm" data-act="medrecplay" data-id="${id}" aria-label="Listen">▶</button><button class="btn sm" data-act="medrecsave" data-id="${id}" aria-label="Save as an audio file">⬇</button><button class="btn sm danger" data-act="medrecdel" data-id="${id}" aria-label="Delete">✕</button>` : ''}</li>`; }).join('')}</ul>
          <p class="mute" style="font-size:.78rem">Read the pose's cue in your own words. Poses you haven't recorded use the phone voice.</p>${voiceDepthUI()}</details>` : ''}` : ''}</div>`; };
  return `<div class="card yogacard"><h2>Yoga · ${esc(p.name)}</h2>
    ${ed ? yEditorHTML(p) : `<div class="ylist">${sessions.map(card).join('')}</div>
    <div class="row" style="margin-top:.6rem"><button class="btn sm" data-act="yonew">＋ Build your own sequence</button><button class="btn sm" data-act="yoset" aria-expanded="${!!S.yoSet}">Settings</button></div>
    ${S.yoSet ? `<div class="yopts">
      <label>Level ${sel('ylevel', [['gentle', 'Gentle (leaves out plank and chair pose, offers easier versions)'], ['strong', 'Stronger (all poses, longer holds)']], yOpt('level', 'gentle'))}</label>
      <label>One breath ${sel('ybreath', [3, 4, 5, 6, 7, 8].map(n => [String(n), n + ' seconds']), yOpt('breath', '5'))}</label>
      <label>Voice ${sel('yvoice', [['phone', 'Spoken · English'], ['phone-hi', 'Spoken · हिन्दी (short cues)'], ['phone-mr', 'Spoken · मराठी (short cues)'], ['own', 'My recordings'], ['off', 'Off (bowls only)']], voice)} <button class="linkbtn" data-act="vxgo" type="button">🔊 Choose voices</button></label>
      ${voice === 'phone' ? `<label>What it says ${sel('ycues', [['full', 'Full instructions'], ['short', 'Short: pose name, side and the hold']], yOpt('cues', 'full'))}</label>` : ''}
      ${voice.startsWith('phone') ? `<div class="vpicker">${voicePickerHTML()}</div>` : ''}
      <label>Bowl sound <select id="yobowl"><option value="">${S.medBowlBuf ? 'Your recording: ' + esc(S.medBowlName) : 'Built-in (works offline)'}</option>${NETSOUNDS.filter(x => x.cat === 'bowl').map(x => `<option value="${x.k}" ${store.get('fp_medbowlnet') === x.k ? 'selected' : ''}>🌐 ${esc(x.name)} (online)</option>`).join('')}</select></label>
      <label>Background ${(() => { const cur = yOpt('bg', ''); return `<select id="ybg"><option value="">None</option>${[...SOUNDS, { k: 'in:auto', name: 'Indian · for this time of day' }, ...INDIAN, ...NETSOUNDS.filter(x => x.cat !== 'bowl').map(x => ({ ...x, name: '🌐 ' + x.name }))].map(x => `<option value="${x.k}" ${cur === x.k ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}${musicTracks().length ? `<option value="tracks" ${cur === 'tracks' ? 'selected' : ''}>Your music</option>` : ''}</select>`; })()}</label>
      <p class="mute" style="font-size:.78rem;margin:0">The bowl setting is shared with the guided meditations.</p></div>` : ''}`}
    <p class="caution" style="margin-top:.7rem">Move gently and never into pain. Skip any pose that doesn't suit your body, and check with your doctor if you're pregnant, have high blood pressure, or a back, neck or knee problem.</p></div>`;
}
/* build your own sequence */
function yEditorHTML(p){
  const e = S.yoEd, opts = Object.entries(POSES).map(([k, P0]) => `<option value="${k}">${esc(P0.en)} · ${esc(P0.sa)}${P0.prop?.startsWith('chair') ? ' (chair)' : ''}</option>`).join('');
  return `<h3 style="margin:.2rem 0 .5rem">${e.id ? 'Edit sequence' : 'New sequence'}</h3>
    <input id="yed-name" placeholder="Sequence name" value="${esc(e.name)}">
    <ol class="list yedlist">${e.steps.map(([k, b], i) => `<li><span class="yedfig">${poseSVG(k)}</span><span class="t"><b>${esc(POSES[k].en)}</b><span class="mute">${POSES[k].sided ? 'both sides' : ''}</span></span>
      <label class="mute" style="font-size:.8rem">Breaths <input type="number" min="1" max="60" value="${b}" data-yedb="${i}" style="width:4.2rem"></label>
      ${e.steps.length > 1 ? gripBtn('yed', i) : ''}<button class="btn sm danger" data-act="yeddel" data-i="${i}" aria-label="Remove">✕</button></li>`).join('') || '<li class="mute">No poses yet. Add some below.</li>'}</ol>
    <div class="row"><select id="yed-add" aria-label="Pose to add">${opts}</select><button class="btn sm" data-act="yedadd">＋ Add pose</button></div>
    <div class="row" style="margin-top:.8rem"><button class="btn pri" data-act="yedsave">Save</button><button class="btn" data-act="yedcancel">Cancel</button>${e.id ? '<button class="btn danger" data-act="yeddelete">Delete sequence</button>' : ''}</div>`;
}
async function ySaveCustom(fn){ return saveCfg(cfg => { const pr = curProfile(cfg); if (!pr) return; pr.yoga ||= {}; pr.yoga.custom ||= []; fn(pr.yoga.custom); }); }

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  yoopen: async b => { S.yoOpen = S.yoOpen === b.dataset.k ? null : b.dataset.k; render(); },
  yostart: async b => yogaStart(b.dataset.k),
  yoset: async () => { S.yoSet = !S.yoSet; render(); },
  yopause: async () => { const y = S.yo; if (!y) return; y.paused = !y.paused; $('#yos-pause').innerHTML = y.paused ? YI.play : YI.pause; $('#yos-pause').setAttribute('aria-label', y.paused ? 'Resume' : 'Pause');
    if (y.paused){ try { speechSynthesis.cancel(); } catch {} S.yoAudio?.pause(); if (y.music) stopMusic(); } else { y.lastTick = Date.now(); const bg = yOpt('bg', ''); if (y.music && bg && !S.music) startMusic(bg, true); } },
  yonext: async () => { if (S.yo) yogaGo(S.yo.i + 1); },
  yoprev: async () => { if (S.yo) yogaGo(Math.max(0, S.yo.i - 1)); },
  yoend: async () => { if (S.yo?.done) return yogaClose(); yogaEnd(false); },
  yoclose: async () => yogaClose(),
  yojournal: async () => { yogaClose(); setView('journal'); render(); },
  yogo: async () => { setView('breathe:yoga'); render(); },
  yonew: async () => { S.yoEd = { id: null, name: '', steps: [] }; render(); },
  yoedit: async b => { const c = yCustom(curProfile()).find(x => x.id === b.dataset.k); if (c){ S.yoEd = { id: c.id, name: c.name, steps: c.steps.map(x => x.slice()) }; render(); } },
  yedadd: async () => { const e = S.yoEd; e.name = $('#yed-name').value; e.steps.push([$('#yed-add').value, 5]); render(); },
  yeddel: async (b, { i }) => { const e = S.yoEd; e.name = $('#yed-name').value; e.steps.splice(i, 1); render(); },
  yedup: async (b, { i }) => { const e = S.yoEd; e.name = $('#yed-name').value; if (i > 0) [e.steps[i - 1], e.steps[i]] = [e.steps[i], e.steps[i - 1]]; render(); },
  yedcancel: async () => { S.yoEd = null; render(); },
  yedsave: async () => { const e = S.yoEd, name = $('#yed-name').value.trim(); if (!name) return toast('Give the sequence a name'); if (!e.steps.length) return toast('Add at least one pose');
    const id = e.id || uid(); const ok = await ySaveCustom(list => { const c = list.find(x => x.id === id); if (c){ c.name = name; c.steps = e.steps; } else list.push({ id, name, steps: e.steps }); });
    if (ok !== false){ S.yoEd = null; S.yoOpen = 'c:' + id; render(); toast('Sequence saved'); } },
  yeddelete: async () => { const e = S.yoEd; if (!confirm('Delete this sequence?')) return; await ySaveCustom(list => { const k = list.findIndex(x => x.id === e.id); if (k >= 0) list.splice(k, 1); }); S.yoEd = null; render(); },
});
onChange(async e => {
  const t = e.target, map = { yrounds: 'rounds', ypace: 'pace', ymantra: 'mantra', ylevel: 'level', ybreath: 'breath', yvoice: 'voice', ycues: 'cues', ybg: 'bg' };
  if (t.id === 'yobowl'){ store.set('fp_medbowlnet', t.value || null); bowl(261.63, 0.2); return true; }
  if (map[t.id]){ ySetOpt(map[t.id], t.value); render(); return true; }
  if (t.dataset?.yedb != null && S.yoEd){ S.yoEd.steps[Number(t.dataset.yedb)][1] = Math.max(1, Math.min(60, Number(t.value) || 5)); S.yoEd.name = $('#yed-name')?.value ?? S.yoEd.name; return true; }
  return false;
});

/* ---------- figure, second style: a soft, filled body ----------
   Same joints as above; each segment is a tapered capsule (thick at the hip and shoulder, slim at the wrist
   and ankle), with a shaped torso, head and neck, hands and feet, on a mat with a soft shadow. Mirroring for
   the left side is done on the numbers, so a figure can move smoothly from one pose (or side) to the next. */
const mirrorPt = q => q && [120 - q[0], q[1]];
function poseJoints(k, side, frame = 0){
  const P0 = POSES[k]; if (!P0) return null;
  const a = P0.f, b = P0.f2, t = b ? frame : 0, mix = (p, q) => p && q ? [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] : p;
  const pick = key => key === 'fa' || key === 'na' || key === 'fl' || key === 'nl' ? [mix(a[key][0], b?.[key][0]), mix(a[key][1], b?.[key][1])] : mix(a[key], b?.[key]);
  const j = { H: pick('H'), N: pick('N'), P: pick('P'), C: a.C ? pick('C') : null, fa: pick('fa'), na: pick('na'), fl: pick('fl'), nl: pick('nl') };
  if (side === 'L'){ for (const key of ['H', 'N', 'P', 'C']) j[key] = mirrorPt(j[key]); for (const key of ['fa', 'na', 'fl', 'nl']) j[key] = j[key].map(mirrorPt); }
  j.dir = side === 'L' ? -1 : 1; j.front = !!P0.front; j.prop = P0.prop || ''; return j;
}
const lerpJ = (A, B, t) => { if (!A) return B; const L = (p, q) => p && q ? [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] : (q || p), o = { ...B };
  for (const key of ['H', 'N', 'P', 'C']) o[key] = (A[key] || B[key]) ? L(A[key] || (key === 'C' ? [(A.N[0] + A.P[0]) / 2, (A.N[1] + A.P[1]) / 2] : null), B[key] || (key === 'C' ? [(B.N[0] + B.P[0]) / 2, (B.N[1] + B.P[1]) / 2] : null)) : null;
  for (const key of ['fa', 'na', 'fl', 'nl']) o[key] = [L(A[key][0], B[key][0]), L(A[key][1], B[key][1])];
  o.dir = t < 0.5 ? A.dir : B.dir; o.front = t < 0.5 ? A.front : B.front; o.prop = B.prop; return o; };
// a tapered capsule from p (radius r1) to q (radius r2)
function capsule(p, q, r1, r2){
  // outline built from points: half a circle round each end, joined by the two tangent sides (no arc flags to get wrong)
  const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 0.001, ang = Math.atan2(dy, dx);
  const s = Math.max(-0.95, Math.min(0.95, (r1 - r2) / d)), off = Math.acos(s), pts = [], N = 7;
  for (let i = 0; i <= N; i++){ const t = ang + off + (2 * Math.PI - 2 * off) * i / N; pts.push([p[0] + Math.cos(t) * r1, p[1] + Math.sin(t) * r1]); }   // round the start, the long way
  for (let i = 0; i <= N; i++){ const t = ang - off + 2 * off * i / N; pts.push([q[0] + Math.cos(t) * r2, q[1] + Math.sin(t) * r2]); }                     // round the end
  return 'M' + pts.map(([x, y]) => x.toFixed(2) + ' ' + y.toFixed(2)).join('L') + 'Z';
}
function figureSVG(j, opts = {}){
  if (!j) return '';
  const id = 'yg' + (opts.id || ''), limb = (from, seg, r0, r1, r2) => capsule(from, seg[0], r0, r1) + '|' + capsule(seg[0], seg[1], r1, r2);
  const foot = (ank, knee) => { if (j.front) return `M${ank[0] + 2.6} ${ank[1]}a2.6 2.6 0 1 1 -5.2 0a2.6 2.6 0 1 1 5.2 0Z`;
    const sx = ank[0] - knee[0], sy = ank[1] - knee[1], d = Math.hypot(sx, sy) || 1; let fx = -sy / d, fy = sx / d; if (fx * j.dir < 0){ fx = -fx; fy = -fy; }   // across the shin, towards the front
    return capsule(ank, [ank[0] + fx * 5.5, ank[1] + fy * 5.5], 2.4, 1.6); };
  const hand = h => `M${h[0] + 2.3} ${h[1]}a2.3 2.3 0 1 1 -4.6 0a2.3 2.3 0 1 1 4.6 0Z`;
  // torso: one capsule, or a few along the curve when the spine bends
  let torso = '';
  if (j.C){ let prev = j.N; for (let i = 1; i <= 6; i++){ const t = i / 6, mt = 1 - t, q = [mt * mt * j.N[0] + 2 * mt * t * j.C[0] + t * t * j.P[0], mt * mt * j.N[1] + 2 * mt * t * j.C[1] + t * t * j.P[1]]; torso += (torso ? '|' : '') + capsule(prev, q, 7.6 - 1.2 * (i - 1) / 5, 7.6 - 1.2 * i / 5 + (i === 6 ? 0.2 : 0)); prev = q; } }
  else torso = capsule(j.N, j.P, 8.2, 6.6);
  const neckBase = j.front ? [j.N[0] + (j.H[0] - j.N[0]) * 0.55, j.N[1] + (j.H[1] - j.N[1]) * 0.2] : [j.N[0] + (j.H[0] - j.N[0]) * 0.25, j.N[1] + (j.H[1] - j.N[1]) * 0.25];
  let prop = '';
  if (j.prop === 'chair'){ const m = j.dir < 0; const x = v => m ? 120 - v : v; prop = `<g class="yprop2"><path d="M${x(36)} 64H${x(66)}" stroke-width="3.2"/><path d="M${x(38)} 64V94M${x(64)} 64V94" stroke-width="2.4"/><path d="M${x(37)} 64V30" stroke-width="3"/></g>`; }
  if (j.prop === 'chairF') prop = `<g class="yprop2"><rect x="40" y="28" width="40" height="32" rx="4" class="yback"/><path d="M38 64H82" stroke-width="3.2"/><path d="M41 64V94M79 64V94" stroke-width="2.4"/></g>`;
  if (j.prop === 'wall') prop = `<g class="yprop2"><path d="M${j.dir < 0 ? 36 : 84} 22V94" stroke-width="3"/></g>`;
  const minx = Math.min(j.H[0], j.P[0], j.fl[1][0], j.nl[1][0], j.fa[1][0], j.na[1][0]) - 8, maxx = Math.max(j.H[0], j.P[0], j.fl[1][0], j.nl[1][0], j.fa[1][0], j.na[1][0]) + 8;
  // illustrated figure: skin, hair in a bun, a top with short sleeves and leggings; far limbs a shade darker (behind)
  const P = (d, c) => d.split('|').map(x => `<path class="${c}" d="${x}"/>`).join('');
  const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // seen from the front, arms hang from the shoulders and legs from the hip joints on their own side (not from the
  // middle of the neck and pelvis, which made front poses look pinched); the torso is a broad, tapered shape
  const sgn = (a, b) => (a[0] >= b[0] ? 1 : -1);
  const sh = seg => j.front ? [j.N[0] + 9.5 * sgn(seg[0], j.N), j.N[1] + 2.5] : j.N;
  const hip = seg => j.front ? [j.P[0] + 6.5 * sgn(seg[0], j.P), j.P[1]] : j.P;
  const arm = (seg, f) => { const s0 = sh(seg); return P(capsule(s0, seg[0], 3.4, 2.8), f ? 'yskinF' : 'yskin') + P(capsule(seg[0], seg[1], 2.8, 2.1), f ? 'yskinF' : 'yskin')
    + P(capsule(s0, mid(s0, seg[0], 0.5), 3.9, 3.5), f ? 'ytopF' : 'ytop') + P(hand(seg[1]), f ? 'yskinF' : 'yskin'); };
  const leg = (seg, f) => { const h0 = hip(seg); return P(capsule(h0, seg[0], 4.8, 3.7) + '|' + capsule(seg[0], seg[1], 3.7, 2.6), f ? 'ylegF' : 'yleg') + P(foot(seg[1], seg[0]), f ? 'yskinF' : 'yskin'); };
  const upright = j.front && !j.C && Math.abs(j.N[0] - j.P[0]) <= 12 && j.P[1] - j.N[1] > 15;
  if (upright){ const [nx, ny] = j.N, [px, py] = j.P, tilt = (j.H[0] - nx) * 0.35;
    torso = `M${nx - 11 + tilt} ${ny + 1}Q${nx + tilt} ${ny - 3} ${nx + 11 + tilt} ${ny + 1}Q${nx + 12.5} ${ny + 4} ${nx + 11} ${ny + 9}L${px + 8.6} ${py - 2}Q${px} ${py + 2} ${px - 8.6} ${py - 2}L${nx - 11} ${ny + 9}Q${nx - 12.5} ${ny + 4} ${nx - 11 + tilt} ${ny + 1}Z`; }
  // head: the hair shows as a cap at the back and a bun, turned with the head (upside down in a forward bend)
  const hv = [j.H[0] - j.N[0], j.H[1] - j.N[1]], hl = Math.hypot(...hv) || 1, u = [hv[0] / hl, hv[1] / hl];
  const back = j.front ? [0, 0] : (j.dir > 0 ? [u[1], -u[0]] : [-u[1], u[0]]);
  const cap = [j.H[0] + back[0] * 1.3 + u[0] * 1.1, j.H[1] + back[1] * 1.3 + u[1] * 1.1], bun = j.front ? [j.H[0] + u[0] * 6.4, j.H[1] + u[1] * 6.4] : [j.H[0] + back[0] * 5.2 + u[0] * 3.2, j.H[1] + back[1] * 5.2 + u[1] * 3.2];
  const pelvis = upright ? capsule([j.P[0] - 6.8, j.P[1] + 0.5], [j.P[0] + 6.8, j.P[1] + 0.5], 5.6, 5.6) : capsule(mid(j.P, j.C || j.N, 0.16), j.P, 6.3, 6.1);   // leggings come up to the waist; from the front, across the hips
  return `<svg class="ysvg y2 yill ${opts.cls || ''}" viewBox="0 -12 120 112" role="img" aria-label="${esc(opts.label || '')}">
    <rect class="ymat" x="4" y="94.2" width="112" height="3.4" rx="1.7"/><ellipse class="yshadow" cx="${((minx + maxx) / 2).toFixed(1)}" cy="95" rx="${Math.max(10, (maxx - minx) / 2).toFixed(1)}" ry="2.2"/>${prop}
    <g class="yfarg">${leg(j.fl, 1)}${arm(j.fa, 1)}</g>
    <g class="ynearg">${P(torso.split('|').map(d => d).join('|'), 'ytop')}${P(pelvis, 'yleg')}${leg(j.nl, 0)}
      ${P(capsule(neckBase, j.H, 2.7, 2.5), 'yskin')}<circle class="yhair" cx="${bun[0].toFixed(2)}" cy="${bun[1].toFixed(2)}" r="2.9"/><circle class="yhair" cx="${cap[0].toFixed(2)}" cy="${cap[1].toFixed(2)}" r="6.6"/>
      <circle class="yskin" cx="${j.H[0].toFixed(2)}" cy="${j.H[1].toFixed(2)}" r="6.1"/>${arm(j.na, 0)}</g></svg>`;
}
let yFigN = 0;   // each drawing gets its own gradient id
function poseSVG(k, opts = {}){ return figureSVG(poseJoints(k, opts.side, opts.frame ? 1 : 0), { ...opts, id: opts.id || 'p' + (++yFigN), label: POSES[k]?.en }); }
const yCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/* the figure on the session screen: glides from the last pose into the next (1.2 s, eased), and in Cat–Cow
   moves continuously with the breath. Drawn about 30 times a second only while something moves. */
function yogaFigLoop(){
  const y = S.yo; if (!y || y.done) return;
  y.raf = requestAnimationFrame(yogaFigLoop);
  const st = y.plan[y.i], P0 = POSES[st.pose], now = performance.now(); if (!st) return;
  if (now - (y.lastDraw || 0) < 33) return;
  let t = 0;
  if (P0.frames){ const bl = yBreath() * 1000, el = (y.total - y.left) + (y.paused ? 0 : Date.now() - (y.lastTick || Date.now())), w = (el % bl) / bl;
    t = yCalm() ? (w < 0.5 ? 0 : 1) : (1 - Math.cos(2 * Math.PI * w)) / 2; }       // breathing in → cow, out → cat
  if (!y.anim && !P0.frames && !y.figDirty) return;
  let j = poseJoints(st.pose, st.side, t);
  if (y.anim){ const k = Math.min(1, (now - y.anim.t0) / 1200), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; j = lerpJ(y.anim.from, j, e); if (k >= 1) y.anim = null; }
  $('#yos-fig').innerHTML = figureSVG(j, { id: 'yos', cls: 'big', label: P0.en }); y.lastJ = j; y.lastDraw = now; y.figDirty = false;
}
