// Shared only by the local merchant prototype. No payment or notification requests.
(() => {
  const demo = new URLSearchParams(location.search).get('tipping') === '1';
  const selected = new URLSearchParams(location.search).get('receipt');
  const store = () => window.STORES.find(s => s.name === window.SITE.store) || window.STORES[0];
  const key = () => 'bc.tip-preview.v1:' + store().url;
  const read = name => JSON.parse(localStorage.getItem(name) || 'null');
  const cents = value => Math.round((Number(value) + Number.EPSILON) * 100);
  function settings() {
    return read('bc.tipping:' + store().url) || { enabled: demo, presets: ['10','15','20'], collapsed: true };
  }
  function orders() {
    const history = read(key()) || [];
    if (demo && !history.some(item => item.number === 'TIP1001')) {
      history.push({
        number: 'TIP1001', time: '2026-12-15 16:30', method: 'Standard Shipping',
        lines: [{ title: 'The Collection Snowboard: Liquid', price: 749.95, qty: 1, variant: 'Liquid' }],
        subtotal: 74995, shipping: 1000, tip: 7500, total: 83495, tax: 0,
        discounts: [], discount: 0, rows: [],
        refunds: [{ tip: 500, other: 0, time: '2026-12-15 17:00', reason: 'Tip adjustment' }]
      });
    }
    return history;
  }
  function save(order) {
    const history = orders();
    const index = history.findIndex(entry => entry.number === order.number);
    if (index < 0) history.unshift(order);
    else history[index] = order;
    localStorage.setItem(key(), JSON.stringify(history));
  }
  function checkout(data) {
    const number = 'TIP' + Date.now();
    const order = { ...data, number, time: new Date().toLocaleString('sv-SE'), refunds: [] };
    save(order);
    return order;
  }
  function refundCents(entry) {
    if (entry && Number.isSafeInteger(entry.amount)) return entry.amount;
    return (entry && entry.other || 0) + (entry && entry.tip || 0);
  }
  function refund(order, amount, reason, time) {
    const current = orders().find(entry => entry.number === order.number);
    if (!current || current.refunds.length !== order.refunds.length) return false;
    const { net } = amounts(current);
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > net || !reason) return false;
    current.refunds.push({ amount, reason, time });
    save(current);
    return true;
  }
  function amounts(order) {
    const refunded = order.refunds.reduce((n, r) => n + refundCents(r), 0);
    return { refunded, net: order.total - refunded };
  }
  function latest(number = selected) {
    const history = orders();
    return number ? history.find(o => o.number === number) : history[0];
  }
  function snapshot(order) {
    const { refunded, net } = amounts(order);
    return {
      confirmationNumber: order.number, orderNumber: '#' + order.number, orders: [],
      lines: order.lines, subtotal: order.subtotal / 100, shipping: order.shipping / 100,
      shippingMethod: order.method, tax: order.tax / 100, discounts: order.discounts,
      discount: order.discount / 100, extraRows: order.rows, tip: order.tip / 100,
      refunded: refunded / 100,
      total: order.total / 100, totalPaid: net / 100, currency: 'USD'
    };
  }
  const link = (hash, number) => new URL('app/', document.baseURI).pathname + '?tipping=1' + (number ? '&receipt=' + encodeURIComponent(number) : '') + '#/' + hash;
  window.BCTips = { demo, store, settings, cents, orders, latest, checkout, refund, refundCents, amounts, snapshot, link };
})();
