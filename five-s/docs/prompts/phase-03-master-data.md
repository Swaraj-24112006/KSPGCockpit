# Phase 3: master data and checklist

## Models
- `Zone`, `SubLine` (code, name, map rectangle, ESD flag, critical gate title and question).
- `ShiftAssignment`: zone, optional sub-line, shift, role, `user_id`, username, display name, active.
- `ChecklistQuestion`: code, 5S group, text, order, active, optional zone override.
- `ChecklistOption`: question, score 1-5, label.

No database foreign key to the user table; store `user_id` and username, and match people by username.

## Seed
`python manage.py seed_five_s`, safe to run twice and never overwriting coordinator edits:
- zones, sub-lines and gate text from the prototype's `zones.ts`;
- the five existing items (Sort, Set in Order, Shine, Standardize, Sustain) with their default prompts, options 1-5;
- the 11 questions below, wording exactly as written. Option number = score.

Do not invent people. Load assignments from a CSV supplied by the owner.

## APIs
Read: zones, sub-lines, assignments, active checklist for a zone. Coordinator only: create, edit, deactivate.

## Services
`resolve_people(zone, sub_line, shift)` returns team leader, supervisor, manager and coordinator, or a clear error.

## The 11 questions

### Q1 (Standardize)
Does the line or area you visited have the updated version of the 5S standard is available?

1. Not available
2. Available but not displayed
3. Available but not readable
4. Available but not accessible for assessment
5. Available and ready for assessment

### Q2 (Sustain)
Does the line or area you visited have the 5S Zonal/Line Leader Photo available?

1. Not available
2. Available but not displayed
3. Available but teared out or not maintained properly
4. Available but not as per standards
5. Available and ready for assessment

### Q3 (Sort)
Do you see any dropped child parts, piece of paper, barcode sticker, cotton, packaging materials, hand gloves, ESD aprons, etc.?

1. More than seven observations
2. More than five observations
3. More than three observations
4. One or two observations
5. No abnormalities

### Q4 (Set in Order)
Is there a "Place for Everything & Every thing in Place"- assess with area 5S Standard if needed.

1. More than seven observations
2. More than five observations
3. More than three observations
4. One or two observations
5. Place for Everything & Every thing in Place

### Q5 (Set in Order)
Are the raw material pallets marked within BLUE floor marking?

1. More than three observations
2. More than two observations
3. Parts are not in defined location as well as wrong color coding
4. All parts are inside defined area but marking is not clear
5. All parts are inside defined area properly marked as per 5S standard

### Q6 (Set in Order)
Are the FG pallet(s) marked within GREEN floor marking?

1. More than three observations
2. More than two observations
3. Parts are not in defined location as well as wrong color coding
4. All parts are inside defined area but marking is not clear
5. All parts are inside defined area properly marked as per 5S standard

### Q7 (Set in Order)
Are the Empty bin pallets marked within ORANGE floor marking?

1. More than three observations
2. More than two observations
3. Parts are not in defined location as well as wrong color coding
4. All parts are inside defined area but marking is not clear
5. All parts are inside defined area properly marked as per 5S standard

### Q8 (Set in Order)
Are the Stations, Cleaning stations, Tool Trolleys, and other items identified within WHITE floor markings?

1. More than three observations
2. More than two observations
3. Parts are not in defined location as well as wrong color coding
4. All parts are inside defined area but marking is not clear
5. All parts are inside defined area properly marked as per 5S standard

### Q9 (Sort)
Are the Scrap materials, Dustbins marked with a RED floor marking Or scrap parts are In Red bins.

1. More than three observations
2. More than two observations
3. Parts are not in defined location as well as wrong tags
4. All parts are inside defined area but tag is missing or not available
5. All parts are inside defined area properly marked as per 5S standard

### Q10 (Standardize)
Is there an identification label on every file, station, machine, drawer, storage shelf, etc.?

1. More than seven observations
2. More than five observations
3. More than three observations
4. One or two observations
5. No abnormalities as per 5S standards

### Q11 (Shine)
Does the region, line or station have no debris, such as burrs, chips or dust?

1. More than seven observations
2. More than five observations
3. More than three observations
4. One or two observations
5. No abnormalities

Done when: tests cover double seeding, people resolution with a missing assignment, and coordinator-only edits.
