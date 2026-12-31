``` mermaid
flowchart TD
    SUPER([Super])
    TEACHER([Teacher])
    SUPER --> UI
    TEACHER --> UI

    subgraph FRONT[Shared Capability Based UI]
        UI[Resource pages and Actions]
        RULES[CASL rules received for current user]
        RULES -->|Show authorized Actions| UI
    end

    UI -->|Action request + token| AUTH[Authentication<br/>Identify actor]
    AUTH --> AUTHZ[Authorization with CASL<br/>Check current capability and scope]
    PERM[(Teacher Course capabilities)] --> AUTHZ
    AUTHZ -.->|Safe rules on workspace load or refresh| RULES
    AUTHZ -->|Denied| DENY[Reject request]
    AUTHZ -->|Allowed| ACT

    subgraph ACT[Independent Business Actions]
        direction LR
        F[MakeFrozen] ~~~ PR[Promote] ~~~ AT[AttachAudio] ~~~ P[Publish] ~~~ U[Unpublish]
    end

    ACT -->|Validate business invariants and execute| DB[(Database and Files)]
    ACT -.-> EV[(Events)]
```    