# System Behavior


## Overview

This is a client-side workout tracking application built around a Firestore-backed persistence layer, with seventeen JavaScript modules and command-line tools spanning authentication, caching, domain interfaces, workout parsing and rendering, exercise analytics and strategy selection, navigation, sharing, and administrative backup, import, and migration utilities. Behaviorally, it is expected to authenticate a user before any read or write reaches the data provider, resolve every request through the cache manager so that repeated queries stay consistent with the underlying store and stale entries are invalidated on mutation, and route all persistence through the domain interfaces rather than letting feature modules touch Firestore directly. Its ten data structures — covering workouts, exercises, sets, sessions, user profiles, cached entries, and shared links — must round-trip losslessly through the parser, renderer, and import and backup tools, preserving exercise identity, ordering, units, and timestamps across serialization boundaries and schema migrations. The 470 correctness properties encode these guarantees as invariants: no orphaned or duplicated records, monotonic and idempotent migrations, analytics that derive only from logged data without mutating it, strategy selection that is deterministic for identical inputs, sharing that exposes only explicitly published records, and graceful, non-corrupting failure whenever the network, cache, or parse step breaks down. Taken together, the expectation is that a user's logged history is never silently lost, altered, or leaked, and that every derived view — rendered workout, analytic summary, shared link, or exported backup — is a faithful function of that stored history.

## Domain Concepts

### Authentication & Access Control

The Authentication & Access Control domain, implemented in js/auth, verifies user identity and enforces permission checks that gate access to protected resources.

**Components**: js/auth

#### Behaviors

1. WHEN the authentication page finishes loading, THE system SHALL bind submit handlers to the login and signup forms and click handlers to the logout control, so that subsequent user interactions are handled without a full page reload.
2. WHEN a user begins editing any credential field after a previous failure, THE system SHALL remove the visible error message and clear the error styling from the affected inputs before the next submission is attempted.
3. WHEN an authentication attempt fails, THE system SHALL display a single human-readable message in the form's error region and SHALL NOT include raw provider error codes, stack traces, or the submitted password in that message.
4. WHEN a credential submission is in progress, THE system SHALL disable the submit control and show a busy indicator, and WHEN the request settles, THE system SHALL restore the control to its prior enabled state.
5. WHILE a submission is in progress, THE system SHALL preserve the values already entered in the email and password fields unchanged, so that toggling the busy state never clears or rewrites user input.
6. WHEN the same submit control is activated twice before the first request settles, THE system SHALL ignore the second activation and issue exactly one authentication request.
7. WHEN a signup or login form is submitted, THE system SHALL validate that the email field contains a syntactically valid address and that the password meets the minimum length requirement, and SHALL reject the submission with a field-specific message before any network request is made if either check fails.
8. WHEN a signup form is submitted with a password confirmation that does not match the password field, THE system SHALL reject the submission and report the mismatch without contacting the authentication provider.
9. WHEN validation rejects a submission, THE system SHALL report every failing field in one pass rather than surfacing one error at a time.
10. WHEN signup succeeds, THE system SHALL create the account, establish an authenticated session, and redirect the user to the application's authenticated landing page.
11. WHEN signup fails because the email is already registered, THE system SHALL leave the existing account untouched and present a message inviting the user to log in instead.
12. WHEN login succeeds, THE system SHALL persist the session so that a page refresh keeps the user signed in, and SHALL redirect the user away from the authentication page.
13. WHEN login fails due to incorrect credentials, THE system SHALL keep the user on the authentication page, retain the entered email address, clear the password field, and display a message that does not reveal whether the email exists.
14. WHEN a user activates logout, THE system SHALL terminate the session, discard cached user data held in the browser, and redirect the user to the authentication page.
15. WHEN logout fails, THE system SHALL still clear local session state so that no stale authenticated view remains accessible.
16. WHEN the authentication state listener starts, THE system SHALL read the redirect target from the current page's query string exactly once and use that single captured value for every subsequent redirect decision, ignoring later modifications to the address bar.
17. WHEN a query-string redirect target is absent or points outside the application, THE system SHALL fall back to the default authenticated landing page.
18. WHEN the authentication provider reports a signed-in user, THE system SHALL reveal authenticated-only interface regions and populate them with that user's profile data.
19. WHEN the authentication provider reports no signed-in user, THE system SHALL hide authenticated-only interface regions and route the visitor to the authentication page.
20. WHEN a session expires or is revoked while the application is open, THE system SHALL detect the state change without a page reload and return the user to the authentication page.
21. WHEN workout data is loaded for a signed-in user, THE system SHALL group each workout under exactly one routine bucket in the returned grouping, so that no workout is duplicated or omitted across routines.
22. WHEN the exercise renderer groups a workout's exercises by name, THE system SHALL assign each exercise entry to exactly one name group and SHALL leave the source exercise list unmodified.

#### Constraints

- Function js/auth#AuthManager.setLoading is deterministic: same inputs always produce same outputs
- Function js/auth#AuthManager.setLoading does not modify heap state: frame conditions confirm preservation
- Function js/auth#AuthManager.setLoading has time complexity O(1)
- Function js/auth#AuthManager.setLoading has constant memory growth

#### Error Handling

*No domain-specific error handling identified.*

---

### Data Persistence & Caching

This domain handles workout data retrieval and storage, pairing a Firestore-backed data provider with a localStorage cache layer that derives keys, validates freshness, reads/writes/invalidates entries, and exposes introspection — treating caching as a best-effort optimization that silently swallows storage failures (quota exceeded, disabled localStorage) and is bypassed in dev mode to avoid stale data.

**Components**: js/cache-manager, js/data/firestore-provider

#### Behaviors

