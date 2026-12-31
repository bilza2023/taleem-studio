```mermaid
flowchart TD
    C[Course] -->|1:N| G[Group]
    G -->|Contains Deck identities| PROD

    subgraph PROD[Production Resources]
        direction LR
        D[DeckSyllabus] -->|1:N| DV
        DV -->|Frozen copy only - 1:N| AV
        AF[(Physical Audio Files)] -->|Shared 1:N| AV

        DV@{ shape: st-rect, label: "DeckVersions" }
        AV@{ shape: st-rect, label: "AudioVersions<br/>Audio + Timings" }
    end

    PROD -.-> F[Freeze one DeckVersion]
    PROD -.-> PR[Promote as Independent Deck]
    PROD -.-> AT[Attach Existing Audio]

    PROD --> PUB[Publish Frozen Deck + AudioVersion]
    PUB --> PL[(PublicLibrary)]
    PL --> S([Student])
```