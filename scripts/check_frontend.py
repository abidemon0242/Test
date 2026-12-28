#!/usr/bin/env python3
"""Extract and sanity-check inline application JavaScript from index.html."""
from __future__ import annotations

import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path


REQUIRED_IDS = {
    "sourceSymbolsToExtract",
    "sourceTargetModule",
    "extractSourceComponents",
    "downloadSourceAdaptation",
    "sourceAdaptationStatus",
    "sourceAdaptationCode",
    "sourceAdaptationHistory",
    "runReadiness",
    "readinessStatus",
    "readinessResults",
}


class FrontendParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: list[str] = []
        self.scripts: list[str] = []
        self._capture_script = False
        self._current_script: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        attributes = dict(attrs)
        element_id = attributes.get("id")
        if element_id:
            self.ids.append(element_id)
        if tag.lower() == "script":
            self._capture_script = "src" not in attributes
            self._current_script = []

    def handle_data(self, data: str) -> None:
        if self._capture_script:
            self._current_script.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "script" and self._capture_script:
            self.scripts.append("".join(self._current_script))
            self._current_script = []
            self._capture_script = False


def main() -> int:
    if len(sys.argv) != 3:
        print("usage: check_frontend.py INPUT_HTML OUTPUT_JS", file=sys.stderr)
        return 2
    source = Path(sys.argv[1]).read_text(encoding="utf-8")
    parser = FrontendParser()
    parser.feed(source)
    parser.close()

    duplicate_ids = sorted(
        item for item, count in Counter(parser.ids).items() if count > 1
    )
    if duplicate_ids:
        print("Duplicate HTML ids: " + ", ".join(duplicate_ids), file=sys.stderr)
        return 1

    missing = sorted(REQUIRED_IDS - set(parser.ids))
    if missing:
        print("Missing source-adaptation controls: " + ", ".join(missing), file=sys.stderr)
        return 1

    if not parser.scripts or not any(script.strip() for script in parser.scripts):
        print("No inline application JavaScript was found.", file=sys.stderr)
        return 1

    application_js = "\\n".join(parser.scripts)
    required_session_recovery = (
        "if(response.status === 401)",
        "Your secure session expired or was reset after a backend restart.",
        "horizonWorkspaceOpened=false;",
    )
    missing_session_recovery = [
        marker for marker in required_session_recovery if marker not in application_js
    ]
    if missing_session_recovery:
        print(
            "Missing browser session-recovery behavior: "
            + ", ".join(missing_session_recovery),
            file=sys.stderr,
        )
        return 1

    required_online_readiness = (
        "const HORIZON_TRANSIENT_STATUSES = new Set([502, 503, 504, 520, 522, 524]);",
        "async function waitForHorizonBackend(",
        "const retryable=method === 'GET';",
        "await waitForHorizonBackend({",
        "async function runLiveReadinessCheck(){",
        "$('runReadiness').addEventListener('click',runLiveReadinessCheck);",
        "This is not evidence of an incorrect password.",
        "Your password remains in the field",
        "if(error.status===401)",
        "error.status=response.status;",

    )
    missing_online_readiness = [
        marker for marker in required_online_readiness if marker not in application_js
    ]
    if missing_online_readiness:
        print(
            "Missing online-test readiness behavior: "
            + ", ".join(missing_online_readiness),
            file=sys.stderr,
        )
        return 1

    output = Path(sys.argv[2])
    output.write_text("\n;\n".join(parser.scripts), encoding="utf-8")
    print(
        f"HTML check passed: {len(parser.ids)} unique IDs, "
        f"{len(parser.scripts)} inline script(s), all adaptation controls present."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
