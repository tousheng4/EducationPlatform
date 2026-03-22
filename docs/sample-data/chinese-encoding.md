# Chinese Content — Import and Storage Notes

## Database

- Use **`NVARCHAR`** for user-visible Chinese fields (titles, names, survey text).  
- SQL scripts: `N'中文'` literals + `sqlcmd -f 65001` + `chcp 65001` on Windows consoles.

## HTTP / JSON

- Java and FastAPI use **UTF-8** JSON.  
- Frontend axios sets `Content-Type: application/json; charset=UTF-8`.

## CSV / Excel

- **UTF-8**; add **BOM** (`EF BB BF`) when targeting Excel without import wizards.  
- Document any macro or regional Excel setting that forces GBK — **do not** use GBK for this repo’s canonical exports.

## File downloads

- Java sets **RFC 5987** `filename*` for `Content-Disposition` so Edge/Chrome show Chinese names correctly.

## PowerShell scripts

- Scripts under `scripts/init/` set console UTF-8 where needed.  
- Prefer saving scripts as **UTF-8** (with or without BOM is acceptable; avoid “Unicode UTF-16” for `.ps1` unless required).

## Verification checklist

- [ ] Chinese course/section titles in UI  
- [ ] Survey questions and answers  
- [ ] Chat answer + citation `quoteText`  
- [ ] Download of a file whose original name contains Chinese  

See also: `docs/coding-guidelines/encoding-and-i18n.md`.