1. WHEN the application starts on a localhost or development host, THE system SHALL report development mode so that cached workout data is bypassed and fresh data is read from the server instead of stale local copies
2. WHEN a cache key is derived for a signed-in user, THE system SHALL produce a key scoped to that user's identifier so that one account never reads another account's cached workouts
3. WHEN a cache key is derived, THE system SHALL leave the supplied user identifier unchanged so the caller can continue using the same value for subsequent storage, read, and clear operations
4. WHEN cache validity is checked for a user, THE system SHALL report the cache as usable only if an entry exists for that user and its stored timestamp is within the freshness window; otherwise THE system SHALL report the cache as unusable
5. WHEN cache validity is checked and the stored entry has expired, THE system SHALL report the cache as unusable so that callers fetch workouts from the remote data source
6. WHEN cached workout data is requested for a user with no stored entry, THE system SHALL return an empty result rather than raising an error, so the caller falls through to a remote fetch
7. WHEN cached workout data is requested and the stored entry cannot be parsed, THE system SHALL return an empty result and continue without caching rather than surfacing a parse failure to the user
8. WHEN cached workout data is read, THE system SHALL leave the requested user identifier unchanged and SHALL not alter the stored entry
9. WHEN workout data is written to the cache, THE system SHALL store the workouts together with the write timestamp under the user-scoped key so later validity checks can determine freshness
10. WHEN workout data is written to the cache, THE system SHALL leave both the user identifier and the supplied workout list unchanged, so the caller's in-memory workouts remain identical to what it passed in
11. WHEN a cache write fails because browser storage is full, disabled, or unavailable in private browsing, THE system SHALL continue operating without caching and SHALL not surface an error or interrupt the user's workflow
12. WHEN the cache is cleared for a user, THE system SHALL remove only that user's cached workout entry and SHALL leave entries belonging to other users in place
13. WHEN the cache is cleared, THE system SHALL leave the supplied user identifier unchanged and SHALL report success even if no entry was present
14. WHEN cache information is requested for a user, THE system SHALL report whether an entry exists, its age relative to the freshness window, and the number of cached workouts, without modifying the entry or the supplied user identifier
15. WHEN the current user identifier is requested and no user is signed in, THE system SHALL return no identifier so callers can distinguish an anonymous session from an authenticated one
16. WHEN authentication status is checked, THE system SHALL report authenticated only while a signed-in user is present, and SHALL report unauthenticated after sign-out
17. WHEN workouts are requested while no user is signed in, THE system SHALL refuse the read and SHALL not return any stored workout records
18. WHEN workouts are requested for a signed-in user, THE system SHALL return only the workout records owned by that user, grouped and ordered consistently so the same query yields the same sequence
19. WHEN a workout deletion is requested, THE system SHALL remove only the record matching the supplied workout identifier within the signed-in user's own data and SHALL leave that identifier value unchanged for the caller
20. WHEN a workout deletion is requested while no user is signed in, THE system SHALL reject the request and leave all stored records intact
21. WHEN a workout is saved, THE system SHALL persist it under the signed-in user's own collection and SHALL leave the supplied workout object unchanged, so the caller's in-memory copy still reflects exactly what it submitted
22. WHEN a workout is saved while no user is signed in, THE system SHALL reject the write and SHALL not create any stored record
23. WHEN a share link is created for a workout, THE system SHALL generate a link identifier that resolves to that specific workout and SHALL associate it with the signed-in owner
24. WHEN a share link is requested while no user is signed in, THE system SHALL refuse to create the link
25. WHEN a duplicate check is performed for a given date and routine name, THE system SHALL report a duplicate only if the signed-in user already has a workout recorded with that same date and routine name
26. WHEN a duplicate check is performed, THE system SHALL leave both the supplied date and routine name unchanged so the caller can reuse them when saving the workout
27. WHEN workouts are grouped by routine, THE system SHALL return a single grouping structure in which every workout appears under its routine name, and callers reading that structure SHALL observe the same grouping without additional copies being created
28. WHEN exercises are grouped by name for rendering, THE system SHALL collect all sets sharing an exercise name into one entry per name, and THE system SHALL render from that single grouped collection so displayed sets match the source workout exactly

#### Constraints

- Function js/cache-manager#CacheManager.constructor is deterministic: same inputs always produce same outputs
- Function js/cache-manager#CacheManager.constructor has time complexity O(1)
- Function js/cache-manager#CacheManager.constructor has constant memory growth
- Function js/cache-manager#CacheManager.getCacheKey is deterministic: same inputs always produce same outputs
- Function js/cache-manager#CacheManager.getCacheKey does not modify heap state: frame conditions confirm preservation
- Function js/cache-manager#CacheManager.getCacheKey has time complexity O(1)
- Function js/cache-manager#CacheManager.getCacheKey has constant memory growth
- Function js/cache-manager#CacheManager.hasValidCache does not modify heap state: frame conditions confirm preservation
- Function js/cache-manager#CacheManager.getCachedData does not modify heap state: frame conditions confirm preservation
- Function js/cache-manager#CacheManager.setCachedData does not modify heap state: frame conditions confirm preservation
- Function js/cache-manager#CacheManager.clearCache does not modify heap state: frame conditions confirm preservation
- Function js/cache-manager#CacheManager.getCacheInfo does not modify heap state: frame conditions confirm preservation
- Function js/data/firestore-provider#FirestoreProvider.getUserId is deterministic: same inputs always produce same outputs
- Function js/data/firestore-provider#FirestoreProvider.getUserId has time complexity O(1)
- Function js/data/firestore-provider#FirestoreProvider.getUserId has constant memory growth
- Function js/data/firestore-provider#FirestoreProvider.isAuthenticated is deterministic: same inputs always produce same outputs
- Function js/data/firestore-provider#FirestoreProvider.isAuthenticated has time complexity O(1)
- Function js/data/firestore-provider#FirestoreProvider.isAuthenticated has constant memory growth
- Function js/data/firestore-provider#FirestoreProvider.deleteWorkout does not modify heap state: frame conditions confirm preservation
- Function js/data/firestore-provider#FirestoreProvider.saveWorkout does not modify heap state: frame conditions confirm preservation
- Function js/data/firestore-provider#FirestoreProvider.hasDuplicate does not modify heap state: frame conditions confirm preservation
- Function js/data/firestore-provider#FirestoreProvider.hasDuplicate has constant memory growth

#### Error Handling

*No domain-specific error handling identified.*

---

### Workout Domain Model & Parsing

The Workout Domain Model & Parsing domain converts free-form workout log text into structured data — inferring the routine name from the first non-empty line, the date through layered pattern heuristics, and sets by matching weighted (weight x reps) formats before bodyweight (reps-only) ones — while also supplying domain utilities like grouping workouts by routine and JSDoc-only type contracts that aid editor tooling but enforce nothing at runtime.

**Components**: js/domain/interfaces, js/workout-logger, js/workout-parser

#### Behaviors

