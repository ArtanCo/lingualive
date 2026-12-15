"""Install available Argos fa<->en packages from the public package index.
Run inside the speech container: python -m app.install_argos
This prints package metadata; verify each package license before production use.
"""
import argostranslate.package

argostranslate.package.update_package_index()
packages = argostranslate.package.get_available_packages()
required = {("fa", "en"), ("en", "fa")}
found = set()
for package in packages:
    pair = (package.from_code, package.to_code)
    if pair in required:
        print(f"Found {pair[0]}->{pair[1]}: {package}")
        path = package.download()
        argostranslate.package.install_from_path(path)
        found.add(pair)
missing = required - found
if missing:
    pairs = ", ".join(f"{a}->{b}" for a, b in sorted(missing))
    raise SystemExit(
        "No package found for: " + pairs +
        ". Choose another license-cleared open translation model and implement its adapter; "
        "do not silently substitute a commercial API."
    )
print("Installed both Persian-English directions. Archive the exact package license metadata.")
