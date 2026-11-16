Equality Explorer – Eurostat adapter patch

1) Replace your existing scripts/update_data.py with this file.
2) Keep your current data/data.json (including the EIGE observations already imported).
3) Run from the project root: python scripts/update_data.py
   On Windows, if python is not on PATH, try: py scripts/update_data.py

This patch adds the Eurostat API adapter for dataset earn_gr_gpgr2, filtered to
freq=A, unit=PC and nace_r2=B-S_X_O. It stores the unadjusted gender pay gap
for country observations only, preserving Eurostat status flags (e.g. provisional
or break-in-series). It does not fabricate values. Existing observations remain
when the API call fails.

Note: the project data indicator must already contain gender_pay_gap, as it does
in the original Equality Explorer data model. The script updates data/data.json;
run the Vite dev server again so scripts/prepare-map.mjs copies it to public/data/data.json.


VALIDATION FIX (2026-11):
The gender_pay_gap indicator is a signed percentage. Negative observations are valid and mean that, for the selected population/sector/year, women's average gross hourly earnings exceed men's. The validator now accepts values from -100 to 100 for this indicator rather than incorrectly dropping all negative values. Re-run `py scripts/update_data.py` to retrieve and upsert those observations.
