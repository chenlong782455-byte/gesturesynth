# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-12-02 · Do not remove the Access select to stop the eligibility bypass. Keep the control, and gate Download lossless WAV and Download MIDI on a real Studio grant, not on the select value. — why: run_e29ed933 removed the select; run_c6481575 then blocked because the standing sample could not find input access. (from run_c6481575-228-infra-qa)
- 2026-12-02 · Do not seed the take with silentWav() or any stub audio. Show the player, “Take ready on this device,” and Download audio only after a real recording; before that the line is “No take yet.” — why: Instrument.tsx initialised takeUrl and takeBlob with silentWav(), so a visitor could download audio they never played. QA expected “No take yet.” (from run_e29ed933-f5f-infra-qa)

## Product decisions
- 2026-12-02 · Computer keys use event.code in lib/chords.ts: KeyC–KeyB play C4–B4, Shift raises one octave, Digit2/3/5/6/7 play the sharps, and Z X V N M Comma Period plus Q W E R T play the major chords. Minors stay pointer-only. Do  — why: The owner said the printed character did not match the note. event.key drifted under a Chinese input method; event.code hits the physical key. QA’s press is keydown then keyup, so the lit key must stay latched after keyup or the replay sees aria-pressed gone. (from run_47e7e8f4-edc)
- 2026-12-02 · Maker chose build: The standing tool samples can see and set every input they name, without granting Studio files on the free plan. On the home instrument: (1) a visible select la — why: The blocker is tool_input_missing:access, and QA refused a sample amendment that would collapse free and Studio onto one access value. tool-specs.json still requires a visible Access select (standard / eligible) plus chord, melody, and came (from run_c6481575-228-infra-qa)
- 2026-12-02 · The Access select must stay visible (Standard and Eligible subscriber (test)) so the take-export samples can set access, but choosing Eligible never unlocks WAV or MIDI. Those downloads appear only after a signed-in Stud — why: QA refused collapsing both samples onto access free. The previous repair hid the select to stop the bypass; hiding it failed tool_input_missing:access. (from run_c6481575-228-infra-qa)
- 2026-12-02 · Maker chose build: A visitor sees “No take yet” and no player or Download audio until they record a real performance; recording stops at 2 minutes free or 5 minutes Studio; Studio — why: The three launch blockers are defects in the built instrument, not a wrong product, wrong price, or an owner-only key. The PRD and backend contract already sell compressed local audio on free and lossless WAV plus editable MIDI only after a (from run_e29ed933-f5f-infra-qa)
- 2026-12-02 · Studio WAV and MIDI come only from a signed-in Studio plan via /api/pay/plan and /api/export/authorize. Never unlock them with a visitor Access menu such as Eligible subscriber (test). When Google or Waffo keys are missi — why: QA reproduced Download lossless WAV and Download MIDI after choosing Eligible subscriber (test) with no account. The tool spec’s test select is a fixture, not the entitlement. (from run_e29ed933-f5f-infra-qa)
- 2026-12-01 · The instrument is one two-voice keybed: wide keys hold chords, narrow keys add notes, and keyboard, touch and both hands light the same keys. Camera failure must not swap in a second control set. — why: Competitors gate play behind camera permission. The first render showed the chord only after the keys were already on screen, which is the advantage. (from run_68670a42-693-design)

## Open issues
- 2026-12-02 · QA keeps finding: jtbd-e2e:no-tool-route-completed-a-real-browser-action — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_47e7e8f4-edc-infra-qa)
- 2026-12-02 · QA keeps finding: real-use-download:take-export:wav: "Export take" gave gesturesynth-take.wav is named WAV but its bytes are a WEBM file (110 bytes), in Chromium — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_47e7e8f4-edc-infra-qa)
- 2026-12-02 · QA keeps finding: real-use-download:take-export:midi: the result is described as MIDI but no MIDI download was offered, in Chromium — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_47e7e8f4-edc-infra-qa)
- 2026-12-02 · QA keeps finding: route-1:jtbd-e2e-failed:play,tool-spec,tool-spec:gesturesynth-instrument:tool_primary_action_no_terminal_state: after clicking this surface's primary action its data-state stayed "(none)" for 11.5s (exp — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_c6481575-228-infra-qa)

## Lessons
- 2026-12-01 · @mediapipe/tasks-vision@0.10.35 was republished: lockfile must use integrity sha512-HOvadwVRE6JC+45nyYhmnywnr5h/J8KZvOeUNVOG9q/0875pZgItznFB9bRTvLc264YSJqiZ1NsIpCStJw/egg== from registry.npmjs.org, not the old sha512-l7U — why: Build check 2026-12-01: npm ci EINTEGRITY, 10231005 bytes. Live registry metadata matches the hash npm actually got. Engineer had blamed EIDLETIMEOUT; that was not the failing check. (from run_2c3a72e3-a6f)
