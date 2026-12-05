"""Expose stable docs only after npm publishes the matching versions."""

import io
import json
from pathlib import Path
import re
import subprocess
import tarfile

SITE = Path(__file__).resolve().parent
ROOT = SITE.parent
STABLE = re.compile(r"(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)")
PACKAGE = json.loads((ROOT / "package/package.json").read_text())["name"]


def snapshot(version):
    directory = SITE / "versioned_docs" / f"version-{version}"
    if (directory / "index.md").is_file():
        return

    tag = f"refs/tags/v{version}"
    manifest = subprocess.check_output(
        ["git", "show", f"{tag}:package/package.json"], cwd=ROOT
    )
    if json.loads(manifest)["version"] != version:
        raise ValueError(f"{tag} does not match npm version {version}")

    source = "docs"
    guide = subprocess.run(
        ["git", "cat-file", "-e", f"{tag}:{source}/index.md"], cwd=ROOT
    )
    if guide.returncode:
        source = "website/docs"
    archive = subprocess.check_output(
        ["git", "archive", tag, f"{source}/index.md", f"{source}/images"], cwd=ROOT
    )
    with tarfile.open(fileobj=io.BytesIO(archive)) as docs:
        for member in docs.getmembers():
            if not member.isfile():
                continue
            relative = Path(member.name).relative_to(source)
            destination = directory / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            content = docs.extractfile(member).read()
            if relative == Path("index.md"):
                text = content.decode().replace(
                    f"npm install {PACKAGE}\n", f"npm install {PACKAGE}@{version}\n"
                )
                content = text.replace("/blob/main/", f"/blob/v{version}/").encode()
            destination.write_bytes(content)

    if not (directory / "index.md").is_file():
        raise FileNotFoundError(f"{tag} has no {source}/index.md")

    (SITE / "versioned_sidebars" / f"version-{version}-sidebars.json").write_text("{}\n")


def main():
    registry = json.loads(subprocess.check_output([
        "npm", "view", PACKAGE, "versions", "dist-tags", "--json", "--prefer-online",
        "--registry=https://registry.npmjs.org",
    ]))
    latest = registry["dist-tags"]["latest"]
    versions = [version for version in registry["versions"] if STABLE.fullmatch(version)]
    if latest not in versions:
        raise ValueError(f"npm latest must identify a published stable version, got {latest}")

    versions.remove(latest)
    versions.sort(key=lambda version: tuple(map(int, version.split("."))), reverse=True)
    versions.insert(0, latest)
    for version in versions:
        snapshot(version)

    (SITE / "versions.json").write_text(json.dumps(versions, indent=2) + "\n")
    print(f"Default docs version: {latest}. Published versions: {', '.join(versions)}")


if __name__ == "__main__":
    main()
