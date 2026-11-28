"""Build the FINAL paper (paper/PAPER.html -> paper/PAPER.pdf).

The final paper is the candidate paper (paper_candidate.py: base paper from paper_build.py plus the State of
Passkeys linkage) with the final title, the corrected author roll number, the repository link and the
updated Data and Code Availability text. Every anchor is asserted, so a change upstream that breaks an
edit fails loudly instead of silently producing a different paper.

    python src/paper_final.py        (run_all.py calls this after the pipeline)

The PDF is rendered with Microsoft Edge if present, else with Chromium through Playwright.
"""
from __future__ import annotations

import paper_build as P
import paper_candidate as C
from paper_candidate import must_replace

TITLE = "Why Passkey UX Varies Across Websites, and How FIDO Guidance Can Fix It"
OLD_H1 = ("Passkeys in the Wild, Revisited: Reproducing, Correcting, and Explaining Variation in Passkey User "
          "Experience Across 111 Websites")
OLD_TITLE = "Passkeys in the Wild, Revisited"
REPO = "https://github.com/devsinghshekhawat11/Major-project"

OLD_AVAIL = ("<p class='noind'>The original data and code are available from [2]. Our pipeline, the frozen baseline, "
             "regression tests and all generated tables are in the project repository. A single entry point "
             "regenerates every number in this paper. The protocol-level data are available from [20]; the linkage "
             "analysis and its report are in <code>experiments/new-datasets</code>.</p>")
NEW_AVAIL = ("<p class='noind' style='text-align:left'>The original data and code are available from [2]. Our "
             "pipeline, the frozen baseline, regression tests and all generated tables are in the project "
             "codebase, where a single entry point regenerates every number in this paper. The protocol-level "
             "data are available from [20]. This paper, its source, the presentation slides, the linkage analysis "
             "and its report (<code>experiments/new-datasets</code>) and the reproduction logs are available at "
             f"<a href='{REPO}'>{REPO}</a>.</p>")
REPO_LINE = ("<p class='noind' style='margin-top:8pt;font-size:8.5pt;text-align:left'>"
             f"<b>Project repository:</b> <a href='{REPO}'>github.com/devsinghshekhawat11/Major-project</a></p>\n")


def final_html(h: str) -> str:
    h = must_replace(h, f"<h1>{OLD_H1}</h1>", f"<h1>{TITLE}</h1>")
    h = must_replace(h, f"<title>{OLD_TITLE}</title>", f"<title>{TITLE}</title>")
    h = must_replace(h, "Roll No. 2310110069", "Roll No. 2310110062")  # Arnav Goel (confirmed 2026-11-28)
    h = must_replace(h, "<style>", "<style>\na, a:visited { color: inherit; text-decoration: none; }")
    h = must_replace(h, OLD_AVAIL, NEW_AVAIL)
    # repository line after the reference list (last two closing divs are references column and .cols)
    i = h.rindex("</div>\n</div>")
    h = h[:i] + "</div>\n" + REPO_LINE + "</div>" + h[i + len("</div>\n</div>"):]
    return h


def main():
    P.OUT.mkdir(exist_ok=True)
    h = final_html(C.candidate_html(P.build_html(P.gather())))
    path = P.OUT / "PAPER.html"
    path.write_text(h, encoding="utf-8")
    ok = P.to_pdf(path, P.OUT / "PAPER.pdf")
    print(f"paper_final done (pdf={'yes' if ok else 'no'})")


if __name__ == "__main__":
    main()
