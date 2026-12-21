# COSMORA Scientific Data Pipeline (Phase D1)

Isolated Python 3.11+ data preparation pipeline for curating, normalizing, validating, and publishing COSMORA's static JSON corpus. Never imported by or called from the React frontend.

## Setup (Windows PowerShell)

```powershell
cd tools\data_pipeline
python -m pip install -r requirements.txt
```

## Commands

```powershell
python -m pipeline.cli audit
python -m pipeline.cli candidates
python -m pipeline.cli fetch --pilot   # optional live network fetch into data/raw/
python -m pipeline.cli normalize
python -m pipeline.cli validate
python -m pipeline.cli report
python -m pipeline.cli build
```

## Tests (Offline)

```powershell
python -m pytest -v
```
