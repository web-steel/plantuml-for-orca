# Reserving a book

- [Reservation](#reservation)
- [Picking up the book](#picking-up-the-book)

## Reservation

```plantuml
@startuml
actor Reader
Reader -> Library: Reserve book
Library --> Reader: Reservation confirmed
@enduml
```

## Picking up the book

The library checks the reservation before handing over the book.

~~~puml
start
:Read reservation;
if (Book ready?) then (yes)
  :Check out book;
else (no)
  :Notify reader;
endif
stop
~~~

| Status | Next step |
| --- | --- |
| Ready | Visit the circulation desk |
| Pending | Wait for a notification |
