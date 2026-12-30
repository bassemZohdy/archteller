# Privacy

ArchTeller collects no data. It has no server, no account, no analytics and no telemetry.

## What it does with your data

- `validate`, `build` and `export` read the spec file you name, and the local CALM files that a spec names (or that a CALM file names by a local path, or that lie beside it and name it), and write local files (an HTML page, SVG files, with `export --spec` a copy of the spec). From a CALM file the page gets the names, types and descriptions of its parts, connections and flows, the port and protocol of interfaces, the names and descriptions of controls, the addresses of decision records and requirements, and six documented metadata keys; from the decorators a spec lists, the status, times and notes of a deployment and the results of a control check. Hosts are left out unless the spec asks for them, and fields that look like a secret always. The build lists what it put on the page. An address in a CALM file is never opened by the build; a decision record is a link that only opens when the reader clicks it. `init` writes a starter spec, `fmt` rewrites the spec you name, and `diff` and `types` only print. None of them makes a network request.
- `validate --root DIR` checks whether the files named in the spec's `source` fields exist under `DIR`. It does not read them.
- The HTML file it writes is self-contained. It loads nothing from the network and sends nothing.
- `verify` and `export --png` open your own build in a headless Chrome on your machine, through Python and Playwright. They do not send the page anywhere.
- Nothing is stored beyond the files you ask it to write.

## What touches the network

Only the package manager, and only when you install the package or first run it through `npx`: `npx` or `npm` downloads `archteller` and its one dependency, `elkjs`, from the npm registry. That download is governed by npm's own privacy terms. The Claude plugin runs the ArchTeller you installed and downloads nothing.

## Personal data

The plugin does not look for, read or keep personal data. It reads only the spec and the code or documents you point it at, to describe an architecture. What those files contain is up to you.

## Contact

Questions or concerns: open an issue at https://github.com/bassemZohdy/archteller/issues
