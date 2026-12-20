const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const accounting = require("../index.js");

test.beforeEach(() => {
  accounting.resetBalance();
});

test("TC-001: application starts and displays the account menu", () => {
  const appPath = path.resolve(__dirname, "../index.js");
  const result = spawnSync(process.execPath, [appPath], {
    input: "4\n",
    encoding: "utf8",
  });

  assert.equal(result.status, 0);
  assert.match(result.stdout, /Account Management System/);
  assert.match(result.stdout, /1\. View Balance/);
  assert.match(result.stdout, /2\. Credit Account/);
  assert.match(result.stdout, /3\. Debit Account/);
  assert.match(result.stdout, /4\. Exit/);
});

test("TC-002: view the initial student account balance", () => {
  assert.equal(accounting.readBalance(), accounting.INITIAL_BALANCE_CENTS);
  assert.equal(accounting.formatBalance(accounting.readBalance()), "001000.00");
});

test("TC-003: credit the account with a valid amount", () => {
  const result = accounting.creditAccount(accounting.parseAmount("250.50"));

  assert.equal(result.success, true);
  assert.equal(accounting.readBalance(), 125050);
  assert.equal(accounting.formatBalance(accounting.readBalance()), "001250.50");
  assert.equal(result.message, "Amount credited. New balance: 001250.50");
});

test("TC-004: credit the account with zero", () => {
  const result = accounting.creditAccount(accounting.parseAmount("0"));

  assert.equal(result.success, true);
  assert.equal(accounting.readBalance(), accounting.INITIAL_BALANCE_CENTS);
  assert.equal(accounting.formatBalance(accounting.readBalance()), "001000.00");
});

test("TC-005: debit the account with an amount less than the balance", () => {
  accounting.creditAccount(accounting.parseAmount("250.50"));
  const result = accounting.debitAccount(accounting.parseAmount("100.25"));

  assert.equal(result.success, true);
  assert.equal(accounting.readBalance(), 115025);
  assert.equal(accounting.formatBalance(accounting.readBalance()), "001150.25");
});

test("TC-006: debit the account by the exact available balance", () => {
  accounting.writeBalance(10000);
  const result = accounting.debitAccount(10000);

  assert.equal(result.success, true);
  assert.equal(accounting.readBalance(), 0);
  assert.equal(accounting.formatBalance(accounting.readBalance()), "000000.00");
});

test("TC-007: reject a debit greater than the available balance", () => {
  accounting.writeBalance(125050);
  const result = accounting.debitAccount(200000);

  assert.equal(result.success, false);
  assert.equal(result.message, "Insufficient funds for this debit.");
  assert.equal(accounting.readBalance(), 125050);
});

test("TC-008: debit a zero amount", () => {
  const result = accounting.debitAccount(accounting.parseAmount("0"));

  assert.equal(result.success, true);
  assert.equal(accounting.readBalance(), accounting.INITIAL_BALANCE_CENTS);
});

test("TC-009: reject an invalid menu choice", () => {
  const appPath = path.resolve(__dirname, "../index.js");
  const result = spawnSync(process.execPath, [appPath], {
    input: "5\n4\n",
    encoding: "utf8",
  });

  assert.equal(result.status, 0);
  assert.match(result.stdout, /Invalid choice, please select 1-4\./);
  assert.match(result.stdout, /Exiting the program\. Goodbye!/);
});

test("TC-010: exit the application", () => {
  const appPath = path.resolve(__dirname, "../index.js");
  const result = spawnSync(process.execPath, [appPath], {
    input: "4\n",
    encoding: "utf8",
  });

  assert.equal(result.status, 0);
  assert.match(result.stdout, /Exiting the program\. Goodbye!/);
});

test("TC-011: balance remains unchanged after a rejected debit", () => {
  accounting.writeBalance(125050);
  const originalBalance = accounting.readBalance();
  const result = accounting.debitAccount(200000);

  assert.equal(result.success, false);
  assert.equal(accounting.readBalance(), originalBalance);
  assert.equal(accounting.readBalance() >= 0, true);
});

test("TC-012: account is in-memory only and resets between executions", () => {
  accounting.creditAccount(accounting.parseAmount("250.50"));
  assert.equal(accounting.readBalance(), 125050);

  accounting.resetBalance();
  assert.equal(accounting.readBalance(), accounting.INITIAL_BALANCE_CENTS);
  assert.equal(accounting.formatBalance(accounting.readBalance()), "001000.00");
});

test("amount parsing preserves two-decimal data integrity", () => {
  assert.equal(accounting.parseAmount("100"), 10000);
  assert.equal(accounting.parseAmount("100.25"), 10025);
  assert.equal(accounting.parseAmount("100.2"), 10020);
  assert.equal(accounting.parseAmount("-1"), null);
  assert.equal(accounting.parseAmount("1.005"), null);
  assert.equal(accounting.parseAmount("not-a-number"), null);
});
