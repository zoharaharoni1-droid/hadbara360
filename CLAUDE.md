# הדברה 360 — CRM (map for future edits)

Single-page app: `index.html` (React 18 + Babel in the browser, no build step). Hosted on GitHub Pages.
All text in the UI is Hebrew (RTL). Mobile-first, white with sky-blue/green.
Phone (<900px) = clean, minimal (extra actions behind +, explanations only with 💡). Desktop (`useWide()`) = use the width: side-by-side panels (e.g. exec log form + history), all buttons visible.

## Release checklist
1. Bump `APP_BUILD` in `index.html` **and** the cache name `hadbara360-vNNN` in `sw.js` (same number).
2. Syntax check (Babel parse) before committing.
3. Commit, push, check `gh run list -L 1` (Pages deploy).

## Where things live in `index.html` (search by name — line numbers drift)
| Area | Names to search |
|---|---|
| App shell, tabs, nav, back button, sync | `function App(`, `TABS`, `h360CloseTop`, `goBack`, `window.__h360Nav` |
| Calendar (main screen) | `function WeekCalendar(`, `saveLog`, `invAppt`, `showNew` |
| Work order / new appointment | `function OrderForm(`, `waParse`, `IntakeTextBox`, `window.__h360PendingOrder` |
| Quick entry / task | `FreeNoteForm`, `QuickAddModal`, `PersonalTaskForm`, `parseTask` |
| Exec log (יומן ביצוע) | `function ExecLogForm(`, memory prefill `memPlan`/`memNote` (same pest + place type; materials = the LAST log only, preferring one where it was the only pest of its kind, and only rodent or insect materials to match the pest), material cards show their application areas always open (no need for "ערוך"), place card = type + one "עם חצר" toggle (`place.extras` holds "חצר / גינה"; old extras show as removable chips; doc: "דירה · עם חצר"; floor lives only in the floor/apt line, `placeToScope(pl,unit)`), everything else about where = each material's own areas, shown in groups (`AreaGroups`: בתוך המקום / מטבח / בניין / חוץ וחצר / קן, all groups always open, as category headers; user reorders in `AreaGroupsEditor`, button "✏️ ערוך רשימה"; saved in localStorage `h360_area_groups` + cloud `contracts/company/areagrp-*.json` (newest wins, debounced), `AREA_GROUPS_DEFAULT`), floor/apt `unitParse`/`unitJoin`, rooms are never prefilled from the order/customer (only added in the log via `PlaceEditor` "+", quick "✕ בלי מספר חדרים"); order form `rooms` defaults to empty (optional), `applySmart`, `ExecSmartFill`, `elParse`, `ExecLogModalInline`, `execLogHtml` |
| Exec log modes | `logMode` per worker (localStorage `h360_logmode_<name>`): `cards` ⚡ מהיר (phone only, default on phone; on desktop `lm` falls back to flat), `steps` 🪜 (accordion, kept), `flat` 📄. Cards = sections joined into 3 cards via `ExecSec card` prop (`CARD_ORD` flex order, `CARD_GRP` group titles, `CARD_MORE` behind "＋ עוד" = devices/terms/warranty/worker, `CARD_FOLD` one-line summary + "הצג / ערוך"), scoped CSS class `.elc` tightens inputs; root div is flex column so `order` regroups (service sits in the treatment card), invoice box order 21, sticky bar 30. `jump` opens ＋עוד / unfolds. Cards mode has its own compact bodies `CARD_BODY` (client: פרטי/עסק seg, שם העסק/איש קשר/שם במסמכים/ח.פ., phones, city/street datalists, floor/apt/date, customer suggestions via `custSuggest`; place: type chips + עם חצר + rooms; service: seg; pests: one row per pest with level + 🔎 findings, "+ מזיק" common/rare from `PEST_TYPES_LOG`; reentry: one chip + 3 small selects; pay: price + שולם/חוב/משרד seg + method chips) built from `EC` styles, `ECF` field, `ECG` grid — they write the same `f` fields as the regular sections (keep in step when a section's logic changes). `ExecSec card.body(children)` replaces the section body; `CARD_NOHEAD` hides the small title. ChemPicker `startClosed` in cards. Pest quick order `PEST_TYPES_LOG` (common first). |
| Rodent bait spots | `RODENT_SPOTS`, ChemPicker `rodBox()` (one function, shown both in the collapsed material card and in "ערוך"; orange "עוד לא מולא" when every count is 0) |
| Exec log templates (📌) | `logTplSnap`, `logTplApply`, `LogTplBar`, `LogTplScreen` (tab `logtpl`), `aiTplFind`/`aiTplFindAll`, combining `tplCompose`/`logTplMerge` (multi-select, no duplicates), numbering `logTplNums` (user-chosen `num`), `LogTplDetails`; cloud file `contracts/company/logtpl-*.json` |
| Instruction blocks (🧩) | `BLK_DEFAULT` (v2: lines per zone — conditions m/nm/all + places pl (any) / npl (none) from `BLK_PLACES`: apt, panels, drains, stair, sewer, yard, parking, bld, outonly…; token `{אזורים}`; drafts `st:"draft"` wait for approval; old untouched lines migrate via `BLK_OLD_H`/`blkMig`), `blkCtx` (zones from the material areas, else place extras; method tags: spray/gel/granules/dust, rodent bait split into bait (boxes) / baitsewer / baitburrow, devices split into rtraps / roachtrap / monst / uv / phero / flytrap / prevent; places also mall (קניון) / bizx / nest (wasps-bees only)); test matrix `/tmp/h/mx3.cjs`-style: every scenario checked for words not marked, `blkAssemble` (builds terms g_spray/g_safety/p_* from what was done), `BlkScreen` (tab `instrblk`); cloud file `contracts/company/instrblk-*.json` |
| Instructions presets | `INSTR_BASE`, `INSTR_BY_PEST`, `INSTR_PETS`, `INSTR_BABY`, `INSTR_RODENT_BAIT` |
| Exec log autosave | `ELDK` (localStorage `h360_eldraft_a<apptId>`/`l<logId>`/`new`), `elDraft` banner, `draftResume`/`draftDrop`; cleared in wrapped `onPreview` |
| Station changes from exec log | `mapPending` (moved/added station on a contract with a map), `stApply`, `stChangeText`, `h360StApply` (event `h360stchg` → App updates `m.stations` + `m.stationHistory`, `fileChangedAt`/`fileSentAt`), ExecLogForm `stEdits`/`stEditBox`, `StLinkCtx` (rodent material ↔ boxes) |
| Auto-close from linked logs + alert hide | App effect after `execLogs`: a log made from a free note / another appt closes the open appt it really did — maintenance: same `maintenanceId`, in window or ±14d; regular job: same customer, appt date 1 day after to 14 days before the log → `status:"בוצע"`, `doneByLinkedLog`. Auto-link effect (`logLinks`): a log with no `apptId` links to an appt ±1 day by same customer, else by same address (`aKey`: street+number+city, ignores floor/apt and a leading ה) or same phone → sets `apptId`, closes the appt, and merges the log's auto-created card (`source:"יומן ביצוע בשטח"`, unused elsewhere) into the appt's customer (`custMoves`). `buildAlerts` maint alert starts on the planned day; per-alert "✓ טופל" → `alertOff` (localStorage `h360_alert_off`, event `h360alertoff`) |
| Monitoring findings | `MONITOR_SIGNS`, `monitorSigns`, `monitorText` |
| Customer documents upload (links never break) | `uploadPdfBlob` → `docsPutOrQueue`/`docsPutVerified` (upload + HEAD check), offline queue `UPQ` (IndexedDB `h360_upq`), `upqFlush` (online/visible/45s), pill `#h360upq`; viewer `hadbara360-site/_src/gen/static/d/index.html` waits + auto-retries |
| Send dialog phone | `SendModal` (＋ `ContactPickBtn` 📇 phone contacts, Android Chrome only; rotates 4 ways `CPICK_WAYS` (single/multi × name+tel/tel) one per tap until one returns data, remembers it in `h360_cpick_ok`, failure alert shows a debug line; next to it "📋 הדבק מספר" reads the clipboard via `telFromText` (prop `paste={false}` where a paste button already exists); also on DocModal phone, `ClientIdentity` and the cards-mode client phone) gathers phone from log, linked log, appt, customer (id or normalized name) and doc; typed phone fills a blank customer phone via `window.__h360CustPatch` |
| Unsigned official docs | `UnsignedBanner` (invoices screen, one-tap sign all), accountant report `acctAudit` + async `guard` asks to sign before export (`signAll`) |
| Invoices / receipts | `function DocModal(`, `printDoc`, `docPrefillFromLog`, `LOG_PAY_TO_DOC`, `PAY_METHODS_DOC` |
| Invoice inside the exec log | ExecLogForm box `#sec-inv` ("＋ 🧾 חשבונית", state `invOn`/`invOv` = only the fields the user changed), `LOG_INV_TYPES`, `logInvSpec` (log prefill + overrides), `logInvRec`, `logInvProblems` (blocks save), `logInvIssue` (same checks as DocModal.save: signature, `nextOfficialSeq`, one-line confirm; number only at issue time). Preview "👁️ צפה בשניהם" = log HTML then `docHtml({preview:true})`. "🧾 הפק ושלח" → `onPreview(data,{inlineDoc:{ov,send:true}})` → parent `setAutoInv({inline})` → ExecLogPreview issues, saves via `onSaveDoc`, opens `sendLogAndDocWA`; on fail/cancel shows a banner and "🧾 חשבונית" opens DocModal with the user's overrides. Keep in step with DocModal.save if its rules change. |
| Duplicate invoice guard / receipt link | DocModal `openInv` (customer's unpaid, uncredited חשבונית מס / חשבון עסקה), orange warning + `payFor` (→ קבלה, or ח.מס/קבלה on חשבון עסקה), receipt auto-links the latest open חשבונית מס (`linkId`/`linkOff`, `refDocId`+`refText` in `build`); `logInvIssue` confirms when an open invoice exists; App effect marks a receipt's `refDocId` target paid from any screen; support hook `__h360FinLinkPatch` (link fields only) |
| Accountant report notes | `AccountantReport` "📝 הערות לרואת החשבון": per-doc `acctNote` (on the finance record; CSV column, summary.html, zip "הערות לרואת החשבון.txt", share text, mail body via `notesText`) + general note per period (localStorage `h360_acct_note_<from>_<to>`) |
| Leads (from the site) | `LeadsPage`: tap name → "▼ פרטים מלאים" (everything the form sent: name/phone/pest — the site form has no message box — time, page, source via `leadAttr`) + "📝 מעקב שלי" log saved in the lead's `notes` column (`addNote`, quick chips; call/WhatsApp buttons log automatically). Site form: `hadbara360-site/_src/site/assets/lead.js` |
| Customers | `custSuggest`, `custFindByPhone`, `ensureCustomerFor`, `custMergeData`, `custDocName` |
| Voice input | `MicButton` → edge function `transcribe` |

## AI assistant (🎙️ עוזר)
- Client (in `index.html`): `aiAssist` (calls the server), `aiNorm` (normalises + **zero-guessing guards**: `aiSaid`, `aiNumSaid`),
  `AssistantModal` (modes: log / invoice / appt, `AI_SCRIPTS` cheat-sheet, customer matching `aiCustScore`),
  `AiFillSummary` (filled / not said box in drafts), history: `aiHistAdd`, `aiHistUpd`, `AssistantHistory` (tab `aihist`, stored per device in localStorage `h360_ai_hist`).
- Server: `supabase/functions/assistant/index.ts` — Gemini Flash, JSON schema output, needs a logged-in user.
  Key is the Supabase secret `GEMINI_API_KEY` (never in code). Only sends today's appointments + ≤15 matching customers + lists; no chat history.
- Opened from anywhere: event `h360aiopen` (button `AiAssistBtn` next to every 🧠 smart fill — `SmartTitle`); App renders `AssistantModal`; drafts are opened in the calendar via event `h360aiact` (log / inv / appt). Shared memory `AI_MEM`.
- Explanations use class `h360-hint` (shown only when the 💡 lamp is on).
- Rule: the assistant and the 🧠 smart fill are **fully independent**. The assistant fills forms itself from Gemini fields (appt → `{direct:{...}}` to `OrderForm` → `applyWA`; log → `previewData`); it never uses `waParse`/`elParse` or the smart-fill box. Smart fill is local parsing only and never calls Gemini.
- Rule: the assistant **never saves or sends** — it only opens drafts; the user approves.
- Rule: **zero guessing** — a field is filled only if it was said (warranty only with the word "אחריות", price only if the number was said, notes only after "הערות").

## Edge functions (`supabase/functions/`)
`assistant` (AI drafts), `transcribe` (voice → text), `gcal`, `gcal-sync` (Google Calendar).
Deploy: Supabase Management API `POST /v1/projects/<ref>/functions/deploy?slug=<name>` (multipart: metadata + index.ts).

## Never
- Put secrets, keys or customer data in the repo.
- Change Supabase permissions/DNS/account settings — the owner does that.
- Delete data permanently.