1. WHEN a caller passes a list of workouts to groupWorkoutsByRoutine, THE system SHALL return a single grouping object whose keys are routine names and whose values are the workouts recorded under that routine, leaving the caller's input workout list unchanged
2. WHEN two or more workouts share the same routine name, THE system SHALL collect them under one shared key in the returned grouping rather than creating duplicate entries for that routine
3. WHEN a consumer imports the domain type declarations, THE system SHALL provide no runtime validation or type enforcement, and THE system SHALL accept values that violate the documented shapes without raising an error
4. WHEN the workout logger is initialized, THE system SHALL attach handlers to the log form and its controls so that subsequent user submissions and input changes trigger the logging workflow without further setup
5. WHEN a loading state is requested, THE system SHALL disable the submit control and display a progress indicator, and THE system SHALL leave the caller's requested loading flag unchanged so repeated calls with the same value produce the same visible state
6. WHEN loading completes, THE system SHALL re-enable the submit control and remove the progress indicator
7. WHEN a success notification is requested, THE system SHALL display the supplied message text exactly as provided, without trimming, rewriting, or truncating it
8. WHEN a workout is validated, THE system SHALL reject the workout if the routine name is empty or if it contains no exercise entries, and THE system SHALL report the specific reason for rejection
9. WHEN a workout contains an exercise with no recorded sets, or a set whose reps are not a positive number, THE system SHALL reject the workout and SHALL NOT persist any part of it
10. WHEN a user submits a workout that fails validation, THE system SHALL display the validation error, leave the form contents intact for correction, and SHALL NOT create a workout record
11. WHEN a user submits a workout that passes validation, THE system SHALL persist the workout, display a success message, and reset the form to an empty state
12. WHEN persisting a submitted workout fails, THE system SHALL display an error message, clear the loading state, and preserve the user's entered text so the submission can be retried
13. WHEN free-form log text is parsed, THE system SHALL return exactly one structured workout object containing a routine name, a date, and the parsed exercise entries
14. WHEN log text is parsed, THE system SHALL treat the first non-empty line as the routine name, so text whose routine appears on a later line SHALL be assigned the wrong routine name
15. WHEN no line in the log text matches the primary date pattern, THE system SHALL scan the remaining lines for text resembling a date, such as a month name or a digit-and-comma pattern, and use the first such match as the workout date
16. WHEN no line in the log text resembles a date at all, THE system SHALL assign a default date rather than failing the parse
17. WHEN a set line contains both a weight and a rep count, THE system SHALL record it as a weighted set and SHALL accept the line whether or not a unit such as kg or lbs is present
18. WHEN a set line contains only a bare rep count such as "15", THE system SHALL record it as a bodyweight set with no weight value
19. WHEN a set line could be read as either a weighted or a bodyweight entry, THE system SHALL apply the weighted interpretation
20. WHEN a line in the log text matches neither a set format nor the date or routine positions, THE system SHALL skip that line and continue parsing the remaining lines
21. WHEN exercises are grouped by name for rendering, THE system SHALL merge all sets recorded under the same exercise name into one entry per exercise while leaving the source exercise list unmodified

#### Constraints

- Function js/workout-logger#WorkoutLogger.constructor does not modify heap state: frame conditions confirm preservation
- Function js/workout-logger#WorkoutLogger.setLoading is deterministic: same inputs always produce same outputs
- Function js/workout-logger#WorkoutLogger.setLoading does not modify heap state: frame conditions confirm preservation
- Function js/workout-logger#WorkoutLogger.setLoading has time complexity O(1)
- Function js/workout-logger#WorkoutLogger.setLoading has constant memory growth
- Function js/workout-logger#WorkoutLogger.showSuccess does not modify heap state: frame conditions confirm preservation
- Function js/workout-logger#WorkoutLogger.#validateWorkout is deterministic: same inputs always produce same outputs
- Function js/workout-logger#WorkoutLogger.#validateWorkout has constant memory growth
- Function js/workout-parser#WorkoutParser.parseLogText has constant memory growth

#### Error Handling

- IF could not find routine name (expected as first line), THE system SHALL return an appropriate error response

---

### Workout Analytics & Rendering

