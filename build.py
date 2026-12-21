#!/usr/bin/env python3
"""Build the Prova legal site (privacy, terms, support) from the legal markdown.

    python3 build.py --values values.json --out docs [--publish]
    python3 build.py --values values.json --out preview --preview

- Sources are src/privacy-policy.md and src/terms-of-service.md (copies of
  docs/legal/ in the app repo). Every HTML comment is stripped first: the app
  repo's copies carry counsel and reviewer notes that must never be published.
- [PLACEHOLDERS] are filled from values.json. Without --publish, a missing value
  stays visible and every page carries a "Draft" banner. With --publish, any
  missing value is an error and nothing is written.
- --preview writes the same pages for a single-origin preview: links use .html
  and the landing page omits its document wrapper (the preview host adds one).
- Styling follows the Prova design-pass spec (2026-10-05): Prova colour tokens
  in light and dark, the system font, 17px/1.55 body, one 68ch column, 16px
  gutters, semibold sentence-case headings, the app icon at 64px.
"""
import argparse, html, json, pathlib, re, shutil, sys

import markdown

HERE = pathlib.Path(__file__).resolve().parent
PLACEHOLDERS = ["ENTITY NAME", "SUPPORT EMAIL", "GENERAL EMAIL", "POSTAL ADDRESS", "WEBSITE", "REGION",
                "BACKUP DAYS", "REPORT DAYS", "LOG DAYS", "EMAIL PROVIDER", "STATE",
                "COPYRIGHT AGENT", "DATE"]
PLACEHOLDER_RE = re.compile(r"\[(" + "|".join(re.escape(p) for p in PLACEHOLDERS) + r")\]")

SUPPORT_MD = """\
# Support

Email [SUPPORT EMAIL] with your device and a description of what happened.

## Password reset

On the sign-in screen, tap "Forgot your password?". Prova emails you a code; enter it in the app
to set a new password.

## Join your teacher

Tap the invite link your teacher sent, or tap "I have a class code" on Today and enter the code.
Your teacher approves the request.

## Practicing on your own

You don't need a teacher to use Prova. Add your own pieces, practice and keep your takes. If you
join a teacher later, they can see the pieces you added yourself, read only.

## Privacy and safety

Takes are private unless you share them with your teacher. To report a message, long-press it or
use the ••• menu in the conversation; reports go to the Prova team. Block someone from the same
menu, and undo it under Profile > Blocked people.

## Delete your account

Profile > Delete account. It permanently deletes your account and your recordings.

## Who Prova is for

Prova is for musicians aged 13 and up, on iPhone and iPad.

General enquiries: [GENERAL EMAIL].
"""

INDEX_MD = """\
# The week between lessons

Prova helps music students practise and helps their teachers guide them.

- [Privacy policy](privacy)
- [Terms of service](terms)
- [Support](support)
"""

