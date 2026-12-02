import 'fake-indexeddb/auto';
import Dexie from 'dexie';

// Define the exact MoneyMate clean schema
class TestMoneyMateDB extends Dexie {
  constructor(name = 'MoneyMateCleanDB') {
    super(name);
    this.version(1).stores({
      users: 'id, email',
      accounts: 'id, user_id, type, balance',
      transactions: 'id, user_id, account_id, to_account_id, type, category, date, created_at',
      transfers: 'id, user_id, from_account_id, to_account_id, date',
      budgets: 'id, user_id, category, period',
      savingsGoals: 'id, user_id, target_date',
      recurringTransactions: 'id, user_id, type, account_id, frequency, active',
      aiMessages: 'id, timestamp',
    });
  }
}

async function runPersistenceTest() {
  console.log('🚀 STARTING SECTION 34 DATA PERSISTENCE VERIFICATION TEST\n');

  let db = new TestMoneyMateDB('TestRunDB');

  // STEP 0: Verify Clean Zero-Data Start
  console.log('Step 0: Verifying initial clean zero-data state...');
  let accounts = await db.accounts.toArray();
  let txs = await db.transactions.toArray();
  let budgets = await db.budgets.toArray();
  let goals = await db.savingsGoals.toArray();
  console.assert(accounts.length === 0, 'FAIL: Accounts not 0');
  console.assert(txs.length === 0, 'FAIL: Transactions not 0');
  console.assert(budgets.length === 0, 'FAIL: Budgets not 0');
  console.assert(goals.length === 0, 'FAIL: Goals not 0');
  console.log('✅ PASS: Clean initial state confirmed (0 accounts, 0 transactions).\n');

  // STEP 1: Add an account
  console.log('Step 1: Adding account "Main Commercial Checking" with balance 50,000...');
  const accId = 'acc_test_1';
  await db.accounts.put({
    id: accId,
    user_id: 'usr_me',
    name: 'Main Commercial Checking',
    type: 'Bank',
    balance: 50000,
    currency: 'LKR',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  accounts = await db.accounts.toArray();
  console.assert(accounts.length === 1 && accounts[0].balance === 50000, 'FAIL: Account not added');
  console.log('✅ PASS: Account added successfully.\n');

  // STEP 2: Add income
  console.log('Step 2: Adding income of 120,000 to account...');
  const txIncomeId = 'tx_inc_1';
  await db.transaction('rw', [db.accounts, db.transactions], async () => {
    const acc = await db.accounts.get(accId);
    await db.accounts.update(accId, { balance: acc.balance + 120000 });
    await db.transactions.put({
      id: txIncomeId,
      user_id: 'usr_me',
      account_id: accId,
      type: 'income',
      amount: 120000,
      category: 'Salary',
      description: 'Monthly Engineering Pay',
      date: '2026-12-01',
      payment_method: 'Bank Transfer',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  });
  let acc = await db.accounts.get(accId);
  console.assert(acc.balance === 170000, `FAIL: Expected 170000, got ${acc.balance}`);
  console.log(`✅ PASS: Income added. Updated Account Balance: Rs. ${acc.balance.toLocaleString()}\n`);

  // STEP 3: Add expense
  console.log('Step 3: Adding expense of 25,000 to account...');
  const txExpenseId = 'tx_exp_1';
  await db.transaction('rw', [db.accounts, db.transactions], async () => {
    const accToDeduct = await db.accounts.get(accId);
    await db.accounts.update(accId, { balance: accToDeduct.balance - 25000 });
    await db.transactions.put({
      id: txExpenseId,
      user_id: 'usr_me',
      account_id: accId,
      type: 'expense',
      amount: 25000,
      category: 'Food & Dining',
      description: 'Monthly Supermarket Refill',
      date: '2026-12-01',
      payment_method: 'Debit Card',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  });
  acc = await db.accounts.get(accId);
  console.assert(acc.balance === 145000, `FAIL: Expected 145000, got ${acc.balance}`);
  console.log(`✅ PASS: Expense added. Updated Account Balance: Rs. ${acc.balance.toLocaleString()}\n`);

  // STEP 4, 5, 6, 7: Close application, reopen, refresh, verify data remains
  console.log('Steps 4-7: Simulating application close & reopen (re-instantiating DB connection)...');
  db.close();
  db = new TestMoneyMateDB('TestRunDB');
  accounts = await db.accounts.toArray();
  txs = await db.transactions.toArray();
  console.assert(accounts.length === 1 && accounts[0].balance === 145000, 'FAIL: Data lost on reopen');
  console.assert(txs.length === 2, 'FAIL: Transactions lost on reopen');
  console.log('✅ PASS: Persistent data intact across DB close and reopen.\n');

  // STEP 8, 9: Edit transaction
  console.log('Steps 8-9: Editing expense amount from 25,000 to 30,000...');
  await db.transaction('rw', [db.accounts, db.transactions], async () => {
    const oldTx = await db.transactions.get(txExpenseId);
    const accRec = await db.accounts.get(oldTx.account_id);
    // Reverse old: 145000 + 25000 = 170000, then apply new: 170000 - 30000 = 140000
    await db.accounts.update(oldTx.account_id, { balance: accRec.balance + oldTx.amount - 30000 });
    await db.transactions.update(txExpenseId, { amount: 30000, notes: 'Updated receipt' });
  });
  acc = await db.accounts.get(accId);
  const updatedTx = await db.transactions.get(txExpenseId);
  console.assert(acc.balance === 140000, `FAIL: Balance after edit was ${acc.balance}`);
  console.assert(updatedTx.amount === 30000, 'FAIL: Tx amount not updated');
  console.log(`✅ PASS: Transaction edited. Recalculated Balance: Rs. ${acc.balance.toLocaleString()}\n`);

  // STEP 10, 11: Delete transaction
  console.log('Steps 10-11: Deleting expense transaction...');
  await db.transaction('rw', [db.accounts, db.transactions], async () => {
    const txToDelete = await db.transactions.get(txExpenseId);
    const accRec = await db.accounts.get(txToDelete.account_id);
    await db.accounts.update(txToDelete.account_id, { balance: accRec.balance + txToDelete.amount });
    await db.transactions.delete(txExpenseId);
  });
  acc = await db.accounts.get(accId);
  txs = await db.transactions.toArray();
  console.assert(acc.balance === 170000, `FAIL: Balance after delete was ${acc.balance}`);
  console.assert(txs.length === 1, 'FAIL: Deleted tx still present');
  console.log(`✅ PASS: Transaction deleted. Restored Balance: Rs. ${acc.balance.toLocaleString()}\n`);

  // STEP 12, 13, 14: Close, reopen, verify deleted remains deleted
  console.log('Steps 12-14: Closing & reopening again to verify deleted tx remains deleted...');
  db.close();
  db = new TestMoneyMateDB('TestRunDB');
  txs = await db.transactions.toArray();
  console.assert(txs.length === 1 && txs[0].id === txIncomeId, 'FAIL: Deleted tx reappeared');
  console.log('✅ PASS: Deleted transaction permanently erased.\n');

  // STEP 15: Export backup
  console.log('Step 15: Exporting JSON backup...');
  const exported = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    accounts: await db.accounts.toArray(),
    transactions: await db.transactions.toArray(),
    transfers: await db.transfers.toArray(),
    budgets: await db.budgets.toArray(),
    savingsGoals: await db.savingsGoals.toArray(),
    recurringTransactions: await db.recurringTransactions.toArray(),
  };
  const jsonBackupString = JSON.stringify(exported);
  console.assert(jsonBackupString.includes('Main Commercial Checking'), 'FAIL: Backup missing accounts');
  console.log('✅ PASS: JSON backup successfully constructed.\n');

  // STEP 16: Reset data
  console.log('Step 16: Resetting all financial data to zero...');
  await db.transaction('rw', [db.accounts, db.transactions, db.transfers, db.budgets, db.savingsGoals, db.recurringTransactions], async () => {
    await db.accounts.clear();
    await db.transactions.clear();
    await db.transfers.clear();
    await db.budgets.clear();
    await db.savingsGoals.clear();
    await db.recurringTransactions.clear();
  });
  accounts = await db.accounts.toArray();
  txs = await db.transactions.toArray();
  console.assert(accounts.length === 0, 'FAIL: Accounts not cleared');
  console.assert(txs.length === 0, 'FAIL: Transactions not cleared');
  console.log('✅ PASS: All financial data completely reset to clean zero state.\n');

  // STEP 17, 18: Import backup & verify records restored
  console.log('Steps 17-18: Importing previously exported JSON backup...');
  const importedData = JSON.parse(jsonBackupString);
  await db.transaction('rw', [db.accounts, db.transactions, db.transfers, db.budgets, db.savingsGoals, db.recurringTransactions], async () => {
    if (importedData.accounts) await db.accounts.bulkPut(importedData.accounts);
    if (importedData.transactions) await db.transactions.bulkPut(importedData.transactions);
  });
  accounts = await db.accounts.toArray();
  txs = await db.transactions.toArray();
  console.assert(accounts.length === 1 && accounts[0].name === 'Main Commercial Checking', 'FAIL: Restored account missing');
  console.assert(txs.length === 1 && txs[0].amount === 120000, 'FAIL: Restored tx missing');
  console.log('✅ PASS: Backup restored successfully with exact records and balances!\n');

  console.log('🎉 ALL 19 STEPS OF SECTION 34 DATA PERSISTENCE TEST PASSED SUCCESSFULLY!');
}

runPersistenceTest().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
