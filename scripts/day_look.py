"""Gives every inner page the home page's "A day at home" look: header, footer, lettering, and a room with its hour.

Run from the repo root: python3 scripts/day_look.py
Safe to run again: pages that already have the look are skipped, and new blog posts get it automatically
(see .github/workflows/product-carousel.yml). Article text, product links, search tags and page addresses stay as they are.
The header, footer and room photos are copied from index.html. Styles: assets/day/day.css and day-pages.css. Script: day-pages.js.

To change the room on a page, edit PAGES below. A blog post opens with its own photo when it has one.
"""
import html
import pathlib
import re

V = "1"
MARK = "day-pages.css"
PAGES = {
    "living-room": "living", "furniture": "living", "wall-art": "living", "personalized-gifts": "living", "lighting": "living",
    "bedroom": "bedroom", "dining-room": "kitchen", "home-office": "office", "basement": "basement", "utility-spaces": "basement",
    "home-projects": "garden", "home-wellness": "wellness", "about": "kitchen", "contact": "office", "faq": "living",
    "author/shaheen-arif": "office", "blog": "living", "fr": "living",
}
# blog posts: the first word group found in the address picks the room
TOPICS = ((r"dehumidif|basement|crawl|water-damage|musty|mold|furnace|merv|filter", "basement"), (r"office|desk|eye-strain", "office"),
          (r"bedroom|sleep|blanket|pillow|mattress", "bedroom"), (r"massage|wellness|recovery|plunge|sauna|toilet|bath", "wellness"),
          (r"kitchen|knife|knives|coffee|dining|dinnerware", "kitchen"), (r"garden|outdoor|mower|gazebo|pergola|patio", "garden"))
home = pathlib.Path("index.html").read_text(encoding="utf-8")
HEADER = re.search(r'<header class="top">.*?</header>', home, re.S).group(0)
HEADER = re.sub(r'<button type="button" class="find".*?(<svg.*?</svg><span>Search</span>)</button>', r'<a class="find" href="/#search" aria-label="Search products">\1</a>', HEADER, flags=re.S)
FOOTER = re.search(r"<footer>.*?</footer>", home, re.S).group(0)
DIAL = re.search(r'<svg viewBox="0 0 100 100".*?</svg>', home, re.S).group(0)
HOURS = re.search(r'<ul id="hours" hidden>(.*?)</ul>', home, re.S).group(1).replace('href="#', 'href="/#')
ROOMS = {}
for m in re.finditer(r'<section class="room r-(\w+)".*?data-h="(\d+)" data-name="([^"]+)".*?<div class="scene">(<img.*?>)', home, re.S):
    ROOMS[m[1]] = (int(m[2]), m[3], re.sub(r' loading="\w+"', "", m[4]).replace("<img", '<img fetchpriority="high"', 1))
NEWS = ('<section class="news" aria-labelledby="n-h"><h2 id="n-h">New finds by email</h2><p>Room ideas and new products. '
        'Unsubscribe whenever you like.</p><div class="signup"></div></section>')


def room_for(slug):
    if slug in PAGES:
        return PAGES[slug]
    if slug.startswith("blog/"):
        return next((r for words, r in TOPICS if re.search(words, slug)), "living")
    return None


def clock(room):
    h, name, _ = ROOMS[room]
    dial = DIAL.replace('class="hh"', 'class="hh" style="transform:rotate(%ddeg)"' % (h % 12 * 30))
    label = "%d %s" % (h % 12 or 12, "am" if h < 12 else "pm")
    return ('<details class="clock%s"><summary aria-label="Go to a room on the home page"><span>%s, %s</span>%s</summary><ul>%s</ul></details>'
            % (" night" if h >= 19 else "", label, name.lower(), dial, HOURS))


def take(pattern, s):
    m = re.search(pattern, s, re.S)
    return (m.group(0), s.replace(m.group(0), "", 1)) if m else ("", s)


