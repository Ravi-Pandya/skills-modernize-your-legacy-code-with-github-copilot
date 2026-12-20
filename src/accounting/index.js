const readline = require("node:readline");

const INITIAL_BALANCE_CENTS = 100000;
const MAX_BALANCE_CENTS = 99999999;

let storageBalanceCents = INITIAL_BALANCE_CENTS;

function formatBalance(balanceCents) {
  const dollars = Math.trunc(balanceCents / 100);
  const cents = Math.abs(balanceCents % 100).toString().padStart(2, "0");
  return `${dollars.toString().padStart(6, "0")}.${cents}`;
}

function parseAmount(value) {
  const normalized = String(value).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const [dollarsPart, centsPart = ""] = normalized.split(".");
  const dollars = Number(dollarsPart);
  const cents = Number(centsPart.padEnd(2, "0"));
  if (!Number.isSafeInteger(dollars) || !Number.isSafeInteger(cents)) {
    return null;
  }

  const amountCents = dollars * 100 + cents;
  return Number.isSafeInteger(amountCents) ? amountCents : null;
}

function readBalance() {
  return storageBalanceCents;
}

function writeBalance(balanceCents) {
  if (!Number.isSafeInteger(balanceCents) ||
      balanceCents < 0 ||
      balanceCents > MAX_BALANCE_CENTS) {
    return false;
  }

  storageBalanceCents = balanceCents;
  return true;
}

function viewBalance() {
  console.log(`Current balance: ${formatBalance(readBalance())}`);
}

function creditAccount(amountCents) {
  const currentBalance = readBalance();
  if (currentBalance > MAX_BALANCE_CENTS - amountCents) {
    return {
      success: false,
      balanceCents: currentBalance,
      message: "Credit exceeds the maximum account balance.",
    };
  }

  const newBalance = currentBalance + amountCents;
  writeBalance(newBalance);
  return {
    success: true,
    balanceCents: newBalance,
    message: `Amount credited. New balance: ${formatBalance(newBalance)}`,
  };
}

function debitAccount(amountCents) {
  const currentBalance = readBalance();
  if (currentBalance < amountCents) {
    return {
      success: false,
      balanceCents: currentBalance,
      message: "Insufficient funds for this debit.",
    };
  }

  const newBalance = currentBalance - amountCents;
  writeBalance(newBalance);
  return {
    success: true,
    balanceCents: newBalance,
    message: `Amount debited. New balance: ${formatBalance(newBalance)}`,
  };
}

function resetBalance() {
  storageBalanceCents = INITIAL_BALANCE_CENTS;
}

function displayMenu() {
  console.log("--------------------------------");
  console.log("Account Management System");
  console.log("1. View Balance");
  console.log("2. Credit Account");
  console.log("3. Debit Account");
  console.log("4. Exit");
  console.log("--------------------------------");
}

async function promptForAmount(input, prompt) {
  const value = await ask(input, prompt);
  const amountCents = parseAmount(value);
  if (amountCents === null) {
    console.log("Invalid amount. Enter a non-negative amount with at most two decimal places.");
    return null;
  }
  return amountCents;
}

async function ask(input, prompt) {
  process.stdout.write(prompt);
  return input.take();
}

async function run() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const input = {
    lines: [],
    waiters: [],
    ended: false,
    take() {
      if (this.lines.length > 0) {
        return Promise.resolve(this.lines.shift());
      }
      if (this.ended) {
        return Promise.resolve(null);
      }
      return new Promise((resolve) => {
        this.waiters.push(resolve);
      });
    },
  };

  rl.on("line", (line) => {
    if (input.waiters.length > 0) {
      input.waiters.shift()(line.trim());
    } else {
      input.lines.push(line.trim());
    }
  });
  rl.on("close", () => {
    input.ended = true;
    while (input.waiters.length > 0) {
      input.waiters.shift()(null);
    }
  });

  while (true) {
    displayMenu();
    const choice = await ask(input, "Enter your choice (1-4): ");
    if (choice === null) {
      rl.close();
      return;
    }

    if (choice === "1") {
      viewBalance();
    } else if (choice === "2") {
      const amountCents = await promptForAmount(input, "Enter credit amount: ");
      if (amountCents !== null) {
        const result = creditAccount(amountCents);
        console.log(result.message);
      }
    } else if (choice === "3") {
      const amountCents = await promptForAmount(input, "Enter debit amount: ");
      if (amountCents !== null) {
        const result = debitAccount(amountCents);
        console.log(result.message);
      }
    } else if (choice === "4") {
      console.log("Exiting the program. Goodbye!");
      rl.close();
      return;
    } else {
      console.log("Invalid choice, please select 1-4.");
    }
  }
}

module.exports = {
  MAX_BALANCE_CENTS,
  INITIAL_BALANCE_CENTS,
  creditAccount,
  debitAccount,
  formatBalance,
  parseAmount,
  readBalance,
  resetBalance,
  viewBalance,
  writeBalance,
  run,
};

if (require.main === module) {
  run();
}