The Workout Analytics & Rendering domain computes per-exercise metrics from workout history — max sets, personal records (only for load/rep-based exercises, since duration alone isn't a comparable record), and trend visualization markup — and renders that history into a tabbed UI that combines each routine's own exercises with deduplicated cross-routine entries, using precomputed timestamps and an exercise-name map to sort newest-first without reparsing records.

**Components**: js/exercise-analytics, js/exercise-strategies, js/workout-renderer

#### Behaviors

1. WHEN analytics are computed for an exercise, THE system SHALL determine the maximum number of warmup sets and the maximum number of working sets observed across that exercise's history, and SHALL report zero for both when the history contains no recorded sets
2. WHEN analytics are computed for an exercise, THE system SHALL leave the caller's history records unchanged, so the same history can be passed to other analytics calls and produce identical results
3. WHEN the exercise metadata identifies the exercise as time-based, THE system SHALL omit personal-record entries from the analytics result rather than deriving records from duration values
4. WHEN the exercise metadata identifies the exercise as load-based or rep-based, THE system SHALL include personal-record entries derived from the recorded loads and repetitions
5. WHEN personal-record entries are computed, THE system SHALL return a single collection of entries for the exercise and SHALL read the supplied full-history data without modifying it
6. WHEN personal-record detection compares performances, THE system SHALL evaluate candidates against the set of values extracted from history rather than against raw records, so equal-valued performances are treated consistently
7. WHEN trend visualization HTML is requested and the exercise history contains at most one entry, THE system SHALL return trend markup that reflects the absence of a comparison point instead of an upward or downward trend indicator
8. WHEN trend visualization HTML is requested for an exercise with multiple history entries, THE system SHALL return markup indicating the direction of change between the most recent entries
9. WHEN a duration string is parsed to seconds, THE system SHALL return the total number of seconds it represents, and SHALL return zero for an empty or unparseable duration rather than a negative or undefined value
10. WHEN a total time is formatted for display, THE system SHALL accept only non-negative second counts, SHALL render a zero total as an explicit zero-time display, and SHALL leave the supplied second count unchanged
11. WHEN the set table header is generated, THE system SHALL emit at least one header cell per set column so the header column count matches the rendered set columns
12. WHEN the sub-header row is generated, THE system SHALL emit sub-labels aligned to the columns produced by the header row
13. WHEN a warmup set cell is rendered, THE system SHALL require a set record to be supplied and SHALL render the cell only for that record; when no set record is present, the system SHALL not attempt to render warmup values
14. WHEN a working set cell is rendered, THE system SHALL require a set record to be supplied and SHALL render the cell only for that record; when no set record is present, the system SHALL not attempt to render working values
15. WHEN the volume of a set is computed, THE system SHALL derive it from that set's recorded load and repetition values without altering the stored set data
16. WHEN an aggregate total is formatted, THE system SHALL produce the display string from the supplied total and SHALL leave that total value unchanged for subsequent aggregation
17. WHEN a working-set value is calculated, THE system SHALL derive it from the recorded set fields for the exercise type in effect rather than assuming a single value shape
18. WHEN a rendering strategy is selected for an exercise and no prior history is available, THE system SHALL return the strategy appropriate for an empty history rather than failing
19. WHEN a rendering strategy is requested, THE system SHALL select it from the exercise's metadata so time-based, load-based, and rep-based exercises each render their own column layout
20. WHEN workout history is rendered, THE system SHALL parse each workout's timestamp once and reuse the parsed value for every subsequent sort, so repeated sorting produces the same order without re-reading raw date fields
21. WHEN workout history is rendered, THE system SHALL present workouts ordered newest-first by workout date
22. WHEN workout history is rendered, THE system SHALL build a single exercise-name lookup covering all workouts and use it for every cross-routine match during that render
23. WHEN the history for an exercise is assembled, THE system SHALL combine entries from the current routine with entries from other routines that share the same exercise name, and SHALL exclude the current routine from the cross-routine entries so no workout appears twice
24. WHEN workout history is rendered for a public view, THE system SHALL use the supplied user identifier for lookup only and SHALL not alter it during rendering
25. WHEN workout history is rendered for a specific user, THE system SHALL use the supplied user identifier for lookup only and SHALL not alter it during rendering
26. WHEN tabs are cleared, THE system SHALL remove all previously rendered tab buttons and tab panels so a subsequent render starts from an empty tab area with no stale routine content
27. WHEN workout tabs are rendered, THE system SHALL group the supplied workouts by routine and SHALL leave the caller's workout collection unmodified
28. WHEN workout tabs are rendered, THE system SHALL derive all ordering from the single precomputed timestamp lookup for that render, so every tab reflects the same date interpretation
29. WHEN a tab is created for a routine, THE system SHALL leave the supplied routine name and workout collection unchanged and SHALL attach a single activation handler that shows only that routine's panel
30. WHEN a tab's activation handler fires, THE system SHALL display the tab content for the selected routine and hide the content of all other routines
31. WHEN tab content is created, THE system SHALL render one section per distinct exercise name in the routine, using one collection of exercise names and one collection of cross-routine matches for that tab
32. WHEN exercises are grouped by name, THE system SHALL place all sets recorded under the same exercise name into a single group so each exercise name appears once in the rendered output
33. WHEN a tab button is created, THE system SHALL require at least one workout for the routine, so routines with no recorded workouts produce no tab button
34. WHEN cache status is displayed, THE system SHALL read the current request's URL parameters once and reflect that state in the status indicator

#### Constraints

- Function js/exercise-analytics#calculateMaxSets is deterministic: same inputs always produce same outputs
- Function js/exercise-analytics#calculateMaxSets does not modify heap state: frame conditions confirm preservation
- Function js/exercise-analytics#calculateMaxSets has time complexity O(n^2)
- Function js/exercise-analytics#calculateMaxSets has quadratic memory growth
- Function js/exercise-analytics#calculateMaxSets returns the sum of elements over the input collection
- Function js/exercise-analytics#calculateMaxSets returns the maximum value of working in the input
- Function js/exercise-analytics#calculateMaxSets returns the maximum value of warmup in the input
- Function js/exercise-analytics#calculateMaxSets returns the sum of elements over the input collection
- Function js/exercise-analytics#findPREntries does not modify heap state: frame conditions confirm preservation
- Function js/exercise-analytics#findPREntries has constant memory growth
- Function js/exercise-analytics#getTrendHtml is deterministic: same inputs always produce same outputs
- Function js/exercise-analytics#getTrendHtml has time complexity O(1)
- Function js/exercise-analytics#getTrendHtml has constant memory growth
- Function js/exercise-strategies#formatTotalTime does not modify heap state: frame conditions confirm preservation
- Function js/exercise-strategies#headerCells is deterministic: same inputs always produce same outputs
- Function js/exercise-strategies#headerCells has time complexity O(n)
- Function js/exercise-strategies#headerCells has linear memory growth
- Function js/exercise-strategies#headerCells returns the sum of `<th>W${i}</th>`; over the input collection
- Function js/exercise-strategies#headerCells returns the sum of `<th>${i}</th>`; over the input collection
- Function js/exercise-strategies#subHeaderRow is deterministic: same inputs always produce same outputs
- Function js/exercise-strategies#subHeaderRow has time complexity O(1)
- Function js/exercise-strategies#subHeaderRow has constant memory growth
- Function js/exercise-strategies#formatAggregate does not modify heap state: frame conditions confirm preservation
- Function js/workout-renderer#WorkoutRenderer.constructor does not modify heap state: frame conditions confirm preservation
- Function js/workout-renderer#WorkoutRenderer.renderHistoryPublic does not modify heap state: frame conditions confirm preservation
- Function js/workout-renderer#WorkoutRenderer.renderHistoryForUser does not modify heap state: frame conditions confirm preservation
- Function js/workout-renderer#WorkoutRenderer.clearTabs is deterministic: same inputs always produce same outputs
- Function js/workout-renderer#WorkoutRenderer.clearTabs has time complexity O(1)
- Function js/workout-renderer#WorkoutRenderer.clearTabs has constant memory growth
- Function js/workout-renderer#WorkoutRenderer.renderWorkoutTabs does not modify heap state: frame conditions confirm preservation
- Function js/workout-renderer#WorkoutRenderer.renderWorkoutTabs has constant memory growth
- Function js/workout-renderer#WorkoutRenderer.createTab does not modify heap state: frame conditions confirm preservation
- Function js/workout-renderer#WorkoutRenderer.createTabButton does not modify heap state: frame conditions confirm preservation
- Function js/workout-renderer#WorkoutRenderer.createTabContent does not modify heap state: frame conditions confirm preservation
- Function js/workout-renderer#WorkoutRenderer.createTabContent has constant memory growth
- Function js/workout-renderer#WorkoutRenderer.deleteWorkout does not modify heap state: frame conditions confirm preservation
- Function js/workout-renderer#WorkoutRenderer.#showError does not modify heap state: frame conditions confirm preservation
- Function js/workout-renderer#WorkoutRenderer.showCacheStatus does not modify heap state: frame conditions confirm preservation

#### Error Handling

*No domain-specific error handling identified.*

---

### Application Shell & UI Navigation

The Application Shell & UI Navigation domain owns the client-side page frame — bootstrapping the app (js/main), switching views between public and logged-in states, sharing, and shared utilities — and injects dev-mode-only affordances (dev indicator and cache controls) into the nav bar on every showPage call, with dev mode driven by a dev=true URL parameter and a full reload, idempotent re-injection that removes prior controls, and duplicated public/logged-in code paths that position cache controls relative to the logout button and can drift out of sync.

**Components**: js/main, js/navigation, js/sharing, js/utils

#### Behaviors

1. WHEN the application starts, THE system SHALL create exactly one data provider, one cache manager, one workout renderer, one navigation manager, one auth manager, one sharing manager, and one workout logger, and SHALL reuse those same instances for every subsequent request during the session
2. WHEN two parts of the application read cached workout data during the same session, THE system SHALL return data from the same cache manager instance so that both observe identical cache contents
3. WHEN the application initializes, THE system SHALL complete construction of all managers before any navigation, rendering, or authentication action is accepted
4. WHEN the navigation manager attaches its event handlers, THE system SHALL register exactly one handler per navigation control so that a single click triggers a single page transition
5. WHEN a page is requested by identifier, THE system SHALL display the page matching that identifier and SHALL leave the requested identifier unchanged, so the same identifier can be re-requested and produce the same page
6. WHEN a page is displayed, THE system SHALL read dev-mode state from the current URL query parameters rather than from in-memory state
7. WHEN the current URL contains dev=true, THE system SHALL display the dev-mode indicator and the cache controls in the navigation bar
8. WHEN the current URL does not contain dev=true, THE system SHALL display neither the dev-mode indicator nor the cache controls in the navigation bar
9. WHEN dev mode is toggled on, THE system SHALL append dev=true to the URL and reload the page so that dev-mode state survives the reload and any later navigation
10. WHEN dev mode is toggled off, THE system SHALL remove dev=true from the URL and reload the page so that dev-only controls are absent after the reload
11. WHEN a page is displayed repeatedly without an intervening reload, THE system SHALL remove any previously injected cache controls before inserting new ones, so that at most one set of cache controls is present in the navigation bar
12. WHEN dev mode is active and the user is anonymous, THE system SHALL display the dev indicator and cache controls in the public navigation bar
13. WHEN dev mode is active and the user is signed in, THE system SHALL display the dev indicator and cache controls in the logged-in navigation bar
14. WHEN the public view is set up, THE system SHALL read the shared-workout parameters from the current URL and SHALL show public content without requiring authentication
15. WHEN the public view is set up and the URL carries no shared-workout parameters, THE system SHALL show the default public landing content rather than an error
16. WHEN the dev-mode indicator is added and an indicator is already present, THE system SHALL keep exactly one indicator visible rather than stacking duplicates
17. WHEN cache controls are added to the logged-in navigation bar, THE system SHALL position them adjacent to the logout button and SHALL leave the logout button functional
18. WHEN cache controls are added for a given user, THE system SHALL scope the controls to that user's identifier and SHALL leave the supplied identifier unchanged, so repeated injection targets the same user's cached data
19. WHEN the required navigation container or logout button is absent from the current view, THE system SHALL skip cache control injection and SHALL still complete the page transition
20. WHEN the user activates a cache control, THE system SHALL invoke exactly one cache action for the currently displayed user's data and SHALL report the outcome in the navigation bar
21. WHEN the sharing manager attaches its event handlers, THE system SHALL bind exactly one click handler to the share control so that a single activation produces a single share link generation
22. WHEN a shareable link is requested for a workout, THE system SHALL return a URL containing the workout's identifier that resolves to the public view without authentication
23. WHEN a shareable link is requested and no workout is currently selected, THE system SHALL return no link and SHALL surface an error message to the user
24. WHEN the same workout is shared more than once, THE system SHALL produce the same shareable URL each time
25. WHEN workouts are grouped by routine, THE system SHALL return a single grouping result whose keys are routine names and whose values contain every input workout exactly once, and SHALL leave the input workout list unchanged
26. WHEN exercises are grouped by name for rendering, THE system SHALL return a single grouping result that preserves the original order of each exercise's sets and SHALL leave the input exercise list unchanged
27. WHEN workout or exercise text is rendered into the page, THE system SHALL escape HTML special characters so that user-supplied content is displayed as literal text and is never interpreted as markup or script
28. WHEN text to be escaped is empty, null, or undefined, THE system SHALL produce an empty string rather than raising an error

#### Constraints

- Function js/navigation#NavigationManager.constructor does not modify heap state: frame conditions confirm preservation
- Function js/navigation#NavigationManager.showPage does not modify heap state: frame conditions confirm preservation
- Function js/navigation#NavigationManager.addCacheControls does not modify heap state: frame conditions confirm preservation
- Function js/sharing#SharingManager.constructor does not modify heap state: frame conditions confirm preservation

#### Error Handling

*No domain-specific error handling identified.*

---

### Developer Tooling & Data Operations

The Developer Tooling & Data Operations domain groups the non-runtime scripts that support the app's lifecycle: a dependency-free inline test runner that validates workout-log parsing, warmup tag detection, HTML escaping, exercise strategy selection, and date formatting against real Hevy paste fixtures (with parser logic duplicated from source because ES modules can't be imported in plain Node), plus Firestore operational scripts that export user documents and their nested workouts subcollections to local JSON backups, import data, and run one-off schema migrations that rename legacy fields (type → routineName, isWarmup → setType) and backfill newly required fields like source as a hard cutover.

