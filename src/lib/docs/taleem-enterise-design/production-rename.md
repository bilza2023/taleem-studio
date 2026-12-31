``` mermaid
flowchart TD
    D[DeckSyllabus identity] --> DV
    DV@{ shape: st-rect, label: "Draft DeckVersions" }
    DV --> FC{Freeze permitted?}
    FC -->|Yes| FREEZE[MakeFrozen]
    FC -->|No| DS[Submit for Freeze<br/>Submitted copy locked]
    DS --> DR{Super Review}
    DR -->|Accept| FREEZE
    DR -->|Reject with remarks| DV
    FREEZE --> FD[Frozen DeckVersion]

    DV -.-> PROMOTE[Promote to independent Draft Deck]
    FD -.-> PROMOTE

    FD --> VC{Version production permitted?}
    VC -->|No| WAIT[Wait until Super grants permission]
    WAIT -.-> VC
    VC -->|Yes| NEW[Record audio or AttachAudio<br/>Subject to relevant capabilities]
    NEW --> AV
    AV@{ shape: st-rect, label: "Editable AudioVersions" }
    AV --> COMPLETE{Complete valid audio + timings?}
    COMPLETE -->|No| AV
    COMPLETE -->|Yes| PC{Publish permitted?}
    PC -->|Yes| PUBLISH[Publish<br/>Freeze selected AudioVersion]
    PC -->|No| PS[Submit for Publish<br/>Submitted version locked]
    PS --> PR{Super Review}
    PR -->|Accept| PUBLISH
    PR -->|Reject with remarks| AV

    PUBLISH --> PAIR[Frozen DeckVersion + Frozen AudioVersion]
    PAIR -->|Copy into PublicLibrary| PL[(PublicLibrary)]
    PAIR -.-> BUILD[BuildPublicLibrary]
    BUILD -.-> PL
    PL --> UNP[Unpublish<br/>Unfreeze selected AudioVersion]
    UNP -->|Deck remains frozen| FD
    UNP -.-> ARCH[Archive withdrawn entry<br/>If student history exists]
```    