POINTER = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prova</title>
<link rel="canonical" href="/">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=/">
</head>
<body>
<h1>Prova</h1>
<p><a href="/">Go to the Prova homepage</a> · <a href="privacy.html">Privacy policy</a> · <a href="terms.html">Terms of service</a> · <a href="support.html">Support</a></p>
</body>
</html>
"""

DARK = ("--bg:#131019;--text:#F4F2FA;--text2:#ABA6BC;--link:#9992FC;--rule:rgba(244,242,250,.14);"
        "--draft-bg:#3A2E0A;--draft-text:#FFE7A8;--draft-rule:#6B5512;color-scheme:dark")
CSS = """
:root{--bg:#F7F6FB;--text:#1A1726;--text2:#5B566E;--link:#473CDD;--rule:rgba(26,23,38,.12);--draft-bg:#FFF4D6;--draft-text:#5A3E00;--draft-rule:#E8C871;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){%(dark)s}}
:root[data-theme="dark"]{%(dark)s}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%%}
body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:17px;line-height:1.55;overflow-wrap:break-word}
main,header,footer{max-width:68ch;margin:0 auto;padding-inline:16px}
header{padding-top:32px}
header a{display:inline-flex;align-items:center;gap:12px;color:var(--text);text-decoration:none;font-weight:600}
header img{width:64px;height:64px;border-radius:22%%;display:block}
h1,h2,h3{font-weight:600;line-height:1.25;text-wrap:balance}
h1{font-size:2rem;margin:24px 0 8px}
h2{font-size:1.35rem;margin:40px 0 8px}
h3{font-size:1.1rem;margin:28px 0 4px}
strong{font-weight:600}
a{color:var(--link);text-underline-offset:2px}
a:focus-visible{outline:2px solid var(--link);outline-offset:2px;border-radius:2px}
em{color:var(--text2);font-style:normal}
hr{border:0;border-top:1px solid var(--rule);margin:32px 0}
.table{overflow-x:auto}
table{border-collapse:collapse;width:100%%;font-size:.95em}
th,td{text-align:left;vertical-align:top;padding:8px 12px 8px 0;border-bottom:1px solid var(--rule)}
th{font-weight:600}
th:first-child,td:first-child{width:36%%}
footer{color:var(--text2);padding-bottom:48px;margin-top:48px}
footer a{color:var(--text2)}
footer p{font-size:.9em;margin:0;padding-top:24px;border-top:1px solid var(--rule)}
.draft{background:var(--draft-bg);color:var(--draft-text);border-bottom:1px solid var(--draft-rule);padding:10px 16px;text-align:center;font-weight:600}
""" % {"dark": DARK}

HEAD = """<title>{title}</title>
<meta name="description" content="{description}">
<link rel="icon" href="icon.png">
<style>{css}</style>"""
BODY = """{draft}<header><a href="./"><img src="icon.png" alt="" width="64" height="64">Prova</a></header>
<main>
{body}
</main>
<footer>
<p><a href="privacy">Privacy policy</a> · <a href="terms">Terms of service</a> · <a href="support">Support</a><br>
© {year} {entity}</p>
</footer>"""
DOCUMENT = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{head}
</head>
<body>
{body}
</body>
</html>
"""

PAGES = [
    # (output name, source, H1, <title>, description)
    ("privacy.html", "privacy-policy.md", "Privacy policy", "Prova privacy policy",
     "What information Prova collects, who can see it, and how to delete it."),
    ("terms.html", "terms-of-service.md", "Terms of service", "Prova terms of service",
     "The agreement between you and Prova."),
    ("support.html", None, None, "Prova support", "How to get help with Prova."),
    ("index.html", None, None, "Prova", "Prova, the music-practice app for students and teachers."),
]


def fill(md, values):
    website = values.get("WEBSITE", "").rstrip("/")
    email = values.get("SUPPORT EMAIL")
    if website:
        md = md.replace("([WEBSITE]/", f"({website}/")  # inside a markdown link target
        md = re.sub(r"\[WEBSITE\](/[a-z]+)?",
                    lambda m: f'<a href="{website}{m.group(1) or ""}">{website}{m.group(1) or ""}</a>', md)
    if email:
        md = md.replace("[SUPPORT EMAIL]", f'<a href="mailto:{email}">{email}</a>')
    general_email = values.get("GENERAL EMAIL")
    if general_email:
        md = md.replace("[GENERAL EMAIL]", f'<a href="mailto:{general_email}">{general_email}</a>')
    for key, val in values.items():
        if key not in ("WEBSITE", "SUPPORT EMAIL", "GENERAL EMAIL"):
            md = md.replace(f"[{key}]", html.escape(str(val)))
    return md, sorted(set(PLACEHOLDER_RE.findall(md)))


def publish_refusals(null_values, missing, pages, landing):
    """Why --publish must refuse, or [] when it may publish. Nothing is written if any reason holds."""
    reasons = []
    if null_values:
        reasons.append("values.json has null values: " + ", ".join(null_values))
    if missing:
        reasons.append("placeholders still in the pages: " + ", ".join(sorted(missing)))
    for name, _, _, body in pages:
        if name in ("privacy.html", "terms.html", "support.html") and re.search(r"TODO", body):
            reasons.append(f"{name} contains TODO")
    if "TODO(founder):" in landing:
        reasons.append("index.html has founder TODOs")
    return reasons