**Components**: js/tests, tools/backup, tools/import, tools/migrate-firestore

#### Behaviors

1. WHEN a test assertion is evaluated, THE system SHALL report a pass or failure line for the supplied message and leave both the asserted condition value and the message text unchanged for reuse by later assertions
2. WHEN an assertion's condition evaluates to false, THE system SHALL record the failure against the given message and mark the overall test run as failed rather than aborting on the first failure
3. WHEN a test section is declared, THE system SHALL print the section name exactly as provided and group all subsequent assertions under that heading until the next section is declared
4. WHEN a Hevy paste is parsed, THE system SHALL produce a single workout record containing the workout title, date, and its exercise list, and SHALL return that same record for all downstream assertions rather than a new copy per access
5. WHEN a parsed line contains a warmup tag in any of the forms [Warm-up], [Warmup], or any letter-case variation, THE system SHALL mark that set as a warmup set
6. WHEN a warmup tag is present anywhere in a set line, including at the start, middle, or end, THE system SHALL detect it regardless of position and SHALL remove the tag text from the stored set description
7. WHEN an exercise title contains parenthetical qualifiers, THE system SHALL retain the full title including the parentheses in the parsed exercise name
8. WHEN a set line records bodyweight or duration instead of a loaded weight, THE system SHALL parse the set without a weight value rather than defaulting it to zero
9. WHEN a set line contains a decimal or high weight value, THE system SHALL preserve the numeric value as written without rounding or truncation
10. WHEN a paste contains multiple exercises where only some have warmup sets, THE system SHALL mark warmup status per set and SHALL NOT propagate warmup status across exercises
11. WHEN the paste text is empty, malformed, or contains no recognizable exercise lines, THE system SHALL return a parse failure instead of an empty workout that appears valid
12. WHEN text is escaped for display, THE system SHALL replace HTML-significant characters with their entity equivalents so that pasted workout notes cannot inject markup into the rendered page
13. WHEN text containing no HTML-significant characters is escaped, THE system SHALL return the text unchanged
14. WHEN an exercise strategy is requested with a history value, THE system SHALL accept only an empty history and SHALL reject any non-empty history rather than selecting a progression strategy from partial data
15. WHEN an exercise has no prior history, THE system SHALL select the baseline first-time strategy instead of a progression strategy
16. WHEN a date is formatted for short display, THE system SHALL render it in the abbreviated day-and-month form used by the workout list
17. WHEN a workout is validated, THE system SHALL reject it if the title, date, or exercise list is missing and SHALL return the reason for rejection
18. WHEN a workout is grouped by routine, THE system SHALL build the routine grouping into a single result object shared with the renderer, so the grouping seen by the domain layer and the rendered view are always identical
19. WHEN the renderer groups exercises by name, THE system SHALL operate on the same exercise collection produced by the parser rather than a divergent copy, so renamed or merged exercises appear consistently in every grouped view
20. WHEN an HTTP request is issued to Firestore, THE system SHALL resolve to a single parsed response body per request and SHALL leave the supplied URL unmodified so the same URL can be retried verbatim
21. WHEN a Firestore typed value is encountered, THE system SHALL convert it to its plain JSON equivalent according to its declared type wrapper
22. WHEN a Firestore field map is converted, THE system SHALL return one plain object containing every field key with unwrapped values, and SHALL leave the original typed field map untouched so it remains available for error reporting
23. WHEN documents are listed from a collection, THE system SHALL accumulate all pages into a single document list before returning, and SHALL NOT alter the caller's emulator selection flag
24. WHEN the emulator flag is set, THE system SHALL direct all read requests to the local emulator endpoint instead of the production Firestore endpoint
25. WHEN data is exported, THE system SHALL iterate every user document and fetch each user's workouts subcollection with a separate request, assembling the results into one backup object
26. WHEN a filter UID is supplied to the export, THE system SHALL include only that user's document and workouts in the backup and SHALL leave both the filter UID and the emulator flag unchanged
27. WHEN the export completes, THE system SHALL write the backup to a local file named with a single timestamp value that is identical across all filenames produced by that run
28. WHEN a value is prepared for import, THE system SHALL wrap it in the Firestore typed value format matching its JavaScript type
29. WHEN an import HTTP request is made, THE system SHALL send exactly the method, path, and body supplied by the caller without mutating them, so a failed request can be replayed identically
30. WHEN the emulator is cleared, THE system SHALL delete existing emulator documents before any import writes are applied
31. WHEN an import is requested, THE system SHALL require either an explicit target UID or a UID present in the backup, and SHALL abort the import when neither is available rather than writing to an unintended user path
32. WHEN a backup document is imported, THE system SHALL build one typed field map per document and SHALL leave the backup file path, clear flag, and target UID unchanged for the remainder of the run
33. WHEN the clear flag is not set, THE system SHALL import into the existing data set without deleting documents that are absent from the backup
34. WHEN a legacy workout document is migrated, THE system SHALL rename the type field to routineName and convert the boolean isWarmup into the enumerated setType on each nested set record
35. WHEN a migrated document is missing the source field, THE system SHALL backfill it with the default value and continue the migration rather than failing the document
36. WHEN a document already conforms to the current schema, THE system SHALL leave its field names and values unchanged
37. WHEN the migration has renamed fields, THE system SHALL no longer write the legacy field names, so application reads must use the new names after the migration completes

