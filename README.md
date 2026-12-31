# Sports Opportunity Finder

**SPIRIT 2027 · PS015 · Sports & Fitness · Accessibility Improvement**

A single, rule-based agent that helps a beginner compare sports programs by interests, monthly cost, neighbourhood, schedule and accessibility. The directory covers 50 sports and six Visakhapatnam areas. The agent searches 206 fictional programs and presents every matching program in descending suitability order.

[Live demo on Vercel](https://sports-opportunity-finder.vercel.app/)

## Run it

Download the repository, extract it and open `index.html` in a modern browser. Keep both JavaScript files beside the HTML file. No package installation, API key, backend, framework or build step is needed. To serve it locally, run `python -m http.server 8000` from the project folder and open <http://localhost:8000/>.

Vercel deploys the repository root from `main` as a static website. The page loads `data.js` and then `agent.js` using relative paths. The inline UI script runs last.

## Guest profile

The avatar at the right of the header opens guest settings. No account, login or cloud sync is involved. System follows device theme changes. Light and Dark override the device. Larger text enlarges interface text. The opening animation features six original SVG athletes around the edges of the screen. The full intro replays after page load. Volleyball is included in the expanded directory.

Use **How it works → Replay intro** or the [full intro preview](https://sports-opportunity-finder.vercel.app/?intro=play) to see all six moves with a brief pause for reading. A tap, scroll or keypress dismisses the intro. The app’s Reduce motion setting and the device motion preference each skip it, including the preview.

- English, తెలుగు and हिन्दी are available. Names of programs and areas remain in English. Free text uses a limited list of common sports, times, rupee amounts and access terms in these languages. Use the filters for precise requests. Uncommon phrases and some diagnostic messages may remain in English.
- History keeps up to ten distinct sets of interpreted preferences, including accessibility requirements. Submit a search, choose a suggestion, commit a filter change or view a score to add one. Typing alone in the search box does not add entries. Choose an entry to rerun it with the original constraints.
- Search history, saved venue names and settings use this browser’s local storage. Anyone sharing that browser profile can see them. Turn off **Remember searches** to pause new entries, or open **History → Clear history** to delete existing ones. With storage disabled, changes may only last until the page closes.
- **Reset settings** restores the defaults including history recording while keeping existing lists. **Clear guest data** asks for confirmation, then removes the three app keys, clears the form and restores defaults. Other sites and unrelated storage keys are untouched.

## Try the agent

1. Enter **Badminton under ₹1,000 in the evening**. Two programs match.
2. Choose **Beach Road**. No exact result exists, so the agent expands the area and shows the two alternatives. Open **Agent log** to see each pass.
3. Reset and enter **Cricket with wheelchair access, accessible toilet and parking**. No cricket program offers all three features. The agent explains why and keeps every access requirement.
4. Reset and select **Swimming** with **Wheelchair access** and **Accessible toilet**. Check **Why this match** for the feature list and score.

## How it works

| File | Responsibility |
| --- | --- |
| `index.html` | Responsive interface, UI events, forms, dialogs, artwork, styles and fonts |
| `data.js` | Structured catalog with monthly INR fees, distance from town centre, days, time slots, beginner status and access tags |
| `agent.js` | Interpretation, action selection, filtering, ranking, explanations and execution log |
| `README.md` | Setup, decisions, test examples and limitations |

**Interpret.** The agent reads the form, then applies recognised English keywords. Sport, area, time and budget in text take precedence for those fields. Multiple sports in text mean any of those sports. Access keywords turn on the corresponding requirements without dropping other checked needs. Negated access phrases leave the checkbox in control. Review the interpreted criteria above the cards, or choose **Use filters only** to remove the text.

**Tool 1 · filterDirectory.** Match a selected sport, monthly fee at or below the limit, area, time slot and every requested access tag. Empty fields are unrestricted. A zero budget means free programs only in the strict search.

**Action selection.** If no program matches, retry the full directory cumulatively. First allow all areas, then raise the cap by 25%, then allow all times, then remove the budget cap. Skip steps with no effect and stop on the first success. Sport and accessibility stay fixed throughout. If nothing qualifies, explain the unavailable sport, missing feature or unavailable combination. A paid alternative to a free request is marked over budget.

**Tool 2 · rankSuitability.** Score the first nonempty pool against the original preferences. The weights are adjustable design choices chosen for this demo. Scores indicate relative suitability on a 100-point scale and are displayed as percentages. They have no statistical confidence interpretation.

| Factor | Max | Rule |
| --- | ---: | --- |
| Budget | 35 | `35 × max(0, 1 − fee / (2 × budget))`. Free programs or an empty budget receive 35. A paid program against a zero cap receives 0. |
| Distance | 30 | `30 × max(0, 1 − km / 20)` |
| Beginner support | 20 | 20 when beginner friendly |
| Preferred area | 15 | 15 for the selected area or when no area was chosen |

Sort by full-precision total, then lower fee, then venue name. Return at most three. Round only for display. Cards flag individual mismatches even when multiple constraints were relaxed. A wider search never runs just to fill empty places.

**Log and updates.** Every edit replaces the current run. Each step reports local time, input count, output count and a reason. Interpretation converts one request to one preference set. Each filter inspects the directory again. Ranking reduces the successful pool to at most three. No user search text is sent to a server or persisted by the program. Bookmarks store only fictional venue names in this browser, with an in-memory fallback.

## Reproducible checks

These are the observed results of running the recommendation functions. Reset between rows except for the budget change.

| Scenario | Input | Observed result |
| --- | --- | --- |
| Normal search | Evening badminton, ₹1,500 | 3 exact matches. Ace Badminton Club 89, Shuttle Grove 85, Bluebird Courts 59 |
| No exact result | Evening badminton, ₹1,000, Beach Road | 0 exact, then 2 outside the area. Ace Badminton Club 69 and Shuttle Grove 67 |
| Accessibility | Swimming, wheelchair and accessible toilet | 3 exact. AquaWave Swim Club, Blue Lane Pool and Tidal Swim Centre |
| Budget change | Evening badminton, ₹1,500 to ₹600 via the form | 3 exact matches became 1. Shuttle Grove at ₹550, score 76 |
| Blank | No restrictions | 206 eligible, all 206 ranked and displayed.|
| Over budget | Badminton up to ₹500 | Cap raised to ₹625. Shuttle Grove is flagged ₹50 over budget |
| Incompatible needs | Cricket with all three access needs | No recommendation. The required combination is unavailable |
| Zero budget | Free, any sport | Palm Street Hoops and Harbour United |
| Distance alone | Under 5 km | No budget cap. 206 eligible and a distance notice |
| Distance with price | Swimming under 5.5 km, budget ₹800 | ₹800 cap. Blue Lane Pool and Dolphin Swim School |

## Data sources and limitations

- The 206 records were created specifically for this demonstration. Visakhapatnam area names provide context. Venues, schedules, distances, access features and fees are synthetic. No personal data, real facility records or external data feeds are used.
- The sports photography and banner are AI-generated illustrations. They do not depict verified venues. DM Sans is embedded under the SIL Open Font License 1.1, included in the HTML.
- The interpreter uses keyword rules. It handles common phrasing and aliases, with limited negation support. It can miss typos, unsupported sports, complex requests or unrecognised needs. Use the structured fields for precision.
- One area and one time period are supported per search. Days are shown for comparison. Listed slots apply on every listed day.
- **Distance filtering is unavailable.** Distance from town centre affects suitability ranking only. A phrase like “under 5 km” leaves the monthly budget unchanged. The app shows a notice and can still recommend programs beyond that radius. It does not track the user’s location.
- Wheelchair access is a catalog tag. It does not certify access to specific equipment or a pool. Real-world use would require verified facilities, current schedules and more detailed accessibility information.

The expanded catalog adds four synthetic programs per new sport; new sport cards use a labelled generic graphic. Shooting denotes supervised sporting target practice only; no real facility is represented.
