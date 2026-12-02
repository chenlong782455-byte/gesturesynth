# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-12-02 · Keep Access selectable for the standing samples, but separate it from authorization: only a signed-in Studio plan and a consumed per-format server grant unlock WAV or MIDI. Use an isolated authenticated test for the paid — why: Removing Access blocked the samples; choosing Eligible previously leaked Studio exports to signed-out visitors. (from run_4f6fc1f3-6a8-infra-qa)
- 2026-12-02 · Do not seed the take with silentWav() or any stub audio. Show the player, “Take ready on this device,” and Download audio only after a real recording; before that the line is “No take yet.” — why: Instrument.tsx initialised takeUrl and takeBlob with silentWav(), so a visitor could download audio they never played. QA expected “No take yet.” (from run_e29ed933-f5f-infra-qa)

## Product decisions
- 2026-12-02 · Maker chose build: 1. Correct local-audio and studio-files acceptance setup in tool-specs.json using the supported pre-action mechanism, and wire the actual acceptance runner/JTBD — why: This version decoded an actual 2.82-second Opus take after Record → Z/E/G → Stop and a 120-second take with camera denied. The frozen take-export samples, however, do not press Record at all; the generic real-use script also clicks Export o (from run_bb09dd13-e95-infra-qa)
- 2026-12-02 · Billing backend is verified live and complete: /api/auth/config answers sign_in_ready from the Google keys, /api/pay/plan lists free/studio/studio-annual limits (300s, lossless, MIDI for paid), checkout and portal routes — why: Verified on the preview 2026-12-02: auth/config, pay/plan (full per-tier plans object), checkout and portal all answer per owner-accounts.md; QA's pricing/account/terms blockers reproduce as absent page controls, not failing routes. (from run_bb09dd13-e95-infra-qa)
- 2026-12-02 · Maker chose build: Fix recording first. Use the live instrument mix only, no microphone/video, and select a supported compressed MediaRecorder format (MDN https://developer.mozill — why: The approved product and pricing already require local compressed audio, faithful Studio PCM WAV and timed MIDI, and visible billing actions. QA’s t1.30 and t1.51 show the deployed browser throws on audio/wav before Record starts; both real (from run_4f6fc1f3-6a8-infra-qa)
- 2026-12-02 · Maker chose build: A visitor sees “No take yet” and no player or Download audio until they record a real performance; recording stops at 2 minutes free or 5 minutes Studio; Studio — why: The three launch blockers are defects in the built instrument, not a wrong product, wrong price, or an owner-only key. The PRD and backend contract already sell compressed local audio on free and lossless WAV plus editable MIDI only after a (from run_e29ed933-f5f-infra-qa)
- 2026-12-01 · The instrument is one two-voice keybed: wide keys hold chords, narrow keys add notes, and keyboard, touch and both hands light the same keys. Camera failure must not swap in a second control set. — why: Competitors gate play behind camera permission. The first render showed the chord only after the keys were already on screen, which is the advantage. (from run_68670a42-693-design)

## Open issues
- 2026-12-02 · QA keeps finding: route-1:jtbd-e2e-failed:play,tool-spec,tool-spec:gesturesynth-instrument:tool_primary_action_no_terminal_state: after clicking this surface's primary action its data-state stayed "(none)" for 11.5s (exp — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_bb09dd13-e95-infra-qa)
- 2026-12-02 · QA keeps finding [page.pricing.job]: qa-agent:/pricing/: [launch payment] [done D03] No Studio card offers checkout or even a sign-in route. Both say “Coming soon”; the visitor cannot choose a monthly or annual order. —  — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_bb09dd13-e95-infra-qa)
- 2026-12-02 · QA keeps finding [page.account.job]: qa-agent:/account/: [launch payment] [done D03] Account tells returning buyers to sign in to manage their subscription but provides neither a status nor a manage-or-cancel control. —  — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_bb09dd13-e95-infra-qa)
- 2026-12-02 · QA keeps finding [page.terms.cancel-place]: qa-agent:/terms/: [launch payment] [done D04] Terms do not name where a subscriber manages or cancels; they send the reader to Pricing and Refund policy. Refund policy sends th — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_bb09dd13-e95-infra-qa)
- 2026-12-02 · QA keeps finding: real-use-download:take-export:file: "Export take": pressing it saved no file within 120 s, in Chromium — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_4f6fc1f3-6a8-infra-qa)
- 2026-12-02 · QA keeps finding: real-use-download:take-export:wav: "Export take" gave gesturesynth-take.wav is named WAV but its bytes are a WEBM file (110 bytes), in Chromium — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_4f6fc1f3-6a8-infra-qa)
- 2026-12-02 · QA keeps finding: real-use-download:take-export:midi: the result is described as MIDI but no MIDI download was offered, in Chromium — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_4f6fc1f3-6a8-infra-qa)
- 2026-12-02 · QA keeps finding: jtbd-e2e:no-tool-route-completed-a-real-browser-action — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_47e7e8f4-edc-infra-qa)

## Lessons
- 2026-12-02 · Cancellation instructions give subscribers a verified way to cancel, not just a place where they cannot. — why: QA sent it back on /terms/ (from copy agent)
- 2026-12-02 · The Terms distinguish policy information from subscription controls and name a cancellation location only when subscribers can actually cancel there. — why: QA sent it back on /terms/ (from copy agent)
- 2026-12-02 · Keep the lively two-voice keybed truthful: use physical event.code and a single nonoverlapping key map (E and Shift+E play E4/E5); current-note lighting and sounding status clear on release. A separate last-played hint m — why: QA found the F♯ chord intercepted E and Shift+E, and latched lighting said a released note was still sounding. (from run_4f6fc1f3-6a8-infra-qa)
- 2026-12-01 · @mediapipe/tasks-vision@0.10.35 was republished: lockfile must use integrity sha512-HOvadwVRE6JC+45nyYhmnywnr5h/J8KZvOeUNVOG9q/0875pZgItznFB9bRTvLc264YSJqiZ1NsIpCStJw/egg== from registry.npmjs.org, not the old sha512-l7U — why: Build check 2026-12-01: npm ci EINTEGRITY, 10231005 bytes. Live registry metadata matches the hash npm actually got. Engineer had blamed EIDLETIMEOUT; that was not the failing check. (from run_2c3a72e3-a6f)
