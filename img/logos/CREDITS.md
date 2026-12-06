# Organisation marks

Each file is the organisation's own site icon at 256px, fetched once from
Google's public favicon service (`www.google.com/s2/favicons?domain=...&sz=256`)
and stored here. Nothing is fetched at page load, so the page works offline and
makes no third-party request when Catherine presents it.

These are third-party trademarks, shown to identify the organisation each row
is about. That is nominative use, the same basis on which a newspaper prints a
company's logo beside a story about it. None of them endorses this page.

## What was used, and what was not

**23 of 31 have a mark here.** The file is named for the organisation's `id` in
`data/edges.json`, and `logos.json` is the list the page reads.

**8 do not, and show their initials instead:**

| Organisation | Why |
| :--- | :--- |
| Data61 / CSIRO | `csiro.au` serves a 16px generic globe; no larger icon published |
| Digital Earth Australia | `dea.ga.gov.au`, same, 16px |
| DrivenData | `drivendata.org`, 16px, unreadable at any usable size |
| Climate Engine | `climateengine.com`, 16px generic globe |
| Oxford EO | `oxfordeo.com` now serves a different company (Watermarq). Using its icon would have labelled the wrong organisation |
| Orbica | `orbica.world` has lapsed and now serves an offshore casino page |
| XIA Digital Solutions | no domain found |
| **Syecomp** | `syecomp.com` serves the MFarmPay brand. Syecomp and mFarmPay Inc. are related but the relationship is not documented publicly, and this is the one row the whole page turns on, so it is not getting an unverified mark |

The fallback is the organisation's initials in a neutral tile, so a row with no
published mark reads as "none published" and never as a broken image.

Clearbit's logo API, the usual source for this, was shut down and now returns
nothing.