#### Constraints

- Function js/tests#assert does not modify heap state: frame conditions confirm preservation
- Function js/tests#section does not modify heap state: frame conditions confirm preservation
- Function js/tests#parseLogText has constant memory growth
- Function js/tests#formatShortDate is deterministic: same inputs always produce same outputs
- Function js/tests#formatShortDate has time complexity O(1)
- Function js/tests#formatShortDate has constant memory growth
- Function js/tests#validateWorkout is deterministic: same inputs always produce same outputs
- Function js/tests#validateWorkout has constant memory growth
- Function tools/backup#request does not modify heap state: frame conditions confirm preservation
- Function tools/backup#parseFirestoreFields is deterministic: same inputs always produce same outputs
- Function tools/backup#parseFirestoreFields does not modify heap state: frame conditions confirm preservation
- Function tools/backup#parseFirestoreFields has constant memory growth
- Function tools/backup#listDocuments does not modify heap state: frame conditions confirm preservation
- Function tools/backup#listDocuments has constant memory growth
- Function tools/backup#exportData does not modify heap state: frame conditions confirm preservation
- Function tools/backup#exportData has constant memory growth
- Function tools/import#firestoreValue is deterministic: same inputs always produce same outputs
- Function tools/import#firestoreValue has constant memory growth
- Function tools/import#httpRequest does not modify heap state: frame conditions confirm preservation
- Function tools/import#importData does not modify heap state: frame conditions confirm preservation
- Function tools/import#importData has time complexity O(n^3)
- Function tools/import#importData has quadratic memory growth
- Function tools/import#importData returns the sum of elements over the input collection
- Function tools/import#importData returns the sum of elements over the input collection
- Function tools/migrate-firestore#run has time complexity O(n^3)
- Function tools/migrate-firestore#run has quadratic memory growth
- Function tools/migrate-firestore#run returns the sum of elements over the input collection
- Function tools/migrate-firestore#run returns the sum of elements over the input collection

#### Error Handling

*No domain-specific error handling identified.*

---


## Cross-Cutting Concerns

### Error Handling & Resilience

1. IF an unexpected error occurs, THE system SHALL maintain data consistency and report the error

### General

These properties collectively establish that the system's counters and accumulators behave monotonically and never go negative: streak/warmup tallies, workout totals, and migration counts only ever increment from a non-negative baseline, and running maxima are updated strictly via a max operation so they can never regress or be corrupted by stale values. Loop-carried state is tightly bounded — several tracking variables and indices are provably pinned to a single value or zero on entry, which guarantees clean per-iteration initialization and rules out leakage of state between passes. String accumulation for table headers is append-only, so rendered HTML is built up deterministically without overwriting prior output. Finally, the object-identity properties confirm that key aggregation maps, dependency-injected managers in application startup, and URL-parsing objects each reference exactly one allocation, eliminating aliasing ambiguity and the possibility of null or multiply-bound references during initialization and navigation.

