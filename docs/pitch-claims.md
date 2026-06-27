# GenBuilders Pitch Claims

Use this file before demos so spoken claims match real system state.

## Safe Claims

- GenBuilders dynamically extracts a learning brief with Fanar when configured,
  and falls back to deterministic extraction when Fanar is unavailable.
- Hardware facts remain grounded in verified local blueprints and deterministic
  component registries.
- The app dynamically ranks verified builds, validates safety/time/budget/
  materials, and produces an auditable Build Pack.
- The generated engineering spec includes a deterministic circuit graph, pin
  map, code, BOM, and Wokwi artifact data.
- Arduino CLI compilation is supported through `/api/compile`, but a green
  compile claim is valid only after `arduino-cli compile` returns success.
- Wokwi artifacts are generated as `diagram.json` and `sketch.ino`. A simulation
  pass is valid only after Wokwi CLI runs successfully.
- Qatar parts sourcing is supported through configured search providers. A live
  price claim is valid only when an explicit QAR/QR price is returned.

## Claims To Avoid

- Do not say generated code compiled unless the Code tab shows a successful
  Arduino CLI result.
- Do not say Wokwi simulation passed unless the Simulation area reports
  `Simulation passed`.
- Do not say prices are live unless the Materials tab shows `Live Qatar price`
  offers and a live total.
- Do not imply stock availability unless the offer explicitly says available or
  in stock.
- Do not claim arbitrary electronics generation. The app supports verified,
  low-voltage classroom builds only.

## Demo Checklist

- Run `npm run smoke:tools`.
- If Arduino CLI is installed, click `Verify Arduino Code`.
- Click `Download Wokwi Project` to create artifacts.
- Click `Run Simulation` only when Wokwi CLI and token are present.
- Run `Search Qatar Prices` only when `SEARCH_PROVIDER` and `SEARCH_API_KEY` are
  configured.
- Keep fallback/provenance badges visible for judges.
