# Legacy COBOL Student Accounting System

This directory documents the COBOL application in `src/cobol/`. The application is a
console-based accounting system for a student account. It provides a menu for
viewing the current balance and for adding or subtracting amounts.

## COBOL file reference

| File | Purpose | Key functions |
| --- | --- | --- |
| [`main.cob`](../src/cobol/main.cob) | Entry point and user interface for the account management application. | Displays the menu, accepts menu choices, calls `Operations` for account actions, handles invalid choices, and continues until the user exits. |
| [`operations.cob`](../src/cobol/operations.cob) | Implements the account operations selected by the menu. | Reads the stored balance, credits the account, debits the account, and checks whether a debit has sufficient funds. |
| [`data.cob`](../src/cobol/data.cob) | Provides the application's in-memory balance storage and read/write access. | Handles `READ` requests by copying `STORAGE-BALANCE` to the caller and `WRITE` requests by updating `STORAGE-BALANCE`. |

## Program flow

1. `main.cob` starts `MainProgram` and repeatedly displays the account menu.
2. Menu choice `1` calls `Operations` with `TOTAL ` to display the balance.
3. Menu choice `2` calls `Operations` with `CREDIT` to prompt for an amount and
   add it to the account.
4. Menu choice `3` calls `Operations` with `DEBIT ` to prompt for an amount and
   subtract it when sufficient funds are available.
5. Menu choice `4` sets the continuation flag to `NO` and exits the program.

`Operations` reads and writes the balance through `DataProgram` using the
`READ` and `WRITE` operation types.

## Student account business rules

- The initial account balance is `1000.00`.
- The balance and each entered amount use `PIC 9(6)V99`, providing six digits
  before the decimal and two digits after it.
- Viewing the account shows the current stored balance.
- A credit increases the balance by the entered amount.
- A debit is allowed only when the current balance is greater than or equal to
  the debit amount.
- If the debit amount exceeds the available balance, the account is unchanged
  and the application displays `Insufficient funds for this debit.`
- No negative-balance state is permitted by the debit operation.
- Invalid menu choices are rejected and the menu is displayed again.
- The account data is stored in memory while the program is running; it is not
  written to a persistent database or file.

## Implementation constraints

- Menu input is numeric and accepts choices `1` through `4`.
- Operation names passed between programs include fixed-width values such as
  `TOTAL `, `CREDIT`, `DEBIT `, `READ`, and `WRITE`.
- The COBOL code does not store a student ID or other student identification
  data. It represents a single generic account instance.

## Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant Main as MainProgram
    participant Operations
    participant Data as DataProgram

    loop Until Exit
        Main->>User: Display account menu
        User->>Main: Enter menu choice

        alt View Balance
            Main->>Operations: CALL Operations("TOTAL ")
            Operations->>Data: CALL DataProgram("READ", balance)
            Data-->>Operations: Return stored balance
            Operations->>User: Display current balance
        else Credit Account
            Main->>Operations: CALL Operations("CREDIT")
            Operations->>User: Prompt for credit amount
            User->>Operations: Enter credit amount
            Operations->>Data: CALL DataProgram("READ", balance)
            Data-->>Operations: Return stored balance
            Operations->>Operations: Add amount to balance
            Operations->>Data: CALL DataProgram("WRITE", balance)
            Data-->>Operations: Store updated balance
            Operations->>User: Display new balance
        else Debit Account
            Main->>Operations: CALL Operations("DEBIT ")
            Operations->>User: Prompt for debit amount
            User->>Operations: Enter debit amount
            Operations->>Data: CALL DataProgram("READ", balance)
            Data-->>Operations: Return stored balance
            alt Sufficient Funds
                Operations->>Operations: Subtract amount from balance
                Operations->>Data: CALL DataProgram("WRITE", balance)
                Data-->>Operations: Store updated balance
                Operations->>User: Display new balance
            else Insufficient Funds
                Operations->>User: Display insufficient funds message
            end
        else Exit
            Main->>Main: Set CONTINUE-FLAG to "NO"
        else Invalid Choice
            Main->>User: Display invalid choice message
        end
    end

    Main->>User: Display goodbye message
```
