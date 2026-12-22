# Book reservations

A reader can reserve a book for 48 hours. The library sends a pickup code once the copy is on hold.

```plantuml
@startuml
hide footbox
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 28
skinparam ArrowColor #435673
skinparam ParticipantBorderColor #637CA0
skinparam ParticipantFontColor #20334F
skinparam LifeLineBorderColor #94A3B8
participant Reader #DBEAFE
participant "Library portal" as Portal #EDE9FE
participant Catalog #CCFBF1
participant Notifications as Mail #FEF3C7

Reader -> Portal: Reserve a book
Portal -> Catalog: Hold the last copy
Catalog --> Portal: Confirm hold
Portal -> Mail: Schedule pickup reminder
Mail --> Reader: Send pickup code and expiry time
@enduml
```

## Pickup checklist

- [x] Set aside the reserved copy
- [ ] Verify the pickup code
- [ ] Record the due date
