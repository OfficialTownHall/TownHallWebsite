# Downloads

## TownHall Starter Template

`support.html` links to `townhall-starter-template.zip` in this folder.
That ZIP is a small deploy artifact (13 text files, about 8 KB) and is
included in the website/deploy ZIP packages, so the download works on
the live site.

The ZIP itself is not in the GitHub repository: the connector used to
push this site is text-only and cannot push binary files, and there is
no decode workflow in this repository to materialise it from a staged
`.b64` file. So that a fresh clone still has the complete starter, its
exact contents are committed as text in
`townhall-starter-template/` beside this file. To rebuild the download
from a clone, zip the *contents* of that folder (not the folder
itself) as `townhall-starter-template.zip` in this folder:

    cd assets/downloads/townhall-starter-template
    zip -r ../townhall-starter-template.zip .

Keep the folder and the ZIP in step: edit the folder, rebuild the ZIP,
and the Support page download stays the same file users get today.
