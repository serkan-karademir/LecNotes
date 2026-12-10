# HTML Build

Run this from the project root:

```powershell
python tools\build_html.py
```

If the LaTeX files live inside `LecNotes_tex/`, the command above detects that
folder automatically and still writes the site to the top-level `public_html/`.

The generated website is written to:

```text
public_html/
```

Useful options:

```powershell
python tools\build_html.py --no-render-figures
python tools\build_html.py --max-figures 20
python tools\build_html.py --include-animation-chapters
python tools\build_html.py --rebuild-playground
python tools\build_html.py --source "C:\Users\sence\Desktop\LecNotes\LecNotes_tex" --out "C:\Users\sence\Desktop\LecNotes\public_html"
```

What the builder does:

- Reads the current chapter order from `main.tex`.
- Converts each included chapter into a separate HTML page.
- Renders ordinary TikZ figures as PNG files under `public_html/assets/figures/`.
- Copies `main.pdf` to `public_html/assets/pdf/LecNotes.pdf`.
- Writes separated CSS, JavaScript, MathJax configuration, and a search index.
- Keeps the builder code in small modules under `tools/html_builder/` and
  copies CSS/JS assets from source files instead of embedding them in Python.
- Keeps a small figure cache in `.html_cache/figures/` so later builds are fast.
- Omits animation-heavy chapters by default. Use `--include-animation-chapters`
  if you want them represented by PDF-animation notices.
- Copies the standalone lab mini-site from `playground/` into `public_html/playground/`.
  The published copy excludes the lab builder/source folders and keeps only the
  generated HTML plus modular CSS/JS assets.
  The lab is not rebuilt from the LaTeX source on normal runs. If you
  edit `playground/build_playground.py` or want to re-read `cx.xlsx`, run:

```powershell
python playground\build_playground.py
python tools\build_html.py
```

or use:

```powershell
python tools\build_html.py --rebuild-playground
```

`--max-figures 20` is only a quick-test limit. It renders/copies the first 20
TikZ figures and skips the rest, so do not use it for the final website.

Known limitation:

- PDF animations from `animateinline` are not converted into interactive HTML.