def restyle(s, slug):
    i = s.index("<body")
    head, body = s[:i], s[i:]
    up = "/" if slug == "404" else "../" * (slug.count("/") + (0 if slug.startswith("blog/") else 1))
    french = slug == "fr"
    head = re.sub(r"\s*<style\b.*?</style>", "", head, flags=re.S)
    head = re.sub(r'<meta[^>]*name="theme-color"[^>]*>', "", head)
    head = head.replace("</head>", '<meta name="theme-color" content="#101830"><link rel="preconnect" href="https://images.unsplash.com">'
                        '<link rel="preload" href="%sassets/fonts/hepta-slab-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>'
                        '<link rel="stylesheet" href="%sassets/day/day.css?v=2"><link rel="stylesheet" href="%sassets/day/%s?v=%s"></head>' % (up, up, up, MARK, V), 1)
    data = "".join(re.findall(r'<script type="application/ld\+json">.*?</script>', body, re.S))
    m = re.search(r"<main\b[^>]*>(.*)</main>", body, re.S)
    main, after = m.group(1), body[m.end():]
    header, footer = HEADER.replace('src="favicon.svg"', 'src="%sfavicon.svg"' % up), FOOTER.replace('src="favicon.svg"', 'src="%sfavicon.svg"' % up)
    if french:
        links = re.search(r'<nav[^>]*id="nav"[^>]*>(.*?)</nav>', body, re.S).group(1)
        header = re.sub(r'(<nav class="nav"[^>]*>).*?</nav>.*?<details class="menu">.*?</details>',
                        lambda x: x.group(1) + links + '</nav><details class="menu"><summary>Menu</summary><div>' + links + "</div></details>", header, flags=re.S)
        header = re.sub(r'<a class="find".*?</a>', "", header, flags=re.S)
        footer = re.search(r"<footer\b.*?</footer>", body, re.S).group(0)
    # the product row goes under the page
    widget, main = take(r'<script async src="https://chambelli\.getservices\.ai/widget\.js"[^>]*></script>', main)
    if not widget:
        widget, after = take(r'<script async src="https://chambelli\.getservices\.ai/widget\.js"[^>]*></script>', after)
    # anything a page brings after its main part, other than the old footer and scripts, is kept
    after = re.sub(r"<footer\b.*?</footer>|<script\b.*?</script>|<style\b.*?</style>|</body>.*", "", after, flags=re.S)
    after = re.sub(r'<div class="gs-powered-by".*?</a></div>', "", after, flags=re.S)
    after = re.sub(r"<!--.*?-->|<div class=\"chambelli-store\"[^>]*>\s*</div>", "", after, flags=re.S).strip()
    main = re.sub(r"<script\b.*?</script>|<style\b.*?</style>", "", main, flags=re.S)
    main = re.sub(r'<p class="fs-back-row[^"]*">.*?</p>', "", main, flags=re.S)
    main = re.sub(r'<(p|span) class="(?:gsr-)?eyebrow">.*?</\1>', "", main, flags=re.S)
    main = re.sub(r'^\s*<p><a href="https://homewellnessdeals\.com/">HomeWellnessDeals</a></p>', "", main)
    main = re.sub(r'<section class="newsletter">.*?</section>|<div class="skip"[^>]*id="search-status"[^>]*></div>|<div[^>]*id="search-status"[^>]*></div>', "", main, flags=re.S)
    main = main.replace(">↗</a>", ">View</a>").replace("← More guides", "More guides")
    main = re.sub(r"\s*(?:→|&rarr;)</(a|i)>", r"</\1>", main)
    main = re.sub(r'(class="(?:cm-picks|aff-note|pick-desc|pick-cta)") style="[^"]*"', r"\1", main)
    main = re.sub(r"(<table\b.*?</table>)", r'<div class="scroll" tabindex="0" role="region" aria-label="Table, scroll sideways">\1</div>', main, flags=re.S)
    room = room_for(slug)
    crumbs = title = lead = photo = ""
    if slug != "uae":  # that page opens with its own candle photo
        crumbs, main = take(r'<nav[^>]*class="(?:crumbs|breadcrumb)"[^>]*>.*?</nav>', main)
        title, main = take(r"<h1\b.*?</h1>", main)
        lead, main = take(r'<p class="(?:lead|lede)">.*?</p>', main)
    if room:
        photo = ROOMS[room][2]
        fig = re.search(r'<figure class="(?:hero-image|xg-fig)[^"]*">(.*?)</figure>', main, re.S)
        if slug.startswith("blog/") and fig:
            own = re.search(r"<img[^>]*>", fig.group(1))
            if own and re.search(r'src="https://(?:images\.unsplash\.com|homewellnessdeals\.com/images)/', own.group(0)):
                photo = re.sub(r' style="[^"]*"', "", own.group(0)).replace('src="https://homewellnessdeals.com/images/', 'src="%simages/' % up)
                main = main.replace(fig.group(0), "", 1)
            elif "<svg" in fig.group(1):  # a drawn title card; the room photo takes its place
                main = main.replace(fig.group(0), "", 1)
    top = '<div class="scene">%s<div class="say">%s%s%s</div>%s</div>' % (photo, crumbs, title, lead, clock(room) if room and not french else "")
    kind = ("photo" if room else "plain") + (" uae" if slug == "uae" else "") + (" post" if slug.startswith("blog/") else "")
    end = '<div class="after">%s%s%s</div>' % (after, "" if french or slug in ("404", "uae") else NEWS, '<div class="chamb">%s</div>' % widget if widget else "")
    skip = "Aller au contenu" if french else "Skip to content"
    return (head + '<body class="in %s r-%s"><a class="skip" href="#main">%s</a>%s<main id="main">%s<div class="sheet">%s</div></main>%s%s%s'
            % (kind, room or "none", skip, header, top, main.strip(), end, footer, data)
            + '<script src="%sassets/day/day-pages.js?v=%s" defer></script><script src="%sassets/day/signup.js?v=1" defer></script></body></html>\n' % (up, V, up))


if __name__ == "__main__":
    n = 0
    for p in sorted(pathlib.Path(".").rglob("*.html")):
        slug = re.sub(r"/index$", "", p.as_posix()[:-5])
        if any(x.startswith(".") or x == "node_modules" for x in p.parts) or slug == "index" or slug.startswith("litones"):
            continue
        s = p.read_text(encoding="utf-8")
        if MARK in s or "<main" not in s or "<body" not in s or 'http-equiv="refresh"' in s:
            continue
        p.write_text(restyle(s, slug), encoding="utf-8")
        n += 1
    print("pages given the look:", n)
