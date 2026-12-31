``` mermaid
flowchart TD
    C[Course] -->|1:N| G[Group]
    G -->|Deck identities| DECK
    G -->|Direct content identities| DIRECT

    subgraph DECK[Deck Production]
        direction LR
        D[DeckSyllabus] -->|1:N| DV
        DV -->|Only frozen copy - 1:N| AV
        AF[(Physical Audio Files)] -->|Shared 1:N| AV

        DV@{ shape: st-rect, label: "DeckVersions" }
        AV@{ shape: st-rect, label: "AudioVersions<br/>Audio reference + Timings" }
    end

    subgraph DIRECT[Direct Content]
        direction LR
        M[MCQSyllabus] ~~~ A[ArticleSyllabus]
    end

    DECK -->|Selected frozen pair| PL[(PublicLibrary)]
    DIRECT -->|Publish content| PL
    PL -->|Available products| S([Student])
    PL --- H[Student History<br/>Questions, Feedback, Progress]
```    