# CSV / Excel Template Fields

## CSV (`sample_data/csv/`)

- Files should be **UTF-8**.  
- For **Excel** double-click open, prefer **UTF-8 with BOM** so columns recognize correctly.  
- Line endings: CRLF (`\r\n`) or LF (`\n`) are both acceptable if the parser used by the app specifies `RFC4180` / OpenCSV settings.  
- Special characters: quote fields containing commas; escape quotes per RFC 4180.

### users-import-template.csv

Typical columns (see file header row):

- Username (ASCII recommended for login)  
- Initial password or hash policy per environment  
- `real_name` — **Chinese allowed**; file must remain UTF-8  
- Role assignments may be separate relation files in future imports  

## Excel

- Save As **CSV UTF-8 (Comma delimited)** in Excel 2016+ when exporting for re-import.  
- Avoid mixing encodings: do not round-trip through “ANSI” CSV on Chinese Windows.

## Tests

- Java OpenCSV / POI paths should specify **UTF-8** explicitly in code (not GBK).  
- Phase 6 pytest/Java tests document contract shapes; extend when import APIs are exposed in UI.