def render(md):
    out = markdown.markdown(md, extensions=["tables", "sane_lists"], output_format="html")
    return out.replace("<table>", '<div class="table"><table>').replace("</table>", "</table></div>")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=str(HERE / "src"))
    ap.add_argument("--values", default=str(HERE / "values.json"))
    ap.add_argument("--icon", default=str(HERE / "src" / "icon.png"))
    ap.add_argument("--out", required=True)
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--publish", action="store_true")
    mode.add_argument("--preview", action="store_true")
    a = ap.parse_args()

    raw_values = json.loads(pathlib.Path(a.values).read_text())
    # Every value must be filled before publishing, whether or not a page uses it today (audit P0-7).
    null_values = sorted(k for k, v in raw_values.items() if not k.startswith("_") and v in (None, ""))
    values = {k: v for k, v in raw_values.items() if v not in (None, "")}
    website = values.get("WEBSITE", "").rstrip("/")
    date = values.get("DATE", "")
    year = date[:4] if re.match(r"\d{4}", date) else "2026"
    entity = html.escape(values.get("ENTITY NAME", "[ENTITY NAME]"))

    pages, all_missing = [], set()
    for name, src, h1, title, desc in PAGES:
        if src:
            md = pathlib.Path(a.src, src).read_text()
            md = re.sub(r"<!--.*?-->", "", md, flags=re.S)  # never publish review notes
            md = re.sub(r"^# .*$", f"# {h1}", md, count=1, flags=re.M)
        else:
            md = SUPPORT_MD if name == "support.html" else INDEX_MD
        md, missing = fill(md, values)
        all_missing |= set(missing)
        pages.append((name, title, desc, render(md)))

    if a.publish:
        refusals = publish_refusals(null_values, all_missing, pages, (HERE / "index.html").read_text())
        if refusals:
            sys.exit("refusing to publish, unfilled: " + "; ".join(refusals))

    out = pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    draft = "" if a.publish else '<div class="draft">Draft — not published</div>\n'
    for name, title, desc, body in pages:
        if a.preview and name == "index.html":
            title = "Prova legal site"
        head = HEAD.format(title=title, description=desc, css=CSS)
        canonical_path = "/" if name == "index.html" else "/" + name.removesuffix(".html")
        metadata = f'<link rel="canonical" href="{html.escape(website + canonical_path, quote=True)}">'
        if not a.publish:
            metadata += '\n<meta name="robots" content="noindex">'
        head += "\n" + metadata
        page_body = BODY.format(draft=draft, body=body, year=year, entity=entity)
        doc = head + "\n" + page_body + "\n" if (a.preview and name == "index.html") else \
            DOCUMENT.format(head=head, body=page_body)
        if a.preview:
            doc = re.sub(r'href="(privacy|terms|support)"', r'href="\1.html"', doc).replace('href="./"', 'href="index.html"')
            if website:
                doc = re.sub(r'href="' + re.escape(website) + r'/(privacy|terms|support)"', r'href="\1.html"', doc)
        assert "<!--" not in doc, f"comment leaked into {name}"
        (out / name).write_text(doc)
    (out / "icon.png").write_bytes(pathlib.Path(a.icon).read_bytes())
    # Direction A is the marketing entry point. Legal pages retain their
    # placeholder gate; --preview retains the legacy legal-artifact wrapper.
    if not a.preview:
        # The homepage is the repo root's index.html, served at /. The output folder gets a
        # pointer to it, not a second copy of the homepage (audit P0-11: docs/index.html was an
        # older homepage with founder TODOs).
        (out / "index.html").write_text(POINTER)
        for file in ("site.css", "site.js"):
            shutil.copyfile(HERE / file, out / file)
        for directory in ("assets", "shared"):
            shutil.copytree(HERE / directory, out / directory, dirs_exist_ok=True,
                            ignore=shutil.ignore_patterns("README.md"))
    if not a.preview:
        (out / ".nojekyll").write_text("")
    if a.publish:
        from urllib.parse import urlparse
        (out / "CNAME").write_text(urlparse(website).hostname + "\n")
        urls = [website + ("/" if name == "index.html" else "/" + name.removesuffix(".html")) for name, *_ in PAGES]
        (out / "sitemap.xml").write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{html.escape(url)}</loc></url>" for url in urls) + "</urlset>\n")
        (out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {website}/sitemap.xml\n")
    kind = "publish" if a.publish else "preview" if a.preview else "draft"
    print(f"built {len(pages)} pages into {out} ({kind})")
    if all_missing:
        print("unfilled:", ", ".join(sorted(all_missing)))


if __name__ == "__main__":
    main()
