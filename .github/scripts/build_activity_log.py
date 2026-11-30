"""Build ACTIVITY_LOG.md from this repository's full git history.

Run from the repository root:  python .github/scripts/build_activity_log.py
"""
import subprocess
from collections import OrderedDict
from datetime import datetime, timezone, timedelta

REPO_URL = "https://github.com/azridalimi/azridalimi.github.io"
MYT = timezone(timedelta(hours=8))  # Malaysia time


def categorize(msg: str) -> str:
    m = msg.lower()
    if "upload" in m or "image" in m or "avatar" in m or "logo" in m:
        return "🖼️ Assets"
    if "css" in m or "style" in m or "theme" in m or "color" in m:
        return "🎨 Styling"
    if "readme" in m or "log" in m:
        return "📝 Docs"
    if "fix" in m:
        return "🐛 Fix"
    if "delete" in m or "remove" in m:
        return "🗑️ Cleanup"
    return "🧱 Content / Layout"


def main() -> None:
    raw = subprocess.run(
        ["git", "log", "--reverse", "--pretty=%H|%ct|%s"],
        capture_output=True, text=True, check=True,
    ).stdout.strip().splitlines()

    commits = []
    for line in raw:
        sha, ts, subject = line.split("|", 2)
        if subject.startswith("📝 Update activity log"):
            continue
        dt = datetime.fromtimestamp(int(ts), MYT)
        commits.append((sha, dt, subject))

    by_day: "OrderedDict[str, list]" = OrderedDict()
    for c in commits:
        by_day.setdefault(c[1].strftime("%Y-%m-%d"), []).append(c)

    first, last = commits[0][1], commits[-1][1]
    out = [
        "# 📒 e-Portfolio Activity Log",
        "",
        "Every change made to my e-Portfolio ([azridalimi.github.io](https://azridalimi.github.io/)), "
        "from the first commit to the latest. This file updates itself automatically on every push.",
        "",
        "| | |",
        "|---|---|",
        f"| **Started** | {first:%d %b %Y} |",
        f"| **Last update** | {last:%d %b %Y, %H:%M} (MYT) |",
        f"| **Total commits** | {len(commits)} |",
        f"| **Active days** | {len(by_day)} |",
        "",
        "## 📅 Summary by day",
        "",
        "| Date | Commits | Main work |",
        "|---|---|---|",
    ]
    for day, items in reversed(by_day.items()):
        cats = OrderedDict()
        for _, _, s in items:
            cats[categorize(s)] = cats.get(categorize(s), 0) + 1
        main_work = ", ".join(f"{k} ({v})" for k, v in cats.items())
        d = datetime.strptime(day, "%Y-%m-%d")
        out.append(f"| {d:%a, %d %b %Y} | {len(items)} | {main_work} |")

    out += ["", "## 🕒 Full timeline (newest first)", ""]
    for day, items in reversed(by_day.items()):
        d = datetime.strptime(day, "%Y-%m-%d")
        out += [f"### {d:%A, %d %B %Y}", "", "| Time | Type | Change | Commit |", "|---|---|---|---|"]
        for sha, dt, s in reversed(items):
            s = s.replace("|", "\\|")
            out.append(f"| {dt:%H:%M} | {categorize(s)} | {s} | [`{sha[:7]}`]({REPO_URL}/commit/{sha}) |")
        out.append("")

    with open("ACTIVITY_LOG.md", "w", encoding="utf-8") as f:
        f.write("\n".join(out))


if __name__ == "__main__":
    main()
