const $ = (id) => document.getElementById(id);
let data = JSON.parse(localStorage.getItem('hisaab') || '{"members":[],"expenses":[]}');

// Work in paisa so rounding never loses money.
function getBalances() {
  const balance = {};
  data.members.forEach((m) => { balance[m] = 0; });
  data.expenses.forEach((e) => {
    const total = Math.round(e.amount * 100);
    const share = Math.floor(total / e.sharers.length);
    const extra = total % e.sharers.length;
    balance[e.payer] += total;
    e.sharers.forEach((m, i) => { balance[m] -= share + (i < extra ? 1 : 0); });
  });
  return balance;
}

// Greedy: the biggest debtor pays the biggest creditor until everyone is at zero.
function settle(balance) {
  const people = Object.entries(balance).map(([name, value]) => ({ name, value }));
  const result = [];
  while (people.length) {
    people.sort((a, b) => a.value - b.value);
    const debtor = people[0];
    const creditor = people[people.length - 1];
    const amount = Math.min(-debtor.value, creditor.value);
    if (amount <= 0) break;
    result.push(`${debtor.name} pays ${creditor.name}: Rs ${(amount / 100).toFixed(2)}`);
    debtor.value += amount;
    creditor.value -= amount;
  }
  return result;
}

function fill(id, lines) {
  $(id).innerHTML = '';
  lines.forEach((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    $(id).append(li);
  });
}

function render() {
  $('members').textContent = data.members.join(', ');
  $('payer').innerHTML = '';
  $('sharers').innerHTML = 'Split between: ';
  data.members.forEach((m) => {
    $('payer').add(new Option(`Paid by ${m}`, m));
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = m;
    box.checked = true;
    label.append(box, m);
    $('sharers').append(label);
  });
  fill('expenses', data.expenses.map((e) => `${e.title}: Rs ${e.amount} paid by ${e.payer}, split by ${e.sharers.join(', ')}`));
  data.expenses.forEach((e, i) => {
    const del = document.createElement('button');
    del.textContent = 'Delete';
    del.onclick = () => { data.expenses.splice(i, 1); save(); };
    $('expenses').children[i].append(del);
  });
  const result = settle(getBalances());
  fill('settlements', result.length ? result : ['All settled']);
}

function save() {
  localStorage.setItem('hisaab', JSON.stringify(data));
  render();
}

$('memberForm').onsubmit = (event) => {
  event.preventDefault();
  const name = $('member').value.trim();
  $('error').textContent = '';
  if (!name || data.members.includes(name)) { $('error').textContent = 'Enter a new name'; return; }
  data.members.push(name);
  $('memberForm').reset();
  save();
};

$('expenseForm').onsubmit = (event) => {
  event.preventDefault();
  const sharers = [...document.querySelectorAll('#sharers input:checked')].map((b) => b.value);
  if (!$('payer').value || !sharers.length) { $('error').textContent = 'Add friends and select who shares'; return; }
  $('error').textContent = '';
  data.expenses.push({ title: $('title').value.trim(), amount: Number($('amount').value), payer: $('payer').value, sharers });
  $('expenseForm').reset();
  save();
};

$('reset').onclick = () => { data = { members: [], expenses: [] }; save(); };
render();