[→ Full listing of 282 properties](cross-cutting.md#general-properties)

### Data Integrity

These properties collectively guarantee that grouping operations preserve object identity — the collections built while bucketing workouts and exercises are the same objects stored in their group maps, so mutations propagate consistently rather than silently diverging across aliased copies. Non-null invariants on DOM element class lists and on caught error objects ensure that dereferences during rendering and error handling cannot fault, while explicit throws keep failures surfaced as typed errors instead of degrading into undefined state. Shared authentication error constants are accessed read-only from every concurrent context, so no data race can mutate them mid-flight. Together these protect against aliasing bugs, null-dereference crashes in the render and error paths, and concurrent corruption of shared configuration.

[→ Full listing of 7 properties](cross-cutting.md#data-integrity-properties)

### Security

Collectively, these properties establish that the authentication layer is free of null-dereference and aliasing hazards: every DOM node, event object, credential record, and auth-state handle is proven non-null at the point it is used, so the login, logout, and auth-state-listener paths cannot fail on a missing element or an absent user session. Object identity is pinned — key auth-manager and URL-parameter references each resolve to exactly one object, and objects created while wiring up event listeners and the auth-state observer never escape their allocating scope, preventing external code from tampering with listener state or credential handling.
Shared state across concurrent contexts is read-only, and function parameters such as the loading flag are never mutated in place, so the auth manager and its state-change callback cannot be reassigned or raced by concurrent callers. Together these invariants guarantee that authentication and session transitions execute deterministically along a single, encapsulated, crash-free path.

[→ Full listing of 21 properties](cross-cutting.md#security-properties)

### Status Reporting

Collectively these properties guarantee that the cache-status display path is memory-safe and side-effect free: every DOM node and cache-info record it touches is proven non-null before dereference, so the status banner cannot fail with a null-reference error when the navbar, container, or cache metadata is missing or not yet initialized. The temporary state built to render the status is allocated fresh, aliased by exactly one reference, and never escapes the reporting method, which rules out shared-state corruption or stale references leaking into the rest of the renderer. Inputs describing where the data came from are treated as read-only, so status reporting observes rather than mutates the caller's view of the world. The main residual risk flagged is lifecycle ordering on the cache manager — the analysis sees it both closed and expected-open along different paths, so the resource may be used after release in the dev-mode branch.

[→ Full listing of 9 properties](cross-cutting.md#status-reporting-properties)

### Interface

These properties confirm that the functions treat their numeric inputs as read-only, computing derived values without mutating the caller's arguments — so callers can safely reuse the values they pass in without worrying about hidden side effects. They also establish that string inputs are guaranteed non-null before being dereferenced for pattern matching, ruling out null-dereference crashes on the parsing path. Together they enforce a pure, defensive contract at these boundaries: inputs flow in unchanged and are validated before use.

[→ Full listing of 3 properties](cross-cutting.md#interface-properties)

### Data Guarantees

Static analysis confirms that every service dependency, DOM reference, and configuration constant in the system is dereferenced only after being proven non-null, eliminating the possibility of null-pointer failures during initialization, rendering, or request handling. The application's core collaborators — data access, caching, authentication, navigation, rendering, sharing, and logging — are therefore always fully constructed before use, so no code path can operate on a partially initialized system. All numeric quantities involved in workout aggregation and iteration remain within their valid ranges, preventing out-of-bounds array access, overflow, and the silent data corruption that comes from arithmetic on unvalidated counts. Collectively these guarantees establish that the system cannot crash from missing state or stray outside the memory and value domains it is designed to operate in.

Across all modules, the system enforces non-null guarantees on 32 variables:

- **General**: `textContent`, `class`, `urlParams`, `CACHE_PREFIX`, `CACHE_DURATION`, `routineGroups`, `total`, `i`, `dataProvider`, `cacheManager`, `workoutRenderer`, `navigationManager`, `authManager`, `sharingManager`, `workoutLogger`, `publicUrlParams`, `display`, `className`, `innerHTML`, `dev`, `state`, `zIndex`, `value`, `isFirst`, `daysAgo`, `exercises`, `type`, `id`, `parsed`, `pageSize`, `timestamp`, `options`

Across all modules, the system enforces bounds checks on 11 variables:

- **General**: `CACHE_DURATION`, `maxWarmup`, `maxWorking`, `warmup`, `working`, `best`, `total`, `i`, `pageSize`, `totalWorkouts`, `migrated`


## Correctness Properties

These properties collectively establish that the system's read-side and derivation logic is pure and predictable: query helpers, key generation, identity checks, and analytics computations return the same result for the same inputs and leave existing heap state untouched, so callers can invoke them freely without ordering constraints, hidden side effects, or risk of corrupting cached or persisted data. The frame conditions extend to the cache and Firestore layers, guaranteeing that inspecting, retrieving, or persisting records does not silently mutate unrelated state — protecting against aliasing bugs, stale-read anomalies, and cross-object interference. Complexity bounds pin nearly all authentication, cache, and provider operations to constant time and constant memory, ruling out unbounded resource growth on hot paths. The one flagged exception is the max-sets analytics routine, whose quadratic time and memory growth marks it as the system's scaling risk and the place where input size must be constrained.

### Safety Properties

The authentication layer is verified to be free of null-dereference faults: every DOM node, event object, credential, and error value it touches is proven non-null at the point of use, so the login, logout, and auth-state paths cannot crash on missing elements or malformed callback data. State-query and UI-toggle operations are deterministic, side-effect-free, and bounded at constant time and memory, meaning repeated auth checks and loading-indicator updates cannot drift, leak, or degrade under load. Objects created during listener setup are confined to their defining scope and key references remain single-target, which prevents auth internals from escaping into unrelated code or being aliased and mutated elsewhere. Shared configuration and the auth-state callback are accessed read-only from all concurrent contexts, so no data race can alter error mappings or auth handling at runtime.

> See [cross-cutting.md#safety-properties](cross-cutting.md#safety-properties) for the full list of individual properties.
>
> See [data-flow.md](data-flow.md) for data flow visualization and taint analysis.

### Structural Properties

Collectively these properties establish that the caching, persistence, and analytics layers behave as pure, side-effect-free code paths: key derivation, user identity resolution, cache lifecycle operations, workout reads and writes, and analytics computations all leave existing heap state intact, so callers cannot observe hidden mutation or aliasing between shared objects. Determinism across cache key generation, user ID lookup, PR/set calculations, and trend rendering guarantees that identical inputs always yield identical results, which rules out order-dependence, stale-read anomalies, and nondeterministic cache hits or misses. Most of these operations are additionally bounded at constant time and memory, so cache and persistence overhead does not scale with data volume; the notable exception is the max-sets analytics path, whose quadratic time and memory growth makes it the system's scaling risk as workout history accumulates. The aggregation properties further pin the analytics results to well-defined reductions — sums and maxima over the input collection — ensuring reported totals and personal records are faithful functions of the underlying data rather than incrementally maintained state that could drift.

> See [cross-cutting.md#structural-properties](cross-cutting.md#structural-properties) for the full list of individual properties.

### Data Integrity Properties

Together these properties establish that the system's read and validation paths are side-effect free: cache inspection and workout validation neither mutate heap state nor vary their output across identical inputs, so callers can invoke them freely without ordering concerns or hidden state corruption. Bounded memory growth in the validation routines rules out accumulation-driven leaks or unbounded allocation under repeated calls, which matters for code invoked on every user-submitted entry. The aliasing guarantees confirm that grouping operations build their result structures in place rather than silently swapping in copies, so mutations to a returned group are reflected consistently in the underlying data. Finally, the non-nullity constraints ensure that storage access and exercise field reads always operate on live objects, eliminating a class of runtime dereference failures on the persistence and rendering paths.

> See [cross-cutting.md#data-integrity-properties](cross-cutting.md#data-integrity-properties) for the full list of individual properties.

### Null Safety & Bounds Guarantees

Non-null guarantees enforced on 32 variables:

- **General**: `textContent`, `class`, `urlParams`, `CACHE_PREFIX`, `CACHE_DURATION`, `routineGroups`, `total`, `i`, `dataProvider`, `cacheManager`, `workoutRenderer`, `navigationManager`, `authManager`, `sharingManager`, `workoutLogger`, `publicUrlParams`, `display`, `className`, `innerHTML`, `dev`, `state`, `zIndex`, `value`, `isFirst`, `daysAgo`, `exercises`, `type`, `id`, `parsed`, `pageSize`, `timestamp`, `options`

Bounds checks enforced on 11 variables:

- **General**: `CACHE_DURATION`, `maxWarmup`, `maxWorking`, `warmup`, `working`, `best`, `total`, `i`, `pageSize`, `totalWorkouts`, `migrated`


## Glossary

- **App**: A class in the js/main module with 0 fields
- **AuthManager**: A class in the js/auth module with 0 fields
- **CacheManager**: A class in the js/cache-manager module with 0 fields
- **correctness**: A correctness property
- **DomainUtils**: A class in the js/domain/interfaces module with 0 fields
- **FirestoreProvider**: A class in the js/data/firestore-provider module with 1 fields
- **Js/cache Manager**: Manages localStorage-backed caching of workout data — key derivation, validity checks, reads, writes, invalidation, and cache introspection — treating the cache as a best-effort optimization that degrades gracefully when storage is full or unavailable.. Design notes: Cache writes are non-critical: storage failures (quota exceeded, localStorage disabled/private browsing) are swallowed so the app continues functioning without caching rather than surfacing an error.; A dev-mode check (isDevMode) gates caching behavior, implying caching is intentionally bypassed or relaxed during development to avoid stale data.
- **Js/domain/interfaces**: Defines the domain's JSDoc type contracts (documentation-only, with no runtime behavior) and provides domain utility helpers such as grouping workouts by routine.. Design notes: Type exports exist purely for JSDoc documentation and editor tooling — they carry no runtime semantics and should not be relied on for validation or type enforcement.; The module mixes documentation-only type declarations with executable domain utilities, so consumers importing it for types get no behavioral guarantees from those exports.
- **Js/exercise Analytics**: Computes per-exercise workout analytics — max sets, personal-record entries, and trend visualization HTML — excluding PR detection for time-based exercises where records aren't meaningful.. Design notes: PR detection is intentionally scoped to load/rep-based exercises; time-based exercises are skipped because duration alone doesn't imply a comparable record, so callers should not expect PR entries for them.; Exercise type is a branching concern within analytics, implying the component must inspect exercise metadata (not just set data) to decide which metrics apply.
- **Js/navigation**: Manages page navigation and view switching between public and logged-in states, injecting dev-mode-only UI affordances (dev indicator and cache controls) into the navigation bar for both authenticated and anonymous users.. Design notes: Dev-mode UI (indicator + cache controls) must be injected for both public and logged-in views — the duplicated 'too' comments show these code paths were added separately and can easily drift out of sync.; Cache control injection is idempotent by construction: existing controls are removed before re-insertion, since showPage can run repeatedly over the same DOM.; Dev mode is toggled by appending dev=true to the URL and forcing a page reload, so it is URL-state driven rather than in-memory — any dev-only behavior must survive a full reload.; Cache controls are positioned relative to the logout button, creating an implicit DOM ordering dependency on the logged-in navigation markup.
- **Js/tests**: Dependency-free inline test runner that validates workout log parsing, warmup detection, HTML escaping, exercise strategy selection, and date formatting against real Hevy paste formats.. Design notes: Parser and getExerciseStrategy logic are duplicated (inlined) in the test file because ES modules can't be imported in Node without --experimental-vm-modules — these copies must be kept in sync with the real source.; Warmup detection is tested against both `[Warm-up]` and the newer hyphen-less `[Warmup]` tag (current Hevy format as of May 2026), with case variations, varying tag position in the line, and verification that the tag is stripped from parsed data.; Fixtures mirror real Hevy paste output and deliberately cover parsing edge cases: exercise titles with and without parentheses, bodyweight and duration-based sets, decimal and high weights, multi-exercise logs with mixed warmup presence, and error cases.
- **Js/workout Parser**: Parses free-form workout log text into structured data, inferring the routine name from the first non-empty line, the date via pattern heuristics, and per-set entries in either weighted (weight x reps) or bodyweight (reps-only) formats.. Design notes: Positional convention: the first non-empty line is treated as the routine name, so the parser depends on input ordering rather than explicit labels.; Date extraction is heuristic and layered — a fallback scans for lines resembling dates (month names or digit/comma patterns), implying the primary detection path is not guaranteed to match.; Set lines are matched against multiple format variants in priority order (weighted before bodyweight), tolerating optional units and bare rep counts like "15".
- **Js/workout Renderer**: Renders workout history into a tabbed UI, building per-routine and cross-routine exercise views from pre-computed timestamp and exercise-name lookups to avoid repeated parsing during sorting and matching.. Design notes: Timestamps are parsed once up front and reused across all sort operations, and an exercise-by-name map is built once — both are deliberate precomputations to keep rendering from becoming O(n) parse work per sort/lookup.; History for an exercise is assembled from two distinct sources: the current routine's own exercises, plus cross-routine entries derived from the shared name map, explicitly filtered to matching exercise names and with the current routine excluded to prevent duplicates.; Sort order is fixed to newest-first by date, driven by the cached timestamps rather than re-derived from raw records.
- **NavigationManager**: A class in the js/navigation module with 0 fields
- **SharingManager**: A class in the js/sharing module with 0 fields
- **structural**: A structural property
- **Tools/backup**: Exports Firestore user data and their nested workouts subcollections to a local backup file, translating Firestore's typed REST value format into plain JSON.. Design notes: Traverses a two-level hierarchy: iterates all user documents, then fetches each user's workouts subcollection separately, implying per-user request fan-out rather than a single bulk export.
- **Tools/migrate Firestore**: One-off migration script that upgrades existing Firestore workout documents to the current schema by renaming legacy fields (type → routineName, isWarmup → setType) and backfilling newly required fields like source when absent.. Design notes: Migration is field-level and additive-safe: missing fields (e.g. source) are backfilled with defaults rather than failing, implying the script must tolerate documents written by multiple prior schema versions.; Nested set records are migrated alongside their parent document — the boolean isWarmup is widened into an enumerated setType, so the transform is lossy in one direction and not idempotently reversible.; Renames rather than dual-writes suggest a hard cutover: application code is expected to read only the new field names after this tool runs, so ordering relative to deploy matters.
- **WorkoutLogger**: A class in the js/workout-logger module with 0 fields
- **WorkoutParser**: A class in the js/workout-parser module with 0 fields
- **WorkoutRenderer**: A class in the js/workout-renderer module with 0 fields
