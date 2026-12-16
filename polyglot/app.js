const form = document.querySelector('#basket');
const status = document.querySelector('[role=status]');
const list = document.querySelector('ul');
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const items = [
    { sku: 'PEN', quantity: Number(data.get('pens')) },
    { sku: 'BOOK', quantity: Number(data.get('books')) },
  ].filter((line) => line.quantity > 0);
  const preview = event.submitter.value === 'preview';
  list.replaceChildren();
  try {
    const response = await fetch(preview ? '/api/orders/preview' : '/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Customer-Id': data.get('customer'), 'X-Request-Id': crypto.randomUUID() },
      body: JSON.stringify({ items }),
    });
    if (!response.ok) throw new Error(`Orders returned HTTP ${response.status}`);
    const result = await response.json();
    if (!preview) {
      status.textContent = `Order ${result.id} accepted`;
      return;
    }
    status.textContent = `Notifications: ${result.channels.join(', ') || 'none'}`;
    for (const item of result.items) {
      const row = document.createElement('li');
      row.textContent = `${item.sku}: ${item.available} available`;
      list.append(row);
    }
  } catch (error) {
    status.textContent = error.message;
  }
});
