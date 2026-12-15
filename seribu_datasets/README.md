# Kepulauan Seribu dataset acquisition kit

**Status:** Direct network downloads from the ChatGPT runtime failed (DNS / file transfer). This package is a downloader and source registry, not a complete downloaded dataset collection. `reference/islands_simplified.geojson` is an extracted coarse geographic reference from publicly visible TopoJSON source, not an official or complete coastline. `aoi.geojson` is an analyst-defined extraction box, not an administrative boundary.

## Run on Windows
Extract the ZIP and double-click `START_WINDOWS.bat` (Python 3 installed, Internet required), or run:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe download_datasets.py --only osm big_coastline batnas obis
.\.venv\Scripts\python.exe download_datasets.py
```

The script was syntax checked, not live integration tested. Endpoint availability and coverage are not guaranteed. `download_manifest.json` records successes, failures, sizes and SHA256 hashes. Failed tasks can be rerun with `--only`. OSM and DEM tiles already present are reused; delete them to refresh. Do not mistake an empty GeoJSON for coverage. OSM results are raw Overpass JSON, not ready-to-render GeoJSON; polygon assembly and clipping are downstream steps. DKI road layer's published extent is mainland-focused, so may not include islands. DEMNAS is downloaded in source-resolution tiles (potentially hundreds of MB uncompressed), BATNAS uses service pixel spacing (~154 m; this endpoint differs from other BATNAS releases). GEBCO automated subset is explicitly the 2020 release, not 2026. Sentinel task downloads a first-page scene catalog only, not imagery. Coral WFS is best effort for modest subsets; use Atlas AOI export for larger downloads. OBIS observations are not fish population counts.

## Manual sources
See `sources.csv`. In SIPULAU filter DKI Jakarta / Kepulauan Seribu and accept source terms yourself. For Allen Coral Atlas use the provided AOI and export habitat/geomorphic/bathymetry layers (coverage varies). For GEBCO choose the 2026 release and enter the same bounding box. Copernicus Marine: select surface currents and waves, spatial subset, then choose date range and download NetCDF. Sentinel-2: choose cloud-free scenes and download RGB/NIR assets (catalog lists asset URLs). DKI and BIG raw feature queries return intersecting geometries, not necessarily clipped. For BPS and local studies, obtain the publication/data tables manually. Check all provider terms and attribution before distributing data; never use these bathymetry products for navigation or diving safety.

AOI (W,S,E,N): `106.35,-6.10,106.95,-5.15`; EPSG:4326. For rendering convert to EPSG:32748 and harmonize vertical datums before merging DEM/bathymetry. This broad bounding box includes adjacent mainland; refine using official boundaries.
